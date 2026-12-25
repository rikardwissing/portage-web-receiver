(() => {
'use strict';
const WORKER = 'worker.js?b9d6db2bb849';
const VAULT = 'portage-web-home';

const vault = {
  open() {
    if (!this.opening) this.opening = new Promise((resolve, reject) => {
      const asked = indexedDB.open(VAULT, 1);
      asked.onupgradeneeded = () => { asked.result.createObjectStore('lock'); asked.result.createObjectStore('sealed'); };
      asked.onsuccess = () => resolve(asked.result);
      asked.onerror = () => reject(asked.error);
    });
    return this.opening;
  },
  async run(store, mode, work) {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const all = db.transaction(store, mode), asked = work(all.objectStore(store));
      all.oncomplete = () => resolve(asked.result);
      all.onerror = all.onabort = () => reject(all.error);
    });
  },
  async key() {
    const found = await this.run('lock', 'readonly', store => store.get('key'));
    if (found) return found;
    const made = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    await this.run('lock', 'readwrite', store => store.put(made, 'key'));
    return made;
  },
  async put(name, value) {
    const iv = crypto.getRandomValues(new Uint8Array(12)), plain = new TextEncoder().encode(JSON.stringify(value));
    const sealed = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(name) }, await this.key(), plain);
    await this.run('sealed', 'readwrite', store => store.put({ iv, sealed }, name));
  },
  async get(name) {
    try {
      const found = await this.run('sealed', 'readonly', store => store.get(name));
      if (!found) return null;
      const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: found.iv, additionalData: new TextEncoder().encode(name) }, await this.key(), found.sealed);
      return JSON.parse(new TextDecoder().decode(plain));
    } catch { return null; }
  },
  remove(name) { return this.run('sealed', 'readwrite', store => store.delete(name)); },
  async wipe() {
    const db = await this.open();
    db.close(); this.opening = null;
    await new Promise(resolve => { const asked = indexedDB.deleteDatabase(VAULT); asked.onsuccess = asked.onerror = asked.onblocked = resolve; });
  }
};
class Lost extends Error {}

const trust = self.trustedTypes ? trustedTypes.createPolicy('portage', {
  createScriptURL: url => { if (url !== 'sw.js' && !url.startsWith(`blob:${location.origin}/`)) throw new TypeError('refused'); return url; }
}) : { createScriptURL: url => url };
function startWorker() {
  const script = JSON.stringify(new URL(WORKER, document.baseURI).href);
  const url = URL.createObjectURL(new Blob([`importScripts(self.trustedTypes ? trustedTypes.createPolicy('portage', { createScriptURL: url => url }).createScriptURL(${script}) : ${script});`], { type: 'text/javascript' }));
  return new Worker(trust.createScriptURL(url));
}

const link = {
  waiting: new Map(), films: new Map(), on: {}, next: 1, worker: null, up: false,
  start() {
    this.worker = startWorker();
    this.worker.onmessage = ({ data }) => this.told(data);
    navigator.serviceWorker.addEventListener('message', ({ data, ports }) => {
      if (data && data.type === 'read' && ports[0]) this.worker.postMessage({ type: 'read', id: data.id, range: data.range, method: data.method }, [ports[0]]);
    });
    navigator.serviceWorker.startMessages();
  },
  told(data) {
    const call = this.waiting.get(data.id), film = this.films.get(data.id);
    if (data.type === 'link') this.up = data.up;
    if (data.type === 'answer') { this.waiting.delete(data.id); call && call.resolve(data); }
    else if (data.type === 'lost') { this.waiting.delete(data.id); call && call.reject(new Lost()); }
    else if (data.type === 'head') { if (call && data.status !== 200) { this.drop(data.id); call.reject(Object.assign(new Error('refused'), { status: data.status })); } }
    else if (data.type === 'part') call && call.part(data.bytes);
    else if (data.type === 'end') { this.waiting.delete(data.id); call && call.resolve(); }
    else if (data.type === 'met') film && film.met(data);
    else if (data.type === 'refused') { this.films.delete(data.id); film && film.refused(data.status); }
    else if (this.on[data.type]) this.on[data.type](data);
  },
  send(message) { this.worker.postMessage(message); },
  drop(id) { this.waiting.delete(id); this.send({ type: 'abort', id }); },
  call(message, { signal, part, patience } = {}) {
    const id = this.next++;
    let timer;
    return new Promise((resolve, reject) => {
      const stop = reason => { if (!this.waiting.has(id)) return; this.drop(id); reject(reason); };
      if (signal && signal.aborted) return reject(signal.reason);
      this.waiting.set(id, { resolve, reject, part });
      this.send({ type: 'call', id, ...message });
      if (signal) signal.addEventListener('abort', () => stop(signal.reason), { once: true });
      if (patience) timer = setTimeout(() => stop(new Lost()), patience);
    }).finally(() => clearTimeout(timer));
  },
  film(path, kind) {
    const id = crypto.randomUUID();
    return {
      url: `home/${id}`,
      met: new Promise((met, refused) => {
        this.films.set(id, { met, refused: status => refused(Object.assign(new Error('refused'), { status })) });
        this.send({ type: 'film', id, path, kind });
      }),
      close: () => { this.films.delete(id); this.send({ type: 'close', id }); }
    };
  },
  bridge() {
    if (!this.bridging) this.bridging = (async () => {
      const script = new URL('sw.js', document.baseURI).href, ours = () => (navigator.serviceWorker.controller || {}).scriptURL === script;
      await navigator.serviceWorker.register(trust.createScriptURL('sw.js'), { updateViaCache: 'none' });
      if (!ours()) await new Promise((resolve, reject) => {
        const check = () => { if (ours()) resolve(); };
        navigator.serviceWorker.addEventListener('controllerchange', check);
        setTimeout(() => { check(); reject(new Error('no bridge')); }, 8000);
      });
    })().catch(error => { this.bridging = null; throw error; });
    return this.bridging;
  }
};
const TICKS = 10000000, QUICK = 25000;
const FIELDS = 'fields=ProductionYear&enableImageTypes=Primary,Backdrop,Thumb&imageTypeLimit=1&enableTotalRecordCount=false';

const jellyfin = {
  server: null,
  use(server) {
    this.server = server;
    link.send({ type: 'server', server: server && { host: server.host, port: server.port, base: server.base, auth: this.auth(server.token) } });
  },
  auth(token) {
    const parts = { Client: 'Portage', Device: 'Web browser', DeviceId: this.device, Version: '1.0' };
    if (token) parts.Token = token;
    return 'MediaBrowser ' + Object.entries(parts).map(([name, value]) => `${name}="${encodeURIComponent(value)}"`).join(', ');
  },
  async ask(path, { method, body, server, patience = QUICK, signal } = {}) {
    const answer = await link.call({
      path, method, server, body: body && JSON.stringify(body), headers: body ? { 'Content-Type': 'application/json' } : {}
    }, { patience, signal });
    if (answer.status === 401 && this.server && !server) this.expired();
    if (answer.status < 200 || answer.status > 299) throw Object.assign(new Error('refused'), { status: answer.status });
    return /json/.test(answer.kind) && answer.body.byteLength ? JSON.parse(new TextDecoder().decode(answer.body)) : null;
  },
  expired() {},
  me(more) { return `userId=${encodeURIComponent(this.server.user)}&${more || ''}`; },
  meet(server) { return this.ask('/System/Info/Public', { server: { ...server, auth: this.auth() }, patience: 12000 }); },
  signIn(server, name, password) { return this.ask('/Users/AuthenticateByName', { method: 'POST', body: { Username: name, Pw: password }, server: { ...server, auth: this.auth() } }); },
  quickOffered(server) { return this.ask('/QuickConnect/Enabled', { server: { ...server, auth: this.auth() } }); },
  quickStart(server) { return this.ask('/QuickConnect/Initiate', { method: 'POST', server: { ...server, auth: this.auth() } }); },
  quickState(server, secret) { return this.ask(`/QuickConnect/Connect?secret=${encodeURIComponent(secret)}`, { server: { ...server, auth: this.auth() } }); },
  quickSignIn(server, secret) { return this.ask('/Users/AuthenticateWithQuickConnect', { method: 'POST', body: { Secret: secret }, server: { ...server, auth: this.auth() } }); },
  signOut() { return this.ask('/Sessions/Logout', { method: 'POST', patience: 3000 }); },

  async resume() { return (await this.ask(`/UserItems/Resume?${this.me()}limit=16&mediaTypes=Video&${FIELDS}`)).Items; },
  async latest(type) {
    const by = type === 'Series' ? 'DateLastContentAdded,DateCreated' : 'DateCreated';
    return (await this.ask(`/Items?${this.me()}recursive=true&includeItemTypes=${type}&sortBy=${by}&sortOrder=Descending&limit=18&${FIELDS}`)).Items;
  },
  async all(type, from, count) { return (await this.ask(`/Items?${this.me()}recursive=true&includeItemTypes=${type}&sortBy=SortName&startIndex=${from}&limit=${count}&${FIELDS}`)).Items; },
  async search(text, signal) { return (await this.ask(`/Items?${this.me()}recursive=true&searchTerm=${encodeURIComponent(text)}&includeItemTypes=Movie,Series,Episode&limit=40&${FIELDS}`, { signal })).Items; },
  item(id) { return this.ask(`/Items/${encodeURIComponent(id)}?${this.me()}`); },
  async seasons(id) { return (await this.ask(`/Shows/${encodeURIComponent(id)}/Seasons?${this.me()}`)).Items; },
  async episodes(id, season) { return (await this.ask(`/Shows/${encodeURIComponent(id)}/Episodes?${this.me()}seasonId=${encodeURIComponent(season)}&fields=Overview&enableImageTypes=Primary&imageTypeLimit=1`)).Items; },
  async nextEpisode(id) { return ((await this.ask(`/Shows/NextUp?${this.me()}seriesId=${encodeURIComponent(id)}&enableResumable=true&limit=1`)).Items || [])[0]; },

  playback(id, { server, bitrate, source }, signal) {
    return this.ask(`/Items/${encodeURIComponent(id)}/PlaybackInfo?${this.me()}`, {
      method: 'POST', patience: 0, signal,
      body: {
        UserId: this.server.user, MediaSourceId: source, MaxStreamingBitrate: bitrate || 200000000, SubtitleStreamIndex: -1, AutoOpenLiveStream: true,
        EnableDirectPlay: !server, EnableDirectStream: !server, EnableTranscoding: true, AllowVideoStreamCopy: true, AllowAudioStreamCopy: true, DeviceProfile: deviceProfile(bitrate)
      }
    });
  },
  report(event, body) { return this.ask(`/Sessions/Playing${event}`, { method: 'POST', body }).catch(() => {}); },
  stopServer(session) { return this.ask(`/Videos/ActiveEncodings?deviceId=${encodeURIComponent(this.device)}&playSessionId=${encodeURIComponent(session)}`, { method: 'DELETE' }).catch(() => {}); },
  async making(session) {
    const mine = (await this.ask(`/Sessions?deviceId=${encodeURIComponent(this.device)}`)).find(s => s.TranscodingInfo && (!s.PlayState || !s.PlayState.PlaySessionId || s.PlayState.PlaySessionId === session));
    return mine && mine.TranscodingInfo;
  },
  picture(item, shape, width) {
    const tags = item.ImageTags || {}, at = (id, kind, tag) => id && tag ? `/Items/${encodeURIComponent(id)}/Images/${kind}?maxWidth=${width}&quality=88&tag=${encodeURIComponent(tag)}` : null;
    const primary = at(item.Id, 'Primary', tags.Primary), backdrop = at(item.Id, 'Backdrop/0', (item.BackdropImageTags || [])[0]) || at(item.ParentBackdropItemId, 'Backdrop/0', (item.ParentBackdropImageTags || [])[0]);
    if (shape === 'poster') return item.Type === 'Episode' ? at(item.SeriesId, 'Primary', item.SeriesPrimaryImageTag) || primary : primary;
    if (shape === 'still') return item.Type === 'Episode' ? primary || backdrop : at(item.Id, 'Thumb', tags.Thumb) || backdrop || primary;
    return backdrop || at(item.Id, 'Thumb', tags.Thumb);
  }
};
const Media = self.ManagedMediaSource || self.MediaSource;
const tester = document.createElement('video');
const files = type => tester.canPlayType(type) !== '', streams = type => !!Media && Media.isTypeSupported(type);
const H264 = [[52, '34'], [51, '33'], [50, '32'], [42, '2A'], [41, '29'], [40, '28'], [32, '20'], [31, '1F'], [30, '1E']], HEVC = [186, 183, 180, 156, 153, 150, 123, 120, 93, 90];
const SOUNDS = [['aac', 'mp4a.40.2'], ['ac3', 'ac-3'], ['eac3', 'ec-3'], ['mp3', 'mp4a.6B'], ['flac', 'fLaC'], ['opus', 'Opus'], ['alac', 'alac'], ['dts', 'dtsc']];
let ranges = ['SDR'];

