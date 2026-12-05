const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const favoritesKey = 'alwasil:favoris:v1';
export const favoritesEvent = 'alwasil-local-favorites';
export const favoritesLimit = 48;
export const isFavoriteId = (id: unknown): id is string => typeof id === 'string' && ID.test(id);

export function readFavoriteIds(value: string | null): string[] {
  try {
    const parsed: unknown = JSON.parse(value ?? '[]');
    return Array.isArray(parsed)
      ? [...new Set(parsed.filter(isFavoriteId).map(id => id.toLowerCase()))].slice(0, favoritesLimit)
      : [];
  } catch { return []; }
}

export function changeFavorite(ids: string[], id: string, save: boolean): string[] {
  if (!isFavoriteId(id)) return ids;
  id = id.toLowerCase();
  if (!save) return ids.filter(item => item !== id);
  return ids.includes(id) || ids.length >= favoritesLimit ? ids : [id, ...ids];
}

export function favoriteSnapshot(): string {
  try { return JSON.stringify(readFavoriteIds(window.localStorage.getItem(favoritesKey))); }
  catch { return '[]'; }
}

export function subscribeFavorites(onChange: () => void) {
  function fromOtherTab(event: StorageEvent) {
    if (event.key === favoritesKey || event.key === null) onChange();
  }
  window.addEventListener('storage', fromOtherTab);
  window.addEventListener(favoritesEvent, onChange);
  return () => {
    window.removeEventListener('storage', fromOtherTab);
    window.removeEventListener(favoritesEvent, onChange);
  };
}

export function writeFavorite(id: string, save: boolean): string | undefined {
  try {
    const current = readFavoriteIds(window.localStorage.getItem(favoritesKey));
    if (save && !current.includes(id.toLowerCase()) && current.length >= favoritesLimit) {
      return 'Tu as atteint la limite de 48 favoris sur cet appareil.';
    }
    const next = changeFavorite(current, id, save);
    window.localStorage.setItem(favoritesKey, JSON.stringify(next));
    window.dispatchEvent(new Event(favoritesEvent));
  } catch { return 'Le navigateur ne permet pas l’enregistrement des favoris sur cet appareil.'; }
}
