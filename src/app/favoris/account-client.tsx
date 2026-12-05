'use client';
import { useEffect, useSyncExternalStore, useState } from 'react';
import { readFavoriteIds, writeFavorite } from './storage';

const endpoint = '/api/compte-public';
const empty = { status: 'pending' } as const;
type State = { status: 'pending' | 'off' | 'guest' | 'error' } | { status: 'connected'; ids: string[] };
let current: State = empty;
let inflight: Promise<void> | null = null;
let revision = 0;
const listeners = new Set<() => void>();
function publish(value: State) {
  current = value;
  for (const listener of listeners) listener();
}
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};
function refresh() {
  if (inflight) return inflight;
  const at = revision;
  inflight = (async () => {
    try {
      const result = await fetch(endpoint, { cache: 'no-store' });
      if (!result.ok) throw new Error();
      const session = await result.json();
      if (revision !== at) return;
      publish(session.signedIn ? { status: 'connected', ids: readFavoriteIds(JSON.stringify(session.ids)) }
        : { status: session.available ? 'guest' : 'off' });
    } catch { if (revision === at) publish({ status: 'error' }); }
    finally { inflight = null; }
  })();
  return inflight;
}

export function useFavoriteAccount() {
  const account = useSyncExternalStore(subscribe, () => current, () => empty);
  useEffect(() => {
    const visible = () => { if (!document.hidden) void refresh(); };
    void refresh();
    window.addEventListener('focus', visible);
    document.addEventListener('visibilitychange', visible);
    return () => {
      window.removeEventListener('focus', visible);
      document.removeEventListener('visibilitychange', visible);
    };
  }, []);
  return account;
}

async function action(body: Record<string, unknown>) {
  revision++;
  const response = await fetch(endpoint, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body), cache: 'no-store',
  });
  const result = await response.json();
  if (response.status === 401) publish({ status: 'guest' });
  if (!response.ok) throw new Error(typeof result.error === 'string' ? result.error : 'Action indisponible.');
  if (body.action === 'favorite') publish({ status: 'connected', ids: readFavoriteIds(JSON.stringify(result.ids)) });
  else publish({ status: 'guest' });
}

let queue: Promise<unknown> = Promise.resolve();
export function setFavorite(id: string, save: boolean): Promise<string | undefined> {
  const task = queue.then(async () => {
    if (current.status === 'off' || current.status === 'guest') return writeFavorite(id, save);
    if (current.status !== 'connected') return 'La connexion aux favoris est en cours de vérification. Réessaie dans un instant.';
    try { await action({ action: 'favorite', id, save }); }
    catch (error) { return error instanceof Error ? error.message : 'Synchronisation indisponible.'; }
  });
  queue = task;
  return task;
}

export function AccountControls() {
  const account = useFavoriteAccount();
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (new URL(window.location.href).searchParams.has('connexion')) setError('La connexion n’a pas abouti. Tu peux réessayer.');
  }, []);
  if (account.status === 'off' || account.status === 'pending') return null;
  if (account.status === 'error') return <p role="status">Synchronisation indisponible. <button type="button" onClick={() => void refresh()}>Réessayer</button></p>;
  const submit = async (choice: string) => {
    setBusy(true);
    setError('');
    try {
      const request = queue.then(() => action({ action: choice }));
      queue = request.catch(() => {});
      await request;
      setAgree(false);
      setDeleting(false);
    } catch (problem) { setError(problem instanceof Error ? problem.message : 'Action indisponible.'); }
    finally { setBusy(false); }
  };
  return <section aria-label="Compte Al-Wasil" style={{ padding: 16, border: '1px solid #DCD0F1', borderRadius: 12, marginBlock: 12 }}>
    {error && <p role="alert">{error}</p>}
    {account.status === 'connected' ? <>
      <p>Tes nouveaux favoris sont synchronisés avec ce compte. Les favoris locaux de cet appareil restent séparés.</p>
      <button type="button" disabled={busy} onClick={() => void submit('logout')}>Se déconnecter</button>{' '}
      <button type="button" disabled={busy} onClick={() => setDeleting(!deleting)}>Supprimer mon compte</button>
      {deleting && <p>Cette action efface les favoris synchronisés et déconnecte le compte de tous les appareils.{' '}
        <button type="button" disabled={busy} onClick={() => void submit('delete-account')}>Confirmer la suppression</button>
      </p>}
    </> : <>
      <p>Tu peux garder tes favoris sur cet appareil, ou créer un compte pour les retrouver dans les autres navigateurs.</p>
      <p><a href="/legal#confidentialite">Confidentialité</a></p>
      <form method="post" action={endpoint + '/connexion'}>
        <p><label><input type="checkbox" name="consent" value="favoris-v1" required checked={agree} onChange={event => setAgree(event.target.checked)} /> J’accepte que les favoris enregistrés avec ce compte soient stockés par Al-Wasil pour les retrouver sur mes appareils.</label></p>
        <button type="submit" disabled={!agree}>Continuer avec Google</button>
      </form>
    </>}
  </section>;
}