function codecs(can, box) {
  const type = codec => can(`${box}; codecs="${codec}"`), found = {};
  const h264 = H264.find(([, hex]) => type('avc1.6400' + hex)), hevc = HEVC.find(level => type(`hvc1.1.6.L${level}.B0`)), ten = HEVC.find(level => type(`hvc1.2.4.L${level}.B0`));
  if (h264) found.h264 = { level: h264[0], profiles: ['high', 'main', 'constrained baseline', 'baseline', 'constrained high'].concat(type('avc1.6E0028') ? 'high 10' : []) };
  if (hevc) found.hevc = { level: Math.max(hevc, ten || 0), profiles: ['main'].concat(ten ? 'main 10' : []), tags: ['hvc1'].concat(type('hev1.1.6.L93.B0') ? 'hev1' : [], type('dvh1.05.06') ? 'dvh1' : [], type('dvhe.05.06') ? 'dvhe' : []) };
  if (type('av01.0.08M.08')) found.av1 = { level: 15, profiles: ['main'] };
  if (type('vp09.00.40.08')) found.vp9 = { profiles: ['Profile 0'].concat(type('vp09.02.40.10') ? 'Profile 2' : []) };
  return found;
}
const sounds = (can, box) => SOUNDS.filter(([, codec]) => can(`${box}; codecs="${codec}"`)).map(([name]) => name);

async function learnRanges() {
  const video = { contentType: 'video/mp4; codecs="hvc1.2.4.L153.B0"', width: 3840, height: 2160, bitrate: 20000000, framerate: 24, colorGamut: 'rec2020' };
  const can = async more => { try { return (await navigator.mediaCapabilities.decodingInfo({ type: 'file', video: { ...video, ...more } })).supported; } catch { return false; } };
  const [pq, hlg] = await Promise.all([can({ transferFunction: 'pq', hdrMetadataType: 'smpteSt2086' }), can({ transferFunction: 'hlg' })]);
  const vision = files('video/mp4; codecs="dvh1.05.06"') || files('video/mp4; codecs="dvh1.08.07"');
  ranges = ['SDR', 'DOVIWithSDR'].concat(pq ? ['HDR10', 'HDR10Plus', 'DOVIWithHDR10', 'DOVIWithHDR10Plus'] : [], hlg ? ['HLG', 'DOVIWithHLG'] : [], vision ? ['DOVI'] : []);
}

function deviceProfile(bitrate = 200000000) {
  const boxes = [['mp4,m4v,mov', 'video/mp4'], ['mkv', 'video/x-matroska'], ['webm', 'video/webm']], seen = {};
  const direct = boxes.map(([names, type]) => {
    const video = codecs(files, type), audio = sounds(files, type);
    Object.assign(seen, video);
    return { Type: 'Video', Container: names, VideoCodec: Object.keys(video).join(), AudioCodec: audio.join() };
  }).filter(profile => profile.VideoCodec && profile.AudioCodec);
  const made = codecs(streams, 'video/mp4'), rule = (Condition, Property, Value) => ({ Condition, Property, Value: String(Value), IsRequired: false });
  const limits = { ...seen, ...made };
  return {
    MaxStreamingBitrate: bitrate, MaxStaticBitrate: 200000000, DirectPlayProfiles: direct,
    TranscodingProfiles: [{
      Type: 'Video', Container: 'mp4', Protocol: 'hls', Context: 'Streaming', VideoCodec: ['h264', 'hevc', 'av1', 'vp9'].filter(name => made[name]).join(),
      AudioCodec: sounds(streams, 'audio/mp4').join(), MaxAudioChannels: '6', MinSegments: 1, BreakOnNonKeyFrames: false, EnableAudioVbrEncoding: true
    }],
    CodecProfiles: Object.entries(limits).map(([codec, { level, profiles, tags }]) => ({
      Type: 'Video', Codec: codec, Conditions: [rule('EqualsAny', 'VideoProfile', profiles.join('|')), rule('EqualsAny', 'VideoRangeType', ranges.join('|'))]
        .concat(level ? rule('LessThanEqual', 'VideoLevel', level) : [], tags ? rule('EqualsAny', 'VideoCodecTag', tags.join('|')) : [])
    })),
    SubtitleProfiles: [{ Format: 'vtt', Method: 'External' }]
  };
}
const HOLDERS = new Set(['moov', 'trak', 'mdia', 'minf', 'stbl', 'moof', 'traf']);

function eachBox(bytes, visit, start = 0, end = bytes.length) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let at = start;
  while (at + 8 <= end) {
    let size = view.getUint32(at), head = 8;
    const name = String.fromCharCode(bytes[at + 4], bytes[at + 5], bytes[at + 6], bytes[at + 7]);
    if (size === 1 && at + 16 <= end) { size = Number(view.getBigUint64(at + 8)); head = 16; }
    if (size === 0) size = end - at;
    if (size < head || at + size > end) return;
    visit(name, at + head, at + size, view);
    if (HOLDERS.has(name)) eachBox(bytes, visit, at + head, at + size);
    at += size;
  }
}

const twoHex = n => n.toString(16).padStart(2, '0');
function hevcName(tag, bytes, at) {
  const first = bytes[at + 1], space = ['', 'A', 'B', 'C'][first >> 6], more = [];
  let compatible = 0;
  for (let i = 0; i < 32; i++) if (bytes[at + 2 + (i >> 3)] >> 7 - (i & 7) & 1) compatible |= 1 << i;
  for (let i = 0; i < 6; i++) more.push(bytes[at + 6 + i].toString(16).toUpperCase());
  while (more.length && more[more.length - 1] === '0') more.pop();
  return [tag, space + (first & 31), (compatible >>> 0).toString(16).toUpperCase(), (first >> 5 & 1 ? 'H' : 'L') + bytes[at + 12], ...more].join('.');
}
function soundName(tag, bytes, from, to) {
  if (tag !== 'mp4a') return tag;
  for (let i = from; i < to - 4; i++) if (bytes[i] === 4 && i + 14 < to) {
    let at = i + 1;
    while (bytes[at] & 128) at++;
    const kind = bytes[at + 1];
    if (kind !== 0x40 && kind !== 0x6b && kind !== 0x69) continue;
    if (kind !== 0x40) return 'mp4a.' + twoHex(kind).toUpperCase();
    for (let j = at + 14; j < to - 1; j++) if (bytes[j] === 5) {
      let k = j + 1;
      while (bytes[k] & 128) k++;
      const type = bytes[k + 1] >> 3;
      return 'mp4a.40.' + (type === 31 ? 32 + ((bytes[k + 1] & 7) << 3 | bytes[k + 2] >> 5) : type);
    }
    return 'mp4a.40.2';
  }
  return 'mp4a.40.2';
}

