export const siteBase = new URL('.', import.meta.url).pathname;

export function assetUrl(name) {
  return siteBase + 'assets/' + name;
}
