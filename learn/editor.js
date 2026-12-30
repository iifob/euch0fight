// محركات التشغيل (بايثون، جافاسكربت، ومعاينة الصفحة) + محرر الأكواد
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* بدون تخزين */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* بدون تخزين */ } }
};

const makeEngine = (file, options) => ({
  w: null, up: false, job: null, id: 0, timer: 0,
  boot() {
    this.up = false;
    this.w = new Worker(file, options);
    this.w.onmessage = ({ data: m }) => {
      const j = this.job;
      if (m.type === 'load') j?.load(m.p);
      if (m.type === 'ready') this.up = true;
      if (m.type === 'fail') this.stop({ fail: true });
      if (!j || m.id !== j.id) return;
      if (m.type === 'begin') this.timer = setTimeout(() => this.stop({ slow: true }), 10000);
      if (m.type === 'live') j.live(m.out);
      if (m.type === 'done') { clearTimeout(this.timer); this.job = null; j.done(m.res); }
    };
    this.w.onerror = () => this.stop({ fail: true });
  },
  stop(why) {
    clearTimeout(this.timer);
    this.w?.terminate(); this.w = null;
    const j = this.job; this.job = null;
    j?.done(why);
  },
  run(msg, on) {
    if (this.job) this.stop({ off: true });
    if (!this.w) this.boot();
    this.job = { id: ++this.id, ...on };
    if (!this.up) on.load(0);
    this.w.postMessage({ ...msg, id: this.id });
  }
});