function readStart(bytes) {
  const tracks = [];
  let track = null;
  eachBox(bytes, (name, from, to, view) => {
    if (name === 'trak') tracks.push(track = { id: 0, scale: 0, kind: '', codec: '' });
    else if (!track) return;
    else if (name === 'tkhd') track.id = view.getUint32(from + (bytes[from] ? 20 : 12));
    else if (name === 'mdhd') track.scale = view.getUint32(from + (bytes[from] ? 20 : 12));
    else if (name === 'hdlr') track.kind = String.fromCharCode(...bytes.subarray(from + 8, from + 12));
    else if (name === 'stsd') {
      const at = from + 8, end = Math.min(to, at + view.getUint32(at)), tag = String.fromCharCode(...bytes.subarray(at + 4, at + 8));
      track.codec = tag;
      if (track.kind === 'soun') track.codec = soundName(tag, bytes, at + 36, end);
      else eachBox(bytes, (inner, a) => {
        if (inner === 'avcC') track.codec = `${tag}.${twoHex(bytes[a + 1])}${twoHex(bytes[a + 2])}${twoHex(bytes[a + 3])}`;
        if (inner === 'hvcC' && !/^dv/.test(track.codec)) track.codec = hevcName(tag, bytes, a);
        if ((inner === 'dvcC' || inner === 'dvvC') && /^dv/.test(tag)) track.codec = `${tag}.${String(bytes[a + 2] >> 1).padStart(2, '0')}.${String((bytes[a + 2] & 1) << 5 | bytes[a + 3] >> 3).padStart(2, '0')}`;
        if (inner === 'av1C') { const p = bytes[a + 1], q = bytes[a + 2]; track.codec = `av01.${p >> 5}.${String(p & 31).padStart(2, '0')}${q & 128 ? 'H' : 'M'}.${q & 64 ? '10' : '08'}`; }
        if (inner === 'vpcC') track.codec = `vp09.${[bytes[a + 4], bytes[a + 5], bytes[a + 6] >> 4].map(n => String(n).padStart(2, '0')).join('.')}`;
      }, at + 86, end);
    }
  });
  return tracks.filter(({ kind, codec }) => codec && (kind === 'vide' || kind === 'soun'));
}

function startsAt(bytes, tracks) {
  let id = 0, time = null;
  eachBox(bytes, (name, from, to, view) => {
    if (name === 'tfhd') id = view.getUint32(from + 4);
    if (name !== 'tfdt') return;
    const long = bytes[from] === 1;
    let value = long ? view.getBigInt64(from + 4) : BigInt(view.getInt32(from + 4));
    if (value < 0n) { value = 0n; if (long) view.setBigInt64(from + 4, 0n); else view.setInt32(from + 4, 0); }
    const track = tracks.find(t => t.id === id);
    if (track && (track.kind === 'vide' || time === null) && track.scale) time = Number(value) / track.scale;
  });
  return time;
}
function firstMoofEnd(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let at = 0;
  while (at + 8 <= bytes.length) {
    const size = view.getUint32(at), name = String.fromCharCode(...bytes.subarray(at + 4, at + 8));
    if (size < 8) return -1;
    if (name === 'moof') return at + size <= bytes.length ? at + size : -1;
    at += size;
  }
  return -1;
}
const ENOUGH = 40, LOW = 10, KEPT = 10, STEP = 0.35, TRIES = 6, WATCHED = ['loadedmetadata', 'seeked', 'timeupdate'];

function readPlaylist(text, base) {
  const segments = [];
  let start = 0, length = 0, map = null, variant = null, stream = false;
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (line.startsWith('#EXTINF:')) length = parseFloat(line.slice(8)) || 0;
    else if (line.startsWith('#EXT-X-MAP:')) map = (/URI="([^"]+)"/.exec(line) || [])[1];
    else if (line.startsWith('#EXT-X-STREAM-INF:')) stream = true;
    else if (line && line[0] !== '#') {
      const url = new URL(line, base), path = url.pathname + url.search;
      if (stream) { variant = variant || path; stream = false; } else { segments.push({ path, start, length }); start += length; }
    }
  }
  const url = map && new URL(map, base);
  return { segments, variant, map: url && url.pathname + url.search, length: start };
}

