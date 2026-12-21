import defaults from './defaults.json' with { type: 'json' };

// Build-time slots are expanded by FastAPI using escaped, validated fields.
export const template = typeof PRERENDER !== 'undefined' && PRERENDER;
const payload = typeof document !== 'undefined' && document.getElementById('site-data');
export const content = payload ? JSON.parse(payload.textContent) : structuredClone(defaults);
if (template) {
  for (const section of ['hero', 'services', 'benefits', 'process', 'faq', 'company', 'office']) {
    for (const key of Object.keys(content[section]))
      content[section][key] = '@@' + section + '.' + key + '@@';
  }
} else {
  for (const key of Object.keys(content.faq))
    content.faq[key] = content.faq[key]
      .replaceAll('{rosstat}', String(content.prices.statistics))
      .replaceAll('{ip_usn}', content.prices.ip_zero_usn.toLocaleString('ru-RU'))
      .replaceAll('{ooo_usn}', content.prices.llc_zero_usn.toLocaleString('ru-RU'));
}
export const theme = template ? '@@theme@@' : content.theme || 'plain';
export const heroImage = template ? '@@image@@' : theme === 'winter' ? 'winter.jpg' : 'hero.jpg';
