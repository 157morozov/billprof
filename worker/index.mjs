import { DOCUMENT_PATHS } from '../src/document-paths.js';
import { calculateQuote } from '../src/pricing.js';

const CONSENT_VERSION = '2026-11-26-preview';

const json = (status, data, extra = {}) => new Response(JSON.stringify(data), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra },
});

function validateQuote(quote) {
  if (quote === null || quote === undefined) return null;
  if (typeof quote !== 'object') throw new Error('Invalid quote');
  if (Object.hasOwn(quote, 'turnover')) {
    const calculated = calculateQuote(quote);
    if (!calculated) throw new Error('Invalid quote');
    return calculated;
  }

  const { entity, regime, operations, employees, estimate, minimum, demo } = quote;
  if (!['ip', 'llc'].includes(entity)
    || !['usnIncome', 'usnNet', 'general', 'patent', 'unknown'].includes(regime)
    || (entity === 'llc' && regime === 'patent')
    || !['small', 'medium', 'large', 'custom'].includes(operations)
    || !['0', '1', '2', '3'].includes(employees)
    || !Number.isSafeInteger(estimate) || estimate < 0 || estimate > 10000000
    || typeof minimum !== 'boolean'
    || typeof demo !== 'boolean') throw new Error('Invalid quote');
  return { entity, regime, operations, employees, estimate, minimum, demo };
}

function validateLead(body) {
  if (!body || typeof body !== 'object') throw new Error('Invalid body');
  const { id, consent, consentVersion } = body;
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const contact = typeof body.contact === 'string' ? body.contact.trim() : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  const digits = contact.replace(/\D/g, '');
  const validContact = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)
    || (/^[+\d().\s-]+$/.test(contact) && digits.length >= 10 && digits.length <= 15);
  if (typeof id !== 'string' || !/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(id)
    || consent !== 'on' || consentVersion !== CONSENT_VERSION || name.length < 2 || name.length > 100 || contact.length > 160
    || !validContact || message.length > 1200) throw new Error('Invalid lead');
  return { id, name, contact, message, consentVersion, quote: validateQuote(body.quote) };
}

async function acceptLead(request, env) {
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) return json(403, { error: 'origin' });
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) return json(415, { error: 'type' });
  if (!env.DB) return json(503, { error: 'unavailable' });

  let lead;
  try {
    const body = await request.text();
    if (body.length > 8192) return json(413, { error: 'size' });
    lead = validateLead(JSON.parse(body));
  } catch {
    return json(400, { error: 'validation' });
  }

  try {
    await env.DB.prepare(
      'INSERT INTO leads (id, created_at, name, contact, message, quote, consent_version) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING'
    ).bind(lead.id, new Date().toISOString(), lead.name, lead.contact, lead.message, lead.quote ? JSON.stringify(lead.quote) : null, lead.consentVersion).run();
    return json(201, { ok: true });
  } catch {
    return json(503, { error: 'unavailable' });
  }
}

function authorized(request, token) {
  const expected = 'Basic ' + btoa('billprof:' + token);
  const actual = request.headers.get('Authorization') || '';
  if (actual.length !== expected.length) return false;
  let difference = 0;
  for (let i = 0; i < expected.length; i++) difference |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
  return difference === 0;
}

async function readInbox(request, env) {
  if (!env.DB || !/^[\x21-\x7e]{24,}$/.test(env.LEADS_ACCESS_TOKEN || '')) return json(404, { error: 'not_found' });
  if (!authorized(request, env.LEADS_ACCESS_TOKEN)) {
    return json(401, { error: 'unauthorized' }, { 'WWW-Authenticate': 'Basic realm="Billprof", charset="UTF-8"' });
  }

  const url = new URL(request.url);
  const page = Number(url.searchParams.get('page') || 1);
  if (!Number.isSafeInteger(page) || page < 1 || page > 10000) return json(400, { error: 'page' });
  try {
    const { results } = await env.DB.prepare(
      'SELECT * FROM leads ORDER BY created_at DESC, id DESC LIMIT 101 OFFSET ?'
    ).bind((page - 1) * 100).all();
    const leads = results.slice(0, 100).map(lead => ({ ...lead, quote: lead.quote ? JSON.parse(lead.quote) : null }));
    return json(200, { leads, nextPage: results.length > 100 ? page + 1 : null });
  } catch {
    return json(503, { error: 'unavailable' });
  }
}

export default {
  async fetch(request, env = {}) {
    const pathname = new URL(request.url).pathname;
    if (pathname === '/api/leads') {
      if (request.method === 'POST') return acceptLead(request, env);
      if (request.method === 'GET') return readInbox(request, env);
      return json(405, { error: 'method' }, { Allow: 'GET, POST' });
    }

    if (!['GET', 'HEAD'].includes(request.method)) return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
    const documentPaths = Object.values(DOCUMENT_PATHS);
    const legacyPath = documentPaths.find(path => pathname === path + '.html');
    if (legacyPath) {
      const url = new URL(request.url);
      url.pathname = legacyPath;
      return Response.redirect(url, 308);
    }
    const isDocument = documentPaths.includes(pathname.replace(/\/$/, ''));
    const asset = ASSETS[pathname === '/' || isDocument ? '/index.html' : pathname];
    if (!asset || !Array.isArray(asset)) return new Response('Страница не найдена', { status: 404 });
    const [type, base64] = asset;
    return new Response(request.method === 'HEAD' ? null : Uint8Array.from(atob(base64), (character) => character.charCodeAt(0)), {
      headers: {
        'Content-Type': type,
        'Cache-Control': pathname.startsWith('/assets/') ? 'public, max-age=86400' : 'no-cache',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        ...(isDocument && { 'X-Robots-Tag': 'noindex, nofollow' }),
        'Content-Security-Policy': "default-src 'self'; base-uri 'none'; form-action 'self'; object-src 'none'; frame-ancestors 'none'; frame-src https://yandex.ru https://api-maps.yandex.ru https://yandex.com",
      },
    });
  },
};
