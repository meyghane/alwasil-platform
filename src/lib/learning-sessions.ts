type Session = { id: string; category: string; eventCategory?: string; organizerId?: string; date?: string; endDate?: string; path: string; registrationDeadline?: string };
const validDay = (day: unknown): day is string => typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(day)) && new Date(day).toISOString().slice(0, 10) === day;

// Only already-projected public events with a real canonical link may cross-list.
export function selectLearningSessions<T extends Session>(rows: T[], today: string, organizerId?: string): T[] {
  const seen = new Set<string>();
  return rows.filter(row => {
    if (row.category !== 'event' || row.eventCategory !== 'cours' || !validDay(row.date) ||
      (row.endDate !== undefined && (!validDay(row.endDate) || row.endDate < row.date)) ||
      (row.endDate ?? row.date) < today || !row.path.startsWith('/fiches/' + row.id + '/') ||
      (organizerId && row.organizerId !== organizerId) || seen.has(row.id)) return false;
    seen.add(row.id);
    return true;
  }).sort((a,b) => {
    const upcoming = (row: T) => row.registrationDeadline && validDay(row.registrationDeadline) && row.registrationDeadline >= today && row.registrationDeadline < row.date! ? row.registrationDeadline : row.date!;
    return upcoming(a).localeCompare(upcoming(b)) || a.id.localeCompare(b.id);
  });
}
