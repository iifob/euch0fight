// الحساب والاشتراك: الاتصال بخدمة الاشتراكات، وصفحات الدخول والحساب ولوحة التحكم
const ME = { user: null, cyber: { ok: false, ends: null }, price: '', invite: '', on: false };
async function api(route, body = {}, wait = 25000) {
  let r, d;
  try { r = await fetch('/api/' + route, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(wait) }); d = await r.json(); }
  catch { throw new Error('ما قدرنا نوصل للخدمة. تأكد من الإنترنت وجرب مرة ثانية'); }
  if (!r.ok) throw Object.assign(new Error(d?.error || 'صار خطأ'), { status: r.status });
  return d;
}
const refresh = async () => { try { Object.assign(ME, await api('me', {}, 7000), { on: true }); } catch { ME.on = false; } head(); };
function head() {
  const a = document.getElementById('acc');
  a.href = ME.user ? (ME.user.admin ? '#admin' : '#account') : '#login';
  a.querySelector('span').textContent = ME.user ? (ME.user.admin ? 'لوحتي' : 'حسابي') : 'دخول';
}
const when = (d, time) => d ? new Date(d).toLocaleString('ar-u-nu-latn-ca-gregory', { day: 'numeric', month: 'short', year: 'numeric', ...(time ? { hour: 'numeric', minute: '2-digit' } : {}) }) : '';
const ago = d => { const m = Math.round((Date.now() - new Date(d)) / 60000); return m < 1 ? 'الحين' : m < 60 ? `قبل ${m} د` : m < 1440 ? `قبل ${Math.round(m / 60)} س` : `قبل ${Math.round(m / 1440)} يوم`; };
const land = c => { if (!/^[A-Z]{2}$/.test(c || '') || c === 'XX') return 'غير معروف'; if (c === 'T1') return 'Tor'; try { return new Intl.DisplayNames(['ar'], { type: 'region' }).of(c); } catch { return c; } };
const spot = x => esc([land(x.country), x.city].filter(Boolean).join('، '));
const PRIVACY = 'عشان نحمي الموقع والحسابات، نسجل وقت الزيارة والدولة والمدينة التقريبية ونوع الجهاز وعنوان الـ IP، ونحذفها بعد 30 يوم. ما ناخذ موقعك الدقيق.';

// نموذج: يوقف الزر وقت الإرسال ويعرض الخطأ تحته
function form(el, send) {
  const msg = el.querySelector('.fmsg'), b = el.querySelector('button.main');
  el.addEventListener('submit', async e => {
    e.preventDefault(); if (b.disabled) return;
    msg.textContent = ''; msg.classList.remove('good'); b.disabled = true;
    try { await send(Object.fromEntries(new FormData(el))); } catch (x) { msg.textContent = x.message; }
    b.disabled = false;
  });
}
const good = (el, t) => { const m = el.querySelector('.fmsg'); m.classList.add('good'); m.textContent = t; };
const field = (id, label, attrs = '', hint = '') => `<label class="fld" for="${id}">${label}<input id="${id}" name="${id.split('-')[1]}" ${attrs}>${hint ? `<small>${hint}</small>` : ''}</label>`;

