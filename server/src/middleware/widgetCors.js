const ALLOWED_METHODS = 'GET, POST';
const ALLOWED_HEADERS = 'Content-Type';
const PREFLIGHT_MAX_AGE_SECONDS = 600;
const HTTP_NO_CONTENT = 204;
const NO_STORE = 'no-store';

function isAllowedOrigin(origin, allowedOrigins) {
  return Boolean(origin) && (allowedOrigins ?? []).includes(origin.toLowerCase());
}

export function widgetCors(req, res, next) {
  res.vary('Origin');
  res.set('Cache-Control', NO_STORE);
  const origin = req.get('origin');
  const allowed = isAllowedOrigin(origin, req.tenant.widgetAllowedOrigins);
  if (allowed) res.set('Access-Control-Allow-Origin', origin);

  if (req.method !== 'OPTIONS') return next();

  if (allowed) {
    res.set({
      'Access-Control-Allow-Methods': ALLOWED_METHODS,
      'Access-Control-Allow-Headers': ALLOWED_HEADERS,
      'Access-Control-Max-Age': String(PREFLIGHT_MAX_AGE_SECONDS),
    });
  }
  res.status(HTTP_NO_CONTENT).end();
}
