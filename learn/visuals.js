// رسوم توضيحية: الترتيب والبحث، المخطط الانسيابي، نمو الخوارزميات
const DEMO = {"code": "prices = [12, 30, 8]\ntotal = 0\nfor p in prices:\n    total = total + p\nprint(\"المجموع\", total)", "res": {"out": "المجموع 50\n", "steps": [{"line": 1, "fn": "", "vars": [], "out": 0, "ret": null}, {"line": 2, "fn": "", "vars": [["prices", "[12, 30, 8]", "list"]], "out": 0, "ret": null}, {"line": 3, "fn": "", "vars": [["prices", "[12, 30, 8]", "list"], ["total", "0", "int"]], "out": 0, "ret": null}, {"line": 4, "fn": "", "vars": [["prices", "[12, 30, 8]", "list"], ["total", "0", "int"], ["p", "12", "int"]], "out": 0, "ret": null}, {"line": 3, "fn": "", "vars": [["prices", "[12, 30, 8]", "list"], ["total", "12", "int"], ["p", "12", "int"]], "out": 0, "ret": null}, {"line": 4, "fn": "", "vars": [["prices", "[12, 30, 8]", "list"], ["total", "12", "int"], ["p", "30", "int"]], "out": 0, "ret": null}, {"line": 3, "fn": "", "vars": [["prices", "[12, 30, 8]", "list"], ["total", "42", "int"], ["p", "30", "int"]], "out": 0, "ret": null}, {"line": 4, "fn": "", "vars": [["prices", "[12, 30, 8]", "list"], ["total", "42", "int"], ["p", "8", "int"]], "out": 0, "ret": null}, {"line": 3, "fn": "", "vars": [["prices", "[12, 30, 8]", "list"], ["total", "50", "int"], ["p", "8", "int"]], "out": 0, "ret": null}, {"line": 5, "fn": "", "vars": [["prices", "[12, 30, 8]", "list"], ["total", "50", "int"], ["p", "8", "int"]], "out": 0, "ret": null}, {"line": 0, "fn": "", "vars": [["prices", "[12, 30, 8]", "list"], ["total", "50", "int"], ["p", "8", "int"]], "out": 11, "ret": null}], "error": null}};

