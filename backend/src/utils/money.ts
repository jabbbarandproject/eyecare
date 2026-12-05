/** Rounds to two decimal places without floating-point drift. */
export const round2 = (value: number): number =>
  Math.round((value + Number.EPSILON) * 100) / 100;

/** Safely converts Prisma Decimal / string / number to a JS number. */
export const toNumber = (value: unknown): number => {
  if (value === null || value === undefined) return 0;
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};
