/* capturas-play.mjs — captura las 5 pantallas reales de la app de estudiantes
   para la ficha de Google Play, con Chrome headless a 412x915 (9:16).

   Uso:
     node herramientas/capturas-play.mjs /ruta/salida https://localhost:8443/
   (La app tiene que estar servida; con servidor-https.py el botón de Google sale
   visible porque el origen es https.)

   Recorre una prueba real de grado 11: inicia sesión como invitado, contesta la
   prueba completa (falla a propósito la pregunta destacada para que se vea la
   explicación inmediata) y guarda inicio, pregunta, explicación, resultado y
   cuenta. */
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import net from 'node:net';
import { fileURLToPath } from 'node:url';

const OUT = process.argv[2] || '/tmp/capturas';
const APP = process.argv[3] || 'https://localhost:8443/';
const BANCO = process.argv[4] || fileURLToPath(new URL('../../App Prueba Saber/datos/banco.json', import.meta.url));

/* Claves del banco: situación|pregunta -> respuesta correcta y letras posibles. */
const CLAVES = {};
{
  const b = JSON.parse(readFileSync(BANCO, 'utf8'));
  for (const s of b.situaciones || []) {
    for (const p of s.preguntas || []) {
      CLAVES[s.id + '|' + p.id] = {
        clave: String(p.clave || '').trim(),
        letras: Object.keys(p.opciones || {}).filter((k) => p.opciones[k]).sort(),
        figura: !!(p.imagen && p.imagen.datos),
        area: s.prueba,
        enunciado: String(p.enunciado || '').slice(0, 70)
      };
    }
  }
  console.log('  claves cargadas:', Object.keys(CLAVES).length);
}
const PERFIL = '/tmp/cap-perfil-' + Date.now();
mkdirSync(OUT, { recursive: true });

const PUERTO = await new Promise((res) => {
  const s = net.createServer();
  s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); });
});

const chrome = spawn('/usr/bin/google-chrome', [
  '--headless=new', '--remote-debugging-port=' + PUERTO, '--user-data-dir=' + PERFIL,
  '--ignore-certificate-errors', '--allow-insecure-localhost', '--no-first-run',
  '--no-default-browser-check', '--disable-features=Translate', '--hide-scrollbars',
  '--force-device-scale-factor=1', '--window-size=412,915', 'about:blank'
], { stdio: 'ignore' });

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
async function esperarCdp() {
  for (let i = 0; i < 80; i++) {
    try { const r = await fetch(`http://127.0.0.1:${PUERTO}/json/version`); if (r.ok) return; } catch {}
    await dormir(250);
  }
  throw new Error('CDP no respondio');
}

