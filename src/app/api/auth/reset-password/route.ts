import { privateJson } from '@/lib/private-response';

// The legacy Sheets endpoint cannot provide verified, single-use, authenticated reset.
export function POST() {
 return privateJson({ error: 'La récupération en ligne est désactivée. Contacte l’administration Al-Wasil pour retrouver ton accès.' }, { status: 503 });
}
