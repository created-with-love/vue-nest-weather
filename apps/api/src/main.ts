import './env.js';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { setupApp } from './setup-app.js';

/** TRUST_PROXY: "true" | число хопів | "loopback" / підмережі (див. Express "trust proxy"). */
function trustProxy(v = 'loopback'): boolean | number | string {
  if (v === 'true') return true;
  if (v === 'false') return false;
  return /^\d+$/.test(v) ? Number(v) : v;
}

const app = await NestFactory.create<NestExpressApplication>(AppModule);
// За проксі (Vite у dev, rewrite хостингу в проді) справжній IP клієнта — у X-Forwarded-For.
app.set('trust proxy', trustProxy(process.env.TRUST_PROXY));
setupApp(app);
app.enableCors({
  origin: process.env.WEB_ORIGIN ?? 'http://localhost:5173',
  credentials: true,
});
app.enableShutdownHooks();
await app.listen(process.env.PORT ?? 3100);