const VISUALS = {
  algo(kinds) {
    const NAMES = { bubble: 'الفقاعات', selection: 'الاختيار', insertion: 'الإدراج', binary: 'البحث الثنائي' };
    const make = {
      bubble(a, f) {
        for (let i = 0; i < a.length; i++) for (let j = 0; j < a.length - 1 - i; j++) {
          const done = k => k >= a.length - i;
          f([j, j + 1], done, `نقارن ${a[j]} مع ${a[j + 1]}`);
          if (a[j] > a[j + 1]) { [a[j], a[j + 1]] = [a[j + 1], a[j]]; f([j, j + 1], done, `${a[j + 1]} أكبر، فبدلناهم`); }
        }
      },
      selection(a, f) {
        for (let i = 0; i < a.length - 1; i++) {
          let m = i;
          for (let j = i + 1; j < a.length; j++) { f([m, j], k => k < i, `الأصغر للحين ${a[m]}، ونقارنه مع ${a[j]}`); if (a[j] < a[m]) m = j; }
          [a[i], a[m]] = [a[m], a[i]];
          f([i], k => k < i, `الأصغر ${a[i]}، حطيناه في مكانه`);
        }
      },
      insertion(a, f) {
        for (let i = 1; i < a.length; i++) {
          let j = i;
          f([j], k => k < i, `ناخذ ${a[i]} وندور مكانه بين اللي قبله`);
          while (j && a[j - 1] > a[j]) { [a[j], a[j - 1]] = [a[j - 1], a[j]]; j--; f([j], k => k <= i && k !== j, `${a[j + 1]} أكبر، فتحرك ${a[j]} لليسار`); }
        }
      },
      binary(a, f, goal) {
        let lo = 0, hi = a.length - 1, n = 0;
        while (lo <= hi) {
          const mid = lo + hi >> 1; n++;
          const off = k => k < lo || k > hi;
          if (a[mid] === goal) { f([mid], null, `المحاولة ${n}: لقينا ${goal}`, off); return; }
          f([mid], null, `المحاولة ${n}: النص ${a[mid]}، و ${goal} ${goal > a[mid] ? 'أكبر، فنرمي اللي على اليسار' : 'أصغر، فنرمي اللي على اليمين'}`, off);
          goal > a[mid] ? lo = mid + 1 : hi = mid - 1;
        }
      }
    };
    const el = document.createElement('div'); el.className = 'viz';
    let kind = kinds[0], frames = [], i = 0, timer = 0;
    el.innerHTML = `${kinds.length > 1 ? `<div class="acts">${kinds.map(k => `<button type="button" data-k="${k}">${NAMES[k]}</button>`).join('')}</div>` : ''}<div class="bars"></div><p class="say" role="status"></p><div class="acts"><button type="button" class="main" data-a="play">شغّل</button><button type="button" data-a="back">السابق</button><button type="button" data-a="next">التالي</button><button type="button" data-a="new">أرقام جديدة</button></div>`;
    const show = () => {
      const f = frames[i];
      el.querySelector('.bars').innerHTML = f.a.map((v, k) => `<i class="${f.on.includes(k) ? 'a' : f.done?.(k) ? 'z' : f.off?.(k) ? 'x' : ''}" style="height:${20 + v * .8}%">${v}</i>`).join('');
      el.querySelector('.say').textContent = f.say;
      el.querySelector('[data-a=back]').disabled = !i;
      el.querySelector('[data-a=next]').disabled = i === frames.length - 1;
      el.querySelectorAll('[data-k]').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === kind));
    };
    const halt = () => { clearInterval(timer); timer = 0; el.querySelector('[data-a=play]').textContent = 'شغّل'; };
    const fresh = first => {
      halt(); i = 0; frames = [];
      let a = first ? [62, 25, 91, 40, 13, 77, 54] : Array.from({ length: 7 }, () => 5 + Math.floor(Math.random() * 90));
      const find = kind === 'binary';
      if (find) { a = [...new Set(a)].sort((x, y) => x - y); }
      const goal = a[find && first ? 4 : Math.floor(Math.random() * a.length)];
      frames.push({ a: [...a], on: [], say: find ? `ندور الرقم ${goal} في قائمة مرتبة` : 'القائمة قبل الترتيب' });
      make[kind](a, (on, done, say, off) => frames.push({ a: [...a], on, done, off, say }), goal);
      if (!find) frames.push({ a: [...a], on: [], done: () => true, say: `خلصنا بعد ${frames.length - 1} خطوة` });
      show();
    };
    el.addEventListener('click', e => {
      const { a, k } = e.target.dataset;
      if (k) { kind = k; fresh(true); }
      if (a === 'new') fresh();
      if (a === 'next') { halt(); i++; show(); }
      if (a === 'back') { halt(); i--; show(); }
      if (a === 'play') {
        if (timer) return halt();
        if (i === frames.length - 1) i = 0;
        e.target.textContent = 'وقّف';
        timer = setInterval(() => { if (!el.isConnected || i >= frames.length - 1) return halt(); i++; show(); }, 750);
      }
    });
    fresh(true);
    return el;
  },

  flow() {
    const el = document.createElement('div'); el.className = 'viz';
    const t = (x, y, s) => `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central">${s}</text>`;
    el.innerHTML = `<svg viewBox="0 0 440 400" role="img" aria-label="مخطط: بداية، ثم إدخال الحرارة، ثم سؤال هل هي أكثر من 40، نعم تطبع حر شديد، ولا تطبع الجو مقبول، ثم نهاية" font-family="IBM Plex Sans Arabic,system-ui" font-size="15" direction="rtl" fill="currentColor">
<defs><marker id="ar" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 8 4 0 8z" fill="currentColor"/></marker></defs>
<g fill="none" stroke="currentColor" stroke-width="2" marker-end="url(#ar)"><path d="M220 48V72"/><path d="M220 116V140"/><path d="M308 190H350V250"/><path d="M132 190H90V250"/></g>
<g fill="none" stroke="currentColor" stroke-width="2"><path d="M350 294V326H90V294"/></g><path d="M220 326V346" stroke="currentColor" stroke-width="2" marker-end="url(#ar)"/>
<g stroke="currentColor" stroke-width="2" fill="var(--bg)"><rect x="160" y="8" width="120" height="40" rx="20"/><path d="M150 74H310L290 116H130z"/><rect x="280" y="252" width="140" height="42"/><rect x="20" y="252" width="140" height="42"/><rect x="160" y="350" width="120" height="40" rx="20"/></g>
<path d="M220 142 308 190 220 238 132 190z" fill="#3d78ff"/>
${t(220, 28, 'بداية')}${t(220, 95, 'اقرأ الحرارة')}<g fill="#fff" font-weight="600">${t(220, 190, 'أكثر من 40؟')}</g>${t(350, 273, 'اطبع حر شديد')}${t(90, 273, 'اطبع الجو مقبول')}${t(332, 176, 'نعم')}${t(108, 176, 'لا')}${t(220, 370, 'نهاية')}</svg>`;
    return el;
  },

  bigo() {
    const el = document.createElement('div'); el.className = 'viz';
    const rows = [['O(1)', () => 1], ['O(log n)', n => Math.ceil(Math.log2(n))], ['O(n)', n => n], ['O(n log n)', n => Math.round(n * Math.log2(n))], ['O(n²)', n => n * n], ['O(2ⁿ)', n => 2 ** n]];
    const show = n => {
      const top = n * n;
      el.innerHTML = `<div class="acts">${[4, 8, 16, 32].map(k => `<button type="button" data-n="${k}" aria-pressed="${k === n}">${k} عنصر</button>`).join('')}</div>` + rows.map(([name, f]) => {
        const v = f(n), over = v > top;
        return `<div class="row ${over ? 'big' : ''}"><b>${name}</b><div><i style="width:${Math.min(60, v / top * 60)}%"></i><span dir="rtl">${v.toLocaleString('en')} خطوة${over ? ' وأكثر من الشاشة' : ''}</span></div></div>`;
      }).join('');
    };
    el.addEventListener('click', e => { if (e.target.dataset.n) show(+e.target.dataset.n); });
    show(8);
    return el;
  },

  // رحلة فتح موقع، خطوة خطوة
  packet() {
    const S = [['DNS', 'جهازك يسأل: وش عنوان n5bh.pages.dev؟', 0], ['DNS', 'الرد: هذا رقم الـ IP', 1], ['TCP', 'SYN: ودي أتصل على المنفذ 443', 0], ['TCP', 'SYN-ACK: تمام، جاهز', 1], ['TCP', 'ACK: نبدأ', 0], ['TLS', 'السيرفر يرسل شهادته وتتفقون على مفتاح', 1], ['HTTP', 'الطلب، مشفر: أعطني الصفحة الرئيسية', 0], ['HTTP', 'الرد 200، مشفر: تفضل الصفحة', 1]];
    const el = document.createElement('div'); el.className = 'viz pk'; let i = 0;
    const show = () => { el.innerHTML = `<div class="ends"><b>جهازك</b><b>السيرفر</b></div><ol>${S.slice(0, i + 1).map(([p, t, back], k) => `<li class="${back ? 'back' : ''} ${k === i ? 'new' : ''}"><b dir="ltr">${p}</b><span>${t}</span></li>`).join('')}</ol><div class="acts"><button type="button" class="main" ${i === S.length - 1 ? 'disabled' : ''}>التالي</button><button type="button">من البداية</button></div>`; const [n, a] = el.querySelectorAll('button'); n.onclick = () => { i++; show(); el.querySelector('button').focus({ preventScroll: true }); }; a.onclick = () => { i = 0; show(); }; };
    show(); return el;
  },

  // اصطد العلامات المشبوهة في رسالة تصيد
  phish() {
    const P = [['من: ', 0], ['support@bank-sa.help-center.net', 'الدومين الحقيقي help-center.net، مو البنك'], ['\nالموضوع: ', 0], ['عاجل: حسابك بيتوقف خلال ساعة', 'استعجال وتخويف عشان ما تفكر'], ['\n\n', 0], ['عزيزي العميل،', 'تحية عامة. البنك يعرف اسمك'], ['\nلاحظنا دخول جديد على حسابك. ', 0], ['أكد رقمك السري ورمز التحقق', 'ولا بنك يطلب الرقم السري أو الرمز'], [' من الرابط:\n', 0], ['http://bank-sa.help-center.net/verify', 'نفس الدومين المزور، وبدون HTTPS بعد'], ['\n\nمع التحية، خدمة العملاء', 0]];
    const el = document.createElement('div'); el.className = 'viz ph'; let n = 0; const all = P.filter(x => x[1]).length;
    el.innerHTML = `<div class="mail">${P.map(([t, w], k) => w ? `<button type="button" data-k="${k}" dir="auto">${esc(t)}</button>` : esc(t)).join('')}</div><p class="say" role="status">لقيت 0 من ${all}</p>`;
    el.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) { if (e.target.closest('.mail')) el.querySelector('.say').textContent = `هذا الجزء عادي، دوّر غيره. لقيت ${n} من ${all}`; return; } if (!b.classList.contains('hit')) { b.classList.add('hit'); n++; } el.querySelector('.say').textContent = `${P[b.dataset.k][1]}. ${n === all ? 'لقيتها كلها، ممتاز!' : `لقيت ${n} من ${all}`}`; };
    return el;
  }
};
