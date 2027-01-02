// الصفحات والدروس والاختبارات وحفظ التقدم
{
const SECTIONS = [
  { id: 'basics', name: 'أساسيات البرمجة', about: 'كيف يفكر المبرمج: متغيرات، شروط، تكرار، دوال', parts: [['الفكرة', 2], ['البيانات', 2], ['المنطق', 3], ['الخطوة الجاية', 2]] },
  { id: 'algorithms', name: 'الخوارزميات', about: 'البحث والترتيب وسرعة الكود، برسوم متحركة', parts: [['كيف تفكر', 3], ['البحث والترتيب', 3], ['حلول أذكى', 3]] },
  { id: 'setup', name: 'تجهيز الجهاز', about: 'تحميل VS Code وبايثون وJava ومترجم C وGit', parts: [['البداية', 2], ['اللغات', 3], ['أدوات كل يوم', 2]] },
  { id: 'python', name: 'بايثون', about: 'من أول سطر إلى الكائنات والمزخرفات ومشروع كامل', parts: [['أول الطريق', 5], ['القرار والتكرار', 3], ['تخزين البيانات', 3], ['الدوال', 3], ['البرامج الحقيقية', 3], ['الكائنات', 2], ['المستوى المتقدم', 4], ['التحدي الأخير', 1]] },
  { id: 'javascript', name: 'JavaScript', about: 'لغة المواقع والبوتات، ومعها صفحة حية ولعبة وبوت ديسكورد', parts: [['البداية', 4], ['القرار والتكرار', 2], ['الدوال والبيانات', 6], ['الصفحة الحية', 4], ['الانتظار والإنترنت', 2], ['المستوى المتقدم', 4], ['المشاريع', 2]] },
  { id: 'cyber', name: 'الأمن السيبراني', paid: true, about: 'شبكات، هجوم ودفاع، واختبار اختراق أخلاقي. للمشتركين', parts: [['الانطلاقة', 3], ['الشبكات', 5], ['الأنظمة', 3], ['التشفير', 3], ['كيف يهاجمون', 4], ['ثغرات المواقع', 4], ['الاختبار الأخلاقي', 3], ['الدفاع', 3], ['التعمق', 3]] }
];
const SOON = ['HTML و CSS', 'C', 'C++', 'Java', 'SQL'];
const RANKS = [[0, 'مبتدئ'], [3, 'متعلم'], [12, 'كاتب أكواد'], [28, 'مبرمج'], [73, 'محترف']];
const SIGN = { 'HTML و CSS': '&lt;/&gt;', C: 'C', 'C++': 'C++', Java: 'J', SQL: 'SQL' };
const app = document.getElementById('app');
const PASS = 70;

/* ---------- قراءة ملفات الدروس ---------- */
const inline = s => esc(s)
  .replace(/`([^`]+)`/g, (_, c) => `<code>${c}</code>`)
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/\[([^\]]+)\]\((https:[^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener" dir="ltr">$1</a>');

function parse(sec, text) {
  const list = [];
  let L, q, list_, ex = false, html = null;
  const rows = text.split('\n');
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    let m;
    if (r.startsWith('```')) {
      const head = r.slice(3).trim(), body = [];
      while (rows[++i] !== '```') body.push(rows[i]);
      const code = body.join('\n'), kind = head.split(' ')[0];
      if (kind === 'html') { ex ? L.ex.html = code : html = code; list_ = null; continue; }
      if (['start', 'check', 'sol', 'in'].includes(kind)) L.ex[kind] = code;
      else L.blocks.push({ t: kind === 'py' || kind === 'js' ? 'code' : 'plain', lang: kind, html, code, inputs: head.match(/in=(.*)/)?.[1].split(',') });
      html = null;
      list_ = null; continue;
    }
    if ((m = r.match(/^## (\S+) \| (.+) \| (\d+)$/))) {
      L = { id: sec + '-' + m[1], sec, title: m[2], min: m[3], blocks: [], qs: [], ex: null };
      html = null; list.push(L); q = list_ = null; ex = false; continue;
    }
    if (!L) continue;
    if (!r.trim()) { q = null; list_ = null; continue; }
    if (r.startsWith('=== ')) { L.ex = { text: [], hints: [] }; ex = true; continue; }
    if (r.startsWith('? ')) { L.qs.push(q = { q: r.slice(2), no: [] }); continue; }
    if (q) { const v = r.slice(2); r[0] === '+' ? q.yes = v : r[0] === '-' ? q.no.push(v) : q.why = v; continue; }
    if (r.startsWith('~ ')) { L.ex.hints.push(r.slice(2)); continue; }
    if (ex) { L.ex.text.push(r); continue; }
    if (r[0] === '@') { const [n, a] = r.slice(1).split(' '); L.blocks.push({ t: 'viz', n, a: a?.split(',') }); continue; }
    if (r.startsWith('### ')) { L.blocks.push({ t: 'h', v: r.slice(4) }); list_ = null; continue; }
    if (r.startsWith('> ')) { L.blocks.push({ t: 'note', v: r.slice(2) }); continue; }
    if (r.startsWith('! ')) { L.blocks.push({ t: 'warn', v: r.slice(2) }); continue; }
    if ((m = r.match(/^(-|\d+\.) (.*)/))) {
      const t = m[1] === '-' ? 'ul' : 'ol';
      if (!list_ || list_.t !== t) L.blocks.push(list_ = { t, v: [] });
      list_.v.push(m[2]); continue;
    }
    L.blocks.push({ t: 'p', v: r }); list_ = null;
  }
  return list;
}

