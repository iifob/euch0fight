// يشغّل بايثون الحقيقي (Pyodide) في خيط منفصل، عشان لو علّق الكود ما تعلّق الصفحة
import { loadPyodide } from './pyodide.mjs';

const say = (type, data) => postMessage({ type, ...data });
const total = 18.5e6;
let got = 0, shown = -1;
const realFetch = self.fetch.bind(self);

// يعد البايتات اللي وصلت عشان يطلع التقدم الفعلي
self.fetch = async (...a) => {
  const r = await realFetch(...a);
  if (!r.ok || !r.body) return r;
  const count = new TransformStream({
    transform(chunk, c) {
      got += chunk.byteLength;
      const p = Math.min(99, Math.round(got / total * 100));
      if (p !== shown) say('load', { p: shown = p });
      c.enqueue(chunk);
    }
  });
  return new Response(r.body.pipeThrough(count), { status: r.status, headers: r.headers });
};

const table = Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
const crc = b => { let c = ~0; for (let i = 0; i < b.length; i++) c = table[(c ^ b[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };

// مكتبة بايثون محفوظة كنص مقروء (stdlib.json)، وبايثون يقرأها كملف zip بدون ضغط
function pack(files) {
  const enc = new TextEncoder(), parts = [], dir = [];
  let pos = 0, count = 0, dirSize = 0;
  for (const [name, text] of Object.entries(files)) {
    const n = enc.encode(name), d = enc.encode(text), sum = crc(d);
    const fill = (size, sig, at) => {
      const h = new DataView(new ArrayBuffer(size));
      h.setUint32(0, sig, true);
      h.setUint16(at, 20, true);
      h.setUint16(at + 8, 0, true); h.setUint16(at + 10 - 2, 0, true);
      return h;
    };
    const local = fill(30, 0x04034b50, 4);
    local.setUint16(12, 0x21, true);
    local.setUint32(14, sum, true); local.setUint32(18, d.length, true); local.setUint32(22, d.length, true);
    local.setUint16(26, n.length, true);
    const c = fill(46, 0x02014b50, 6);
    c.setUint16(4, 20, true); c.setUint16(14, 0x21, true);
    c.setUint32(16, sum, true); c.setUint32(20, d.length, true); c.setUint32(24, d.length, true);
    c.setUint16(28, n.length, true); c.setUint32(42, pos, true);
    parts.push(local, n, d); dir.push(c, n);
    pos += 30 + n.length + d.length; dirSize += 46 + n.length; count++;
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, count, true); end.setUint16(10, count, true);
  end.setUint32(12, dirSize, true); end.setUint32(16, pos, true);
  return new Blob([...parts, ...dir, end]);
}

const ready = (async () => {
  const here = new URL('./', import.meta.url).href;
  const [lib, runner] = await Promise.all([
    fetch(here + 'stdlib.json').then(r => r.json()),
    fetch(here + 'runner.txt').then(r => r.text())
  ]);
  const py = await loadPyodide({
    indexURL: here,
    lockFileURL: here + 'lock.json',
    stdLibURL: URL.createObjectURL(pack(lib))
  });
  py.FS.mkdirTree('/work');
  py.runPython(runner + '\nos.chdir("/work")\n');
  return py.globals.get('start');
})();
ready.then(() => say('ready', {}), e => say('fail', { msg: String(e && e.message || e) }));

self.onmessage = async ({ data }) => {
  const start = await ready;
  say('begin', { id: data.id });
  const json = start(data.src, data.inputs || [], data.check || null, !!data.trace, t => say('live', { id: data.id, out: t }));
  say('done', { id: data.id, res: JSON.parse(json) });
};
