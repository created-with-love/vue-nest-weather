/**
 * Open-Meteo з timezone=auto віддає локальний час міста без зсуву: "2026-12-02T13:00".
 * Тому не пропускаємо його через Date (він би застосував часовий пояс браузера),
 * а форматуємо як «настінний» час, розбираючи рядок.
 */

export function hourLabel(localIso: string) {
  return localIso.slice(11, 16)
}

/** "2026-12-02" → "Wed" / "Today" / "Tomorrow" відносно поточної дати міста. */
export function dayLabel(date: string, today: string) {
  if (date === today) return 'Today'
  if (date === addDays(today, 1)) return 'Tomorrow'
  return new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', {
    weekday: 'short',
    timeZone: 'UTC',
  })
}

export function shortDate(date: string) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  })
}

function addDays(date: string, days: number) {
  const d = new Date(`${date}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/** Тривалість світлового дня: "8h 16m". */
export function daylight(sunrise: string, sunset: string) {
  const minutes = (s: string) => Number(s.slice(11, 13)) * 60 + Number(s.slice(14, 16))
  const total = Math.max(0, minutes(sunset) - minutes(sunrise))
  return `${Math.floor(total / 60)}h ${total % 60}m`
}
