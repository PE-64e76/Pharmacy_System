// Prices are decimals (19.99 * 3 = 59.96999...), so every computed amount is rounded to piasters.
export const roundMoney = (value: number): number => Math.round((value + Number.EPSILON) * 100) / 100;
