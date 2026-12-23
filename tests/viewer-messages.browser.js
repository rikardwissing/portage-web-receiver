'use strict';
// Requires Chrome, ffmpeg and playwright-core (NODE_PATH), and network access for hls.js. ROOT selects another copy of the page.
const assert = require('node:assert/strict');
const {test, before, after} = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const {spawnSync} = require('node:child_process');
const {chromium} = require('playwright-core');
const root = path.resolve(process.env.ROOT || path.join(__dirname, '..'));
let fixture, browser, server, origin;

function ffmpeg(args) {
  const made = spawnSync(process.env.FFMPEG || 'ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y'].concat(args), {encoding: 'utf8', timeout: 30000});
  assert.equal(made.status, 0, String(made.error || made.stderr));
}

before(async () => {
  fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'portage-viewer-'));
  const hls = (name, input, codec) => ffmpeg(['-f', 'lavfi', '-i', input, '-t', '40', ...codec, '-f', 'hls', '-hls_time', '2',
    '-hls_playlist_type', 'vod', '-hls_segment_type', 'fmp4', '-hls_fmp4_init_filename', name + '-init.mp4',
    '-hls_segment_filename', path.join(fixture, name + '-%d.m4s'), path.join(fixture, name + '.m3u8')]);
  hls('video', 'testsrc2=size=320x180:rate=25', ['-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-g', '50', '-bf', '0']);
  hls('audio0', 'sine=frequency=440:sample_rate=48000', ['-c:a', 'aac']);
  hls('audio1', 'sine=frequency=660:sample_rate=48000', ['-c:a', 'aac']);
  const words = 'WEBVTT\n\n00:00:01.000 --> 00:00:39.000\nEarly words\n';
  fs.writeFileSync(path.join(fixture, 'words.vtt'), words);
  fs.writeFileSync(path.join(fixture, 'sub0.m3u8'), '#EXTM3U\n#EXT-X-TARGETDURATION:40\n#EXT-X-PLAYLIST-TYPE:VOD\n#EXTINF:40,\nwords.vtt\n#EXT-X-ENDLIST\n');
  const codecs = 'avc1.64000c,mp4a.40.2';
  const sound = n => '#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="a",NAME="Sound ' + n + '",DEFAULT=' + (n ? 'NO' : 'YES') + ',AUTOSELECT=YES,URI="audio' + n + '.m3u8"\n';
  fs.writeFileSync(path.join(fixture, 'master.m3u8'), '#EXTM3U\n' + sound(0) + sound(1) +
    '#EXT-X-MEDIA:TYPE=SUBTITLES,GROUP-ID="s",NAME="English",LANGUAGE="en",DEFAULT=NO,AUTOSELECT=NO,URI="sub0.m3u8"\n' +
    '#EXT-X-STREAM-INF:BANDWIDTH=1000000,CODECS="' + codecs + '",RESOLUTION=320x180,AUDIO="a",SUBTITLES="s"\nvideo.m3u8\n');
  fs.writeFileSync(path.join(fixture, 'plain.m3u8'), '#EXTM3U\n' + sound(0) +
    '#EXT-X-STREAM-INF:BANDWIDTH=1000000,CODECS="' + codecs + '",RESOLUTION=320x180,AUDIO="a"\nvideo.m3u8\n');
  server = http.createServer((req, res) => {
    const name = new URL(req.url, 'http://local').pathname;
    const file = name.startsWith('/film/') ? path.join(fixture, path.basename(name)) : path.join(root, name === '/' ? 'index.html' : name);
    res.setHeader('Access-Control-Allow-Origin', '*');
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.setHeader('Content-Type', {'.html': 'text/html', '.js': 'application/javascript', '.m3u8': 'application/vnd.apple.mpegurl',
      '.vtt': 'text/vtt'}[path.extname(file)] || 'application/octet-stream');
    res.end(fs.readFileSync(file));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  origin = 'http://127.0.0.1:' + server.address().port;
  browser = await chromium.launch({...(process.env.CHROME ? {executablePath: process.env.CHROME} : {channel: 'chrome'}),
    headless: true, args: ['--autoplay-policy=no-user-gesture-required']});
});
after(async () => {
  if (browser) await browser.close();
  if (server) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
  if (fixture) fs.rmSync(fixture, {recursive: true, force: true});
});

