// Check the note-by-note fit against recordings with known changes.
// Run:  uv run tests/make_cases.py && node tests/run.mjs [case ...]
// Needs Node 22 or later and Google Chrome or Chromium. It loads the app in headless Chrome, opens each
// test tab and recording, runs the comparison, and compares the fitted onsets with the true ones.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..'), out = path.join(root, 'tests', 'out');
const truth = JSON.parse(await readFile(path.join(out, 'truth.json'), 'utf8'));
const want = process.argv.slice(2), names = Object.keys(truth).filter(n => !want.length || want.includes(n));
const types = { html: 'text/html', js: 'text/javascript', sf3: 'application/octet-stream', woff2: 'font/woff2', json: 'application/json' };
const server = createServer(async (req, res) => {
  const file = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!file.startsWith(root) || !existsSync(file)) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': types[file.split('.').pop()] || 'application/octet-stream' }).end(await readFile(file));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/`;

const chromePath = ['google-chrome', 'chromium', 'chromium-browser'].find(c => process.env.PATH.split(':').some(d => existsSync(path.join(d, c))));
if (!chromePath) throw new Error('Google Chrome or Chromium was not found.');
const profile = await mkdtemp(path.join(tmpdir(), 'riff-test-'));
const chrome = spawn(chromePath, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--mute-audio', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const wsUrl = await new Promise((ok, no) => {
  let buf = ''; const t = setTimeout(() => no(new Error('Chrome did not start')), 20000);
  chrome.stderr.on('data', d => { buf += d; const m = buf.match(/DevTools listening on (ws:\/\/\S+)/); if (m) { clearTimeout(t); ok(m[1]); } });
});
const port = new URL(wsUrl).port;
const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r));
let id = 0; const waiting = new Map();
const pageErrors = [];
ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.method === 'Runtime.exceptionThrown') pageErrors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); if (m.id && waiting.has(m.id)) { const [ok, no] = waiting.get(m.id); waiting.delete(m.id); m.error ? no(new Error(m.error.message)) : ok(m.result); } });
const send = (method, params = {}) => new Promise((ok, no) => { waiting.set(++id, [ok, no]); ws.send(JSON.stringify({ id, method, params })); });
const js = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
const until = async (expr, what, ms = 180000) => { const t = Date.now(); for (;;) { if (await js(expr)) return; if (Date.now() - t > ms) throw new Error(`Timed out waiting for ${what}: ${await js("document.getElementById('msg').textContent+' | '+document.getElementById('cmpmsg').textContent")}`); await new Promise(r => setTimeout(r, 250)); } };
const setFile = async (sel, file) => { const { root: doc } = await send('DOM.getDocument'); const { nodeId } = await send('DOM.querySelector', { nodeId: doc.nodeId, selector: sel }); await send('DOM.setFileInputFiles', { nodeId, files: [file] }); };
await send('Page.enable'); await send('Runtime.enable');

const mean = l => l.reduce((p, c) => p + c, 0) / (l.length || 1), sd = l => { const m = mean(l); return Math.sqrt(mean(l.map(x => (x - m) ** 2))); };
const corr = (x, y) => { const mx = mean(x), my = mean(y); let a = 0, b = 0, c = 0; for (let i = 0; i < x.length; i++) { a += (x[i] - mx) * (y[i] - my); b += (x[i] - mx) ** 2; c += (y[i] - my) ** 2; } return a / Math.sqrt(b * c || 1); };
const ms = v => (v * 1000).toFixed(1).padStart(7), fails = [];
const check = (name, label, ok, value) => { console.log(`    ${ok ? 'pass' : 'FAIL'}  ${label}: ${value}`); if (!ok) fails.push(`${name}: ${label}`); };

