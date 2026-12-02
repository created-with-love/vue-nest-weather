/** Округлення координат до 4 знаків (~11 м): стабільні ключі кешу та унікальність у БД. */
export const roundCoord = (v: number) => Math.round(v * 1e4) / 1e4;
