// يمرر طلبات /api/ لخدمة الاشتراكات، ويضيف لها معلومات الاتصال من Cloudflare. باقي الملفات تمشي عادي
const API = 'https://auutjhswggylzhcefzhj.supabase.co/functions/v1/learn-api';
const SAFE = {
  'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'x-frame-options': 'DENY',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()', 'strict-transport-security': 'max-age=31536000'
};
const json = (status, error) => new Response(JSON.stringify({ error }), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...SAFE } });

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) {
      const r = await env.ASSETS.fetch(req), h = new Headers(r.headers);
      for (const [k, v] of Object.entries(SAFE)) h.set(k, v);
      return new Response(r.body, { status: r.status, headers: h });
    }
    if (req.method !== 'POST') return json(405, 'method');
    // طلب من موقع ثاني ما ينقبل
    if (req.headers.get('origin') !== url.origin || !(req.headers.get('content-type') || '').startsWith('application/json')) return json(403, 'forbidden');
    if (Number(req.headers.get('content-length') || 0) > 4000) return json(413, 'الطلب كبير');
    try {
      const r = await fetch(API, {
        method: 'POST', body: await req.text(), headers: {
          'content-type': 'application/json', 'x-proxy-key': env.PROXY_KEY || '', 'x-route': url.pathname.slice(5),
          'x-ip': req.headers.get('cf-connecting-ip') || '', 'x-country': req.cf?.country || '', 'x-city': encodeURIComponent(req.cf?.city || ''),
          'x-ua': (req.headers.get('user-agent') || '').slice(0, 400).replace(/[^\x20-\x7e]/g, ''), 'x-cookie': req.headers.get('cookie') || ''
        }
      });
      const h = new Headers({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...SAFE }), ck = r.headers.getSetCookie().find((c) => c.startsWith('n5_s='));
      if (ck) h.set('set-cookie', ck);
      return new Response(await r.text(), { status: r.status, headers: h });
    } catch { return json(502, 'الخدمة ما ترد الحين، جرب بعد شوي'); }
  }
};
