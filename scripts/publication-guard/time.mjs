const dayPattern = /^(\d{4})-(\d{2})-(\d{2})$/;
const instantPattern = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2}):(\d{2})(Z|[+-]\d{2}:\d{2})$/;
const prayers = new Set(['fajr','dhuhr','asr','maghrib','isha']);

function strictDay(value) {
  const match = typeof value === 'string' && dayPattern.exec(value);
  if (!match) return '';
  const [,y,m,d] = match.map((v,i) => i ? Number(v) : v);
  const leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
  const max = [31, leap ? 29 : 28,31,30,31,30,31,31,30,31,30,31][m-1];
  return y > 0 && d > 0 && d <= max ? value : '';
}

function zoneClock(value, zone) {
  if (typeof zone !== 'string' || !zone || zone.startsWith('+') || zone.startsWith('-')) return '';
  try {
    const f = new Intl.DateTimeFormat('sv-SE', {
      timeZone:zone, year:'numeric', month:'2-digit', day:'2-digit',
      hour:'2-digit', minute:'2-digit', second:'2-digit', hourCycle:'h23'
    });
    const t = Object.fromEntries(f.formatToParts(new Date(value)).map(p=>[p.type,p.value]));
    return t.year.padStart(4,'0')+'-'+t.month+'-'+t.day+'T'+t.hour+':'+t.minute+':'+t.second;
  } catch { return ''; }
}

/** Z denotes an exact instant; a numeric offset plus venue zone asserts wall time. */
export function strictInstant(value, zone) {
  const m = typeof value === 'string' && instantPattern.exec(value);
  if (!m || !strictDay(m[1]) || Number(m[2]) > 23 || Number(m[3]) > 59 || Number(m[4]) > 59) return '';
  const offset = m[5];
  if (offset !== 'Z' && (Number(offset.slice(1,3)) > 23 || Number(offset.slice(4)) > 59)) return '';
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) return '';
  if (zone !== undefined) {
    const local = zoneClock(ms,zone);
    if (!local || (offset !== 'Z' && local !== value.slice(0,19))) return '';
  }
  return new Date(ms).toISOString();
}

/** Date-only and after-prayer dates use civil day expiry, without inventing hours. */
export function canonicalSchedule(row) {
  const timed = row.category === 'event' || row.category === 'omra';
  const zone = row.timeZone;
  const hasEnd = row.endsAt !== undefined && row.endsAt !== null;
  if (row.startsAt === undefined || row.startsAt === null) {
    return timed || hasEnd || row.prayer !== undefined || zone !== undefined ? null
      : { start:null,end:null,zone:null,prayer:null,precision:null };
  }
  const instant = strictInstant(row.startsAt, zone);
  if (instant) {
    const end = hasEnd ? strictInstant(row.endsAt,zone) : null;
    if ((hasEnd && (!end || end < instant)) || row.prayer !== undefined) return null;
    // Keep venue timezone for display/semantic identity through canonical payload.
    return { start:instant,end,zone:zone??null,prayer:null,precision:'instant' };
  }
  const day = strictDay(row.startsAt);
  const end = hasEnd ? strictDay(row.endsAt) : null;
  if (!timed || !day || (hasEnd && (!end || end < day)) || !zoneClock(0,zone) ||
      (row.prayer !== undefined && (row.category !== 'event' || !prayers.has(row.prayer)))) return null;
  return { start:day,end,zone,prayer:row.prayer??null,precision:row.prayer?'after-prayer':'day' };
}

export function expiredSchedule(schedule, now) {
  const end = schedule.end ?? schedule.start;
  if (end === null) return false;
  return schedule.precision === 'instant' ? end <= now : end < zoneClock(now,schedule.zone).slice(0,10);
}

export function mayShareCivilDay(a,b) {
  const x = canonicalSchedule(a), y = canonicalSchedule(b);
  if (!x || !y || !x.start || !y.start || (x.precision === 'instant' && y.precision === 'instant')) return false;
  const zone = x.precision === 'instant' ? y.zone : x.zone;
  const civil = s => s.precision === 'instant' ? zoneClock(s.start,zone).slice(0,10) : s.start;
  return Boolean(zone && civil(x) === civil(y));
}