const ACCOUNT = {
  login(app, done) {
    app.innerHTML = `<div class="wrap narrow"><form class="box" novalidate><h1>دخول المشتركين</h1><p>الحساب يوصلك بعد ما تشترك في الدورة.</p>${field('l-email', 'الإيميل', 'type="email" autocomplete="username" dir="ltr" required')}${field('l-pass', 'كلمة السر', 'type="password" autocomplete="current-password" dir="ltr" required')}<button class="main big">دخول</button><p class="fmsg" role="alert"></p></form>${ACCOUNT.buy()}<p class="priv">${PRIVACY}</p></div>`;
    form(app.querySelector('form'), async d => { const r = await api('login', d); await refresh(); await done(r.admin ? 'admin' : 'cyber'); });
  },
  buy() {
    return `<section class="box buy"><h2>ما عندك اشتراك؟</h2>${ME.price ? `<p class="price">${esc(ME.price)}</p>` : ''}<ol><li>ادخل سيرفر Vela وافتح تذكرة</li><li>حدد إنك تبي دورة الأمن السيبراني، وادفع</li><li>يوصلك إيميل الدخول وكلمة السر في التذكرة</li></ol>${/^https:\/\/discord\./.test(ME.invite) ? `<a class="btn main" href="${esc(ME.invite)}" target="_blank" rel="noopener">افتح سيرفر Vela</a>` : ''}</section>`;
  },
  setup(app, token, done) {
    app.innerHTML = `<div class="wrap narrow"><form class="box" novalidate><h1>اختر كلمة سرك</h1><p>الرابط يشتغل مرة وحدة بس. اختر كلمة ما تستخدمها في أي مكان ثاني.</p><input hidden autocomplete="username">${field('s-pass', 'كلمة السر الجديدة', 'type="password" autocomplete="new-password" dir="ltr" minlength="10" required', '10 خانات أو أكثر')}${field('s-again', 'اكتبها مرة ثانية', 'type="password" autocomplete="new-password" dir="ltr" required')}<button class="main big">احفظ وادخل</button><p class="fmsg" role="alert"></p></form></div>`;
    form(app.querySelector('form'), async d => {
      if (d.pass !== d.again) throw new Error('الكلمتين مو نفس بعض');
      const r = await api('setup', { token, pass: d.pass }); await refresh(); await done(r.admin ? 'admin' : 'cyber');
    });
  },
  account(app, done) {
    const c = ME.cyber;
    app.innerHTML = `<div class="wrap narrow"><h1>هلا ${esc(ME.user.name)}</h1><section class="box"><h2>اشتراكك</h2><p><strong>دورة الأمن السيبراني:</strong> ${c.ok ? (c.ends ? `شغال لين ${when(c.ends)}` : 'شغال دايم') : c.ends ? `انتهى ${when(c.ends)}` : 'ما عندك اشتراك'}</p><div class="acts">${c.ok ? '<a class="btn main" href="#cyber">ادخل الدورة</a>' : ''}<button type="button" id="out">تسجيل خروج</button></div></section>${c.ok ? '' : ACCOUNT.buy()}${ACCOUNT.passForm()}<p class="priv">${PRIVACY} حسابك لك لحالك ويشتغل على جهازين بالكثير.</p></div>`;
    ACCOUNT.bindPass(app); document.getElementById('out').onclick = async () => { await api('logout').catch(() => {}); await refresh(); done(''); };
  },
  passForm: () => `<form class="box" id="pw" novalidate><h2>غيّر كلمة السر</h2>${field('p-old', 'الحالية', 'type="password" autocomplete="current-password" dir="ltr" required')}${field('p-pass', 'الجديدة', 'type="password" autocomplete="new-password" dir="ltr" required', '10 خانات أو أكثر')}<button class="main">غيّرها</button><p class="fmsg" role="alert"></p></form>`,
  bindPass(app) { const f = app.querySelector('#pw'); form(f, async d => { await api('password', d); f.reset(); good(f, 'تغيرت، وطلعنا باقي الأجهزة.'); }); },

  /* ---------- لوحة التحكم ---------- */
  async admin(app, done) {
    app.innerHTML = '<div class="wrap"><h1>لوحة التحكم</h1><p>نجيب البيانات...</p></div>';
    let D; try { D = await api('admin/data'); } catch (e) { app.innerHTML = `<div class="wrap"><h1>لوحة التحكم</h1><p>${esc(e.message)}</p><a class="btn main" href="#login">دخول</a></div>`; return; }
    if (location.hash !== '#admin') return;
    const DAY = 864e5, now = Date.now();
    const state = u => { const s = D.subs.filter(x => x.user_id === u.id), life = s.some(x => !x.ends_at), end = life ? Infinity : Math.max(0, ...s.map(x => +new Date(x.ends_at))); return { life, end, ok: u.active && end > now, soon: end > now && end < now + 7 * DAY, paid: s.reduce((t, x) => t + +x.amount, 0) }; };
    const users = D.users.filter(u => u.role !== 'admin').map(u => ({ ...u, s: state(u), dev: D.sessions.filter(x => x.user_id === u.id) }));
    const month = new Date(); month.setDate(1); month.setHours(0, 0, 0, 0);
    const income = D.subs.filter(x => new Date(x.created_at) >= month).reduce((t, x) => t + +x.amount, 0);
    const terms = [[30, 'شهر'], [90, '3 شهور'], [365, 'سنة'], ['life', 'دايم']];
    const opts = terms.map(([v, t]) => `<option value="${v}">${t}</option>`).join('');
    app.innerHTML = `<div class="wrap adm"><div class="admh"><h1>لوحة التحكم</h1><button type="button" id="out">خروج</button></div>
<div class="cards">${[['مشترك شغال', users.filter(u => u.s.ok).length], ['ينتهون خلال أسبوع', users.filter(u => u.s.ok && u.s.soon).length], ['زيارة آخر 24 ساعة', D.today], ['ريال هذا الشهر', income.toLocaleString('en')]].map(c => `<div><b>${c[1]}</b><span>${c[0]}</span></div>`).join('')}</div>
<div class="tabs" role="tablist">${[['subs', 'المشتركين'], ['seen', 'الزوار'], ['log', 'السجل'], ['set', 'الإعدادات']].map(t => `<button type="button" role="tab" data-t="${t[0]}">${t[1]}</button>`).join('')}</div>
<section data-p="subs"><details class="box add" ${users.length ? '' : 'open'}><summary>أضف مشترك</summary><form novalidate>${field('a-name', 'الاسم', 'maxlength="60" required')}${field('a-email', 'إيميل الدخول', 'type="email" dir="ltr" required', 'إيميله الحقيقي، أو أي إيميل تعطيه له')}<label class="fld" for="a-days">المدة<select id="a-days" name="days">${opts}</select></label>${field('a-amount', 'كم دفع؟ (ريال)', 'type="number" inputmode="decimal" min="0" step="any" dir="ltr" value="0"')}${field('a-note', 'ملاحظة', 'maxlength="200" placeholder="يوزره في الديسكورد مثلاً"')}<button class="main">أضف وسوّ كلمة سر</button><p class="fmsg" role="alert"></p></form></details><div id="key" role="status"></div>
<label class="fld" for="find">دوّر مشترك<input id="find" type="search" placeholder="اسم أو إيميل أو ملاحظة"></label><div id="users"></div></section>
<section data-p="seen" hidden><p class="note">المدينة تقريبية لأنها من عنوان الـ IP، وممكن تغلط إذا الشخص على VPN أو شبكة جوال. تنحذف بعد 30 يوم.</p><h2>الأشخاص، آخر 7 أيام</h2><div id="people"></div><h2 class="gap">كل الزيارات</h2><div class="pills"><button type="button" data-f="" aria-pressed="true">الكل</button><button type="button" data-f="m" aria-pressed="false">المشتركين بس</button></div><div id="visits"></div></section>
<section data-p="log" hidden><p>عمليات الدخول وكل شي سويته من اللوحة.</p><div class="rows">${D.log.map(x => `<div class="rw"><b>${esc(x.what)}</b><span>${esc(x.who)}</span><small dir="auto">${when(x.at, 1)}، ${esc(x.ip)}</small></div>`).join('') || '<p>ما فيه شي للحين.</p>'}</div></section>
<section data-p="set" hidden><form class="box" id="cfg" novalidate><h2>معلومات الاشتراك</h2>${field('c-price', 'السعر اللي يطلع للزوار', 'maxlength="80" placeholder="مثال: 50 ريال بالشهر"')}${field('c-invite', 'رابط سيرفر الديسكورد', 'dir="ltr" placeholder="https://discord.gg/..."')}<button class="main">احفظ</button><p class="fmsg" role="alert"></p></form>${ACCOUNT.passForm()}</section></div>`;
    const $ = s => app.querySelector(s), reload = async t => { await ACCOUNT.admin(app, done); tab(t); }, tab = t => { app.querySelectorAll('[data-p]').forEach(x => { x.hidden = x.dataset.p !== t; }); app.querySelectorAll('.tabs button').forEach(x => x.setAttribute('aria-selected', x.dataset.t === t)); if (t === 'seen' && !$('#visits').dataset.on) visits(0); };
    const key = r => {
      const text = `أهلاً، هذا حسابك في دورة الأمن السيبراني:\n\nالرابط: ${location.origin}/#login\nالإيميل: ${r.email}\nكلمة السر: ${r.pass}\n\nغيّر كلمة السر بعد أول دخول، والحساب لك لحالك.`;
      $('#key').innerHTML = `<section class="box key"><h2>انسخ الرسالة وأرسلها له</h2><p>كلمة السر تطلع لك مرة وحدة بس، لأننا ما نحفظها كنص.</p><pre></pre><div class="acts"><button type="button" class="main">انسخ</button><button type="button">خلصت</button></div></section>`;
      $('#key pre').textContent = text;
      const [c, x] = app.querySelectorAll('#key button');
      c.onclick = async () => { try { await navigator.clipboard.writeText(text); c.textContent = 'انتسخ'; } catch { c.textContent = 'ظلل النص وانسخه'; } };
      x.onclick = () => $('#key').replaceChildren(); $('#key').scrollIntoView({ block: 'center' });
    };
    const list = () => {
      const q = $('#find').value.trim().toLowerCase(), l = users.filter(u => !q || [u.name, u.email, u.note].some(x => x.toLowerCase().includes(q)));
      $('#users').innerHTML = l.map(u => `<details class="usr" data-id="${u.id}"><summary><i class="st ${!u.active ? 'off' : u.s.ok ? (u.s.soon ? 'soon' : 'ok') : 'off'}">${!u.active ? 'موقوف' : u.s.ok ? (u.s.soon ? 'قرب ينتهي' : 'شغال') : 'منتهي'}</i><span><b>${esc(u.name)}</b><small>${u.s.life ? 'دايم' : u.s.end ? (u.s.ok ? 'لين ' : 'انتهى ') + when(u.s.end) : 'بدون اشتراك'}</small></span></summary><dl><dt>الإيميل</dt><dd dir="ltr">${esc(u.email)}</dd>${u.note ? `<dt>ملاحظة</dt><dd>${esc(u.note)}</dd>` : ''}<dt>دفع</dt><dd>${u.s.paid.toLocaleString('en')} ريال</dd><dt>آخر دخول</dt><dd>${u.last_login ? when(u.last_login, 1) : 'ما دخل للحين'}</dd><dt>أجهزته</dt><dd>${u.dev.map(d => `${esc(d.device)}<small>${spot(d)}، <bdi>${esc(d.ip)}</bdi>، ${ago(d.last_seen)}</small>`).join('') || 'ما فيه'}</dd></dl><div class="ext"><select aria-label="مدة التمديد">${opts}</select><input type="number" min="0" step="any" inputmode="decimal" placeholder="كم دفع" aria-label="كم دفع"><button type="button" data-a="extend">مدّد</button></div><div class="acts"><button type="button" data-a="reset">كلمة سر جديدة</button><button type="button" data-a="kick">طلّع أجهزته</button><button type="button" data-a="active">${u.active ? 'أوقف الحساب' : 'فعّل الحساب'}</button><button type="button" data-a="end">أنهِ اشتراكه</button><button type="button" data-a="delete" class="red">احذف الحساب</button></div><p class="fmsg" role="alert"></p></details>`).join('') || `<p>${users.length ? 'ما لقينا أحد بهالاسم.' : 'ما عندك مشتركين للحين. أضف أول واحد من فوق.'}</p>`;
    };
    $('#users').onclick = async e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      const box = b.closest('.usr'), id = +box.dataset.id, a = b.dataset.a, u = users.find(x => x.id === id), msg = box.querySelector('.fmsg');
      if (/^(reset|kick|end|delete)$/.test(a) || (a === 'active' && u.active)) { if (!b.dataset.sure) { const t = b.textContent; b.dataset.sure = 1; b.textContent = 'متأكد؟ اضغط ثاني'; setTimeout(() => { delete b.dataset.sure; if (b.isConnected) b.textContent = t; }, 4000); return; } }
      b.disabled = true; msg.textContent = '';
      try {
        const [d, m] = box.querySelectorAll('.ext select,.ext input');
        const r = await api('admin/' + a, { id, ...(a === 'extend' ? { days: d.value, amount: m.value } : {}), ...(a === 'active' ? { on: !u.active } : {}) });
        await reload('subs'); if (a === 'reset') app.dispatchEvent(new CustomEvent('key', { detail: r }));
      } catch (x) { b.disabled = false; msg.textContent = x.message; }
    };
    app.onkey && app.removeEventListener('key', app.onkey); app.onkey = e => key(e.detail); app.addEventListener('key', app.onkey);
    form($('.add form'), async d => { const r = await api('admin/add', d); await reload('subs'); app.dispatchEvent(new CustomEvent('key', { detail: r })); });
    const row = (x, extra = '') => `<div class="rw"><b>${spot(x)}</b><span>${esc(x.device)}</span><small>${extra}<bdi>${esc(x.ip)}</bdi></small></div>`;
    $('#people').innerHTML = `<div class="rows">${D.people.map(x => row(x, `${x.who ? `<mark>${esc(x.who)}</mark> ` : ''}${x.visits} زيارة، آخرها ${ago(x.last_at)}، `)).join('') || '<p>ما فيه زيارات للحين.</p>'}</div>`;
    let only = false;
    const visits = async page => {
      const v = $('#visits'); v.dataset.on = 1;
      try { const r = await api('admin/visits', { page, members: only }); if (!page) v.innerHTML = '<div class="rows"></div>'; v.querySelector('.more')?.remove(); v.querySelector('.rows').insertAdjacentHTML('beforeend', r.rows.map(x => row(x, `${x.user ? `<mark>${esc(x.user.name)}</mark> ` : ''}${when(x.at, 1)}، ${esc(x.path || 'الرئيسية')}، `)).join('') || (page ? '' : '<p>ما فيه شي.</p>')); if (r.more) { v.insertAdjacentHTML('beforeend', '<button type="button" class="more">عرض أكثر</button>'); v.querySelector('.more').onclick = () => visits(page + 1); } } catch (x) { v.textContent = x.message; }
    };
    $('[data-p=seen] .pills').onclick = e => { if (e.target.dataset.f === undefined) return; only = !!e.target.dataset.f; app.querySelectorAll('[data-p=seen] .pills button').forEach(b => b.setAttribute('aria-pressed', b === e.target)); visits(0); };
    const cfg = $('#cfg'); cfg.price.value = D.settings.price || ''; cfg.invite.value = D.settings.invite || '';
    form(cfg, async d => { await api('admin/settings', d); await refresh(); good(cfg, 'انحفظ.'); });
    ACCOUNT.bindPass(app); $('.tabs').onclick = e => { if (e.target.dataset.t) tab(e.target.dataset.t); }; $('#find').oninput = list;
    $('#out').onclick = async () => { await api('logout').catch(() => {}); await refresh(); done(''); };
    list(); tab('subs');
  }
};
