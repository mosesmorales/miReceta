/** Says hello to the account by its first name, according to the time of the day. */
export function greet(name = '', now = new Date()): string {
  const hour = now.getHours();
  const hello =
    hour < 5 || hour >= 19 ? 'Buenas noches' : hour < 12 ? 'Buenos días' : 'Buenas tardes';
  const firstName = name.trim().split(/\s+/)[0];
  return firstName ? `${hello}, ${firstName}` : hello;
}
