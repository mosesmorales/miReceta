/** 605 → "10:05". 3725 → "1:02:05". */
export function clockTime(seconds: number): string {
  const { hours, minutes, rest } = split(seconds);
  const tail = String(rest).padStart(2, '0');
  return hours
    ? `${hours}:${String(minutes).padStart(2, '0')}:${tail}`
    : `${String(minutes).padStart(2, '0')}:${tail}`;
}

/** 605 → "10 min 5 s". */
export function shortDuration(seconds: number): string {
  const { hours, minutes, rest } = split(seconds);
  return [hours && `${hours} h`, minutes && `${minutes} min`, rest && `${rest} s`]
    .filter(Boolean)
    .join(' ');
}

function split(seconds: number) {
  return {
    hours: Math.floor(seconds / 3600),
    minutes: Math.floor((seconds % 3600) / 60),
    rest: seconds % 60,
  };
}
