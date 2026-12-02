import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.module.js';
import { setupApp } from '../src/setup-app.js';
import {
  rawAirQuality,
  rawForecast,
  rawGeocoding,
} from './fixtures/open-meteo.js';

process.env.THROTTLE_DISABLED = '1';

/** Підміняємо Open-Meteo: тести не ходять у мережу. */
const fetchMock = vi.fn(async (input: string | URL | Request) => {
  const url = new URL(input instanceof Request ? input.url : input);
  if (url.hostname.startsWith('geocoding')) return Response.json(rawGeocoding);
  if (url.hostname.startsWith('air-quality'))
    return Response.json(rawAirQuality);
  return Response.json(rawForecast);
});

describe('API (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  beforeAll(async () => {
    vi.stubGlobal('fetch', fetchMock);
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    setupApp(app);
    await app.init();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await prisma.user.deleteMany({
      where: { email: { endsWith: '@e2e.test' } },
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { endsWith: '@e2e.test' } },
    });
    await app.close();
    vi.unstubAllGlobals();
  });

  describe('weather', () => {
    it('searches places', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/places/search?q=Kyiv&lang=en')
        .expect(200);
      expect(res.body[0]).toMatchObject({ name: 'Kyiv', countryCode: 'UA' });
    });

    it('validates the search query', async () => {
      await request(app.getHttpServer())
        .get('/api/places/search?q=K')
        .expect(400);
      await request(app.getHttpServer())
        .get('/api/places/search?q=Kyiv&lang=xx')
        .expect(400);
    });

    it('returns a report and serves repeats from cache', async () => {
      fetchMock.mockClear();
      const first = await request(app.getHttpServer())
        .get('/api/weather?lat=10.1234&lon=20.5678')
        .expect(200);
      expect(first.body).toMatchObject({
        cached: false,
        airQuality: { europeanAqi: 37 },
      });
      expect(first.body.hourly).toHaveLength(24);
      expect(first.body.daily).toHaveLength(7);

      const second = await request(app.getHttpServer())
        .get('/api/weather?lat=10.12341&lon=20.56779')
        .expect(200);
      expect(second.body.cached).toBe(true);
      expect(fetchMock).toHaveBeenCalledTimes(2); // forecast + air quality, лише один раз
    });

    it('rejects coordinates out of range', async () => {
      await request(app.getHttpServer())
        .get('/api/weather?lat=91&lon=0')
        .expect(400);
      await request(app.getHttpServer())
        .get('/api/weather?lat=abc&lon=0')
        .expect(400);
    });

    it('returns 502 when the provider fails and nothing is cached', async () => {
      fetchMock.mockResolvedValueOnce(new Response('boom', { status: 500 }));
      fetchMock.mockResolvedValueOnce(new Response('boom', { status: 500 }));
      await request(app.getHttpServer())
        .get('/api/weather?lat=-33.9&lon=18.4')
        .expect(502);
    });
  });

  describe('auth + places', () => {
    const creds = { email: 'Ann@E2E.test', password: 'password123' };
    const kyiv = {
      name: 'Kyiv',
      country: 'Ukraine',
      countryCode: 'ua',
      latitude: 50.45466,
      longitude: 30.5238,
    };

    it('registers, logs in and out', async () => {
      const agent = request.agent(app.getHttpServer());
      const reg = await agent
        .post('/api/auth/register')
        .send(creds)
        .expect(201);
      expect(reg.body.user).toMatchObject({
        email: 'ann@e2e.test',
        units: 'metric',
      });
      expect(reg.headers['set-cookie'][0]).toMatch(/sid=.*HttpOnly/);

      await agent.get('/api/auth/me').expect(200, { user: reg.body.user });
      await agent.post('/api/auth/logout').expect(200);
      await agent.get('/api/auth/me').expect(200, { user: null });

      await agent
        .post('/api/auth/login')
        .send({ ...creds, password: 'nope-nope' })
        .expect(401);
      await agent.post('/api/auth/login').send(creds).expect(200);
      await agent.post('/api/auth/register').send(creds).expect(409);
    });

    it('rejects invalid credentials payload', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ email: 'nope', password: '1' })
        .expect(400);
    });

    it('requires auth for favorites', async () => {
      await request(app.getHttpServer()).get('/api/favorites').expect(401);
    });

    it('adds favorites idempotently, isolates users and deletes', async () => {
      const ann = request.agent(app.getHttpServer());
      await ann.post('/api/auth/register').send(creds).expect(201);

      const added = await ann.post('/api/favorites').send(kyiv).expect(201);
      expect(added.body).toMatchObject({
        name: 'Kyiv',
        countryCode: 'UA',
        latitude: 50.4547,
        longitude: 30.5238,
      });
      const again = await ann
        .post('/api/favorites')
        .send({ ...kyiv, latitude: 50.454661 })
        .expect(201);
      expect(again.body.id).toBe(added.body.id);
      expect((await ann.get('/api/favorites').expect(200)).body).toHaveLength(
        1,
      );

      const bob = request.agent(app.getHttpServer());
      await bob
        .post('/api/auth/register')
        .send({ email: 'bob@e2e.test', password: 'password123' })
        .expect(201);
      expect((await bob.get('/api/favorites').expect(200)).body).toEqual([]);
      await bob.delete(`/api/favorites/${added.body.id}`).expect(404);

      await ann.delete(`/api/favorites/${added.body.id}`).expect(204);
      expect((await ann.get('/api/favorites').expect(200)).body).toEqual([]);
    });

    it('keeps only the most recent cities, newest first', async () => {
      const agent = request.agent(app.getHttpServer());
      await agent.post('/api/auth/register').send(creds).expect(201);
      for (let i = 0; i < 10; i++) {
        await agent
          .post('/api/recent')
          .send({ name: `City ${i}`, latitude: i, longitude: i })
          .expect(204);
      }
      await agent
        .post('/api/recent')
        .send({ name: 'City 5', latitude: 5, longitude: 5 })
        .expect(204);
      const recent = (await agent.get('/api/recent').expect(200))
        .body as Array<{ name: string }>;
      expect(recent).toHaveLength(8);
      expect(recent.map((r) => r.name).slice(0, 3)).toEqual([
        'City 5',
        'City 9',
        'City 8',
      ]);
      expect(recent.map((r) => r.name)).not.toContain('City 0');
    });

    it('saves unit preference', async () => {
      const agent = request.agent(app.getHttpServer());
      await agent.post('/api/auth/register').send(creds).expect(201);
      await agent
        .patch('/api/auth/settings')
        .send({ units: 'kelvin' })
        .expect(400);
      const res = await agent
        .patch('/api/auth/settings')
        .send({ units: 'imperial' })
        .expect(200);
      expect(res.body.user.units).toBe('imperial');
    });
  });
});
