// كونسول جافاسكربت في خيط منفصل
importScripts('acorn.js', 'js-core.js');
postMessage({ type: 'ready' });
onmessage = async ({ data }) => {
  postMessage({ type: 'begin', id: data.id });
  const res = await JSCORE.run({ ...data, live: out => postMessage({ type: 'live', id: data.id, out }) });
  postMessage({ type: 'done', id: data.id, res });
};
