/** Construit un lien interne en tenant compte du sous-chemin GitHub Pages (/ping-pong/). */
export function url(path = ''): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const clean = path.replace(/^\//, '');
  const full = `${base}/${clean}`;
  return full.endsWith('/') || full.includes('#') || /\.[a-z0-9]+$/i.test(full) ? full : `${full}/`;
}
