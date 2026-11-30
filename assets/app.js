'use strict';

const $ = (id) => document.getElementById(id);

function el(tag, props, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function setStatus(id, message, kind) {
  $(id).textContent = message;
  $(id).className = 'status' + (kind ? ' ' + kind : '');
}

function copyText(value, button) {
  if (!value) return;
  const label = button.dataset.label || (button.dataset.label = button.textContent);
  const flash = (text) => {
    button.textContent = text;
    setTimeout(() => { button.textContent = label; }, 1200);
  };
  if (!navigator.clipboard) return flash('Indisponível');
  navigator.clipboard.writeText(value).then(() => flash('Copiado'), () => flash('Falhou'));
}

// Label/value lines with a copy button each.
function renderRows(container, rows) {
  container.replaceChildren(...rows.map(([label, value]) => {
    const copy = el('button', { type: 'button', textContent: 'Copiar', disabled: !value });
    copy.addEventListener('click', () => copyText(value, copy));
    return el('div', { className: 'row' },
      el('span', { textContent: label }),
      el('code', { textContent: value || '—' }),
      copy);
  }));
}

// Segmented controls: one pressed button per group.
const choice = (group) => document.querySelector(`[data-group="${group}"] [aria-pressed="true"]`).dataset.value;
function press(group, value) {
  document.querySelectorAll(`[data-group="${group}"] button`)
    .forEach(b => b.setAttribute('aria-pressed', String(b.dataset.value === value)));
}
const onChoice = {};
document.addEventListener('click', (e) => {
  const button = e.target.closest('button');
  if (!button) return;
  const group = button.closest('[data-group]');
  if (group) {
    press(group.dataset.group, button.dataset.value);
    onChoice[group.dataset.group]?.();
  } else if (button.dataset.copy) {
    copyText($(button.dataset.copy).value, button);
  } else if (button.dataset.clear) {
    const field = $(button.dataset.clear);
    field.value = '';
    field.dispatchEvent(new Event('input'));
    field.focus();
  } else if (button.hasAttribute('data-copy-pre')) {
    copyText(button.closest('.snippet').querySelector('pre').textContent, button);
  }
});

const relative = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' });
function timeAgo(date) {
  const seconds = (date.getTime() - Date.now()) / 1000;
  const units = [['year', 31536000], ['month', 2592000], ['day', 86400], ['hour', 3600], ['minute', 60]];
  const [unit, size] = units.find(([, s]) => Math.abs(seconds) >= s) || ['second', 1];
  return relative.format(Math.round(seconds / size), unit);
}
const localDate = (date) => date.toLocaleString('pt-BR', { dateStyle: 'medium', timeStyle: 'medium' });

/* Views: one section at a time, addressed by the URL hash. */
const views = [...document.querySelectorAll('.view')].map(v => v.id.slice('view-'.length));
function showView() {
  const hash = location.hash.slice(1);
  const name = views.includes(hash) ? hash : 'json';
  views.forEach(v => { $('view-' + v).hidden = v !== name; });
  document.querySelectorAll('#sidebar a').forEach(a => {
    const current = a.hash === '#' + name;
    if (current) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
    if (current) {
      document.title = name === 'json' && !hash ? 'zanarelli.dev' : a.textContent + ' · zanarelli.dev';
      a.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  });
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', showView);
document.querySelector('.skip').addEventListener('click', (e) => {
  e.preventDefault();
  $('conteudo').focus();
});

/* JSON */
// JSON.parse silently rounds integers beyond 2^53; tell the user.
function hasUnsafeInteger(source) {
  const bare = source.replace(/"(?:[^"\\]|\\.)*"/g, '""');
  return (bare.match(/-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g) || [])
    .some(n => /^-?\d+$/.test(n) && !Number.isSafeInteger(Number(n)));
}
function jsonErrorMessage(source, error) {
  const message = 'JSON inválido: ' + error.message;
  const position = /position (\d+)/.exec(error.message);
  if (!position || /line \d+/.test(error.message)) return message;
  const before = source.slice(0, Number(position[1])).split('\n');
  return `${message} (linha ${before.length}, coluna ${before.at(-1).length + 1})`;
}
function formatJson() {
  const source = $('jsonIn').value;
  $('jsonOut').value = '';
  if (!source.trim()) return setStatus('jsonStatus', '');
  try {
    $('jsonOut').value = JSON.stringify(JSON.parse(source), null, Number(choice('jsonIndent')));
  } catch (error) {
    return setStatus('jsonStatus', jsonErrorMessage(source, error), 'err');
  }
  if (hasUnsafeInteger(source)) return setStatus('jsonStatus', 'Válido, mas inteiros acima de 2^53 perderam precisão', 'err');
  const bytes = new TextEncoder().encode($('jsonOut').value).length;
  setStatus('jsonStatus', `Válido · ${bytes.toLocaleString('pt-BR')} bytes`, 'ok');
}
$('jsonIn').addEventListener('input', formatJson);
onChoice.jsonIndent = formatJson;

/* Base64 */
const utf8 = new TextEncoder();
// Accepts standard and URL-safe Base64.
function base64ToBytes(text) {
  let s = text.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  s += '='.repeat((4 - s.length % 4) % 4);
  try { return Uint8Array.from(atob(s), c => c.charCodeAt(0)); }
  catch { throw new Error('Base64 inválido'); }
}
function base64ToText(text) {
  const bytes = base64ToBytes(text);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
  catch { throw new Error('O conteúdo não é texto UTF-8'); }
}
function bytesToBase64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

/* JWT */
const HMAC = { HS256: 'SHA-256', HS384: 'SHA-384', HS512: 'SHA-512' };
let jwt = null;

function decodeJwt() {
  jwt = null;
  $('jwtHeader').value = '';
  $('jwtPayload').value = '';
  $('jwtClaims').hidden = true;
  const token = $('jwtIn').value.trim().replace(/^Bearer\s+/i, '');
  verifyJwt();
  if (!token) return setStatus('jwtStatus', '');
  const parts = token.split('.');
  if (parts.length !== 3) return setStatus('jwtStatus', 'Formato inválido: um JWT tem 3 partes separadas por ponto', 'err');
  let header, payload;
  try {
    header = JSON.parse(base64ToText(parts[0]));
    payload = JSON.parse(base64ToText(parts[1]));
  } catch (error) {
    return setStatus('jwtStatus', 'Não foi possível decodificar: ' + error.message, 'err');
  }
  jwt = { header, signed: parts[0] + '.' + parts[1], signature: parts[2] };
  $('jwtHeader').value = JSON.stringify(header, null, 2);
  $('jwtPayload').value = JSON.stringify(payload, null, 2);

  const names = { iat: 'Emitido', nbf: 'Válido a partir de', exp: 'Expira' };
  const dated = Object.keys(names).filter(k => Number.isFinite(payload?.[k]) && !isNaN(new Date(payload[k] * 1000)));
  $('jwtClaims').hidden = !dated.length;
  $('jwtClaims').replaceChildren(...dated.map(k => {
    const date = new Date(payload[k] * 1000);
    return el('div', { className: 'row' },
      el('dt', { textContent: names[k] }),
      el('dd', { textContent: `${localDate(date)} (${timeAgo(date)})` }));
  }));

  const now = Date.now() / 1000;
  if (dated.includes('exp') && now >= payload.exp) setStatus('jwtStatus', 'Token expirado', 'err');
  else if (dated.includes('nbf') && now < payload.nbf) setStatus('jwtStatus', 'Token ainda não é válido', 'err');
  else if (dated.includes('exp')) setStatus('jwtStatus', 'Dentro da validade', 'ok');
  else setStatus('jwtStatus', 'Sem claim exp');
  verifyJwt();
}

let verification = 0;
async function verifyJwt() {
  const run = ++verification;
  const secret = $('jwtSecret').value;
  if (!jwt || !secret) return setStatus('jwtSigStatus', '');
  const hash = HMAC[jwt.header?.alg];
  if (!hash) return setStatus('jwtSigStatus', 'Verificação disponível apenas para HS256, HS384 e HS512');
  let valid = false;
  try {
    const key = await crypto.subtle.importKey('raw', utf8.encode(secret), { name: 'HMAC', hash }, false, ['verify']);
    valid = await crypto.subtle.verify('HMAC', key, base64ToBytes(jwt.signature), utf8.encode(jwt.signed));
  } catch { /* malformed signature counts as invalid */ }
  if (run !== verification) return;
  setStatus('jwtSigStatus', valid ? 'Assinatura válida' : 'Assinatura inválida', valid ? 'ok' : 'err');
}
$('jwtIn').addEventListener('input', decodeJwt);
$('jwtSecret').addEventListener('input', verifyJwt);

/* Base64 and URL */
const CODECS = {
  b64: { encode: (v) => bytesToBase64(utf8.encode(v)), decode: base64ToText },
  url: {
    encode: encodeURIComponent,
    decode: (v) => {
      try { return decodeURIComponent(v); }
      catch { throw new Error('Sequência % inválida'); }
    }
  }
};
function runCodec() {
  const value = $('codecIn').value;
  $('codecOut').value = '';
  setStatus('codecStatus', '');
  if (!value) return;
  try { $('codecOut').value = CODECS[choice('codecType')][choice('codecDir')](value); }
  catch (error) { setStatus('codecStatus', error.message, 'err'); }
}
$('codecIn').addEventListener('input', runCodec);
onChoice.codecType = onChoice.codecDir = runCodec;
$('codecSwap').addEventListener('click', () => {
  if (!$('codecOut').value) return;
  $('codecIn').value = $('codecOut').value;
  press('codecDir', choice('codecDir') === 'encode' ? 'decode' : 'encode');
  runCodec();
});

/* Hash */
const ALGORITHMS = ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'];
const MAX_FILE = 256 * 1024 * 1024;
const hex = (buffer) => Array.from(new Uint8Array(buffer), b => b.toString(16).padStart(2, '0')).join('');
let hashes = [], hashRun = 0;

function showHashes(values) {
  hashes = values;
  renderRows($('hashRows'), ALGORITHMS.map((name, i) => [name, values[i] || '']));
  compareHash();
}
function compareHash() {
  const expected = $('hashExpected').value.trim().toLowerCase();
  if (!expected || !hashes.length) return setStatus('hashMatch', '');
  const found = hashes.indexOf(expected);
  if (found < 0) setStatus('hashMatch', 'Não confere com nenhum dos hashes', 'err');
  else setStatus('hashMatch', 'Confere com ' + ALGORITHMS[found], 'ok');
}
// A newer input always owns the output, however long older digests take.
async function digest(read, status) {
  const run = ++hashRun;
  showHashes([]);
  setStatus('hashStatus', status && 'Calculando…');
  try {
    const bytes = await read();
    const values = await Promise.all(ALGORITHMS.map(a => crypto.subtle.digest(a, bytes)));
    if (run !== hashRun) return;
    showHashes(values.map(hex));
    setStatus('hashStatus', status);
  } catch {
    if (run === hashRun) setStatus('hashStatus', 'Não foi possível calcular o hash', 'err');
  }
}
$('hashIn').addEventListener('input', () => {
  const value = $('hashIn').value;
  $('hashFile').value = '';
  if (value) return digest(async () => utf8.encode(value), '');
  hashRun++;
  showHashes([]);
  setStatus('hashStatus', '');
});
$('hashFile').addEventListener('change', () => {
  const file = $('hashFile').files[0];
  if (!file) return;
  $('hashIn').value = '';
  if (file.size > MAX_FILE) {
    hashRun++;
    showHashes([]);
    return setStatus('hashStatus', 'Arquivo acima de 256 MB', 'err');
  }
  digest(() => file.arrayBuffer(), `${file.name} · ${file.size.toLocaleString('pt-BR')} bytes`);
});
$('hashExpected').addEventListener('input', compareHash);

/* UUID */
function generateUuids() {
  const count = Math.min(100, Math.max(1, Math.floor(Number($('uuidCount').value)) || 1));
  $('uuidCount').value = count;
  $('uuidOut').value = Array.from({ length: count }, () => crypto.randomUUID()).join('\n');
}
$('uuidBtn').addEventListener('click', generateUuids);

/* Regex: runs in a worker so a runaway pattern cannot freeze the page. */
const REGEX_TIMEOUT = 1000;
// Trusted Types: the only script URL this page may load at run time.
const WORKER_PATH = '/assets/regex-worker.js';
const workerUrl = window.trustedTypes
  ? window.trustedTypes.createPolicy('regex-worker', { createScriptURL: () => WORKER_PATH }).createScriptURL(WORKER_PATH)
  : WORKER_PATH;
let worker = null, regexTimer = 0;

function stopRegex() {
  clearTimeout(regexTimer);
  worker?.terminate();
  worker = null;
}
function renderMatches(text, matches, total) {
  const preview = [];
  let end = 0;
  for (const m of matches) {
    if (m.index < end || !m.value) continue;
    preview.push(text.slice(end, m.index), el('mark', { textContent: m.value }));
    end = m.index + m.value.length;
  }
  preview.push(text.slice(end));
  $('rxPreview').replaceChildren(...preview);
  $('rxMatches').replaceChildren(...matches.slice(0, 100).map(m => {
    const groups = m.groups.map(([name, value]) => `${name}: ${value ?? '—'}`).join('   ');
    return el('li', {},
      el('code', { textContent: m.value || '(vazio)' }),
      el('span', { textContent: `posição ${m.index}${groups ? '   ' + groups : ''}` }));
  }));
  const shown = total > 100 ? ' · primeiras 100 listadas' : '';
  setStatus('rxStatus', `${total} ${total === 1 ? 'correspondência' : 'correspondências'}${shown}`, total ? 'ok' : '');
}
function runRegex() {
  stopRegex();
  const pattern = $('rxPattern').value, flags = $('rxFlags').value, text = $('rxText').value;
  $('rxPreview').textContent = text;
  $('rxMatches').replaceChildren();
  if (!pattern) return setStatus('rxStatus', '');
  worker = new Worker(workerUrl);
  worker.onmessage = ({ data }) => {
    stopRegex();
    if (data.error) return setStatus('rxStatus', data.error, 'err');
    renderMatches(text, data.matches, data.total);
  };
  worker.onerror = () => { stopRegex(); setStatus('rxStatus', 'Não foi possível executar a expressão', 'err'); };
  regexTimer = setTimeout(() => {
    stopRegex();
    setStatus('rxStatus', 'Interrompido: a expressão levou mais de 1 segundo', 'err');
  }, REGEX_TIMEOUT);
  worker.postMessage({ pattern, flags, text });
}
['rxPattern', 'rxFlags', 'rxText'].forEach(id => $(id).addEventListener('input', runRegex));

/* Timestamp */
function convertTime() {
  const value = $('tsIn').value.trim();
  const numeric = /^-?\d+$/.test(value);
  // Epoch values of 1e11 or more are milliseconds (1e11 seconds is past year 5000).
  const millis = numeric && Math.abs(Number(value)) >= 1e11;
  const date = numeric ? new Date(Number(value) * (millis ? 1 : 1000)) : new Date(value);
  const valid = value !== '' && !isNaN(date.getTime());
  renderRows($('tsRows'), [
    ['Unix (s)', valid ? String(Math.floor(date.getTime() / 1000)) : ''],
    ['Unix (ms)', valid ? String(date.getTime()) : ''],
    ['ISO 8601 (UTC)', valid ? date.toISOString() : ''],
    ['Horário local', valid ? localDate(date) : ''],
    ['Relativo', valid ? timeAgo(date) : '']
  ]);
  if (value && !valid) return setStatus('tsStatus', 'Valor não reconhecido', 'err');
  setStatus('tsStatus', valid && numeric ? 'Lido como ' + (millis ? 'milissegundos' : 'segundos') : '');
}
function timeNow() {
  $('tsIn').value = Math.floor(Date.now() / 1000);
  convertTime();
}
$('tsIn').addEventListener('input', convertTime);
$('tsNow').addEventListener('click', timeNow);

/* Reading list */
const CATEGORIES = [
  ['software', 'Software', ['software']],
  ['cloud', 'Cloud e infra', ['cloud', 'infra']],
  ['systems', 'Sistemas', ['systems']],
  ['architecture', 'Arquitetura', ['architecture']]
];
const PAGE = 20;
let reads = [], limit = PAGE;

function safeUrl(url) {
  try {
    const parsed = new URL(String(url || ''));
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : '#';
  } catch { return '#'; }
}
// published_ts when present, else "YYYY-MM-DD HH:MM UTC".
function publishedAt(item) {
  if (Number.isFinite(item.published_ts)) return new Date(item.published_ts * 1000);
  return new Date(String(item.published_iso || '').replace(' UTC', 'Z').replace(' ', 'T'));
}
function renderReads() {
  const query = $('readSearch').value.trim().toLowerCase();
  const category = CATEGORIES.find(c => c[0] === choice('readCat'));
  const list = reads.filter(it =>
    (!category || category[2].includes(it.category)) &&
    (!query || `${it.title} ${it.source}`.toLowerCase().includes(query)));
  $('readList').replaceChildren(...list.slice(0, limit).map(it => {
    const date = publishedAt(it);
    return el('li', {},
      el('a', { href: safeUrl(it.url), target: '_blank', rel: 'noopener noreferrer', textContent: it.title }),
      el('span', { textContent: it.source + (isNaN(date) ? '' : ' · ' + timeAgo(date)) }));
  }));
  if (!list.length) $('readList').append(el('li', { className: 'empty', textContent: 'Nada encontrado.' }));
  $('moreBtn').hidden = list.length <= limit;
}
// Only categories that have items get a button.
function renderCategories() {
  const present = CATEGORIES.filter(c => reads.some(it => c[2].includes(it.category)));
  $('readTabs').replaceChildren(...[['all', 'Tudo'], ...present].map(([value, label]) => {
    const button = el('button', { type: 'button', textContent: label });
    button.dataset.value = value;
    button.setAttribute('aria-pressed', String(value === 'all'));
    return button;
  }));
}
onChoice.readCat = () => { limit = PAGE; renderReads(); };
$('readSearch').addEventListener('input', onChoice.readCat);
$('moreBtn').addEventListener('click', () => { limit += PAGE; renderReads(); });

async function loadReads() {
  try {
    const response = await fetch('/data/dev-feed.json', { cache: 'no-store' });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const data = await response.json();
    reads = (data.items || []).sort((a, b) => (publishedAt(b) - publishedAt(a)) || 0);
    const updated = publishedAt({ published_iso: data.updated_at });
    if (!isNaN(updated)) $('readsMeta').textContent = `${reads.length} artigos · atualizado ${timeAgo(updated)}`;
    renderCategories();
    renderReads();
  } catch {
    $('readList').replaceChildren(el('li', { className: 'empty', textContent: 'Não foi possível carregar as leituras.' }));
  }
}

showView();
showHashes([]);
generateUuids();
timeNow();
loadReads();