let ws, id = 0;
const pend = new Map();
function envio(method, params = {}) {
  const n = ++id;
  ws.send(JSON.stringify({ id: n, method, params }));
  return new Promise((res, rej) => pend.set(n, { res, rej }));
}
async function js(expr) {
  const r = await envio('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error('JS: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
  return r.result.value;
}
async function foto(nombre) {
  const r = await envio('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  const buf = Buffer.from(r.data, 'base64');
  writeFileSync(`${OUT}/${nombre}.png`, buf);
  console.log('  -', nombre + '.png', buf.length, 'B');
}
async function cargar(url, espera = 1300) {
  await envio('Page.navigate', { url });
  await dormir(espera);
  for (let i = 0; i < 40; i++) {
    const listo = await js("!!document.querySelector('#vista') && document.querySelector('#vista').textContent.trim().length > 0");
    if (listo) break;
    await dormir(250);
  }
  await dormir(400);
}
async function cerrarModales() {
  for (let i = 0; i < 3; i++) {
    const hecho = await js("(() => { const b = document.querySelector('#anuncio-cancelar, #anuncio-cerrar, #anuncio-seguir, #rep-cerrar'); if (b) { b.click(); return true; } return false; })()");
    if (!hecho) break;
    await dormir(300);
  }
}
async function clic(sel) {
  const ok = await js(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true; })()`);
  if (!ok) throw new Error('no existe ' + sel);
  await dormir(550);
}
async function estadoIntento() {
  const crudo = await js("(() => { try { const e = JSON.parse(localStorage.getItem('simulacro.estado.v1')); if (!e || !e.items) return null; return { indice: e.indice, grado: e.grado, items: e.items }; } catch (err) { return null; } })()");
  if (!crudo) return null;
  const items = crudo.items.map((it) => {
    const info = CLAVES[it.s + '|' + it.p] || { clave: '', letras: ['A', 'B', 'C', 'D'], figura: false };
    return { id: it.s + '|' + it.p, clave: info.clave, letras: info.letras, figura: info.figura, area: info.area, enunciado: info.enunciado };
  });
  return { indice: crudo.indice, grado: crudo.grado, total: items.length, items };
}

try {
  await esperarCdp();
  const t = await (await fetch(`http://127.0.0.1:${PUERTO}/json/new?about:blank`, { method: 'PUT' })).json();
  ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  ws.addEventListener('message', (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); }
  });
  await envio('Page.enable');
  await envio('Runtime.enable');
  await envio('Emulation.setDeviceMetricsOverride', { width: 412, height: 915, deviceScaleFactor: 1, mobile: true });

  await cargar(APP, 1800);
  console.log('  url:', await js('location.href'), '| titulo:', await js('document.title'));
  await js("try { localStorage.clear(); } catch (e) {} 'ok'");
  await cargar(APP, 1500);
  await cerrarModales();
  console.log('01 inicio');
  await foto('01-inicio');

  await js("(() => { const s = document.querySelector('#sel-grado-prueba'); s.value = '11'; s.dispatchEvent(new Event('change', { bubbles: true })); return s.value; })()");
  await dormir(400);
  await clic('#btn-prueba');
  await dormir(700);
  await cerrarModales();

  const est = await estadoIntento();
  if (!est) throw new Error('no hay intento en curso');
  console.log('  intento: grado', est.grado, '-', est.total, 'preguntas');
  est.items.forEach((x, i) => console.log('   ', i + 1, x.area, 'clave', x.clave, 'figura', x.figura ? 'si' : 'no', '|', x.enunciado));

  let iFigura = est.items.findIndex((x) => x.figura);
  if (iFigura < 0) iFigura = 0;
  console.log('  pregunta destacada:', iFigura + 1);

  for (let q = 0; q < est.total; q++) {
    const e = await estadoIntento();
    if (!e || e.indice !== q) { console.log('  (estado inesperado en', q, ')'); break; }
    const item = e.items[q];
    const mala = item.letras.find((l) => l !== item.clave) || item.letras[0];
    const elegida = q === iFigura ? mala : (q === 2 ? mala : item.clave);

    if (q === iFigura) {
      await js("window.scrollTo(0, 0); 'ok'");
      await dormir(300);
      console.log('02 pregunta');
      await foto('02-pregunta');
    }
    await clic(`[data-opcion="${elegida}"]`);
    await dormir(450);
    if (q === iFigura) {
      await js("(() => { const r = document.querySelector('.retro-inmediata'); if (!r) return 0; const y = r.getBoundingClientRect().top + window.scrollY - 130; window.scrollTo(0, Math.max(0, y)); return 1; })()");
      await dormir(400);
      console.log('03 explicacion');
      await foto('03-explicacion');
    }
    await cerrarModales();
    if (q < e.total - 1) { await clic('#btn-siguiente'); await dormir(550); }
  }

  await cerrarModales();
  await clic('#btn-finalizar');
  await dormir(1400);
  await cerrarModales();
  await js("window.scrollTo(0, 0); 'ok'");
  await dormir(300);
  console.log('04 resultado');
  await foto('04-resultado');

  await cargar(APP, 1500);
  await cerrarModales();
  await clic('#btn-mi-cuenta');
  await dormir(1400);
  await js("window.scrollTo(0, 0); 'ok'");
  await dormir(300);
  console.log('05 cuenta');
  await foto('05-cuenta');

  console.log('LISTO:', readdirSync(OUT).join(', '));
} catch (err) {
  console.error('ERROR:', err.message);
  process.exitCode = 1;
} finally {
  try { ws && ws.close(); } catch {}
  chrome.kill('SIGKILL');
}
