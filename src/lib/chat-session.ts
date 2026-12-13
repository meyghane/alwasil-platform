import { isAdminLoggedIn } from './admin-auth';
import { getUserSession } from './user-auth';
import type { ChatRole } from './chat-access';

export async function getChatSession(): Promise<{ name: string; role: ChatRole } | null> {
 const session = await getUserSession();
 if (session?.role === 'admin' || session?.role === 'modo') {
  return { name: session.name, role: session.role };
 }
 // Preserve the currently deployed owner login as this code is rolled out.
 // The central admin verifier is the only authority for this fallback.
 if (!session && await isAdminLoggedIn()) return { name: 'Admin', role: 'admin' };
 return null;
}
