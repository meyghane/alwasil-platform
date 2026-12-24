import type { DemoDate } from './nextDates';
import { eventCalendar } from './calendarExport';
export type DownloadPort = {
  createUrl: (blob: Blob) => string;
  revokeUrl: (url: string) => void;
  request: (url: string, filename: string) => void;
  later: (callback: () => void) => void;
};
export function requestCalendarDownload(item: DemoDate, now: string, port: DownloadPort): boolean {
  const source = eventCalendar(item, now);
  if (!source) return false;
  let url: string | undefined;
  try {
    url = port.createUrl(new Blob([source], { type: 'text/calendar;charset=utf-8' }));
    port.request(url, 'al-wasil-demo-' + item.id + '.ics');
    const createdUrl = url;
    port.later(() => port.revokeUrl(createdUrl));
    return true;
  } catch {
    if (url) port.revokeUrl(url);
    return false;
  }
}