// صفحة معاينة معزولة: لكل تشغيل إطار جديد نظيف
const pageEngine = {
  job: null, id: 0, frame: null, doc: null,
  // الإطار المعزول ما يقدر يطلب ملفات الموقع، فنجمعها هنا ونعطيه صفحة كاملة
  load() {
    const get = f => fetch('engine/' + f).then(r => { if (!r.ok) throw new Error(f); return r.text(); });
    return this.doc ||= Promise.all(['js-page.html', 'acorn.js', 'js-core.js'].map(get)).then(([page, ...js]) =>
      page.replace(/<script src="[^"]+"><\/script>/g, () => `<script>${js.shift()}</script>`)).catch(e => { this.doc = null; throw e; });
  },
  stop(why) { clearTimeout(this.timer); const j = this.job; this.job = null; this.frame?.remove(); this.frame = null; j?.done(why); },
  run(msg, on) {
    if (this.job) this.stop({ off: true });
    const f = document.createElement('iframe'), id = ++this.id;
    f.title = 'معاينة الصفحة'; f.setAttribute('sandbox', 'allow-scripts');
    this.load().then(html => { f.srcdoc = html; }, () => { if (this.job?.id === id) this.stop({ fail: true }); });
    on.view.replaceChildren(f); on.view.hidden = false;
    this.frame = f; this.job = { ...on, id, f };
    f.talk = m => {
      if (m.type === 'ready') return f.contentWindow.postMessage({ ...msg, id }, '*');
      if (m.type === 'size') f.style.height = Math.min(560, Math.max(110, m.h)) + 'px';
      if (m.id !== id) return;
      if (m.type === 'live') on.live(m.out, m.error);
      if (m.type === 'done' && this.job?.id === id) { clearTimeout(this.timer); this.job = null; on.done(m.res); on.view.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
    };
    this.timer = setTimeout(() => this.stop({ fail: true }), 15000);
  }
};
addEventListener('message', e => {
  if (e.data?.from !== 'js-page') return;
  for (const f of document.querySelectorAll('.view iframe')) if (f.contentWindow === e.source) f.talk?.(e.data);
});
const engines = { py: makeEngine('engine/worker.js', { type: 'module' }), js: makeEngine('engine/js-worker.js'), page: pageEngine };
const stopAll = () => { for (const e of Object.values(engines)) if (e.job) e.stop({ off: true }); };

function lines(el, text, dim) {
  const all = text.replace(/\n$/, '').split('\n'), show = all.slice(-400);
  el.replaceChildren(...show.map(t => { const d = document.createElement('div'); d.textContent = t; if (dim) d.className = 'dim'; return d; }));
}

// علامة مخفية بعد كل نص عربي عشان ترتيب القائمة يبقى صح على الشاشة. تنشال قبل التشغيل
const LRM = '\u200e';
const tidy = (c, lang = 'py') => c.replace(RULES[lang], (m, note, str) => str && /[\u0600-\u06ff]/.test(str) ? m + LRM : m);
const raw = c => c.replaceAll(LRM, '');

const KEYS = {
  py: ['⇥', ':', '(', ')', '"', '=', '[', ']', '{', '}', '_', '#', '+', '-', '*', '/', '%', '<', '>', "'"],
  js: ['⇥', '(', ')', '{', '}', ';', '"', '`', '=', '=>', '.', '${}', '[', ']', '!', '&', '|', '+', '-', '*', '/', '%', '<', '>', '?', ':', "'"]
};

// o: {id, lang, html, code, inputs, check, sol, steps, onpass, rows}
function editor(o) {
  const lang = o.lang || 'py', tab = lang === 'js' ? '  ' : '    ', engine = o.html ? engines.page : engines[lang];
  o.code = tidy(o.code, lang);
  const el = document.createElement('div');
  el.className = 'ed';
  el.innerHTML = `${o.html ? `<details class="markup"><summary>HTML الصفحة</summary><pre>${esc(o.html)}</pre></details>` : ''}<div class="scroll"><div class="pad"><div class="hl" hidden></div><div class="nums" aria-hidden="true"></div><pre aria-hidden="true"></pre>
<textarea id="code-${o.id}" aria-label="محرر الكود" spellcheck="false" autocapitalize="off" autocorrect="off" autocomplete="off" wrap="off" dir="ltr"></textarea></div></div>
<div class="keys">${KEYS[lang].map(k => `<button type="button" data-k="${esc(k)}">${esc(k)}</button>`).join('')}</div>
${o.inputs ? `<label class="ins">المدخلات، كل سطر مدخل<textarea id="in-${o.id}" rows="${Math.min(4, o.inputs.length)}" dir="auto"></textarea></label>` : ''}
<div class="tools">${o.check ? '<button type="button" class="main" data-a="check">تحقق من الحل</button><button type="button" data-a="run">شغّل</button>' : '<button type="button" class="main" data-a="run">شغّل</button>'}
${o.html ? '' : '<button type="button" data-a="trace">خطوة بخطوة</button>'}<button type="button" data-a="stop" hidden>أوقف</button><button type="button" data-a="reset" hidden>رجّع الأصل</button></div>
<div class="view" hidden></div><div class="step" hidden></div><div class="msg" role="status" hidden></div><div class="out" hidden tabindex="0" aria-label="الناتج"></div><form class="ask" hidden><input id="ask-${o.id}" aria-label="اكتب المدخل" placeholder="اكتب هنا" autocapitalize="off" autocomplete="off" dir="auto"><button class="main">إرسال</button></form>`;
  const $ = s => el.querySelector(s);
  const ta = $('.pad textarea'), pre = $('.pad pre'), nums = $('.nums'), hl = $('.hl'), out = $('.out'), msg = $('.msg'), ask = $('.ask'), step = $('.step'), ins = $('.ins textarea');
  const key = 'code:' + o.id;
  let typed = [], mode = 'run', busy = false;
  ta.value = store.get(key, o.code);
  if (ins) ins.value = o.inputs.join('\n');

  const draw = () => {
    pre.innerHTML = paint(ta.value, lang) + '\n';
    const n = Math.max(ta.value.split('\n').length, o.rows || 1);
    nums.textContent = Array.from({ length: n }, (_, i) => i + 1).join('\n');
    $('.pad').style.minHeight = n * 26 + 28 + 'px';
    $('[data-a=reset]').hidden = ta.value === o.code;
  };
  const mark = n => { hl.hidden = !n; if (n) hl.style.top = 14 + (n - 1) * 26 + 'px'; };
  const say = (html, cls) => { msg.hidden = !html; msg.className = 'msg ' + (cls || ''); msg.innerHTML = html || ''; };
  const put = t => { ta.focus(); if (!document.execCommand('insertText', false, t)) { ta.setRangeText(t, ta.selectionStart, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); } };

  ta.addEventListener('input', () => {
    // الآيفون يحوّل علامات التنصيص لشكل مايل، ولغات البرمجة ما تفهمها
    if (/[“”„‘’]/.test(ta.value)) {
      const p = ta.selectionStart;
      ta.value = ta.value.replace(/[“”„]/g, '"').replace(/[‘’]/g, "'");
      ta.setSelectionRange(p, p);
    }
    ta.value === o.code ? store.del(key) : store.set(key, ta.value);
    step.hidden = true; mark(0); draw();
  });
  ta.addEventListener('beforeinput', e => {
    if (e.inputType !== 'insertLineBreak') return;
    const line = ta.value.slice(0, ta.selectionStart).split('\n').pop();
    const pad = line.match(/^ */)[0] + ((lang === 'js' ? /[{(\[]\s*$/ : /:\s*(#.*)?$/).test(line) ? tab : '');
    if (pad) { e.preventDefault(); put('\n' + pad); }
  });
  ta.addEventListener('keydown', e => {
    if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); put(tab); }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); go(o.check ? 'check' : 'run'); }
    if (e.key === 'Escape') ta.blur();
  });
  $('.keys').addEventListener('pointerdown', e => { if (e.target.dataset.k) e.preventDefault(); });
  $('.keys').addEventListener('click', e => { const k = e.target.dataset.k; if (k) put(k === '⇥' ? tab : k); });

  function stepper(steps) {
    let i = 0;
    step.hidden = false;
    step.innerHTML = `<div class="ctl"><button type="button" data-s="-1">السابق</button><input id="step-${o.id}" type="range" min="0" max="${steps.length - 1}" value="0" aria-label="رقم الخطوة"><button type="button" data-s="1">التالي</button></div><div class="where"></div><div class="vars"></div>`;
    const show = n => {
      i = Math.max(0, Math.min(steps.length - 1, n));
      const s = steps[i], old = i ? Object.fromEntries(steps[i - 1].fn === s.fn ? steps[i - 1].vars : []) : {};
      mark(s.line);
      step.querySelector('input').value = i;
      step.querySelector('.where').textContent = `الخطوة ${i + 1} من ${steps.length}: ` + (!s.line ? 'انتهى البرنامج' : s.ret !== null ? `الدالة ${s.fn} ترجع ${s.ret}` : `بينفذ السطر ${s.line}` + (s.fn ? ` داخل الدالة ${s.fn}` : ''));
      step.querySelector('.vars').innerHTML = s.vars.map(([k, v]) => `<div class="var ${i && old[k] !== v ? 'ch' : ''}"><small>${esc(k)}</small>${esc(v)}</div>`).join('') || '<span class="where">ما فيه متغيرات للحين</span>';
      if (o.full !== undefined) lines(out, [...o.full].slice(0, s.out).join('') || ' ');
      step.querySelector('[data-s="-1"]').disabled = !i;
      step.querySelector('[data-s="1"]').disabled = i === steps.length - 1;
    };
    step.oninput = e => show(+e.target.value);
    step.onclick = e => { const d = e.target.dataset.s; if (d) show(i + +d); };
    show(o.first || 0); o.first = 0;
  }

  function finish(r) {
    busy = false; $('[data-a=stop]').hidden = true;
    if (r.off) return say('وقفناه.');
    if (r.fail) return say('<b>ما قدرنا نحمّل المشغّل</b>تأكد من الإنترنت واضغط شغّل مرة ثانية.', 'bad');
    if (r.slow) return say('<b>وقفنا البرنامج</b>غالباً فيه حلقة لا نهائية. تأكد إن شرط الحلقة يتغير داخلها.', 'bad');
    out.hidden = !r.out && !r.need;
    lines(out, r.out);
    out.scrollTop = out.scrollHeight;
    if (r.need) { ask.hidden = false; ask.querySelector('input').value = ''; ask.querySelector('input').focus({ preventScroll: true }); return say(''); }
    if (r.cut) return say('<b>الناتج طويل جداً فوقفناه</b>يمكن عندك حلقة تطبع بدون توقف.', 'bad');
    if (r.error) {
      const e = r.error, x = explain(e.kinds, lang);
      mark(e.line);
      return say(`<b>${x ? x[1] : 'صار خطأ'}${e.line ? `، في السطر ${e.line}` : ''}</b>${x ? x[2] + '.<br>' : ''}<code>${esc(e.type)}: ${esc(e.msg)}</code>`, 'bad');
    }
    if (mode === 'check') {
      if (r.pass) { say('<b>صح عليك! الحل سليم</b>', 'good'); o.onpass?.(); }
      else say(`<b>قريب، بس باقي شي</b>${esc(r.why)}`, 'bad');
      return;
    }
    say(r.out || o.html ? '' : 'اشتغل بدون أخطاء، بس ما طبع شي.');
    if (mode === 'trace' && r.steps.length) { o.full = r.out; stepper(r.steps); if (r.steps.length >= 400) say('عرضنا أول 400 خطوة بس.'); }
  }

  function send() {
    busy = true;
    ask.hidden = true; step.hidden = true; mark(0);
    if (!typed.length) out.hidden = true;
    $('[data-a=stop]').hidden = false;
    const base = ins ? ins.value.replace(/\n+$/, '').split('\n') : [];
    engine.run({ src: raw(ta.value), inputs: [...base, ...typed], html: o.html, check: mode === 'check' ? o.check : null, trace: mode === 'trace' }, {
      load: p => { if (lang === 'js') return; say(`نجهّز بايثون لأول مرة: ${p}%<div class="bar"><i style="width:${p}%"></i></div>`); },
      view: $('.view'),
      live: (t, err) => { out.hidden = !t; lines(out, t); if (err) finish({ out: t, ...(err.slow ? err : { error: err }) }); else if (busy) say(''); },
      done: finish
    });
  }
  function go(m) { mode = m; typed = []; send(); }
  ask.addEventListener('submit', e => { e.preventDefault(); typed.push(ask.querySelector('input').value); send(); });
  $('.tools').addEventListener('click', e => {
    const a = e.target.dataset.a;
    if (a === 'stop') { if (busy) engine.stop({ off: true }); }
    else if (a === 'reset') { ta.value = o.code; store.del(key); mark(0); step.hidden = true; say(''); draw(); }
    else if (a) go(a);
  });
  draw();
  if (o.steps && ta.value === o.code) { out.hidden = false; stepper(o.steps); }
  return el;
}
