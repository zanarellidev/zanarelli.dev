const $ = (id) => document.getElementById(id);
const setStatus = (id, msg, kind) => {
  const el = $(id);
  el.textContent = msg;
  el.className = 'status' + (kind ? ' ' + kind : '');
};

const tabs = [...document.querySelectorAll('#toolList button')];
function selectTool(name) {
  if (!tabs.some(t => t.dataset.tool === name)) return false;
  tabs.forEach(t => {
    const on = t.dataset.tool === name;
    t.classList.toggle('active', on);
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
  });
  document.querySelectorAll('.tool-panel').forEach(p => p.classList.toggle('active', p.id === 'tool-' + name));
  return true;
}
$('toolList').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-tool]');
  if (!b) return;
  selectTool(b.dataset.tool);
  history.replaceState(null, '', '#' + b.dataset.tool);
});
$('toolList').addEventListener('keydown', (e) => {
  const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
  const i = tabs.indexOf(document.activeElement);
  if (!step || i < 0) return;
  e.preventDefault();
  const next = tabs[(i + step + tabs.length) % tabs.length];
  next.focus();
  next.click();
});
// #jwt, #regex, ... open the matching tool.
function openFromHash() {
  if (selectTool(location.hash.slice(1))) $('ferramentas').scrollIntoView();
}
window.addEventListener('hashchange', openFromHash);
openFromHash();

function copyText(value, btn) {
  if (!value) return;
  const label = btn.dataset.label || (btn.dataset.label = btn.textContent);
  const flash = (msg) => {
    btn.textContent = msg;
    setTimeout(() => { btn.textContent = label; }, 1200);
  };
  if (!navigator.clipboard) return flash('Indisponível');
  navigator.clipboard.writeText(value).then(() => flash('Copiado'), () => flash('Falhou'));
}

// JSON.parse silently rounds integers beyond 2^53; tell the user.
function hasUnsafeInteger(src) {
  const bare = src.replace(/"(?:[^"\\]|\\.)*"/g, '""');
  return (bare.match(/-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g) || [])
    .some(n => /^-?\d+$/.test(n) && !Number.isSafeInteger(Number(n)));
}

function fmtJson(sp) {
  const src = $('jsonIn').value;
  try {
    const o = JSON.parse(src);
    $('jsonOut').value = sp ? JSON.stringify(o, null, sp) : JSON.stringify(o);
    if (hasUnsafeInteger(src)) setStatus('jsonStatus', 'válido, mas há inteiros acima de 2^53 que perderam precisão', 'err');
    else setStatus('jsonStatus', 'válido', 'ok');
  } catch (e) {
    $('jsonOut').value = '';
    setStatus('jsonStatus', e.message, 'err');
  }
}

// Accepts standard and URL-safe Base64; throws on bytes that are not UTF-8 text.
function b64Decode(s) {
  s = s.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  s += '='.repeat((4 - s.length % 4) % 4);
  let bytes;
  try { bytes = Uint8Array.from(atob(s), c => c.charCodeAt(0)); }
  catch { throw new Error('Base64 inválido'); }
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
  catch { throw new Error('conteúdo não é texto UTF-8'); }
}

function decodeJwt() {
  $('jwtHeader').value = '';
  $('jwtPayload').value = '';
  const parts = $('jwtIn').value.trim().replace(/^Bearer\s+/i, '').split('.');
  if (parts.length !== 3) return setStatus('jwtStatus', 'formato inválido: um JWT tem 3 partes separadas por ponto', 'err');
  try {
    const h = JSON.parse(b64Decode(parts[0]));
    const p = JSON.parse(b64Decode(parts[1]));
    $('jwtHeader').value = JSON.stringify(h, null, 2);
    $('jwtPayload').value = JSON.stringify(p, null, 2);
    const now = Date.now() / 1000;
    const when = (t) => new Date(t * 1000).toLocaleString('pt-BR');
    if (typeof p?.exp === 'number' && now >= p.exp) setStatus('jwtStatus', 'expirado em ' + when(p.exp), 'err');
    else if (typeof p?.nbf === 'number' && now < p.nbf) setStatus('jwtStatus', 'válido somente a partir de ' + when(p.nbf), 'err');
    else if (typeof p?.exp === 'number') setStatus('jwtStatus', 'expira em ' + when(p.exp), 'ok');
    else setStatus('jwtStatus', 'sem claim exp', '');
  } catch (e) { setStatus('jwtStatus', e.message, 'err'); }
}

