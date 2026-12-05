import { getUserSession } from '@/lib/user-auth';
import { isCrossOriginMutation, privateJson } from '@/lib/private-response';

export async function POST(request: Request) {
 if (isCrossOriginMutation(request)) return privateJson({ error: 'Origine non autorisée' }, { status: 403 });
 if (!await getUserSession()) return privateJson({ error: 'Non autorisé' }, { status: 401 });
 return privateJson({ error: 'Le changement de mot de passe en ligne est désactivé. Contacte l’administration Al-Wasil.' }, { status: 503 });
}