/* ---------- التقدم ---------- */
let P = store.get('progress', { done: {}, ex: {}, exam: {} });
let cloud = null, chain = Promise.resolve();
const join = (a, b) => {
  const out = {};
  for (const k of ['done', 'ex', 'exam']) { out[k] = { ...a?.[k] }; for (const [i, v] of Object.entries(b?.[k] || {})) out[k][i] = Math.max(+v || 0, out[k][i] || 0); }
  return out;
};
const push = () => { if (cloud) chain = chain.then(() => cloud.set(JSON.parse(JSON.stringify(P)))).catch(() => {}); };
const earn = (k, id, v) => { if ((P[k][id] || 0) >= v) return; P[k][id] = v; store.set('progress', P); push(); if (k !== 'ex') mark(id); };
(async () => {
  try {
    const [db, user] = await Promise.all([window.claude?.use('db'), window.claude?.use('user')]);
    const id = db && user && await user.id();
    if (!id) return;
    const ref = db.doc(`data/users/${id}/progress`), snap = await ref.get();
    const theirs = snap.exists ? snap.data() : null, mine = JSON.stringify(P);
    P = join(P, theirs);
    cloud = ref;
    if (JSON.stringify(P) !== mine) { store.set('progress', P); if (ready && /^#?(\w+)?$/.test(location.hash)) route(); }
    if (JSON.stringify(join(theirs, {})) !== JSON.stringify(join(P, {}))) push();
  } catch { /* نكمل بالحفظ داخل المتصفح */ }
})();

/* ---------- عناصر ---------- */
let ready = false;
const locked = s => s.paid && !s.open;
const free = () => SECTIONS.filter(s => !locked(s));
const all = () => free().flatMap(s => s.lessons);
const count = s => s.lessons.filter(l => P.done[l.id]).length;
const node = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const tick = on => `<span class="dot ${on ? 'on' : ''}">${on ? '✓' : ''}</span>`;
const listHtml = (s, now) => `<ol class="list">${s.lessons.map(l => `<li><a href="#${l.id}" ${l.id === now ? 'aria-current="page"' : ''}>${tick(P.done[l.id])}<span>${inline(l.title)}</span><small>${l.min} دقايق</small></a></li>`).join('')}<li><a href="#${s.id}-exam" ${now === s.id + '-exam' ? 'aria-current="page"' : ''}>${tick(P.exam[s.id] >= PASS)}<span><strong>الاختبار الشامل</strong></span><small>${P.exam[s.id] ? P.exam[s.id] + '%' : '15 سؤال'}</small></a></li></ol>`;

function plain(code, lang) {
  const el = node('<div class="ed plain"><pre></pre><button type="button">انسخ</button></div>');
  el.querySelector('pre').textContent = tidy(code, lang);
  el.querySelector('button').onclick = async e => {
    try { await navigator.clipboard.writeText(code); e.target.textContent = 'انتسخ'; } catch { e.target.textContent = 'ظلل النص وانسخه'; }
    setTimeout(() => { e.target.textContent = 'انسخ'; }, 1500);
  };
  return el;
}

// live: يصحح كل سؤال فوراً (اختبار الدرس). غير كذا يصحح بالنهاية (الاختبار الشامل)
function quiz(qs, live, finish) {
  const box = node('<div></div>'), state = [];
  const tail = node('<div role="status"></div>');
  const reveal = (f, s) => {
    f.querySelectorAll('.opt').forEach((b, k) => {
      const yes = s.opts[k] === s.q.yes;
      b.disabled = true;
      if (yes) b.classList.add('yes'); else if (k === s.pick) b.classList.add('no');
      if (yes || k === s.pick) b.insertAdjacentHTML('beforeend', `<em>${yes ? 'صح' : 'غلط'}</em>`);
    });
    f.append(node(`<div class="note">${inline(s.q.why)}</div>`));
  };
  const end = () => {
    const right = state.filter(s => s.opts[s.pick] === s.q.yes).length;
    finish(right, state.length, tail);
    tail.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  qs.forEach((q, n) => {
    const s = { q, opts: mix([q.yes, ...q.no]), pick: -1 };
    state.push(s);
    const f = node(`<fieldset><legend>${n + 1}. ${inline(q.q)}</legend>${s.opts.map((o, k) => `<button type="button" class="opt" data-k="${k}" aria-pressed="false"><span>${inline(o)}</span></button>`).join('')}</fieldset>`);
    f.addEventListener('click', e => {
      const b = e.target.closest('.opt');
      if (!b || b.disabled) return;
      s.pick = +b.dataset.k;
      f.querySelectorAll('.opt').forEach(x => x.setAttribute('aria-pressed', x === b));
      if (live) { reveal(f, s); if (state.every(x => x.pick >= 0)) end(); }
    });
    s.f = f; box.append(f);
  });
  if (!live) {
    const b = node('<button type="button" class="main">صحح الاختبار</button>');
    b.onclick = () => {
      const miss = state.find(s => s.pick < 0);
      if (miss) { tail.innerHTML = '<p>باقي أسئلة ما جاوبتها.</p>'; miss.f.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
      b.remove(); state.forEach(s => reveal(s.f, s)); end();
    };
    box.append(b);
  }
  box.append(tail);
  return box;
}

/* ---------- الصفحات ---------- */
const rank = () => { const n = all().filter(l => P.done[l.id]).length, i = RANKS.findLastIndex(x => n >= x[0]); return { n, name: RANKS[i][1], next: RANKS[i + 1] }; };

function home() {
  const total = all().length, k = rank(), next = nextUp();
  app.innerHTML = `<section class="hero"><div class="say1"><h1>تعلّم البرمجة وأنت تلعب بالكود</h1><p>حرّك الأرقام وشف الرسمة تتغير. كذا البرمجة: تغيّر، تجرب، وتفهم.</p><div class="acts">${next ? `<a class="btn main big" href="#${next.id}">${k.n ? 'كمّل: ' + inline(next.title) : 'ابدأ أول درس'}</a>` : '<a class="btn main big" href="#play">خلصت كل الدروس! جرّب المحرر</a>'}</div></div><div class="stage"><img src="img/braces.webp" width="720" height="720" alt=""><div id="turtle"></div></div></section>
<section class="rank"><div class="in"><div class="who"><small>مستواك</small><b>${k.name}</b><span>${k.n} من ${total} درس${k.next ? `، باقي ${k.next[0] - k.n} وتصير ${k.next[1]}` : ''}</span></div><div class="map">${free().map(s => `<div class="t-${s.id}" aria-hidden="true">${s.lessons.map(l => `<i class="${P.done[l.id] ? 'on' : ''}"></i>`).join('')}</div>`).join('')}</div></div></section>
<section class="wrap"><a class="planc" href="#plan"><img src="img/plan.webp" width="720" height="720" alt="" loading="lazy"><span><b>${PLAN ? 'خطتك: ' + todayText() : 'سوّ خطتك في 10 ثواني'}</b><small>${PLAN ? 'افتح الخطة وشف دروس اليوم' : 'قل لنا وقتك وهدفك، ونقسم لك الدروس على أيامك'}</small></span></a><h2>اختر قسمك</h2><div class="gates">${SECTIONS.map(s => `<a class="gt t-${s.id} ${s.paid ? 'paid' : ''}" href="#${s.id}">${SCENE.pic(s.id)}<b>${s.name}</b><span>${s.about}</span><small>${locked(s) ? `${s.lessons.length} درس للمشتركين` : `${count(s)} من ${s.lessons.length} درس`}</small></a>`).join('')}</div></section>
<section class="wrap try"><div><h2>شف الكود وهو يفكر</h2><p>اضغط التالي، وراقب القيم تتغير سطر بسطر. نفس المحرر موجود داخل كل درس.</p></div><div id="demo"></div></section>
<section class="wrap"><h2>اللغات الجاية</h2><ul class="soon">${SOON.map(x => `<li><kbd dir="ltr">${SIGN[x]}</kbd><span dir="auto">${x}</span></li>`).join('')}</ul></section>
<section class="owner"><div class="wrap"><div><p>راعي الموقع</p><h2 dir="ltr">Sir N5Bh</h2><p>حيّاك الله، ابدأ من أول درس وخذ راحتك.</p></div><img src="img/owner.webp" width="1200" height="600" alt="أربع مفاتيح كيبورد معدنية مكتوب عليها N5Bh" loading="lazy"></div></section>`;
  document.getElementById('turtle').append(SCENE.turtle());
  document.getElementById('demo').append(editor({ id: 'demo', code: DEMO.code, steps: DEMO.res.steps, full: DEMO.res.out, first: 5 }));
}

function section(s) {
  const now = s.lessons.find(l => !P.done[l.id]);
  let at = 0;
  const parts = s.parts.map(([name, n], c) => {
    const ls = s.lessons.slice(at, at + n), from = at; at += n;
    const d = ls.filter(l => P.done[l.id]).length;
    return `<section class="part"><h2>${name}<small>${d === n ? 'مكتمل' : `${d} من ${n}`}</small></h2><ol>${ls.map((l, i) => `<li><a href="#${l.id}" class="${l === now ? 'now' : ''}"><i class="nd ${P.done[l.id] ? 'on' : l === now ? 'cur' : ''}">${P.done[l.id] ? '✓' : from + i + 1}</i><span><b>${inline(l.title)}</b><small>${l === now ? 'درسك الحين، ' : ''}${l.min} دقايق${l.ex ? ' وتمرين' : ''}</small></span></a></li>`).join('')}</ol></section>`;
  }).join('');
  app.innerHTML = `<section class="shead t-${s.id}"><div class="in">${SCENE.pic(s.id)}<div><a class="crumb" href="#">كل الأقسام</a><h1>${s.name}</h1><p>${s.about}</p><div class="bar"><i style="width:${count(s) / s.lessons.length * 100}%"></i></div><p class="cnt">${count(s)} من ${s.lessons.length} درس</p>${now ? `<a class="btn main big" href="#${now.id}">${count(s) ? 'كمّل من مكانك' : 'ابدأ القسم'}</a>` : ''}</div></div></section>
<div class="wrap"><div class="parts">${parts}</div><a class="final" href="#${s.id}-exam"><i class="nd ${P.exam[s.id] >= PASS ? 'on' : ''}">${P.exam[s.id] >= PASS ? '✓' : '؟'}</i><span><b>الاختبار الشامل</b><small>${P.exam[s.id] ? `أفضل نتيجة ${P.exam[s.id]}%` : '15 سؤال من كل الدروس'}</small></span></a></div>`;
}

// القسم مقفل: نعرض المحتويات وطريقة الاشتراك
function gate(s) {
  let at = 0;
  app.innerHTML = `<section class="shead t-${s.id}"><div class="in">${SCENE.pic(s.id)}<div><a class="crumb" href="#">كل الأقسام</a><h1>${s.name}</h1><p>دورة عميقة: تفهم كيف يفكر المهاجم، وليش تصير الثغرات، وكيف تقفلها وتكشف الهجوم.</p><p class="cnt">${s.lessons.length} درس، وتمارين تتصحح تلقائي، واختبار بعد كل درس</p>${ME.user ? '' : '<a class="btn main big" href="#login">عندي حساب، دخول</a>'}</div></div></section>
<div class="wrap">${ME.user ? `<p class="note warn">${ME.cyber.ends ? `اشتراكك انتهى ${when(ME.cyber.ends)}. جدده وتكمل من مكانك.` : 'حسابك ما فيه اشتراك في هذي الدورة.'}</p>` : ''}${ACCOUNT.buy()}<h2 class="gap">وش داخل الدورة؟</h2><div class="parts">${s.parts.map(([n, k]) => { const ls = s.lessons.slice(at, at += k); return `<section class="part"><h2>${n}<small>${k} دروس</small></h2><ul class="peek">${ls.map(l => `<li>${inline(l.title)}</li>`).join('')}</ul></section>`; }).join('')}</div></div>`;
}

function frame(s, now) {
  app.innerHTML = `<div class="wrap cols"><aside class="side"><a class="crumb" href="#${s.id}">${s.name}</a>${listHtml(s, now)}</aside><article></article></div>`;
  return app.querySelector('article');
}

function lesson(L) {
  const s = SECTIONS.find(x => x.id === L.sec), i = s.lessons.indexOf(L), art = frame(s, L.id);
  art.append(node(`<a class="crumb" href="#${s.id}">${s.name}، الدرس ${i + 1} من ${s.lessons.length}</a>`), node(`<h1>${inline(L.title)}</h1>`));
  const tabs = [['read', 'الشرح'], ...(L.ex ? [['do', 'التمرين']] : []), ['quiz', 'الاختبار']], pane = {};
  const bar = node(`<div class="tabs" role="tablist">${tabs.map(([t, n]) => `<button type="button" role="tab" id="tab-${t}" data-t="${t}">${n}</button>`).join('')}</div>`);
  art.append(bar);
  for (const [t] of tabs) art.append(pane[t] = node(`<div role="tabpanel" aria-labelledby="tab-${t}"></div>`));
  const open = (t, jump) => {
    for (const [k] of tabs) pane[k].hidden = k !== t;
    bar.querySelectorAll('button').forEach(b => { b.setAttribute('aria-selected', b.dataset.t === t); b.classList.toggle('done', b.dataset.t === 'do' ? !!P.ex[L.id] : b.dataset.t === 'quiz' && !!P.done[L.id]); });
    if (jump) bar.scrollIntoView();
  };
  bar.onclick = e => { if (e.target.dataset.t) open(e.target.dataset.t, true); };
  const go = (from, t, label) => { const b = node(`<button type="button" class="main big">${label}</button>`); b.onclick = () => open(t, true); pane[from].append(b); };
  L.blocks.forEach((b, k) => {
    if (b.t === 'code') pane.read.append(editor({ id: L.id + '-' + k, lang: b.lang, html: b.html, code: b.code, inputs: b.inputs }));
    else if (b.t === 'plain') pane.read.append(plain(b.code));
    else if (b.t === 'viz') pane.read.append(VISUALS[b.n](b.a));
    else if (b.t === 'h') pane.read.append(node(`<h3>${inline(b.v)}</h3>`));
    else if (b.t === 'ul' || b.t === 'ol') pane.read.append(node(`<${b.t} class="text">${b.v.map(x => `<li>${inline(x)}</li>`).join('')}</${b.t}>`));
    else pane.read.append(node(`<p class="${b.t === 'p' ? 'text' : b.t === 'warn' ? 'note warn' : 'note'}">${inline(b.v)}</p>`));
  });
  go('read', L.ex ? 'do' : 'quiz', L.ex ? 'فهمت، وريني التمرين' : 'فهمت، اختبرني');
  if (L.ex) {
    const x = L.ex, box = node(`<section class="box"><h2>جرّب بنفسك</h2>${x.text.map(t => `<p>${inline(t)}</p>`).join('')}</section>`);
    const ed = editor({ id: L.id + '-ex', lang: L.sec === 'javascript' ? 'js' : 'py', html: x.html, code: x.start, inputs: x.in?.split('\n'), check: x.check, onpass: () => { earn('ex', L.id, 1); open('do'); } });
    const help = node('<div class="acts"><button type="button">أعطني تلميح</button><button type="button">شوف الحل</button></div>'), tips = node('<div></div>');
    const [hint, sol] = help.children;
    let n = 0;
    hint.onclick = () => { tips.append(node(`<p class="note hint">${inline(x.hints[n++])}</p>`)); if (n === x.hints.length) hint.disabled = true; else hint.textContent = 'تلميح ثاني'; };
    sol.onclick = () => {
      if (!sol.dataset.sure) { sol.dataset.sure = 1; sol.textContent = 'متأكد؟ اضغط مرة ثانية'; return; }
      sol.disabled = true; sol.textContent = 'هذا الحل'; tips.append(plain(x.sol, L.sec === 'javascript' ? 'js' : 'py'));
    };
    box.append(ed, help, tips); pane.do.append(box); go('do', 'quiz', 'روح للاختبار');
  }
  const box = node('<section class="box"><h2>اختبار الدرس</h2></section>');
  const nxt = s.lessons[i + 1], to = nxt ? [nxt.id, 'الدرس الجاي: ' + nxt.title] : [s.id + '-exam', 'الاختبار الشامل'];
  const ask = () => {
    box.querySelector(':scope > div')?.remove();
    box.append(quiz(L.qs, true, (right, n, tail) => {
      const ok = right >= Math.ceil(n * .6);
      if (ok) { earn('done', L.id, Math.round(right / n * 100)); open('quiz'); }
      tail.innerHTML = `<div class="score">${right} من ${n}</div><p>${ok ? 'ممتاز، انحسب لك الدرس.' : 'راجع الشرح وحاول مرة ثانية.'}</p><div class="acts">${ok ? `<a class="btn main" href="#${to[0]}">${inline(to[1])}</a>` : ''}<button type="button">أعد الاختبار</button></div>`;
      tail.querySelector('button').onclick = ask;
    }));
  };
  ask();
  const prev = s.lessons[i - 1];
  pane.quiz.append(box); open('read');
  art.append(node(`<div class="next">${prev ? `<a class="btn" href="#${prev.id}">الدرس السابق</a>` : `<a class="btn" href="#${s.id}">كل الدروس</a>`}<a class="btn" href="#${to[0]}">${nxt ? 'الدرس الجاي' : 'الاختبار الشامل'}</a></div>`));
}

function exam(s) {
  const art = frame(s, s.id + '-exam');
  const pool = mix(s.lessons.flatMap(l => l.qs.map(q => ({ ...q, l })))).slice(0, 15);
  art.append(node(`<a class="crumb" href="#${s.id}">${s.name}</a>`), node('<h1>الاختبار الشامل</h1>'),
    node(`<p>${pool.length} سؤال من كل دروس القسم، وتتغير كل مرة. النجاح من ${PASS}%.${P.exam[s.id] ? ` أفضل نتيجة لك ${P.exam[s.id]}%.` : ''}</p>`));
  const box = node('<section class="box"></section>');
  box.append(quiz(pool, false, (right, n, tail) => {
    const pc = Math.round(right / n * 100), ok = pc >= PASS;
    earn('exam', s.id, pc);
    const weak = [...new Set([...box.querySelectorAll('fieldset')].map((f, k) => f.querySelector('.no') && pool[k].l).filter(Boolean))];
    tail.innerHTML = `${ok ? '<img class="cup" src="img/cup.webp" width="720" height="720" alt="كأس الفوز">' : ''}<div class="score">${pc}%</div><p>${right} من ${n}. ${ok ? 'مبروك، نجحت في القسم!' : 'ما وصلت للنجاح هالمرة، راجع وحاول ثاني.'}</p>${weak.length ? `<p>راجع هالدروس:</p><ul>${weak.map(l => `<li><a href="#${l.id}">${inline(l.title)}</a></li>`).join('')}</ul>` : ''}<div class="acts"><button type="button" class="main">اختبار جديد</button></div>`;
    tail.querySelector('button').onclick = () => { exam(s); scrollTo(0, 0); };
  }));
  art.append(box);
}

const FREE = {
  py: ['بايثون', 'import random\n\nname = input("وش اسمك؟ ")\nprint("هلا", name)\nprint("رقم حظك اليوم", random.randint(1, 100))\n'],
  js: ['JavaScript', 'const name = prompt("وش اسمك؟");\nconst luck = Math.floor(Math.random() * 100) + 1;\nconsole.log(`هلا ${name}`);\nconsole.log(`رقم حظك اليوم ${luck}`);\n']
};
function play() {
  const now = store.get('play-lang', 'py');
  app.innerHTML = `<div class="wrap"><h1>المحرر الحر</h1><p>اختر اللغة، اكتب أي كود وشغّله. ينحفظ لك في هالجهاز.</p>${pills('lang', Object.entries(FREE).map(([k, v]) => [k, v[0]]), now)}</div>`;
  app.querySelector('.pills').onclick = e => { const v = e.target.dataset.v; if (v) { stopAll(); store.set('play-lang', v); play(); } };
  app.firstElementChild.append(editor({ id: now === 'py' ? 'play' : 'play-js', lang: now, rows: 14, code: FREE[now][1] }));
}

function errors() {
  app.innerHTML = `<div class="wrap"><h1>الأخطاء المشهورة وحلها</h1><p>لما يطلع لك خطأ، دوّر اسمه هنا.</p></div>`;
  for (const [lang, title, list] of [['py', 'بايثون', PY_ERRORS], ['js', 'JavaScript', JS_ERRORS]]) {
    app.firstElementChild.append(node(`<h2 class="gap">${title}</h2>`));
    for (const [n, what, fix, bad, good] of list) {
      const b = node(`<section class="box"><h2 dir="ltr" style="text-align:right">${n}</h2><p><strong>${what}.</strong> ${fix}.</p><p>غلط:</p><p>صح:</p></section>`);
      const code = c => { const e = node('<div class="ed plain"><pre></pre></div>'); e.firstChild.innerHTML = paint(tidy(c, lang), lang); return e; };
      b.children[2].after(code(bad)); b.append(code(good));
      app.firstElementChild.append(b);
    }
  }
}

/* ---------- خطة التعليم ---------- */
const GOALS = {
  bots: ['بوتات ديسكورد', ['basics', 'python', 'setup', 'javascript', 'algorithms']],
  web: ['مواقع وألعاب', ['basics', 'javascript', 'setup', 'algorithms', 'python']],
  cyber: ['أمن سيبراني', ['basics', 'python', 'cyber', 'setup', 'javascript', 'algorithms']],
  all: ['أتعلم كل شي', ['basics', 'algorithms', 'setup', 'python', 'javascript']]
};
let PLAN = store.get('plan', null);
if (PLAN && !GOALS[PLAN.goal]) PLAN = null;
const pills = (name, list, now) => `<div class="pills" role="group" data-name="${name}">${list.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${String(v) === String(now)}">${t}</button>`).join('')}</div>`;
const goalsNow = () => Object.entries(GOALS).filter(([k]) => k !== 'cyber' || free().some(s => s.id === 'cyber'));
const order = () => (PLAN ? GOALS[PLAN.goal][1] : SECTIONS.map(s => s.id)).map(id => SECTIONS.find(s => s.id === id)).filter(s => !locked(s));
const nextUp = () => order().flatMap(s => s.lessons).find(l => !P.done[l.id]);
const dayKey = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-'); };
// وش خلصت اليوم، عشان خطة اليوم ما تكبر كل ما خلصت درس
const today = () => { const t = store.get('today', null); return t?.day === dayKey() ? t.ids : []; };
function mark(id) { const ids = today(); if (!ids.includes(id)) store.set('today', { day: dayKey(), ids: [...ids, id] }); }
const items = s => [...s.lessons.map(l => ({ s, id: l.id, title: l.title, min: +l.min + (l.ex ? 6 : 2), on: !!P.done[l.id] })), { s, id: s.id, exam: true, title: `الاختبار الشامل: ${s.name}`, min: 10, on: P.exam[s.id] >= PASS }];
const todayText = () => { const n = Math.min(today().length, PLAN.n); return n >= PLAN.n ? 'خلصت دروس اليوم' : `باقي لك اليوم ${PLAN.n - n}`; };

function plan() {
  const p = PLAN || { goal: 'bots', n: 2, days: 4 };
  const save = () => { PLAN = p; store.set('plan', p); };
  const list = GOALS[p.goal][1].map(id => SECTIONS.find(s => s.id === id)).filter(s => !locked(s)).flatMap(items);
  const did = list.filter(x => today().includes(x.id) && x.on), left = list.filter(x => !x.on);
  const now = [...did, ...left.slice(0, Math.max(0, p.n - did.length))], later = left.slice(Math.max(0, p.n - did.length));
  const days = []; for (let i = 0; i < later.length; i += p.n) days.push(later.slice(i, i + p.n));
  const weeks = []; for (let i = 0; i < days.length; i += p.days) weeks.push(days.slice(i, i + p.days));
  const end = new Date(); end.setDate(end.getDate() + Math.round(days.length / p.days * 7));
  const link = x => `<li><a href="#${x.id}${x.exam ? '-exam' : ''}"><i class="nd ${x.on ? 'on' : ''}">${x.on ? '✓' : x.exam ? '؟' : '▸'}</i><span><b>${inline(x.title)}</b><small>${x.exam ? '' : x.s.name + '، '}${x.min} دقيقة تقريباً</small></span></a></li>`;
  const mins = now.reduce((t, x) => t + x.min, 0);
  app.innerHTML = `<section class="shead t-python"><div class="in"><img class="pic" src="img/plan.webp" width="720" height="720" alt=""><div><h1>خطتك</h1><p>${left.length ? `${left.length} خطوة باقية. على هالمعدل تخلص تقريباً ${end.toLocaleDateString('ar-u-nu-latn-ca-gregory', { day: 'numeric', month: 'long', year: 'numeric' })}.` : 'خلصت الخطة كاملة، ما شاء الله!'}</p><div class="bar"><i style="width:${(list.length - left.length) / list.length * 100}%"></i></div></div></div></section>
<div class="wrap planp"><section class="part set"><h3>هدفك وش؟</h3>${pills('goal', goalsNow().map(([k, g]) => [k, g[0]]), p.goal)}<h3>كم خطوة باليوم؟</h3>${pills('n', [[1, 'وحدة'], [2, 'ثنتين'], [3, 'ثلاث'], [5, 'خمس']], p.n)}<h3>كم يوم بالأسبوع؟</h3>${pills('days', [[2, 'يومين'], [4, '4 أيام'], [5, '5 أيام'], [7, 'كل يوم']], p.days)}</section>
<section class="part now1"><h2>اليوم<small>${mins} دقيقة تقريباً</small></h2><ol>${now.map(link).join('')}</ol>${did.length >= p.n && later.length ? '<p class="note">خلصت حصة اليوم. ارتح، أو كمّل من اللي تحت إذا لك نفس.</p>' : ''}</section>
<h2 class="gap">الأسابيع الجاية</h2><p>ما فيها تواريخ ثابتة، فلو فاتك يوم بسبب الدوام ما يضيع عليك شي. الخطة تكمل من مكانك.</p>
${weeks.map((w, i) => `<details class="week" ${i ? '' : 'open'}><summary><b>الأسبوع ${i + 1}</b><span>${[...new Set(w.flat().map(x => x.s.name))].join('، ')}</span></summary>${w.map((d, k) => `<h4>اليوم ${k + 1}</h4><ol>${d.map(link).join('')}</ol>`).join('')}</details>`).join('')}</div>`;
  app.querySelector('.set').onclick = e => {
    const v = e.target.dataset.v, k = e.target.closest('.pills')?.dataset.name;
    if (!v) return;
    p[k] = k === 'goal' ? v : +v; save();
    const y = scrollY; plan(); scrollTo(0, y);
  };
}

function route() {
  stopAll();
  let h = location.hash.slice(1);
  if (h === 'path') { h = nextUp()?.sec || 'python'; }
  if (/^setup-[a-f0-9]{48}$/.test(h)) { const t = h.slice(6); history.replaceState(null, '', location.pathname); return ACCOUNT.setup(app, t, enter); }
  const s = SECTIONS.find(x => x.id === h), L = SECTIONS.flatMap(x => x.lessons).find(l => l.id === h), e = SECTIONS.find(x => x.id + '-exam' === h);
  const lock = [s, e, L && SECTIONS.find(x => x.id === L.sec)].find(x => x && locked(x));
  if (lock) gate(lock);
  else if (h === 'login') ME.user ? go(ME.user.admin ? 'admin' : 'account') : ACCOUNT.login(app, enter);
  else if (h === 'account' || h === 'admin') !ME.user ? go('login') : h === 'admin' && ME.user.admin ? ACCOUNT.admin(app, enter) : ACCOUNT.account(app, enter);
  else if (s) section(s); else if (L) lesson(L); else if (e) exam(e); else if (h === 'play') play(); else if (h === 'errors') errors(); else if (h === 'plan') plan(); else home();
  document.querySelectorAll('[data-nav]').forEach(a => { const n = a.dataset.nav, on = n === h || (n === '' && !h) || (n === 'path' && (s || L || e)); a.toggleAttribute('aria-current', !!on); });
  scrollTo(0, 0);
}

const go = h => { location.hash = h; };
// المحتوى المدفوع ما ينزل إلا من خدمة الاشتراكات وبعد الدخول
async function unlock() {
  for (const s of SECTIONS.filter(x => x.paid)) {
    s.open = false;
    if (ME.cyber.ok) try { s.lessons = parse(s.id, (await api('course')).text); s.open = s.lessons.length > 0; } catch { /* يبقى مقفل */ }
    if (!s.open) s.lessons = s.outline;
  }
}
// بعد الدخول أو الخروج
async function enter(h) { await unlock(); if (location.hash === '#' + h || (!h && !location.hash)) route(); else go(h); }

const get = (f, as) => fetch(f).then(r => { if (!r.ok) throw new Error(f); return r[as](); });
Promise.all([...SECTIONS.map(s => s.paid
  ? get(`lessons/${s.id}-outline.json`, 'json').then(o => { s.lessons = s.outline = o.map(l => ({ ...l, sec: s.id, qs: [] })); })
  : get(`lessons/${s.id}.txt`, 'text').then(t => { s.lessons = parse(s.id, t); })), refresh()])
  .then(unlock)
  .then(() => {
    ready = true; route(); addEventListener('hashchange', route);
    if (ME.on) api('hit', { path: location.hash.slice(1, 60).replace(/^setup-.*/, 'setup') }).catch(() => {});
  })
  .catch(err => { console.error(err); app.innerHTML = '<div class="wrap"><h1>ما قدرنا نفتح الدروس</h1><p>تأكد من الإنترنت وحدّث الصفحة.</p></div>'; });
}
