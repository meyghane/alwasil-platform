import type { Mosquee } from '@/lib/sheets';

type MosqueCardResourceFields = Pick<Mosquee,
  'website' | 'courseUrl' | 'convertsUrl' | 'instagram' | 'facebook' | 'telegram' |
  'has_courses' | 'cours_verified' | 'cours_description'
>;

export function getMosqueCardResources(mosque: MosqueCardResourceFields) {
  const candidates: Array<[string, string | undefined]> = [
    ['Site officiel', mosque.website], ['Programme et inscriptions', mosque.courseUrl],
    ['Espace convertis', mosque.convertsUrl], ['Instagram', mosque.instagram],
    ['Facebook', mosque.facebook], ['Telegram', mosque.telegram],
  ];
  const links = candidates.flatMap(([label, candidate]) => {
    if (!candidate) return [];
    try {
      const url = new URL(candidate);
      return url.protocol === 'https:' && !url.username && !url.password ? [{ label, href: url.href }] : [];
    } catch { return []; }
  });
  const courseDescription = mosque.has_courses && mosque.cours_verified ? mosque.cours_description : '';
  return { links, courseDescription };
}
