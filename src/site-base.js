export const siteBase = typeof PRERENDER !== 'undefined' && PRERENDER ? '/' : new URL('.', import.meta.url).pathname;

export function assetUrl(name) {
  return siteBase + 'assets/' + name;
}
