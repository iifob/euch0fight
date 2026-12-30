// محرك جافاسكربت: يجهّز كود الطالب، يسجل الخطوات، يوقف الحلقات اللانهائية، ويصحح التمارين
// يشتغل في مكانين: خيط منفصل (js-worker.js) وصفحة معاينة (js-page.html). يحتاج acorn قبله
const JSCORE = (() => {
  const real = { setTimeout: self.setTimeout.bind(self), clearTimeout: self.clearTimeout.bind(self), random: Math.random };
  const MAX_STEPS = 400, LIMIT = 60000;
  const Async = Object.getPrototypeOf(async function () {}).constructor;

  /* ---------- عرض القيم مثل كونسول المتصفح ---------- */
  function show(v, depth = 0, seen = []) {
    if (typeof v === 'string') return depth ? JSON.stringify(v) : v;
    if (typeof v === 'bigint') return v + 'n';
    if (typeof v === 'symbol') return v.toString();
    if (typeof v === 'function') return /^class\b/.test(Function.prototype.toString.call(v)) ? `class ${v.name}` : `ƒ ${v.name || ''}()`;
    if (v === null || typeof v !== 'object') return Object.is(v, -0) ? '-0' : String(v);
    if (seen.includes(v)) return '[Circular]';
    if (v instanceof Error) return `${v.name}: ${v.message}`;
    if (v instanceof Date) return isNaN(v) ? 'Invalid Date' : v.toISOString();
    if (v instanceof RegExp) return String(v);
    if (v instanceof Promise) return 'Promise {}';
    if (self.Node && v instanceof Node) return v.outerHTML || v.textContent;
    const next = x => show(x, depth + 1, [...seen, v]);
    if (depth > 3) return Array.isArray(v) ? '[…]' : '{…}';
    if (Array.isArray(v)) return `[${v.slice(0, 100).map(next).join(', ')}${v.length > 100 ? ', …' : ''}]`;
    if (v instanceof Map) return `Map(${v.size}) {${[...v].map(([k, x]) => `${next(k)} => ${next(x)}`).join(', ')}}`;
    if (v instanceof Set) return `Set(${v.size}) {${[...v].map(next).join(', ')}}`;
    const name = v.constructor && v.constructor !== Object ? v.constructor.name + ' ' : '';
    return `${name}{${Object.entries(v).map(([k, x]) => `${/^[\p{L}_$][\p{L}\p{N}_$]*$/u.test(k) ? k : JSON.stringify(k)}: ${next(x)}`).join(', ')}}`;
  }

  /* ---------- إضافة نقاط المراقبة للكود ---------- */
  const names = (p, out = []) => {
    if (!p) return out;
    if (p.type === 'Identifier') out.push(p.name);
    else if (p.type === 'ObjectPattern') p.properties.forEach(x => names(x.value || x.argument, out));
    else if (p.type === 'ArrayPattern') p.elements.forEach(x => names(x, out));
    else if (p.type === 'AssignmentPattern') names(p.left, out);
    else if (p.type === 'RestElement') names(p.argument, out);
    return out;
  };
  const isFn = n => /^(FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/.test(n.type);
  function kids(n) {
    const out = [];
    for (const k in n) { const v = n[k]; if (k === 'loc') continue; if (Array.isArray(v)) v.forEach(x => x && x.type && out.push(x)); else if (v && typeof v.type === 'string') out.push(v); }
    return out;
  }
  const vars = n => (isFn(n) ? [] : [...(n.type === 'VariableDeclaration' && n.kind === 'var' ? n.declarations.flatMap(d => names(d.id)) : []), ...kids(n).flatMap(vars)]);
  const lets = list => list.flatMap(s => s.type === 'VariableDeclaration' && s.kind !== 'var' ? s.declarations.flatMap(d => names(d.id)) : []);

  function prepare(src, trace) {
    const tree = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'script', allowAwaitOutsideFunction: true, locations: true });
    const add = [], put = (at, text) => add.push([at, text]);
    const point = (n, scope, fn) => trace
      ? `__t(${n.loc.start.line},${JSON.stringify(fn)},[${[...new Set(scope)].map(v => `[${JSON.stringify(v)},()=>${v}]`).join(',')}]);`
      : `__l(${n.loc.start.line});`;
    function list(body, scope, fn) {
      const inner = [...scope, ...lets(body)];
      for (const s of body) {
        if (!/^(FunctionDeclaration|ClassDeclaration|EmptyStatement)$/.test(s.type) && !s.directive) put(s.start, point(s, inner, fn));
        walk(s, inner, fn);
      }
    }
    // جسم if أو حلقة بدون أقواس: نحطه بين قوسين
    function body(s, scope, fn, first = '') {
      if (s.type === 'BlockStatement') { put(s.start + 1, first); list(s.body, scope, fn); return; }
      put(s.start, '{' + first + (s.type === 'EmptyStatement' || s.type === 'IfStatement' ? '' : point(s, scope, fn)));
      walk(s, scope, fn);
      put(s.end, '}');
    }
    function walk(n, scope, fn) {
      if (isFn(n)) {
        const name = n.id?.name || n.label || 'دالة';
        const inner = [...scope, ...n.params.flatMap(p => names(p)), ...(n.body.type === 'BlockStatement' ? vars(n.body) : [])];
        n.params.forEach(p => walk(p, scope, fn));
        if (n.body.type === 'BlockStatement') { put(n.body.start + 1, '__d();'); list(n.body.body, inner, name); } else walk(n.body, inner, name);
        return;
      }
      switch (n.type) {
        case 'BlockStatement': return list(n.body, scope, fn);
        case 'IfStatement': walk(n.test, scope, fn); body(n.consequent, scope, fn); if (n.alternate) body(n.alternate, scope, fn); return;
        case 'WhileStatement': case 'DoWhileStatement': walk(n.test, scope, fn); return body(n.body, scope, fn, '__g();');
        case 'ForStatement': case 'ForInStatement': case 'ForOfStatement': {
          const h = n.init || n.left, inner = [...scope, ...(h?.type === 'VariableDeclaration' ? lets([h]) : [])];
          kids(n).filter(k => k !== n.body).forEach(k => walk(k, inner, fn));
          return body(n.body, inner, fn, '__g();');
        }
        case 'SwitchCase': return list(n.consequent, scope, fn);
        case 'CatchClause': return list(n.body.body, [...scope, ...names(n.param)], fn);
        case 'VariableDeclarator': if (n.init && n.id.type === 'Identifier') n.init.label = n.id.name; break;
        case 'MethodDefinition': case 'Property': if (n.key.name && n.value) n.value.label = n.key.name; break;
      }
      kids(n).forEach(k => walk(k, scope, fn));
    }
    const top = vars(tree);
    list(tree.body, top, '');
    let out = '', at = 0;
    add.map((a, i) => [...a, i]).sort((a, b) => a[0] - b[0] || a[2] - b[2]).forEach(([p, t]) => { out += src.slice(at, p) + t; at = p; });
    return { code: out + src.slice(at), top: [...top, ...lets(tree.body)] };
  }

  /* ---------- التشغيل ---------- */
  const NEED = { need: true }, MUCH = { much: true }, SLOW = { slow: true }, DONE = {};
  let now = null;

  // hold: ننتظر المؤقتات لين تخلص (في الكونسول). في صفحة المعاينة تبقى شغالة
  async function run({ src, inputs = [], check, trace, live, hold = true, wait = 9000 }) {
    const me = now = {}, left = [...inputs], parts = [], steps = [], timers = new Map();
    const res = { need: false, cut: false, error: null };
    let size = 0, line = 0, last = Date.now(), ticks = 0, began = 0, armed = false, stop, final = [];
    const halted = new Promise(r => { stop = r; });
    const text = () => parts.join('');
    const write = s => {
      if (now !== me) return;
      parts.push(s + '\n'); size += s.length + 1;
      if (size > LIMIT) { res.cut = true; stop(); throw MUCH; }
      if (live && (!hold || Date.now() - last > 250)) { last = Date.now(); live(text()); }
    };
    const fail = e => {
      if (e === NEED || e === MUCH || e === DONE || res.error || now !== me) return;
      if (e === SLOW) { res.slow = true; if (me.ran) live?.(text(), { slow: true }); return stop(); }
      const err = e instanceof Error ? e : { name: 'Error', message: show(e) };
      res.error = { type: err.name, msg: err.message, line, kinds: [err.name] };
      stop();
      if (!hold && me.ran) live?.(text(), res.error);
    };
    api.caught = fail;
    const log = (...a) => write(a.map(x => show(x)).join(' '));
    const table = rows => (Array.isArray(rows) ? rows : [rows]).forEach(r => log(r));
    for (const k of ['log', 'info', 'debug', 'warn', 'error']) console[k] = log;
    console.table = table; console.clear = () => { parts.length = 0; size = 0; };
    self.alert = m => write(show(m));
    self.prompt = q => {
      if (!left.length) { if (q !== undefined) parts.push(show(q)); res.need = true; stop(); throw NEED; }
      const v = String(left.shift()); write(`${q === undefined ? '' : show(q) + ' '}${v}`); return v;
    };
    // مع prompt نعيد التشغيل بعد كل إدخال، فلازم العشوائي يطلع نفسه
    if (/\bprompt\s*\(/.test(src)) { let s = src.length * 7919 + 13; Math.random = () => (s = s * 16807 % 2147483647) / 2147483647; } else Math.random = real.random;

    const guard = f => (...a) => { if (now !== me) return; try { const r = f(...a); if (r?.catch) r.catch(fail); return r; } catch (e) { fail(e); } };
    self.setTimeout = (f, ms = 0, ...a) => { const id = real.setTimeout(() => { timers.delete(id); guard(f)(...a); }, ms); timers.set(id, 1); return id; };
    self.clearTimeout = self.clearInterval = id => { real.clearTimeout(timers.get(id)?.now ?? id); timers.delete(id); };
    self.setInterval = (f, ms = 0, ...a) => {
      const t = {}, go = () => { t.now = real.setTimeout(() => { if (!timers.has(id)) return; guard(f)(...a); if (timers.has(id)) go(); }, Math.max(ms, 4)); };
      go(); const id = t.now; timers.set(id, t); return id;
    };

    const quiet = async () => {
      const end = Date.now() + wait;
      await new Promise(r => real.setTimeout(r, 0));
      while (timers.size && Date.now() < end && !res.error) await new Promise(r => real.setTimeout(r, 15));
    };
    const T = {
      get out() { return text(); }, src,
      ok(c, why) { if (!c) throw Object.assign(new Error(why || 'النتيجة مو نفس المطلوب'), { bad: true }); },
      eq(a, b, why) { this.ok(show(a, 1) === show(b, 1), why || `طلع ${show(a, 1)} والمطلوب ${show(b, 1)}`); },
      async run(...ins) { const r = await run({ src, inputs: ins }); now = me; if (r.error) this.ok(false, `طلع خطأ ${r.error.type} لما جربنا: ${ins.join('، ')}`); this.ok(!r.need, 'كودك يطلب مدخلات أكثر من المتوقع'); return r.out; },
      wait: ms => new Promise(r => real.setTimeout(r, ms)),
      $: s => { const e = document.querySelector(s); T.ok(e, `ما لقينا العنصر ${s} في الصفحة`); return e; },
      click(s, n = 1) { while (n--) this.$(s).click(); },
      type(s, v) { const e = this.$(s); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }
    };
    const grade = async f => {
      if (hold) await quiet();
      if (res.error || res.need) return;
      try { await f(T); res.pass = true; } catch (e) {
        res.pass = false;
        res.why = e.bad ? e.message : e.name === 'ReferenceError' ? `ما لقينا الاسم المطلوب في كودك: ${e.message.split(' ')[0]}` : `وقت الفحص طلع ${e.name}: ${e.message}`;
      }
    };
    const see = list => { const o = []; for (const [k, get] of list) { try { const v = get(); if (typeof v !== 'function') { const s = show(v, 1); o.push([k, s.length > 90 ? s.slice(0, 87) + '...' : s, typeof v]); } } catch { /* لسا ما تعرّف */ } } return o; };
    let ready;
    try { ready = prepare(src, trace); } catch (e) {
      res.error = { type: 'SyntaxError', msg: e.message.replace(/ \(\d+:\d+\)$/, ''), line: e.loc?.line, kinds: ['SyntaxError'] };
      return { ...res, out: '', steps };
    }
    const tail = `\n;__e([${ready.top.map(v => `[${JSON.stringify(v)},()=>${v}]`).join(',')}]);` + (check ? `await __c(async T=>{${check}\n});` : '');
    const main = (async () => {
      const f = new Async('__l', '__t', '__g', '__d', '__e', '__c', ready.code + tail);
      await f(n => { line = n; if (now !== me) throw DONE; },
        (n, fn, list) => { line = n; if (now !== me) throw DONE; if (steps.length < MAX_STEPS) steps.push({ line: n, fn, vars: see(list), out: size, ret: null }); },
        () => {
          if (now !== me) throw DONE;
          // طول ما نفس المهمة شغالة ما يوصلها المؤقت، فكذا نعرف الحلقة اللانهائية
          if (!armed) { armed = true; began = Date.now(); real.setTimeout(() => { armed = false; }, 0); }
          if (!(++ticks & 511) && Date.now() - began > 3000) throw SLOW;
        },
        () => { if (now !== me) throw DONE; },
        list => { final = list; }, grade);
      if (hold && !check) await quiet();
    })().catch(fail);
    await Promise.race([main, halted]);
    if (trace && steps.length && !res.error && !res.need) steps.push({ line: 0, fn: '', vars: see(final), out: size, ret: null });
    me.ran = true;
    if (hold) for (const [id, t] of timers) real.clearTimeout(t.now ?? id);
    return { ...res, out: text().slice(0, LIMIT), steps };
  }
  if (self.addEventListener) {
    self.addEventListener('unhandledrejection', e => { e.preventDefault(); });
  }
  const api = { run, prepare, show, caught() {} };
  return api;
})();
