export const SESSION_COOKIE = 'sid';
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const MAX_FAVORITES = 12;
export const MAX_RECENT = 8;
/** Для фіктивного scrypt, щоб час відповіді для неіснуючого email не відрізнявся. */
export const DUMMY_PASSWORD_HASH =
  'scrypt$16384$8$1$AAAAAAAAAAAAAAAAAAAAAA==$' +
  Buffer.alloc(64).toString('base64');
