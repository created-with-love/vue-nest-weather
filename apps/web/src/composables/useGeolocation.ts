import { ref } from 'vue'

export function useGeolocation() {
  const locating = ref(false)
  const error = ref<string | null>(null)

  function locate(): Promise<{ latitude: number; longitude: number } | null> {
    error.value = null
    if (!('geolocation' in navigator)) {
      error.value = 'Geolocation is not supported by this browser'
      return Promise.resolve(null)
    }
    locating.value = true
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          locating.value = false
          resolve({ latitude: coords.latitude, longitude: coords.longitude })
        },
        (err) => {
          locating.value = false
          error.value =
            err.code === err.PERMISSION_DENIED
              ? 'Location access was denied — search for a city instead'
              : 'Could not determine your location'
          resolve(null)
        },
        { enableHighAccuracy: false, timeout: 10_000, maximumAge: 10 * 60_000 },
      )
    })
  }

  return { locating, error, locate }
}
