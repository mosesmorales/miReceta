/** Joins the parts that are not zero: "1 h 20 min". */
const join = (parts: [number, string][]) =>
  parts
    .filter(([amount]) => amount > 0)
    // The number never ends up on a different line than its unit.
    .map(([amount, unit]) => `${amount}\u00A0${unit}`)
    .join(' ');

/** 80 as "1 h 20 min". */
export function formatMinutes(minutes: number): string {
  return (
    join([
      [Math.floor(minutes / 60), 'h'],
      [minutes % 60, 'min'],
    ]) || '0\u00A0min'
  );
}

/** 90 as "1 min 30 s". */
export function formatSeconds(seconds: number): string {
  return (
    join([
      [Math.floor(seconds / 3600), 'h'],
      [Math.floor((seconds % 3600) / 60), 'min'],
      [seconds % 60, 's'],
    ]) || '0\u00A0s'
  );
}