function bytesToB64(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
}

function runCodec(m) {
  const v = $('codecIn').value;
  try {
    let r = '';
    if (m === 'b64e') r = bytesToB64(new TextEncoder().encode(v));
    if (m === 'b64d') r = b64Decode(v);
    if (m === 'urle') r = encodeURIComponent(v);
    if (m === 'urld') r = decodeURIComponent(v);
    $('codecOut').value = r;
    setStatus('codecStatus', '', '');
  } catch (e) {
    $('codecOut').value = '';
    setStatus('codecStatus', e.message, 'err');
  }
}

const hex = (buf) => Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
$('hashIn').addEventListener('input', async () => {
  const v = $('hashIn').value;
  if (!v) { $('sha256Out').value = ''; $('sha512Out').value = ''; return; }
  const d = new TextEncoder().encode(v);
  const [a, b] = await Promise.all(['SHA-256', 'SHA-512'].map(alg => crypto.subtle.digest(alg, d)));
  if ($('hashIn').value !== v) return; // a newer keystroke owns the output
  $('sha256Out').value = hex(a);
  $('sha512Out').value = hex(b);
});

function genUuid() { $('uuidOut').value = crypto.randomUUID(); }
genUuid();

function runRegex() {
  const pat = $('rxPattern').value, flags = $('rxFlags').value, txt = $('rxText').value;
  if (!pat) { $('rxOut').value = ''; return setStatus('rxStatus', '', ''); }
  try {
    const rx = new RegExp(pat, flags.includes('g') ? flags : flags + 'g');
    const out = [];
    let total = 0;
    for (const m of txt.matchAll(rx)) {
      total++;
      if (out.length < 500) out.push(`${m.index}\t${m[0]}`);
      if (total >= 5000) break;
    }
    $('rxOut').value = out.join('\n') + (total > 500 ? `\n... (${total - 500} omitidas)` : '');
    setStatus('rxStatus', total + (total === 1 ? ' correspondência' : ' correspondências'), total ? 'ok' : '');
  } catch (e) { setStatus('rxStatus', e.message, 'err'); }
}
['rxPattern', 'rxFlags', 'rxText'].forEach(id => $(id).addEventListener('input', runRegex));

function tsConvert() {
  const v = $('tsIn').value.trim();
  const clear = () => ['tsUnix', 'tsIso', 'tsLocal'].forEach(i => { $(i).value = ''; });
  if (!v) { clear(); return setStatus('tsStatus', '', ''); }
  const numeric = /^-?\d+$/.test(v);
  // Epoch values of 1e11 or more are milliseconds (1e11 seconds is past year 5000).
  const ms = numeric && Math.abs(Number(v)) >= 1e11;
  const d = numeric ? new Date(ms ? Number(v) : Number(v) * 1000) : new Date(v);
  if (isNaN(d.getTime())) { clear(); return setStatus('tsStatus', 'valor não reconhecido', 'err'); }
  $('tsUnix').value = Math.floor(d.getTime() / 1000);
  $('tsIso').value = d.toISOString();
  $('tsLocal').value = d.toLocaleString('pt-BR', { dateStyle: 'full', timeStyle: 'long' });
  setStatus('tsStatus', numeric ? 'interpretado como ' + (ms ? 'milissegundos' : 'segundos') : '', '');
}
function tsNow() { $('tsIn').value = Math.floor(Date.now() / 1000); tsConvert(); }
$('tsIn').addEventListener('input', tsConvert);