class Feeder {
  constructor(video, path, { length, at, on }) {
    this.video = video; this.path = path; this.length = length; this.on = on; this.target = at;
    this.ends = new Map(); this.life = new AbortController(); this.job = null; this.next = -1; this.queue = []; this.landing = null; this.over = false;
    this.media = new Media(); this.address = URL.createObjectURL(this.media);
    video.disableRemotePlayback = true;
    this.run = this.run.bind(this); this.seek = this.seek.bind(this);
    this.media.addEventListener('sourceopen', () => this.open().catch(error => this.fail(error)), { once: true });
    video.src = this.address;
  }
  async text(path) {
    for (let tries = 0; ; tries++) try {
      const { status, body } = await link.call({ path }, { signal: this.life.signal });
      if (status === 200) return new TextDecoder().decode(body);
      throw Object.assign(new Error('refused'), { status });
    } catch (error) { await this.again(error, tries); }
  }
  async again(error, tries) {
    if (this.life.signal.aborted || error.status && (error.status < 500 && error.status !== 429 && error.status !== 404 || tries >= TRIES)) throw error;
    await new Promise(resolve => setTimeout(resolve, Math.min(4000, 300 * 2 ** tries)));
    if (this.life.signal.aborted) throw this.life.signal.reason;
  }
  async open() {
    const base = path => new URL(path, 'http://home');
    let list = readPlaylist(await this.text(this.path), base(this.path));
    if (list.variant) list = readPlaylist(await this.text(list.variant), base(list.variant));
    if (!list.segments.length || !list.map) throw new Error('empty');
    this.segments = list.segments;
    this.head = await this.whole(list.map);
    this.tracks = readStart(this.head);
    const type = `video/mp4; codecs="${this.tracks.map(({ codec }) => codec).join()}"`;
    if (!this.tracks.length || !Media.isTypeSupported(type)) throw Object.assign(new Error('unplayable'), { unplayable: true });
    if (this.over) return;
    this.buffer = this.media.addSourceBuffer(type);
    this.media.duration = this.length || list.length;
    this.buffer.addEventListener('updateend', () => this.flush());
    this.buffer.addEventListener('error', () => { this.broken = true; });
    this.media.addEventListener('startstreaming', this.run);
    this.media.addEventListener('endstreaming', this.run);
    this.video.addEventListener('seeking', this.seek);
    for (const event of WATCHED) this.video.addEventListener(event, this.run);
    this.clock = setInterval(this.run, 1000);
    this.put(this.head);
    this.jump(this.target);
  }
  async whole(path) {
    for (let tries = 0; ; tries++) {
      const parts = [];
      try { await link.call({ path, stream: true }, { signal: this.life.signal, part: bytes => parts.push(bytes) }); return new Uint8Array(await new Blob(parts).arrayBuffer()); }
      catch (error) { await this.again(error, tries); }
    }
  }
  at(time) {
    const found = this.segments.findIndex(({ start, length }) => time < start + length - 0.01);
    return found < 0 ? this.segments.length - 1 : found;
  }
  range(time) {
    const { buffered } = this.buffer;
    for (let i = 0; i < buffered.length; i++) if (time >= buffered.start(i) - STEP && time < buffered.end(i) + 0.1) return [buffered.start(i), buffered.end(i)];
    return null;
  }
  jump(time) {
    if (this.job) this.job.abort();
    this.job = null; this.next = this.at(time); this.landing = { time, tries: 0, sets: 0 };
    this.queue = []; this.reset = true;
    this.flush(); this.run();
  }
  seek() {
    const time = this.video.currentTime;
    if (!this.video.readyState) return;
    if (this.landing && Math.abs(this.landing.time - time) < 0.5) return;
    this.target = time;
    const range = this.range(time);
    if (!range) return this.jump(time);
    this.landing = null; this.follow(range[1]); this.run();
  }
  follow(end) {
    let next = -1;
    for (const [index, stop] of this.ends) if (Math.abs(stop - end) < 0.25) next = Math.max(next, index + 1);
    if (next < 0) next = this.at(end + 0.05);
    if (next === this.next) return;
    if (this.job) { this.job.abort(); this.job = null; this.queue = []; this.reset = true; }
    this.next = next;
  }
  run() {
    if (this.over || !this.buffer) return;
    const time = this.landing ? this.landing.time : this.video.currentTime, range = this.range(time), ahead = range ? range[1] - time : 0;
    if (range && !this.video.seeking && time < range[0]) this.video.currentTime = range[0] + 0.01;
    if (this.job || this.queue.length) return;
    if (this.landing && range) {
      if (!this.video.readyState) return;
      if (Math.abs(this.video.currentTime - time) > STEP && this.landing.sets++ < 5) { this.video.currentTime = time; return; }
      this.landing = null;
    }
    if (!range && !this.landing) { this.step(time); if (!this.landing) return; }
    if (range) { if (this.length - range[1] < 0.5) return this.finish(); this.follow(range[1]); }
    if (this.next >= this.segments.length) return this.finish();
    if (ahead > ENOUGH || ahead > LOW && this.media.streaming === false) return;
    this.load(this.next);
  }
  step(time) {
    const { buffered } = this.buffer;
    for (let i = 0; i < buffered.length; i++) if (buffered.start(i) > time && buffered.start(i) - time < 2) { this.video.currentTime = buffered.start(i) + 0.01; return; }
    this.jump(time);
  }
  finish() {
    if (this.media.readyState === 'open' && !this.buffer.updating && !this.queue.length) this.media.endOfStream();
  }
  async load(index) {
    const job = this.job = new AbortController(), stop = () => job.abort();
    this.life.signal.addEventListener('abort', stop, { once: true });
    for (let tries = 0; ; tries++) {
      let held = [], size = 0, begun = false, start = this.segments[index].start;
      const part = bytes => {
        if (this.job !== job) return;
        if (begun) return this.put(bytes);
        held.push(bytes); size += bytes.length;
        const all = new Uint8Array(size);
        let at = 0;
        for (const piece of held) { all.set(piece, at); at += piece.length; }
        held = [all];
        if (firstMoofEnd(all) < 0) return;
        begun = true; held = []; start = startsAt(all, this.tracks) ?? start;
        this.arrive(index, start);
        if (this.job === job) this.put(all);
      };
      try {
        await link.call({ path: this.segments[index].path, stream: true }, { signal: job.signal, part });
        if (this.job !== job) return;
        this.put(null, () => this.landed(index, start));
        this.next = index + 1; this.job = null;
        return;
      } catch (error) {
        if (job.signal.aborted) return;
        this.reset = true; this.queue = [];
        try { await this.again(error, tries); } catch (last) { return this.life.signal.aborted ? undefined : this.fail(last); }
        if (this.job !== job) return;
      }
    }
  }
  arrive(index, start) {
    const { landing } = this;
    if (!landing || start <= landing.time + STEP || !index || landing.tries >= 5) return;
    const back = Math.max(1, Math.ceil((start - landing.time) / Math.max(1, start / index)));
    landing.tries++;
    this.job.abort(); this.job = null; this.queue = []; this.reset = true;
    this.next = Math.max(0, index - back);
    queueMicrotask(this.run);
  }
  landed(index, start) {
    const range = this.range(start + STEP);
    if (range) this.ends.set(index, range[1]);
    if (this.landing && range && range[1] < this.landing.time) this.landing.tries = 5;
    this.run();
  }
  put(bytes, then) { this.queue.push({ bytes, then }); this.flush(); }
  flush() {
    const { buffer } = this;
    if (this.over || !buffer || buffer.updating) return;
    if (this.broken) return this.fail(new Error('damaged'));
    if (this.media.readyState === 'closed') return this.fail(new Error('closed'));
    if (this.reset) {
      this.reset = false;
      if (this.media.readyState === 'open') buffer.abort();
      this.queue.unshift({ bytes: this.head });
    }
    const item = this.queue[0];
    if (!item) return;
    if (!item.bytes) { this.queue.shift(); item.then(); return this.flush(); }
    try { buffer.appendBuffer(item.bytes); this.queue.shift(); }
    catch (error) {
      if (error.name !== 'QuotaExceededError') return this.fail(error);
      const time = this.video.currentTime, { buffered } = buffer;
      if (buffered.length && buffered.start(0) < time - KEPT) buffer.remove(0, time - KEPT);
      else if (buffered.length && buffered.end(buffered.length - 1) > time + ENOUGH * 2) buffer.remove(time + ENOUGH * 2, Infinity);
      else setTimeout(() => this.flush(), 1000);
    }
  }
  fail(error) { if (this.over || this.life.signal.aborted) return; this.close(); this.on.failed(error); }
  close() {
    if (this.over) return;
    this.over = true; clearInterval(this.clock); this.life.abort(new Lost());
    this.video.removeEventListener('seeking', this.seek); for (const event of WATCHED) this.video.removeEventListener(event, this.run);
    URL.revokeObjectURL(this.address);
  }
}
const REPORT = 10000, SYSTEM = 1000, RESTARTS = 4, STILL = 1, PRODS = 3;
const KINDS = { mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/mp4', webm: 'video/webm', mkv: 'video/x-matroska', matroska: 'video/x-matroska' };

const player = {
  video: null, now: null, numbers: { first: null, seek: null }, on: {},
  attach(video) {
    this.video = video;
    video.addEventListener('loadedmetadata', () => this.ready());
    video.addEventListener('error', () => this.now && !this.now.feeder && this.broke());
    video.addEventListener('seeking', () => this.seeking());
    video.addEventListener('ended', () => this.ended());
    video.addEventListener('play', () => { if (this.now) this.now.playing = true; this.turned(); });
    video.addEventListener('pause', () => { if (this.now && this.now.shown && video.paused && !video.ended && !this.away && !document.hidden) { this.now.playing = false; this.now.paused = performance.now(); } this.turned(); });
    video.addEventListener('timeupdate', () => { if (this.now && !video.seeking) { this.now.last = video.currentTime; this.prod(this.now); } });
    for (const event of ['seeking', 'seeked']) video.addEventListener(event, () => { if (this.now) this.now.framed = video.currentTime; });
    for (const event of ['timeupdate', 'waiting', 'playing', 'seeked', 'progress', 'durationchange', 'canplay']) video.addEventListener(event, () => this.changed());
    video.addEventListener('seeked', () => this.remember());
    setInterval(() => { if (this.now && this.now.shown && !video.paused) this.report(); }, REPORT);
    setInterval(() => { if (!video.paused) this.remember(); }, REPORT / 5);
  },
  turned() { if (this.now && this.now.shown) this.report(); this.changed(); },
  changed() { if (this.on.change) this.on.change(); },
  unlock() { if (!this.unlocked) { this.unlocked = true; this.video.load(); } },
  open(item, { at = 0, server = null, bitrate = 0, playing = true, original = false } = {}) {
    this.close();
    const now = this.now = { item, at, server, bitrate, playing, original, tapped: performance.now(), life: new AbortController(), restarts: 0, shown: false, problem: null, made: null };
    this.numbers.first = this.numbers.seek = null;
    this.begin(now).catch(error => this.stopped(now, error));
    this.changed();
  },
  async begin(now) {
    const { item } = now;
    const info = await this.patiently(now, () => jellyfin.playback(item.Id, { server: now.server === true, bitrate: now.bitrate }, now.life.signal));
    if (this.now !== now) return;
    const source = (info.MediaSources || [])[0];
    if (!source) throw Object.assign(new Error('nothing'), { nothing: true });
    now.source = source; now.session = info.PlaySessionId; now.original = now.original || !!source.SupportsDirectPlay;
    if (now.server === null) now.server = !source.SupportsDirectPlay;
    now.length = (source.RunTimeTicks || item.RunTimeTicks || 0) / TICKS;
    this.changed();
    await this.load(now);
  },
  async patiently(now, work) {
    for (let tries = 0; ; tries++) try { return await work(); } catch (error) {
      if (now.life.signal.aborted || error.status && error.status < 500 || error.status && tries >= 4) throw error;
      await new Promise(resolve => setTimeout(resolve, Math.min(4000, 400 * 2 ** tries)));
      if (this.now !== now) throw now.life.signal.reason || new Lost();
    }
  },
  async load(now) {
    const { source, item } = now;
    this.unload(now);
    now.shown = false;
    if (now.server) {
      if (!source.TranscodingUrl) throw Object.assign(new Error('nothing'), { nothing: true });
      now.feeder = new Feeder(this.video, source.TranscodingUrl, { length: now.length, at: now.at, on: { failed: error => this.now === now && this.broke(error) } });
    } else {
      const container = String(source.Container || 'mp4').split(',').map(name => name.trim()).find(name => KINDS[name]) || 'mp4';
      const film = now.film = link.film(`/Videos/${encodeURIComponent(item.Id)}/stream.${container}?static=true&mediaSourceId=${encodeURIComponent(source.Id)}${source.ETag ? '&tag=' + encodeURIComponent(source.ETag) : ''}`, KINDS[container]);
      await Promise.all([film.met, link.bridge()]);
      if (this.now !== now || now.film !== film) return;
      this.video.disableRemotePlayback = true;
      this.video.src = film.url;
    }
    this.watch(now);
    this.play();
  },
  ready() {
    const { now, video } = this;
    if (!now) return;
    if (!now.feeder && now.at > 0) video.currentTime = Math.min(now.at, video.duration - 1);
    this.play(); this.changed();
  },
  play() {
    const { now, video } = this;
    if (!now || !now.playing) return;
    video.play().catch(error => { if (error.name === 'NotAllowedError' && this.now === now) { now.playing = false; now.needsTap = true; this.changed(); } });
  },
  toggle() {
    const { now, video } = this;
    if (!now) return;
    now.playing = video.paused; now.needsTap = false;
    if (now.playing) { if (video.ended) video.currentTime = 0; this.play(); } else video.pause();
    this.changed();
  },
  watch(now) {
    const { film, feeder } = now;
    const frame = (_, { mediaTime }) => {
      if (this.now !== now || now.film !== film || now.feeder !== feeder) return;
      if (!this.video.seeking) { now.framed = mediaTime; now.prods = 0; }
      if (now.seek && Math.abs(mediaTime - now.seek.to) < 1.5) { this.numbers.seek = performance.now() - now.seek.began; now.seek = null; if (this.on.frame) this.on.frame(); }
      if (!now.shown) {
        now.shown = true; now.restarts = 0;
        if (this.numbers.first === null) this.numbers.first = performance.now() - now.tapped;
        this.report(now.reported ? '/Progress' : ''); now.reported = true;
        if (now.server) this.learn(now);
        if (this.on.frame) this.on.frame();
      }
      this.video.requestVideoFrameCallback(frame);
    };
    now.framed = now.at; now.prods = 0;
    this.video.requestVideoFrameCallback(frame);
  },
  prod(now) {
    const { video } = this, inline = !document.hidden && !video.webkitDisplayingFullscreen && (video.webkitPresentationMode || 'inline') === 'inline';
    if (!inline || video.paused || now.prods >= PRODS || video.currentTime - now.framed < STILL) return;
    now.prods++;
    if (now.seek) now.seek.to = video.currentTime;
    video.currentTime -= 0.1;
  },
  seeking() {
    const { now, video } = this;
    if (!now || !now.shown || !(Math.abs(video.currentTime - now.last) >= 0.5)) return;
    now.seek = { to: video.currentTime, began: now.seek && Math.abs(now.seek.to - video.currentTime) < 0.1 ? now.seek.began : performance.now() };
    this.changed();
  },
  move(to) {
    const { now, video } = this;
    if (!now) return;
    const target = Math.max(0, Math.min(to, (this.length() || to) - 0.5));
    now.at = target;
    if (video.readyState) video.currentTime = target;
    this.changed();
  },
  length() { const { now, video } = this; return now && now.length || (Number.isFinite(video.duration) ? video.duration : 0); },
  time() { const { now, video } = this; return !now ? 0 : now.shown ? video.currentTime : now.at; },
  idle() { const { now, video } = this; return !!now && !now.problem && !now.needsTap && !video.ended && (!now.shown || video.seeking || !video.paused && video.readyState < 3); },
  async learn(now) {
    for (let i = 0; i < 4 && this.now === now && !now.made; i++) {
      await new Promise(resolve => setTimeout(resolve, 1500));
      now.made = await jellyfin.making(now.session).catch(() => null);
      this.changed();
    }
  },
  broke(error) {
    const { now, video } = this;
    if (!now) return;
    const at = this.time(), code = video.error && video.error.code;
    if (error && (error.status || error.unplayable || error.message === 'empty')) return this.stopped(now, error);
    if (!now.shown && now.restarts >= 1 && code !== 2 || now.restarts >= RESTARTS) return this.stopped(now, Object.assign(new Error('unplayable'), { unplayable: true }));
    now.restarts++; now.at = at; now.seek = null;
    this.load(now).catch(failed => this.stopped(now, failed));
    this.changed();
  },
  stopped(now, error) {
    if (this.now !== now || now.life.signal.aborted) return;
    if (error instanceof Lost) { now.at = this.time(); setTimeout(() => this.now === now && this.load(now).catch(e => this.stopped(now, e)), 1000); return; }
    now.at = this.time(); now.problem = error.nothing ? 'nothing' : error.status === 404 ? 'missing' : error.status ? 'refused' : 'unplayable';
    this.unload(now); this.changed();
  },
  choose(server, bitrate = 0) {
    const { now, video } = this;
    if (!now || now.server === server && now.bitrate === bitrate && !now.problem) return;
    const { item, original } = now, at = this.time(), playing = now.playing || !video.paused;
    this.open(item, { at, server, bitrate, playing, original });
  },
  body(now) {
    return {
      ItemId: now.item.Id, MediaSourceId: now.source.Id, PlaySessionId: now.session, PlayMethod: now.server ? 'Transcode' : 'DirectPlay',
      PositionTicks: Math.round(this.time() * TICKS), IsPaused: this.video.paused, CanSeek: true, AudioStreamIndex: now.source.DefaultAudioStreamIndex
    };
  },
  report(event = '/Progress') { const { now } = this; if (now && now.source && now.shown) jellyfin.report(event, this.body(now)); this.remember(); },
  remember() { if (this.now && this.on.place) this.on.place(this.time()); },
  ended() { if (this.now && !this.now.problem) { this.now.playing = false; this.report(); this.changed(); if (this.on.ended) this.on.ended(); } },
  unload(now) {
    if (now.feeder) now.feeder.close();
    if (now.film) now.film.close();
    now.feeder = now.film = null;
  },
  close() {
    const { now, video } = this;
    if (!now) return;
    const last = now.reported && this.body(now);
    this.now = null; now.life.abort(new Lost()); this.unload(now);
    video.pause(); video.removeAttribute('src'); video.load();
    if (last) jellyfin.report('/Stopped', last).then(() => { if (this.on.left) this.on.left(); });
    if (now.server && now.session) jellyfin.stopServer(now.session);
  },
  hidden() { const { now, video } = this; this.away = true; if (now) { now.resume = !video.ended && (now.playing || performance.now() - now.paused < SYSTEM); this.report(); } },
  shown() {
    const { now, video } = this;
    this.away = false;
    if (!now) return;
    if (now.resume) { now.playing = true; if (video.paused && now.shown) this.play(); }
    if (now.feeder) now.feeder.run();
    this.changed();
  }
};
const DRAW = 'http://www.w3.org/2000/svg';
const ICONS = {
  play: ['fill', 'M6,4Q6,2.6 7.5,3.5L20,11Q21.7,12 20,13L7.5,20.5Q6,21.4 6,20Z'],
  pause: ['fill', 'M6,4H10V20H6Z M14,4H18V20H14Z'],
  left: ['line', 'M15,6L9,12L15,18'], right: ['line', 'M9,6L15,12L9,18'], down: ['line', 'M6,9L12,15L18,9'],
  home: ['fill', 'M1.3,10.6L10.6,2.4Q12,1.2 13.4,2.4L17,5.5V4.2Q17,3.8 17.5,3.8H19.2Q19.7,3.8 19.7,4.2V7.9L22.7,10.6Q23.8,11.6 22.8,12.5Q22,13.2 21.1,12.4L20.3,11.7V19.8Q20.3,21.5 18.6,21.5H14.6V15Q14.6,14 13.6,14H10.4Q9.4,14 9.4,15V21.5H5.4Q3.7,21.5 3.7,19.8V11.7L2.9,12.4Q2,13.2 1.2,12.5Q0.2,11.6 1.3,10.6Z'],
  search: ['line', 'M10.5,3.5a7,7 0,1 0,0.01 0 M15.6,15.6L21,21'],
  relay: ['line', 'M9.5,5H14.5M7,8L10.3,15.8M17,8L13.7,15.8 M8,5a2.4,2.4 0,1 0,-4.8 0a2.4,2.4 0,1 0,4.8 0ZM20.8,5a2.4,2.4 0,1 0,-4.8 0a2.4,2.4 0,1 0,4.8 0ZM14.4,19a2.4,2.4 0,1 0,-4.8 0a2.4,2.4 0,1 0,4.8 0Z'],
  rewind: ['line', 'M12,4A9,9 0,1 1,3 13 M12,1L9,4L12,7'], forward: ['line', 'M12,4A9,9 0,1 0,21 13 M12,1L15,4L12,7'],
  expand: ['line', 'M3,9V4H9 M15,4H21V9 M3,15V20H9 M15,20H21V15'],
  checked: ['line', 'M4,12L9,17L20,6'],
  servers: ['line', 'M5,3H19Q21,3 21,5V8Q21,10 19,10H5Q3,10 3,8V5Q3,3 5,3Z M5,14H19Q21,14 21,16V19Q21,21 19,21H5Q3,21 3,19V16Q3,14 5,14Z M7,6.5h0.2 M7,17.5h0.2'],
  devices: ['line', 'M4,4H20Q21,4 21,5V15Q21,16 20,16H4Q3,16 3,15V5Q3,4 4,4Z M8,20H16 M12,16V20'],
  movie: ['line', 'M5,3H19Q21,3 21,5V19Q21,21 19,21H5Q3,21 3,19V5Q3,3 5,3Z M7,3V21 M17,3V21 M3,9H7 M3,15H7 M17,9H21 M17,15H21 M7,12H17'],
  star: ['fill', 'M12,2L15,8.5L22,9.3L16.8,14.4L18.2,21.6L12,18L5.8,21.6L7.2,14.4L2,9.3L9,8.5Z']
};

function icon(name) {
  const svg = document.createElementNS(DRAW, 'svg'), path = document.createElementNS(DRAW, 'path'), [kind, d] = ICONS[name];
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('class', 'icon'); svg.setAttribute('aria-hidden', 'true');
  path.setAttribute('d', d); path.setAttribute('class', kind);
  svg.append(path);
  return svg;
}
function h(tag, props, ...children) {
  const [name, ...classes] = tag.split('.'), node = document.createElement(name || 'div');
  if (classes.length) node.className = classes.join(' ');
  for (const [key, value] of Object.entries(props || {})) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key in node) node[key] = value;
    else node.setAttribute(key, value === true ? '' : value);
  }
  node.append(...children.flat().filter(child => child !== null && child !== undefined && child !== false && child !== ''));
  return node;
}
const button = (label, onclick, kind, glyph) => h(`button.pill${kind ? '.' + kind : ''}`, { type: 'button', onclick }, glyph && icon(glyph), h('span', {}, label));
const spinner = text => h('.waiting', { role: 'status' }, h('.spinner'), text && h('span', {}, text));