async function viewer() {
  const page = await (await browser.newContext({serviceWorkers: 'block'})).newPage();
  await page.addInitScript(() => {
    window.told = []; window.picturePicks = [];
    let Pictures;
    Object.defineProperty(window, 'PortageSubtitlePictures', {configurable: true, get: () => Pictures, set(value) {
      const select = value.prototype.select;
      value.prototype.select = function (index) { window.picturePicks.push(index); return select.apply(this, arguments); };
      Pictures = value;
    }});
    window.WebSocket = class { send() {} close() {} addEventListener() {} };
    window.RTCPeerConnection = class {
      constructor() {
        this.iceConnectionState = 'new';
        setTimeout(() => {
          if (!this.ondatachannel) return;
          const channel = window.phone = {readyState: 'open', close() {}, send: async text => {
            const message = JSON.parse(text);
            if (message.t !== 'req') { window.told.push(message); return; }
            const reply = await fetch('/film/' + message.path.split('/').pop());
            if (!reply.ok) { channel.onmessage({data: JSON.stringify({t: 'err', id: message.id, status: reply.status})}); return; }
            let body = new Uint8Array(await reply.arrayBuffer());
            if (message.start != null) body = body.slice(message.start, message.end == null ? undefined : message.end + 1);
            const chunk = new Uint8Array(4 + body.length);
            new DataView(chunk.buffer).setUint32(0, message.id, true);
            chunk.set(body, 4);
            channel.onmessage({data: JSON.stringify({t: 'res', id: message.id, status: 200, len: body.length, ctype: reply.headers.get('Content-Type')})});
            channel.onmessage({data: chunk.buffer});
            channel.onmessage({data: chunk.buffer.slice(0, 4)});
          }};
          this.ondatachannel({channel});
          channel.onopen();
        }, 100);
      }
      close() {}
    };
  });
  await page.goto(origin + '/#TEST', {waitUntil: 'load'});
  await page.waitForFunction(() => window.phone && window.phone.onmessage);
  return {page, say: message => page.evaluate(m => window.phone.onmessage({data: JSON.stringify(m)}), message),
    plays: past => page.waitForFunction(past => document.getElementById('v').currentTime > past, past, {timeout: 15000}),
    told: kind => page.evaluate(kind => window.told.filter(m => m.t === kind), kind)};
}

test('a saved copy keeps the subtitle the phone picked', async () => {
  const {page, say, plays, told} = await viewer();
  await say({t: 'load', url: '/media/master.m3u8', title: 'Saved', startTime: 0, gen: 3, subtitleTypeIndex: 0});
  await plays(0.5);
  await say({t: 'subtitleTrack', typeIndex: 0});
  await plays(4);
  assert.deepEqual(await told('pickSubtitle'), []);
  assert.ok(await page.evaluate(() => Array.from(document.getElementById('v').textTracks).some(t => t.mode === 'showing' && t.activeCues.length === 1)));
});

test('changing the sound leaves picture subtitles alone', async () => {
  const {page, say, plays} = await viewer();
  await say({t: 'load', url: '/media/master.m3u8', title: 'Saved', startTime: 0, gen: 3, subtitleTypeIndex: 4,
    subs: [{typeIndex: 1, pictureBase: '/film/one/'}, {typeIndex: 4, pictureBase: '/film/four/'}]});
  await plays(0.5);
  await say({t: 'subtitleTrack', typeIndex: 4});
  await say({t: 'audioTrack', typeIndex: 1});
  assert.equal(await page.evaluate(() => window.picturePicks.pop()), 4);
});

test('subtitles on a server stream that starts at zero are on time, and picks name their load', async () => {
  const {page, say, plays, told} = await viewer();
  await say({t: 'load', url: origin + '/film/plain.m3u8', title: 'Server', startTime: 0, gen: 9, remote: true, subtitleTypeIndex: 0,
    subs: [{url: '/sub/words.vtt', typeIndex: 0, lang: 'en', label: 'English'}, {url: '/sub/words.vtt', typeIndex: 2, lang: 'sv', label: 'Svenska'}]});
  await plays(3);
  const cues = await page.evaluate(() => Array.from(document.querySelectorAll('track')).filter(t => t.track.mode === 'showing')
    .map(t => t.track.cues[0].startTime));
  assert.deepEqual(cues, [1]);
  await page.evaluate(() => { document.querySelector('track[data-typeindex="2"]').track.mode = 'showing'; });
  await page.waitForFunction(() => window.told.some(m => m.t === 'pickSubtitle'));
  assert.deepEqual(await told('pickSubtitle'), [{t: 'pickSubtitle', gen: 9, typeIndex: 2}]);
  await page.evaluate(() => { window.tvHelpers.playbackNotice('No sound'); window.tvHelpers.playbackNotice(''); });
  assert.deepEqual((await told('cantplay')).map(m => m.gen), [9, 9]);
});
