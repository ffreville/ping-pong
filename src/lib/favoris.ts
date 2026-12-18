/** Favoris enregistrés dans le navigateur : rien n'est envoyé sur internet. */
export interface Fav {
  id: string;
  kind: 'exercice' | 'service';
  title: string;
  href: string;
}

const KEY = 'pingpong-favoris';

export function listFavs(): Fav[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

function save(list: Fav[]) {
  localStorage.setItem(KEY, JSON.stringify(list));
}

export const isFav = (id: string) => listFavs().some((f) => f.id === id);

export function toggleFav(item: Fav) {
  const list = listFavs();
  save(isFav(item.id) ? list.filter((f) => f.id !== item.id) : [...list, item]);
}

export function removeFav(id: string) {
  save(listFavs().filter((f) => f.id !== id));
}