const pictures = {
  held: new Map(), wanted: new WeakMap(),
  eye: new IntersectionObserver(entries => { for (const { isIntersecting, target } of entries) if (isIntersecting) { pictures.eye.unobserve(target); pictures.load(target); } }, { rootMargin: '300px', scrollMargin: '300px' }),
  make(path, shape) {
    const frame = h(`.art.${shape}`, {}, icon('movie'));
    if (path) { this.wanted.set(frame, path); this.eye.observe(frame); }
    return frame;
  },
  async load(frame) {
    const path = this.wanted.get(frame);
    let url = this.held.get(path);
    if (url) this.held.delete(path);
    else try {
      const { status, kind, body } = await link.call({ path, picture: true });
      if (status !== 200 || !kind.startsWith('image/')) return;
      url = URL.createObjectURL(new Blob([body], { type: kind }));
    } catch { return; }
    this.held.set(path, url);
    if (this.held.size > 240) { const [oldest, old] = this.held.entries().next().value; this.held.delete(oldest); URL.revokeObjectURL(old); }
    const image = h('img', { alt: '', onload: () => image.classList.add('ready') });
    image.src = url;
    frame.prepend(image);
  },
  forget() { for (const url of this.held.values()) URL.revokeObjectURL(url); this.held.clear(); }
};

