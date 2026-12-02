/**
 * Node 25+ має власний глобальний `localStorage` (Web Storage API), який без
 * `--localstorage-file` повертає undefined і перекриває реалізацію jsdom.
 * Повертаємо сховища jsdom, щоб тести бачили те саме, що й браузер.
 */
const dom = (globalThis as { jsdom?: { window: Window } }).jsdom
if (dom) {
  for (const key of ['localStorage', 'sessionStorage'] as const) {
    Object.defineProperty(globalThis, key, {
      value: dom.window[key],
      configurable: true,
      writable: true,
    })
  }
}