// Action delegation (avoids inline onclick handlers for strict CSP)
document.getElementById('ferramentas').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-act]');
  if (!btn) return;
  const act = btn.dataset.act;
  if (act === 'fmtJson') fmtJson(Number(btn.dataset.arg || 0));
  else if (act === 'copy') copyText($(btn.dataset.target).value, btn);
  else if (act === 'decodeJwt') decodeJwt();
  else if (act === 'codec') runCodec(btn.dataset.arg);
  else if (act === 'genUuid') genUuid();
  else if (act === 'tsNow') tsNow();
});

$('referencia').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-copy-pre]');
  if (btn) copyText(btn.closest('.ref-card').querySelector('pre').textContent, btn);
});

// Leituras
const esc = (s) => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = (u) => {
  try {
    const p = new URL(String(u || ''));
    return (p.protocol === 'https:' || p.protocol === 'http:') ? p.href : '#';
  } catch { return '#'; }
};
// Epoch seconds from published_ts, falling back to "YYYY-MM-DD HH:MM UTC".
const itemTs = (it) => {
  if (Number.isFinite(it.published_ts)) return it.published_ts;
  const t = Date.parse(String(it.published_iso || '').replace(' UTC', 'Z').replace(' ', 'T'));
  return Number.isNaN(t) ? 0 : t / 1000;
};
const fmtDate = (ts) => {
  if (!ts) return '';
  const d = new Date(ts * 1000);
  const h = (Date.now() - d.getTime()) / 36e5;
  if (h < 1) return 'há menos de 1 h';
  if (h < 24) return 'há ' + Math.floor(h) + ' h';
  return d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });
};
// Aggregator feeds send placeholders such as "Comments" instead of a summary.
const hasSummary = (it) => !['', 'comments', 'comment', 'read more'].includes(String(it.summary || '').trim().toLowerCase());
let READS = [], cat = 'all', limit = 12;
function renderReads() {
  const q = $('readSearch').value.trim().toLowerCase();
  const list = READS.filter(it => {
    const c = (it.category || '').toLowerCase();
    if (cat === 'cloud' && !['cloud', 'infra'].includes(c)) return false;
    if (cat !== 'all' && cat !== 'cloud' && c !== cat) return false;
    if (!q) return true;
    return [it.title, it.source, it.summary].join(' ').toLowerCase().includes(q);
  });
  const shown = list.slice(0, limit);
  $('readList').innerHTML = shown.length ? shown.map(it => `
    <li>
      <div class="meta"><strong>${esc(it.source)}</strong>${esc(fmtDate(itemTs(it)))}</div>
      <div>
        <h4><a href="${esc(safeUrl(it.url))}" target="_blank" rel="noopener noreferrer">${esc(it.title)}</a></h4>
        ${hasSummary(it) ? `<p>${esc(it.summary)}</p>` : ''}
      </div>
    </li>`).join('') : '<li class="empty">Nada encontrado.</li>';
  $('moreBtn').hidden = list.length <= limit;
}
$('readTabs').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-cat]');
  if (!b) return;
  document.querySelectorAll('#readTabs button').forEach(x => {
    x.classList.toggle('active', x === b);
    x.setAttribute('aria-pressed', String(x === b));
  });
  cat = b.dataset.cat; limit = 12; renderReads();
});
$('readSearch').addEventListener('input', () => { limit = 12; renderReads(); });
$('moreBtn').addEventListener('click', () => { limit += 12; renderReads(); });

fetch('/data/dev-feed.json', { cache: 'no-store' })
  .then(r => {
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  })
  .then(d => {
    READS = (d.items || []).sort((a, b) => itemTs(b) - itemTs(a));
    const when = d.updated_at ? new Date(d.updated_at.replace(' UTC', 'Z').replace(' ', 'T')) : null;
    $('readsMeta').textContent = `${d.feeds_total || ''} fontes` + (when && !isNaN(when) ? ` · atualizado em ${when.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}` : '');
    renderReads();
  })
  .catch(() => { $('readList').innerHTML = '<li class="empty">Não foi possível carregar as leituras.</li>'; });
