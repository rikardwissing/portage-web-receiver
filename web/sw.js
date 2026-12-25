const ROUTE = new URL('home/', self.registration.scope).pathname;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (url.origin === location.origin && url.pathname.startsWith(ROUTE)) event.respondWith(answer(event, url.pathname.slice(ROUTE.length)));
});

const refuse = status => new Response(null, { status });

async function answer({ clientId, request }, id) {
  const page = clientId && await self.clients.get(clientId);
  if (!page || !/^[0-9a-f-]+$/.test(id) || !['GET', 'HEAD'].includes(request.method)) return refuse(404);
  const { port1, port2 } = new MessageChannel();
  let started, waiting = null, controller;
  const head = new Promise(resolve => { started = resolve; });
  const over = () => { port1.onmessage = null; port1.close(); if (waiting) waiting(); };
  const body = new ReadableStream({
    start(c) { controller = c; },
    pull() { return new Promise(resolve => { waiting = resolve; port1.postMessage('pull'); }); },
    cancel() { port1.postMessage('stop'); over(); }
  }, { highWaterMark: 0 });
  port1.onmessage = ({ data }) => {
    if (data instanceof Uint8Array) { controller.enqueue(data); if (waiting) waiting(); waiting = null; }
    else if (data.status) started(data);
    else if (data.end) { controller.close(); over(); }
    else if (data.error) { started(data); controller.error(new Error(data.error)); over(); }
  };
  page.postMessage({ type: 'read', id, method: request.method, range: request.headers.get('range') }, [port2]);
  const { status, headers, error } = await head;
  if (error) return refuse(502);
  return new Response(request.method === 'HEAD' || status === 416 ? null : body, { status, headers });
}