for (const name of names) {
  const c = truth[name];
  await send('Page.navigate', { url });
  await until("document.readyState==='complete'&&!/^Loading|^Reading/.test(document.getElementById('msg').textContent)", 'the app to load');
  await js("new Promise(r=>{const q=indexedDB.deleteDatabase('riffmap');q.onsuccess=q.onerror=q.onblocked=()=>r(1)})");
  await setFile('#file', path.join(out, c.tab));
  await until("/bars\\./.test(document.getElementById('msg').textContent)", 'the tab to open');
  await setFile('#recf', path.join(out, c.wav));
  await until("!document.getElementById('recbox').hidden", 'the recording to open');
  if (c.second) await js("document.getElementById('partbtns').children[1].click()");
  if (process.env.FWI) await js(`for(const [k,v] of Object.entries(${process.env.FWI}))document.getElementById(k).value=v`);
  const t0 = Date.now();
  await js("document.getElementById('cmp').click()");
  await until("!document.getElementById('cmp').disabled", 'the comparison');
  const r = JSON.parse(await js("JSON.stringify({msg:document.getElementById('cmpmsg').textContent,inv:riffDebug.invert.all?.[0]?.last||null,fwi:riffDebug.invert.fwi||null,all:riffDebug.invert.all,text:document.getElementById('cmpout').innerText})"));
  console.log(`\n${name}  (${((Date.now() - t0) / 1000).toFixed(1)} s)  ${r.msg}`);
  await writeFile(path.join(out, `${name}.result.json`), JSON.stringify(r.inv));
  await writeFile(path.join(out, `${name}.all.json`), JSON.stringify(r.all));
  if (!r.inv || !r.inv.ev.length) { check(name, 'fit ran', false, 'no result'); continue; }
  const ev = r.inv.ev, tr = c.events, pair = ev.map((e, i) => ({ e, t: tr[i] })).filter(p => p.e.ok);
  if (ev.length !== tr.length) { check(name, 'note count', false, `${ev.length} fitted, ${tr.length} true`); continue; }
  // the sound bank's notes speak at different speeds, so onset error is judged within each pitch
  const raw = pair.map(p => p.e.tau - p.t.t), bias = mean(raw), byPitch = Map.groupBy(pair, p => p.t.midi);
  const err = pair.map(p => p.e.tau - p.t.t - mean(byPitch.get(p.t.midi).map(x => x.e.tau - x.t.t)));
  if (r.fwi) check(name, 'joint inversion lowers the misfit', r.fwi.scales.every(s => s.end < 0.9) && r.fwi.hist.every((h, i, l) => !i || l[i - 1].sc !== h.sc || h.j <= l[i - 1].j + 1e-9), r.fwi.scales.map(s => `${Math.round(100 * s.end)}% in ${s.iters}`).join(', '));
  if (r.fwi && process.env.SHOW) console.log(`    joint inversion: ${r.fwi.iters} iterations, misfit ${r.fwi.hist.map(h => Math.round(h.j * 100)).filter((_, i, l) => i % 5 === 0 || i === l.length - 1).join(' ')} %, decay ${r.fwi.Td.map(v => v.toFixed(2))} s, scales ${JSON.stringify(r.fwi.scales)}`);
  if (r.inv.count) console.log(`    the two methods agree on ${r.inv.count.agree} attacks and disagree on ${r.inv.count.moved}`);
  console.log(`    attacks found ${r.inv.ok} of ${r.inv.n}; misfit reduction ${(100 * r.inv.red).toFixed(0)}%`);
  console.log(`    onset error: mean ${ms(bias)} ms, spread within a pitch ${ms(sd(err))} ms, worst ${ms(Math.max(...err.map(Math.abs)))} ms`);
  const busy0 = name.includes('drums') || !!c.second;
  check(name, 'attacks found', r.inv.ok >= (busy0 ? 0.6 : 0.75) * r.inv.n, `${(100 * r.inv.ok / r.inv.n).toFixed(0)}%`);
  const drums = name.includes('drums'); // drum hits blur the fit
  check(name, `onset spread within a pitch under ${drums ? 10 : 6} ms`, sd(err) < (drums ? 0.010 : 0.006), `${ms(sd(err))} ms`);
  const dev = pair.map(p => p.e.dev), sh = pair.map(p => p.t.shift);
  if (name === 'straight') check(name, 'no timing invented', sd(dev) < 0.006, `spread ${ms(sd(dev))} ms`);
  if (name.startsWith('random')) check(name, 'timing follows the truth', corr(dev, sh) > (drums ? 0.8 : 0.9), `correlation ${corr(dev, sh).toFixed(3)}, error spread ${ms(sd(dev.map((d, i) => d - sh[i])))} ms`);
  if (c.second) {
    const two = r.all[1], p2 = two?.last ? two.last.ev.map((e, i) => ({ e, t: c.second[i] })).filter(p => p.e.ok) : [];
    // each measured part has its own inverted result; a part that was not measured says so and can be measured from there
    await js("(()=>{const h=document.getElementById('hear');h.value='inv';h.onchange()})()"); await until('!!riffDebug.invUrl()', 'the first inverted result');
    const one = await js("document.getElementById('audio').src");
    await js("(()=>{const t=document.getElementById('track');t.selectedIndex=1;t.onchange()})()"); await until('!!riffDebug.invUrl()', 'the second inverted result');
    const inv = JSON.parse(await js("JSON.stringify({n:riffDebug.rec.inv.size,differ:document.getElementById('audio').src!=="+JSON.stringify(one)+"&&document.getElementById('audio').src===riffDebug.invUrl(),plain:[...riffDebug.rec.inv.values()].some(v=>v.plain),note:document.getElementById('invmsg').textContent})"));
    check(name, 'inverted result for each part, on sampled instruments', inv.n === 2 && inv.differ && !inv.plain && /Ready/.test(inv.note), JSON.stringify(inv));
    check(name, 'both parts reported', r.all.length === 2 && /Guitar 2/.test(r.text), r.all.map(x => x.name).join(', '));
    if (p2.length) { const one = p2.filter(p => p.t.q % 4 === 0).map(p => p.e.dev), rest = p2.filter(p => p.t.q % 4 !== 0).map(p => p.e.dev), d = mean(one) - mean(rest);
      console.log(`    second guitar: attacks found ${two.last.ok} of ${two.last.n}`);
      check(name, 'second guitar: attacks found', two.last.ok >= 0.4 * two.last.n, `${(100 * two.last.ok / two.last.n).toFixed(0)}%`);
      check(name, 'second guitar: downbeats 30 ms early', Math.abs(d + 0.03) < 0.008, `${ms(d)} ms`); } else check(name, 'second guitar measured', false, 'no result');
  }
  if (name === 'swing' || name === 'duo') { const on = pair.filter(p => p.t.q % 1 === 0).map(p => p.e.dev), off = pair.filter(p => Math.abs(p.t.q % 1 - 0.5) < 1e-6).map(p => p.e.dev), d = mean(off) - mean(on); check(name, 'offbeats 30 ms late', Math.abs(d - 0.03) < 0.006, `${ms(d)} ms`); }
  if (name === 'push') {
    const one = pair.filter(p => p.t.q % 4 === 0).map(p => p.e.dev), rest = pair.filter(p => p.t.q % 4 !== 0).map(p => p.e.dev), d = mean(one) - mean(rest);
    check(name, 'downbeats 30 ms early', Math.abs(d + 0.03) < 0.008, `${ms(d)} ms`);
    const loud = pair.filter(p => p.t.vel > 100).map(p => p.e.lv), soft = pair.filter(p => p.t.vel <= 100).map(p => p.e.lv);
    check(name, 'accents are louder', mean(loud) - mean(soft) > 3, `${(mean(loud) - mean(soft)).toFixed(1)} dB`);
  }
  if (name === 'wrong') {
    const got = Object.fromEntries(ev.map((e, i) => [i, e.alt]).filter(([, a]) => a != null)), exp = Object.entries(c.wrong);
    const hit = exp.filter(([i, d]) => got[i] === -d).length, extra = Object.keys(got).filter(i => !(i in c.wrong)).length;
    check(name, 'changed notes found', hit === exp.length, `${hit} of ${exp.length}`);
    check(name, 'no false alarms', extra === 0, `${extra}`);
  }
  if (name === 'straight') {
    // with the shown part unmeasured, choosing the inverted result offers to measure it; here that is simulated by clearing it
    const note = await js("(()=>{riffDebug.rec.inv.clear();const h=document.getElementById('hear');h.querySelector('[value=inv]').disabled=false;h.value='inv';h.onchange();return document.getElementById('invmsg').textContent})()");
    check(name, 'missing inverted result is explained', /Measure Guitar now/.test(note), note);
    await js("document.querySelector('#invmsg button').click()"); await until("!document.getElementById('cmp').disabled&&!!riffDebug.invUrl()", 'measuring from the note');
    check(name, 'measured from the note', await js("document.getElementById('hear').value==='inv'&&document.getElementById('audio').src===riffDebug.invUrl()&&/Ready/.test(document.getElementById('invmsg').textContent)"), 'ok');
  }
  if (name === 'swing') {
    // the inverted result: it must play, and when it is compared as a recording it must show the same planted timing
    const tr0 = Date.now(); await js("(()=>{const h=document.getElementById('hear');h.value='inv';h.onchange()})()"); await until('!!riffDebug.invUrl()', 'the inverted result');
    check(name, 'inverted result uses sampled instruments', await js('!riffDebug.rec.inv.get(0).plain'), `made in ${((Date.now() - tr0) / 1000).toFixed(1)} s`);
    const b64 = await js("riffDebug.invUrl()?fetch(riffDebug.invUrl()).then(r=>r.arrayBuffer()).then(b=>{let s='';const u=new Uint8Array(b);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)}):''");
    check(name, 'inverted result made', b64.length > 1000, `${Math.round(b64.length * 0.75 / 1024)} KB`);
    if (b64) {
      const wav = path.join(out, 'swing.inverted.wav'); await writeFile(wav, Buffer.from(b64, 'base64'));
      await js("document.getElementById('hear').value='inv';document.getElementById('hear').onchange();document.getElementById('play').click()");
      await new Promise(r => setTimeout(r, 1500));
      const st = JSON.parse(await js("JSON.stringify({t:document.getElementById('audio').currentTime,paused:document.getElementById('audio').paused,inv:document.getElementById('audio').src===riffDebug.invUrl()})"));
      check(name, 'inverted result plays', st.inv && !st.paused && st.t > 2, `at ${st.t.toFixed(2)} s`);
      await js("document.getElementById('play').click()");
      await setFile('#recf', wav);
      await until("document.getElementById('recname').textContent==='swing.inverted.wav'", 'the inverted result to open');
      await js("document.getElementById('cmp').click()"); await until("!document.getElementById('cmp').disabled", 'the second comparison');
      const again = JSON.parse(await js("JSON.stringify(riffDebug.invert.all?.[0]?.last||null)"));
      const p2 = again ? again.ev.map((e, i) => ({ e, t: tr[i] })).filter(p => p.e.ok) : [];
      const d = mean(p2.filter(p => Math.abs(p.t.q % 1 - 0.5) < 1e-6).map(p => p.e.dev)) - mean(p2.filter(p => p.t.q % 1 === 0).map(p => p.e.dev));
      // notes that could not be measured are played on the pulse, so the average is a little under 30 ms
      check(name, 'inverted result, compared again: offbeats late', p2.length > 100 && Math.abs(d - 0.03) < 0.008, `${ms(d)} ms from ${p2.length} attacks`);
    }
  }
  if (process.env.SHOT) { await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }); await js(`(document.querySelector(${JSON.stringify(process.env.SHOT)})||document.body).scrollIntoView()`); await new Promise(r => setTimeout(r, 400)); const shot = await send('Page.captureScreenshot', { format: 'png' }); await writeFile(path.join(out, `${name}.png`), Buffer.from(shot.data, 'base64')); }
  if (process.env.SHOW) console.log(r.text.split('How the part is played')[1]);
}
if (pageErrors.length) { console.log('\nErrors in the page:\n  ' + [...new Set(pageErrors)].join('\n  ')); fails.push('errors in the page'); }
ws.close(); chrome.kill(); server.close(); await new Promise(r => setTimeout(r, 300)); await rm(profile, { recursive: true, force: true }).catch(() => {});
console.log(fails.length ? `\n${fails.length} failed:\n  ${fails.join('\n  ')}` : '\nAll checks passed.');
process.exit(fails.length ? 1 : 0);
