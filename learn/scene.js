// رسوم الواجهة: كود يرسم، وصور الأقسام
const SCENE = (() => {
  const pic = id => `<img class="pic" src="img/${id}.webp" width="720" height="720" alt="" loading="lazy">`;

  // for + forward + turn يرسمون شكل، والأرقام تتغير بالسحب
  function turtle() {
    const el = document.createElement('div');
    el.className = 'win';
    const SHAPES = [['حلزون', 60, 91], ['نجمة', 60, 145], ['زهرة', 110, 119], ['شمس', 90, 172], ['دوامة', 120, 59]];
    el.innerHTML = `<div class="winbar"><i></i><i></i><i></i><span>draw.py</span></div><canvas role="img" aria-label="رسمة يرسمها الكود اللي تحتها"></canvas>
<pre class="tc"><span class="k">for</span> i <span class="k">in</span> <span class="b">range</span>(<output id="t-n"></output>):
    forward(i * <span class="d">2</span>)
    turn(<output id="t-a"></output>)</pre>
<div class="dial"><label>عدد اللفات<input type="range" id="turtle-n" min="6" max="160"></label><label>الزاوية<input type="range" id="turtle-a" min="20" max="179"></label></div>
<div class="shapes">${SHAPES.map((s, i) => `<button type="button" data-i="${i}">${s[0]}</button>`).join('')}</div>`;
    const cv = el.querySelector('canvas'), g = cv.getContext('2d'), N = el.querySelector('#turtle-n'), A = el.querySelector('#turtle-a');
    const COL = ['#ffffff', '#9fb0c9', '#3d78ff', '#dfe5ee', '#6d7b91'];
    let raf = 0;
    const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
    function draw(live) {
      cancelAnimationFrame(raf);
      const n = +N.value, a = +A.value, pts = [[0, 0]];
      el.querySelector('#t-n').textContent = n; el.querySelector('#t-a').textContent = a;
      let x = 0, y = 0, d = 0;
      for (let i = 1; i <= n; i++) { x += Math.cos(d) * i * 2; y += Math.sin(d) * i * 2; pts.push([x, y]); d += a * Math.PI / 180; }
      const W = cv.clientWidth, H = cv.clientHeight, q = devicePixelRatio || 1;
      if (!W) return;
      cv.width = W * q; cv.height = H * q; g.scale(q, q); g.lineWidth = 2.2; g.lineCap = 'round';
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      const k = Math.min((W - 32) / (x1 - x0 || 1), (H - 28) / (y1 - y0 || 1)), ox = W / 2 - (x0 + x1) / 2 * k, oy = H / 2 - (y0 + y1) / 2 * k;
      let i = 1;
      const seg = () => { g.strokeStyle = COL[i % COL.length]; g.beginPath(); g.moveTo(pts[i - 1][0] * k + ox, pts[i - 1][1] * k + oy); g.lineTo(pts[i][0] * k + ox, pts[i][1] * k + oy); g.stroke(); i++; };
      if (!live || calm) { while (i <= n) seg(); return; }
      const step = () => { for (let c = 0; c < 1 + n / 70 && i <= n; c++) seg(); if (i <= n && el.isConnected) raf = requestAnimationFrame(step); };
      step();
    }
    const pick = i => { N.value = SHAPES[i][1]; A.value = SHAPES[i][2]; el.querySelectorAll('.shapes button').forEach((b, k) => b.setAttribute('aria-pressed', k === i)); draw(true); };
    N.oninput = A.oninput = () => { el.querySelectorAll('.shapes button').forEach(b => b.setAttribute('aria-pressed', false)); draw(false); };
    el.querySelector('.shapes').onclick = e => { if (e.target.dataset.i) pick(+e.target.dataset.i); };
    let w = 0;
    const ro = new ResizeObserver(() => { if (cv.clientWidth !== w) { const first = !w; w = cv.clientWidth; first ? pick(2) : draw(false); } });
    ro.observe(cv);
    return el;
  }
  return { pic, turtle };
})();
