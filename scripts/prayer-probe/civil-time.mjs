// Isolated PRI-01 experiment. Not used by the public site.
export function civilDate(value) {
  if (typeof value !== 'string' || !/^[2-9]\d{3}-\d{2}-\d{2}$/.test(value)) throw new RangeError('Invalid civil date');
  const [year, month, day] = value.split('-').map(Number);
  // Adhan takes local year/month/day fields, not a UTC date string.
  const date = new Date(year, month - 1, day, 12);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) throw new RangeError('Invalid civil date');
  return date;
}

export function localPrayerTime(instant, zone) {
  if (!(instant instanceof Date) || !Number.isFinite(instant.valueOf())) throw new RangeError('Invalid UTC instant');
  if (typeof zone !== 'string' || !zone.includes('/')) throw new RangeError('Explicit IANA zone required');
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  });
  const p = Object.fromEntries(fmt.formatToParts(instant).map(({ type, value }) => [type, value]));
  return { date: p.year + '-' + p.month + '-' + p.day, time: p.hour + ':' + p.minute };
}