const clock = seconds => {
  const s = Math.max(0, Math.floor(seconds || 0)), two = n => String(n).padStart(2, '0'), hours = Math.floor(s / 3600);
  return (hours ? hours + ':' + two(Math.floor(s / 60) % 60) : String(Math.floor(s / 60))) + ':' + two(s % 60);
};
const minutes = ticks => { const m = Math.max(1, Math.round(ticks / TICKS / 60)); return m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m / 60} h`; };
const place = item => item.UserData && item.UserData.PlaybackPositionTicks || 0;
const part = item => item.RunTimeTicks ? Math.min(1, place(item) / item.RunTimeTicks) : 0;
const code = item => item.ParentIndexNumber !== undefined && item.IndexNumber !== undefined ? `S${item.ParentIndexNumber} E${item.IndexNumber}` : '';
function progress(item) {
  if (part(item) < 0.01) return null;
  const fill = h('.fill');
  fill.style.width = part(item) * 100 + '%';
  return h('.progress', {}, fill);
}
const seen = item => item.UserData && item.UserData.Played && h('.seen', {}, icon('checked'));

function card(item, shape, open) {
  const episode = item.Type === 'Episode', still = shape === 'still', left = still && place(item) && item.RunTimeTicks ? `${minutes(item.RunTimeTicks - place(item))} left` : '';
  const art = pictures.make(jellyfin.picture(item, shape, still ? 480 : 320), shape), extra = still ? progress(item) : seen(item);
  if (extra) art.append(extra);
  const under = episode ? [code(item), left || item.Name] : [left || item.ProductionYear];
  return h(`button.card.${shape}`, { type: 'button', onclick: () => open(item) }, art, h('.name', {}, episode && item.SeriesName || item.Name || ''), h('.under', {}, under.filter(Boolean).join(' · ')));
}

function numbersPanel() {
  const tile = label => { const value = h('dd', {}, '–'); return [value, h('div', {}, h('dt', {}, label), value)]; };
  const [relay, relayTile] = tile('Relay'), [speed, speedTile] = tile('Speed now'), [first, firstTile] = tile('First picture'), [seek, seekTile] = tile('Last seek');
  const took = ms => ms === null ? '–' : ms < 10000 ? `${(ms / 1000).toFixed(1)} s` : `${Math.round(ms / 1000)} s`;
  const node = h('dl.numbers', {}, relayTile, speedTile, firstTile, seekTile);
  node.update = ({ relay: name, took: trip, mbits } = {}) => {
    if (name) relay.textContent = trip !== undefined && trip !== null ? `${name}, ${Math.round(trip)} ms` : name;
    if (mbits !== undefined) speed.textContent = `${mbits < 10 ? mbits.toFixed(1) : Math.round(mbits)} Mbit/s`;
    first.textContent = took(player.numbers.first); seek.textContent = took(player.numbers.seek);
  };
  node.update();
  return node;
}
const QUALITIES = [[0, 'Full'], [12000000, '12'], [8000000, '8'], [4000000, '4'], [2000000, '2'], [1000000, '1']];
const CODECS = { h264: 'H.264', hevc: 'HEVC', av1: 'AV1', vp9: 'VP9', mpeg4: 'MPEG-4', mpeg2video: 'MPEG-2', vc1: 'VC-1', aac: 'AAC', ac3: 'AC-3', eac3: 'E-AC-3', dts: 'DTS', truehd: 'TrueHD', flac: 'FLAC', opus: 'Opus', mp3: 'MP3' };
const codecName = name => CODECS[String(name || '').toLowerCase()] || String(name || '').toUpperCase();
const PROBLEMS = { missing: 'This isn’t on the server any more.', nothing: 'The server has nothing that plays here.', refused: 'The server couldn’t open this.' };

const stage = {
  build(video) {
    this.video = video;
    this.big = h('button.round.big', { type: 'button', 'aria-label': 'Play', onclick: () => { player.toggle(); this.wake(); } }, icon('play'));
    this.elapsed = h('span'); this.left = h('span');
    this.track = h('input.track', { type: 'range', min: 0, max: 1, step: 'any', value: 0, 'aria-label': 'Position' });
    this.track.addEventListener('input', () => { this.dragging = true; this.wake(); this.paint(); });
    this.track.addEventListener('change', () => { this.dragging = false; player.move(+this.track.value); });
    const skip = (by, glyph, label) => h('button.round', { type: 'button', 'aria-label': label, onclick: () => { player.move(player.time() + by); this.wake(); } }, icon(glyph), h('small', {}, '10'));
    this.controls = h('.controls', { onclick: event => { if (!event.target.closest('button, input')) this.flip(); } },
      h('.row', {}, h('button.round', { type: 'button', 'aria-label': 'Close', onclick: () => history.back() }, icon('down')), h('button.round', { type: 'button', 'aria-label': 'Full screen', onclick: () => this.expand() }, icon('expand'))),
      h('.row.middle', {}, skip(-10, 'rewind', 'Back 10 seconds'), this.big, skip(10, 'forward', 'Forward 10 seconds')),
      h('.row.times', {}, this.elapsed, this.track, this.left));
    this.waitText = h('span'); this.wait = h('.waiting', { role: 'status' }, h('.spinner'), this.waitText);
    this.trouble = h('.trouble', { hidden: true });
    this.frame = h('.frame', {}, video, this.controls, this.wait, this.trouble);
    this.title = h('h1'); this.under = h('p.facts');
    this.original = h('button', { type: 'button', role: 'radio', onclick: () => { player.unlock(); player.choose(false); } }, 'Original');
    this.server = h('button', { type: 'button', role: 'radio', onclick: () => { player.unlock(); player.choose(true, 0); } }, 'Server transcoded');
    this.detail = h('p.detail');
    this.choices = QUALITIES.map(([rate, label]) => ({ rate, node: h('button', { type: 'button', role: 'radio', onclick: () => { player.unlock(); player.choose(true, rate); } }, label) }));
    this.qualities = h('.choices', { role: 'radiogroup', 'aria-label': 'Quality' }, this.choices.map(({ node }) => node), h('span', {}, 'Mbit/s'));
    this.numbers = numbersPanel();
    this.node = h('.stage', { hidden: true }, this.frame, h('.below', {}, this.title, this.under, h('.segments', { role: 'radiogroup', 'aria-label': 'Version' }, this.original, this.server), this.detail, this.qualities, this.numbers));
    player.attach(video);
    player.on.change = () => this.paint();
    player.on.frame = () => this.numbers.update();
    setInterval(() => { if (!this.node.hidden) this.paint(); }, 500);
    return this.node;
  },
  show(item, options) {
    const episode = item.Type === 'Episode';
    this.node.hidden = false; document.body.classList.add('watching');
    this.title.textContent = episode && item.SeriesName || item.Name;
    this.under.textContent = episode ? [code(item), item.Name].filter(Boolean).join(' · ') : item.ProductionYear || '';
    if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: this.title.textContent, artist: this.under.textContent });
    player.open(item, options); this.wake();
  },
  hide() {
    if (this.node.hidden) return;
    this.node.hidden = true; document.body.classList.remove('watching');
    if ('mediaSession' in navigator) navigator.mediaSession.metadata = null;
    player.close();
  },
  wake() {
    this.controls.classList.add('on'); clearTimeout(this.sleep);
    this.sleep = setTimeout(() => { if (!this.video.paused && !this.dragging) this.controls.classList.remove('on'); }, 3000);
  },
  flip() { if (this.controls.classList.contains('on') && !this.video.paused) this.controls.classList.remove('on'); else this.wake(); },
  expand() {
    const { video, node } = this;
    if (!node.requestFullscreen) { if (video.webkitEnterFullscreen) video.webkitEnterFullscreen(); }
    else if (document.fullscreenElement) document.exitFullscreen(); else node.requestFullscreen().catch(() => {});
  },
  paint() {
    const { now } = player, { video } = this;
    if (!now) return;
    const length = player.length(), at = this.dragging ? +this.track.value : player.time(), idle = player.idle(), late = performance.now() - now.tapped > 5000;
    this.track.max = length || 1;
    if (!this.dragging) this.track.value = at;
    this.track.style.setProperty('--at', (length ? at / length * 100 : 0) + '%');
    this.elapsed.textContent = clock(at); this.left.textContent = length ? '−' + clock(length - at) : '';
    const paused = video.paused && !idle || !!now.needsTap;
    if (paused !== this.paused) { this.paused = paused; this.big.replaceChildren(icon(paused ? 'play' : 'pause')); this.big.setAttribute('aria-label', paused ? 'Play' : 'Pause'); }
    if (paused) this.controls.classList.add('on');
    this.big.classList.toggle('away', idle);
    this.wait.hidden = !idle; this.controls.classList.toggle('early', !now.shown);
    this.waitText.textContent = !link.up ? 'Reconnecting' : !now.shown && late ? 'Waiting for the film' : '';
    this.original.setAttribute('aria-checked', String(now.server === false)); this.server.setAttribute('aria-checked', String(now.server === true));
    this.original.disabled = !!now.source && !now.original;
    this.qualities.hidden = now.server !== true;
    for (const { rate, node } of this.choices) node.setAttribute('aria-checked', String(rate === now.bitrate));
    this.detail.textContent = this.facts(now);
    if (this.problem !== now.problem || this.troubled !== now) { this.problem = now.problem; this.troubled = now; this.tell(now); }
  },
  facts({ source, server, made }) {
    if (!source) return '';
    const streams = source.MediaStreams || [], picture = streams.find(s => s.Type === 'Video') || {}, sound = streams.find(s => s.Index === source.DefaultAudioStreamIndex) || streams.find(s => s.Type === 'Audio') || {};
    const tall = (height, width) => height ? `${width > height * 1.8 ? Math.round(width * 9 / 16) : height}p` : '', rate = bits => bits ? `${(bits / 1e6).toFixed(bits < 1e7 ? 1 : 0)} Mbit/s` : '';
    if (!server) return [tall(picture.Height, picture.Width), codecName(picture.Codec), codecName(sound.Codec), rate(source.Bitrate)].filter(Boolean).join(' · ');
    if (!made) return '';
    return [made.IsVideoDirect ? 'Original picture' : `Picture made in ${codecName(made.VideoCodec)}${made.Height ? ' ' + tall(made.Height, made.Width) : ''}`, made.IsAudioDirect ? 'original sound' : `sound in ${codecName(made.AudioCodec)}`].join(', ');
  },
  tell(now) {
    this.trouble.hidden = !now.problem;
    if (!now.problem) return this.trouble.replaceChildren();
    const unplayable = now.problem === 'unplayable', again = button('Try again', () => { player.unlock(); player.open(now.item, { at: now.at, server: now.server, bitrate: now.bitrate, original: now.original }); });
    this.trouble.replaceChildren(...[h('p', {}, unplayable ? now.server ? 'The server’s version doesn’t play here.' : 'The original doesn’t play here.' : PROBLEMS[now.problem]),
      unplayable && !now.server ? button('Play server transcoded', () => { player.unlock(); player.choose(true); }, 'primary') : now.problem !== 'missing' && again].filter(Boolean));
  }
};
const PAGE = 60, HOME = { name: 'home', tab: 'home', depth: 0 };

const open = item => nav.go('title', { id: item.Type === 'Episode' && item.SeriesId ? item.SeriesId : item.Id, season: item.SeasonId });
const watch = (item, at) => { player.unlock(); nav.go('play', { id: item.Id, at }, { item }); };
const oops = again => !jellyfin.server ? '' : h('.empty', {}, h('p', {}, `Can’t reach ${jellyfin.server.name}.`), button('Try again', again));

function heading(text, onclick) { return onclick ? h('button.heading', { type: 'button', onclick }, h('h2', {}, text), icon('right')) : h('h2.heading', {}, text); }
function shelf(text, items, shape, choose, more) { return items.length ? h('section', {}, heading(text, more), h('.shelf', {}, items.map(item => card(item, shape, choose)))) : ''; }
function filling(node, load) {
  let turn = 0;
  const fill = async quiet => {
    const mine = ++turn;
    if (!quiet) node.replaceChildren(spinner());
    try { const content = await load(); if (mine === turn) node.replaceChildren(...content.filter(Boolean)); }
    catch { if (mine === turn && !quiet) node.replaceChildren(oops(() => fill())); }
  };
  node.refresh = () => fill(true);
  fill();
  return node;
}

const screens = {
  home() {
    const rows = filling(h('.rows'), async () => {
      const [going, films, shows] = await Promise.all([jellyfin.resume(), jellyfin.latest('Movie'), jellyfin.latest('Series')]);
      const content = [
        shelf('Continue Watching', going, 'still', item => watch(item, place(item) / TICKS)),
        shelf('Latest films', films, 'poster', open, () => nav.go('all', { type: 'Movie' })),
        shelf('Latest shows', shows, 'poster', open, () => nav.go('all', { type: 'Series' }))
      ].filter(Boolean);
      return content.length ? content : [h('.empty', {}, h('p', {}, 'Nothing here yet.'))];
    });
    const node = h('main.screen', {}, h('header.top', {}, h('img.logo', { src: 'logo.png', alt: 'Portage' })), rows);
    node.refresh = rows.refresh;
    return node;
  },
  all({ type }) {
    const grid = h('.grid'), end = h('.end', {}, spinner());
    let from = 0, busy = false;
    const more = async () => {
      if (busy || from < 0) return;
      busy = true;
      try {
        const items = await jellyfin.all(type, from, PAGE);
        grid.append(...items.map(item => card(item, 'poster', open)));
        from = items.length < PAGE ? -1 : from + PAGE;
        if (from < 0) end.remove(); else { eye.unobserve(end); eye.observe(end); }
      } catch { end.replaceChildren(oops(() => { end.replaceChildren(spinner()); more(); })); }
      busy = false;
    };
    const eye = new IntersectionObserver(([{ isIntersecting }]) => { if (isIntersecting) more(); }, { rootMargin: '600px' });
    eye.observe(end);
    return h('main.screen', {}, header(type === 'Movie' ? 'Films' : 'Shows'), grid, end);
  },
  search() {
    const results = h('.grid'), field = h('input.field', { type: 'search', placeholder: 'Films, shows and episodes', autocomplete: 'off', autocapitalize: 'none', spellcheck: false, enterKeyHint: 'search', 'aria-label': 'Search' });
    let asked, timer;
    const find = async () => {
      const text = field.value.trim();
      if (asked) asked.abort(new Lost());
      if (!text) return results.replaceChildren();
      const mine = asked = new AbortController();
      if (!results.children.length || results.firstChild.className === 'empty') results.replaceChildren(spinner());
      try {
        const items = await jellyfin.search(text, mine.signal);
        if (asked === mine) results.replaceChildren(...items.length ? items.map(item => card(item, 'poster', open)) : [h('.empty', {}, h('p', {}, `Nothing found for “${text}”.`))]);
      } catch { if (asked === mine) results.replaceChildren(oops(find)); }
    };
    field.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(find, 300); });
    return h('main.screen', {}, h('form.top', { role: 'search', onsubmit: event => { event.preventDefault(); field.blur(); clearTimeout(timer); find(); } }, field), results);
  },
  title({ id, season }) {
    const node = filling(h('main.screen.title'), async () => {
      const item = await jellyfin.item(id), show = item.Type === 'Series', series = show ? await seasons(item, node.season || season) : null;
      const target = show ? series.next : item, at = target ? place(target) / TICKS : 0;
      const facts = [item.ProductionYear, !show && item.RunTimeTicks && minutes(item.RunTimeTicks), (item.Genres || []).slice(0, 2).join(', '), item.OfficialRating].filter(Boolean);
      const about = item.Overview && h('p.about', { onclick: () => about.classList.toggle('whole') }, item.Overview);
      return [
        h('.hero', {}, pictures.make(jellyfin.picture(item, 'wide', 900) || jellyfin.picture(item, 'poster', 600), 'wide'), back()),
        h('.body', {},
          h('h1', {}, item.Name || ''),
          h('p.facts', {}, facts.join(' · '), item.CommunityRating ? h('span.rating', {}, icon('star'), item.CommunityRating.toFixed(1)) : ''),
          target && h('.actions', {},
            button([at > 0 ? 'Resume' : 'Play', show && code(target)].filter(Boolean).join(' '), () => watch(target, at), 'primary', 'play'),
            at > 0 && button('From the start', () => watch(target, 0))),
          !show && progress(item),
          about),
        show && series.node
      ];
    });
    const seasons = async (item, wanted) => {
      const [all, next] = await Promise.all([jellyfin.seasons(item.Id), jellyfin.nextEpisode(item.Id).catch(() => null)]);
      const list = h('.episodes'), tabs = h('.tabs', { role: 'tablist' });
      const choose = async chosen => {
        node.season = chosen.Id;
        for (const tab of tabs.children) tab.setAttribute('aria-selected', String(tab.season === chosen.Id));
        list.replaceChildren(spinner());
        try { const episodes = await jellyfin.episodes(item.Id, chosen.Id); if (node.season === chosen.Id) { list.replaceChildren(...episodes.map(episode)); return episodes; } }
        catch { if (node.season === chosen.Id) list.replaceChildren(oops(() => choose(chosen))); }
      };
      tabs.append(...all.map(one => { const tab = h('button', { type: 'button', role: 'tab', onclick: () => choose(one) }, one.Name || `Season ${one.IndexNumber}`); tab.season = one.Id; return tab; }));
      const first = all.find(one => one.Id === (wanted || next && next.SeasonId)) || all.find(one => one.IndexNumber > 0) || all[0];
      const shown = first ? await choose(first) : [];
      return { next: next || (shown || [])[0], node: h('.body', {}, tabs, list) };
    };
    const episode = item => {
      const art = pictures.make(jellyfin.picture(item, 'still', 320), 'still'), extra = progress(item) || seen(item);
      if (extra) art.append(extra);
      const left = place(item) && item.RunTimeTicks ? `${minutes(item.RunTimeTicks - place(item))} left` : item.RunTimeTicks ? minutes(item.RunTimeTicks) : '';
      return h('button.episode', { type: 'button', onclick: () => watch(item, place(item) / TICKS) }, art, h('.words', {}, h('.name', {}, [item.IndexNumber, item.Name].filter(Boolean).join('. ')), h('.under', {}, left), item.Overview && h('.gist', {}, item.Overview)));
    };
    return node;
  },
  connection() {
    const numbers = numbersPanel(), foot = h('.foot'), { server } = jellyfin;
    const ask = () => foot.replaceChildren(h('p', {}, 'Sign out of Tailscale and Jellyfin here?'), h('.actions', {}, button('Sign out', app.signOut, 'danger'), button('Cancel', rest)));
    const rest = () => foot.replaceChildren(button('Sign out', ask));
    rest();
    const node = h('main.screen', {}, header('Connection', true), numbers,
      h('.list', {}, h('.item', {}, icon('servers'), h('.words', {}, h('.name', {}, server.name), h('.under', {}, `${server.host}:${server.port}${server.base}`)), button('Change', app.changeServer))), foot);
    node.update = data => numbers.update(data);
    return node;
  }
};

const back = () => h('button.round.back', { type: 'button', 'aria-label': 'Back', onclick: () => history.back() }, icon('left'));
function header(text, root) { return h('header.top', {}, root ? '' : back(), h('h1', {}, text)); }

const nav = {
  held: new Map(), shown: null, state: null, turn: 0,
  listen() { addEventListener('popstate', ({ state }) => { if (app.phase === 'open' && state && state.name) this.show(state); }); },
  build() {
    this.view = h('.view');
    this.tabs = h('nav.bar', {}, [['home', 'home', 'Home'], ['search', 'search', 'Search'], ['connection', 'relay', 'Connection']].map(([name, glyph, label]) => {
      const tab = h('button', { type: 'button', onclick: () => this.tab(name) }, icon(glyph), h('span', {}, label));
      tab.name = name;
      return tab;
    }));
    return [this.view, this.tabs];
  },
  start() { const { state } = history; if (state && state.name) this.show(state); else { history.replaceState(HOME, ''); this.show(history.state); } },
  tab(name) {
    if (this.state && this.state.name === name) return scrollTo({ top: 0, behavior: 'smooth' });
    const state = { name, tab: name, depth: this.state.depth + 1 };
    this.trim(state); history.pushState(state, ''); this.show(state);
  },
  go(name, data, extra) {
    const state = { name, data, tab: this.state.tab, depth: this.state.depth + 1 };
    this.trim(state); history.pushState(state, ''); this.show(state, extra);
  },
  trim({ depth }) { for (const [key, { state }] of this.held) if (state.data && state.depth >= depth) this.held.delete(key); },
  show(state, { item } = {}) {
    if (this.shown) this.shown.scroll = scrollY;
    this.state = state; this.turn++;
    if (state.name === 'play') return this.play(state, item);
    stage.hide();
    const key = state.data ? `${state.depth} ${state.name}` : state.name;
    let page = this.held.get(key);
    if (!page) { page = { state, node: screens[state.name](state.data || {}), scroll: 0 }; this.held.set(key, page); }
    if (state.name === 'connection') link.send({ type: 'watch', on: true });
    this.shown = page;
    this.view.replaceChildren(page.node);
    for (const tab of this.tabs.children) tab.setAttribute('aria-current', String(tab.name === state.tab));
    scrollTo(0, page.scroll);
  },
  async play({ data }, item) {
    const { turn } = this;
    link.send({ type: 'watch', on: true });
    if (!item) {
      this.view.replaceChildren(spinner());
      try { item = await jellyfin.item(data.id); } catch { if (this.turn === turn) this.view.replaceChildren(oops(() => this.play({ data }))); return; }
      if (this.turn !== turn) return;
    }
    stage.show(item, { at: data.at || 0, server: data.server === undefined ? null : data.server, bitrate: data.bitrate, original: data.original });
  },
  refresh() { for (const { node } of this.held.values()) if (node.refresh) node.refresh(); },
  clear() { this.turn++; stage.hide(); this.held.clear(); this.shown = null; this.view.replaceChildren(); }
};
const NETWORK = (document.querySelector('meta[name=portage-network]') || {}).content;
const TAILSCALE = NETWORK ? JSON.parse(NETWORK) : { control: 'https://controlplane.tailscale.com' };

const app = {
  phase: '', devices: [], address: '', saving: Promise.resolve(),
  save(name, value) { this.saving = this.saving.then(() => value === null ? vault.remove(name) : vault.put(name, value)).catch(() => {}); return this.saving; },
  gate(...content) { this.root.replaceChildren(h('main.gate', {}, h('img.logo', { src: 'logo.png', alt: 'Portage' }), ...content.filter(Boolean))); scrollTo(0, 0); },
  async start() {
    if (top !== self) return;
    document.body.replaceChildren(this.pill = h('.link', { role: 'status', hidden: true }, h('.spinner'), 'Reconnecting'), this.root = h('.app'), stage.build(h('video', { playsInline: true, preload: 'auto' })));
    this.gate(spinner());
    const saved = await vault.get('server'), keys = await vault.get('keys');
    jellyfin.device = await vault.get('device');
    if (!jellyfin.device) { jellyfin.device = crypto.randomUUID(); this.save('device', jellyfin.device); }
    learnRanges(); this.listen(); link.start();
    link.send({ type: 'join', ...TAILSCALE, keys: keys && { machine: new Uint8Array(keys.machine), node: new Uint8Array(keys.node) } });
    if (keys && saved) { jellyfin.use(saved); this.open(); } else if (!keys) this.connect();
  },
  listen() {
    link.on = {
      keys: ({ keys }) => this.save('keys', { machine: [...keys.machine], node: [...keys.node] }),
      signIn: ({ url }) => { if (this.trusted(url)) { this.address = url; if (this.phase === 'open') nav.clear(); this.connect(); } },
      problem: () => { if (this.phase === 'connect' || !this.phase) { this.trying = true; this.connect(); } },
      ready: ({ devices }) => { this.devices = devices; this.address = ''; this.trying = false; if (this.phase === 'connect' || !this.phase) jellyfin.server ? this.open() : this.choose(); },
      devices: ({ devices }) => { this.devices = devices; if (this.phase === 'choose') this.list(); },
      link: ({ up }) => { clearTimeout(this.late); if (up) this.pill.hidden = true; else this.late = setTimeout(() => { this.pill.hidden = this.phase !== 'open' || document.body.classList.contains('watching'); }, 1500); },
      numbers: data => { stage.numbers.update(data); if (nav.shown && nav.shown.node.update) nav.shown.node.update(data); },
      signedOut: () => this.signedOut && this.signedOut()
    };
    jellyfin.expired = () => { if (this.phase === 'open') { const { server } = jellyfin; this.save('server', null); jellyfin.use(null); nav.clear(); this.signIn(server); } };
    nav.listen();
    player.on.left = () => nav.refresh();
    player.on.place = at => { const { now } = player, { state } = history; if (now && state && state.name === 'play') history.replaceState({ ...state, data: { ...state.data, at, server: now.server, bitrate: now.bitrate, original: now.original } }, ''); };
    let away = 0;
    const left = () => { if (!away) away = performance.now(); player.hidden(); };
    const back = () => { if (away) link.send({ type: 'wake', away: performance.now() - away }); away = 0; player.shown(); };
    document.addEventListener('visibilitychange', () => document.hidden ? left() : back());
    document.addEventListener('freeze', left); document.addEventListener('resume', () => { if (!document.hidden) back(); });
    addEventListener('pagehide', left); addEventListener('pageshow', () => { if (!document.hidden) back(); });
    addEventListener('online', () => link.send({ type: 'wake', away: 0, moved: true }));
  },
  trusted(url) {
    try { const { protocol, hostname, origin } = new URL(url); return protocol === 'https:' && hostname.endsWith('.tailscale.com') || !!NETWORK && origin === new URL(TAILSCALE.control).origin; } catch { return false; }
  },
  connect() {
    this.phase = 'connect';
    const ready = !!this.address;
    this.gate(h('h1', {}, 'Films from home'),
      ready ? h('a.pill.primary', { href: this.address, target: '_blank', rel: 'noopener', referrerPolicy: 'no-referrer', onclick: () => { this.asked.hidden = false; } }, 'Sign in to Tailscale')
        : h('button.pill.primary', { type: 'button', disabled: true }, h('.spinner'), h('span', {}, 'Sign in to Tailscale')),
      this.asked = h('.waiting', { role: 'status', hidden: true }, h('.spinner'), h('span', {}, 'Waiting for you to sign in')),
      this.trying && !ready && h('p.hint', { role: 'status' }, 'Can’t reach Tailscale. Trying again.'));
  },
  choose(kept) {
    this.phase = 'choose';
    this.field = h('input.field', { type: 'text', placeholder: 'Name or address', value: kept || '', autocapitalize: 'none', autocomplete: 'off', autocorrect: 'off', spellcheck: false, enterKeyHint: 'go', 'aria-label': 'Name or address' });
    this.rows = h('.list'); this.hint = h('p.hint', { role: 'alert' });
    this.gate(h('h1', {}, 'Choose your server'), this.rows,
      h('form.line', { onsubmit: event => { event.preventDefault(); this.field.blur(); this.meet(this.field.value); } }, this.field, h('button.pill', { type: 'submit' }, 'Connect')), this.hint);
    this.list();
  },
  list() {
    const rows = this.devices.filter(({ name }) => !/^portage-web(-\d+)?$/.test(name)).sort((a, b) => b.online - a.online || a.name.localeCompare(b.name));
    this.rows.replaceChildren(...rows.length ? rows.map(({ name, address, online }) => h(`button.item${online ? '' : '.off'}`, { type: 'button', onclick: () => this.meet(address, name) },
      icon('devices'), h('.words', {}, h('.name', {}, name), h('.under', {}, online ? address : 'Offline')), this.meeting === address ? h('.spinner') : icon('right'))) : [h('p.hint', {}, 'No devices on your Tailscale yet.')]);
  },
  async meet(text, called) {
    const m = /^(?:(https?):\/\/)?([a-z0-9._-]+)(?::(\d{1,5}))?(\/[\w./-]*)?$/i.exec(text.trim());
    if (!m) { this.hint.textContent = text.trim() ? 'That isn’t an address.' : ''; return; }
    if (m[1] === 'https') { this.hint.textContent = 'Use the http address. Tailscale already encrypts it.'; return; }
    const server = { host: m[2], port: +m[3] || 8096, base: (m[4] || '').replace(/\/+$/, '') };
    if (this.meeting) return;
    this.meeting = text; this.hint.replaceChildren(called ? '' : h('span.busy', {}, h('.spinner'), 'Connecting')); this.list();
    try {
      const facts = await jellyfin.meet(server);
      if (!facts || !facts.ServerName || !/jellyfin/i.test(facts.ProductName || '')) throw new Error('other');
      this.meeting = '';
      this.signIn({ ...server, name: facts.ServerName });
    } catch {
      this.meeting = '';
      if (this.phase !== 'choose') return;
      this.list(); this.hint.textContent = `No Jellyfin at ${called || server.host}, port ${server.port}.`;
      if (!this.field.value) this.field.value = `${called || server.host}:${server.port}`;
    }
  },
  signIn(server) {
    this.phase = 'signIn';
    clearTimeout(this.quick);
    const name = h('input.field', { type: 'text', name: 'username', placeholder: 'Name', autocomplete: 'username', autocapitalize: 'none', autocorrect: 'off', spellcheck: false, 'aria-label': 'Name' });
    const password = h('input.field', { type: 'password', name: 'password', placeholder: 'Password', autocomplete: 'current-password', enterKeyHint: 'go', 'aria-label': 'Password' });
    const hint = h('p.hint', { role: 'alert' }), submit = h('button.pill.primary', { type: 'submit' }, 'Sign in'), quick = h('.quick');
    const enter = async event => {
      event.preventDefault();
      submit.disabled = true; hint.textContent = '';
      try { this.welcome(server, await jellyfin.signIn(server, name.value.trim(), password.value)); }
      catch (error) { hint.textContent = error.status === 401 ? 'Wrong name or password.' : error.status ? 'Jellyfin refused the sign-in.' : `Can’t reach ${server.name}.`; submit.disabled = false; }
    };
    this.gate(h('h1', {}, server.name), h('form.fields', { onsubmit: enter }, name, password, submit), hint, quick, button('Another server', () => { clearTimeout(this.quick); this.choose(); }, 'quiet'));
    jellyfin.quickOffered(server).then(offered => { if (offered && quick.isConnected) quick.replaceChildren(button('Use Quick Connect', () => this.quickConnect(server))); }, () => {});
  },
  async quickConnect(server) {
    const digits = h('.digits'), hint = h('p.hint', { role: 'status' }, 'Enter this code in Jellyfin, under Quick Connect.');
    this.gate(h('h1', {}, server.name), digits, hint, button('Use a password', () => this.signIn(server), 'quiet'));
    digits.append(spinner());
    try {
      const { Code, Secret } = await jellyfin.quickStart(server);
      if (!digits.isConnected) return;
      digits.textContent = String(Code).replace(/^(\d{3})(\d{3})$/, '$1 $2');
      const look = async () => {
        if (!digits.isConnected) return;
        try {
          const { Authenticated } = await jellyfin.quickState(server, Secret);
          if (Authenticated) return this.welcome(server, await jellyfin.quickSignIn(server, Secret));
        } catch (error) { if (error.status) return digits.isConnected && this.quickConnect(server); }
        this.quick = setTimeout(look, 2000);
      };
      look();
    } catch { if (digits.isConnected) { digits.replaceChildren(); hint.textContent = 'Quick Connect didn’t start.'; } }
  },
  welcome(server, { AccessToken, User }) {
    const signedIn = { ...server, token: AccessToken, user: User.Id };
    this.save('server', signedIn);
    jellyfin.use(signedIn);
    history.replaceState(HOME, '');
    this.open();
  },
  open() {
    this.phase = 'open';
    this.root.replaceChildren(...nav.build());
    nav.start();
    link.bridge().catch(() => {});
  },
  async changeServer() {
    await jellyfin.signOut().catch(() => {});
    app.save('server', null); jellyfin.use(null); nav.clear(); pictures.forget();
    app.choose();
  },
  async signOut() {
    app.phase = 'leaving';
    nav.clear(); app.gate(spinner('Signing out'));
    await jellyfin.signOut().catch(() => {});
    await new Promise(resolve => { app.signedOut = resolve; link.send({ type: 'signOut' }); setTimeout(resolve, 5000); });
    await app.saving; await vault.wipe();
    const registration = await navigator.serviceWorker.getRegistration('./').catch(() => null);
    if (registration && registration.scope === new URL('./', document.baseURI).href) await registration.unregister();
    history.replaceState(null, '');
    location.reload();
  }
};

app.start();
})();
