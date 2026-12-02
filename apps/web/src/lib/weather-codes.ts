/** WMO weather interpretation codes, які повертає Open-Meteo (https://open-meteo.com/en/docs). */
interface CodeInfo {
  label: string
  day: string
  night: string
  /** Тема фону картки поточної погоди */
  mood: 'clear' | 'cloudy' | 'fog' | 'rain' | 'snow' | 'storm'
}

const CODES: Record<number, CodeInfo> = {
  0: { label: 'Clear sky', day: '☀️', night: '🌙', mood: 'clear' },
  1: { label: 'Mainly clear', day: '🌤️', night: '🌙', mood: 'clear' },
  2: { label: 'Partly cloudy', day: '⛅', night: '☁️', mood: 'cloudy' },
  3: { label: 'Overcast', day: '☁️', night: '☁️', mood: 'cloudy' },
  45: { label: 'Fog', day: '🌫️', night: '🌫️', mood: 'fog' },
  48: { label: 'Rime fog', day: '🌫️', night: '🌫️', mood: 'fog' },
  51: { label: 'Light drizzle', day: '🌦️', night: '🌧️', mood: 'rain' },
  53: { label: 'Drizzle', day: '🌦️', night: '🌧️', mood: 'rain' },
  55: { label: 'Dense drizzle', day: '🌧️', night: '🌧️', mood: 'rain' },
  56: { label: 'Freezing drizzle', day: '🌧️', night: '🌧️', mood: 'rain' },
  57: { label: 'Dense freezing drizzle', day: '🌧️', night: '🌧️', mood: 'rain' },
  61: { label: 'Light rain', day: '🌦️', night: '🌧️', mood: 'rain' },
  63: { label: 'Rain', day: '🌧️', night: '🌧️', mood: 'rain' },
  65: { label: 'Heavy rain', day: '🌧️', night: '🌧️', mood: 'rain' },
  66: { label: 'Freezing rain', day: '🌧️', night: '🌧️', mood: 'rain' },
  67: { label: 'Heavy freezing rain', day: '🌧️', night: '🌧️', mood: 'rain' },
  71: { label: 'Light snow', day: '🌨️', night: '🌨️', mood: 'snow' },
  73: { label: 'Snow', day: '🌨️', night: '🌨️', mood: 'snow' },
  75: { label: 'Heavy snow', day: '❄️', night: '❄️', mood: 'snow' },
  77: { label: 'Snow grains', day: '🌨️', night: '🌨️', mood: 'snow' },
  80: { label: 'Light showers', day: '🌦️', night: '🌧️', mood: 'rain' },
  81: { label: 'Showers', day: '🌧️', night: '🌧️', mood: 'rain' },
  82: { label: 'Violent showers', day: '⛈️', night: '⛈️', mood: 'storm' },
  85: { label: 'Snow showers', day: '🌨️', night: '🌨️', mood: 'snow' },
  86: { label: 'Heavy snow showers', day: '❄️', night: '❄️', mood: 'snow' },
  95: { label: 'Thunderstorm', day: '⛈️', night: '⛈️', mood: 'storm' },
  96: { label: 'Thunderstorm with hail', day: '⛈️', night: '⛈️', mood: 'storm' },
  99: { label: 'Severe thunderstorm with hail', day: '⛈️', night: '⛈️', mood: 'storm' },
}

const UNKNOWN: CodeInfo = { label: 'Unknown', day: '🌡️', night: '🌡️', mood: 'cloudy' }

export function describeWeather(code: number, isDay = true) {
  const info = CODES[code] ?? UNKNOWN
  return { label: info.label, icon: isDay ? info.day : info.night, mood: info.mood }
}
