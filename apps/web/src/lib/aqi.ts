/** European AQI (EEA): 0–20 good … 100+ extremely poor. */
const LEVELS = [
  { max: 20, label: 'Good', tone: 'good' },
  { max: 40, label: 'Fair', tone: 'fair' },
  { max: 60, label: 'Moderate', tone: 'moderate' },
  { max: 80, label: 'Poor', tone: 'poor' },
  { max: 100, label: 'Very poor', tone: 'very-poor' },
  { max: Infinity, label: 'Extremely poor', tone: 'extreme' },
] as const

export function europeanAqiLevel(aqi: number) {
  return LEVELS.find((l) => aqi <= l.max)!
}
