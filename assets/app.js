const $ = (id) => document.getElementById(id);
const setStatus = (id, msg, kind) => {
  const el = $(id);
  el.textContent = msg;
  el.className = 'status' + (kind ? ' ' + kind : '');
};

$('toolList').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-tool]');
  if (!b) return;
  document.querySelectorAll('#toolList button').forEach(x => x.classList.toggle('active', x === b));
  document.querySelectorAll('.tool-panel').forEach(p => p.classList.toggle('active', p.id === 'tool-' + b.dataset.tool));
});

function copyEl(id, btn) {
  const v = $(id).value;
  if (!v || !navigator.clipboard) return;
  navigator.clipboard.writeText(v).then(() => {
    const t = btn.textContent;
    btn.textContent = 'Copiado';
    setTimeout(() => { btn.textContent = t; }, 1200);
  }).catch(() => {});
}

function fmtJson(sp) {
  try {
    const o = JSON.parse($('jsonIn').value);
    $('jsonOut').value = sp ? JSON.stringify(o, null, sp) : JSON.stringify(o);
    setStatus('jsonStatus', 'válido', 'ok');
  } catch (e) { setStatus('jsonStatus', e.message, 'err'); }
}

function b64urlDecode(s) {
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  s += '='.repeat((4 - s.length % 4) % 4);
  return new TextDecoder().decode(Uint8Array.from(atob(s), c => c.charCodeAt(0)));
}

function decodeJwt() {
  const parts = $('jwtIn').value.trim().split('.');
  if (parts.length < 2) return setStatus('jwtStatus', 'formato inválido', 'err');
  try {
    const h = JSON.parse(b64urlDecode(parts[0]));
    const p = JSON.parse(b64urlDecode(parts[1]));
    $('jwtHeader').value = JSON.stringify(h, null, 2);
    $('jwtPayload').value = JSON.stringify(p, null, 2);
    if (p.exp) {
      const d = new Date(p.exp * 1000);
      const exp = Date.now() > d.getTime();
      setStatus('jwtStatus', (exp ? 'expirado em ' : 'expira em ') + d.toLocaleString('pt-BR'), exp ? 'err' : 'ok');
    } else setStatus('jwtStatus', 'sem claim exp', '');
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
    if (m === 'b64d') r = new TextDecoder().decode(Uint8Array.from(atob(v.trim()), c => c.charCodeAt(0)));
    if (m === 'urle') r = encodeURIComponent(v);
    if (m === 'urld') r = decodeURIComponent(v);
    $('codecOut').value = r;
    setStatus('codecStatus', '', '');
  } catch (e) { setStatus('codecStatus', e.message, 'err'); }
}

const hex = (buf) => Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
$('hashIn').addEventListener('input', async () => {
  const v = $('hashIn').value;
  if (!v) { $('sha256Out').value = ''; $('sha512Out').value = ''; return; }
  const d = new TextEncoder().encode(v);
  $('sha256Out').value = hex(await crypto.subtle.digest('SHA-256', d));
  $('sha512Out').value = hex(await crypto.subtle.digest('SHA-512', d));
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
  if (!v) { ['tsUnix', 'tsIso', 'tsLocal'].forEach(i => { $(i).value = ''; }); return setStatus('tsStatus', '', ''); }
  let d;
  if (/^-?\d+$/.test(v)) d = new Date(v.length > 11 ? Number(v) : Number(v) * 1000);
  else d = new Date(v);
  if (isNaN(d.getTime())) return setStatus('tsStatus', 'valor não reconhecido', 'err');
  $('tsUnix').value = Math.floor(d.getTime() / 1000);
  $('tsIso').value = d.toISOString();
  $('tsLocal').value = d.toLocaleString('pt-BR', { dateStyle: 'full', timeStyle: 'long' });
  setStatus('tsStatus', '', '');
}
function tsNow() { $('tsIn').value = Math.floor(Date.now() / 1000); tsConvert(); }
$('tsIn').addEventListener('input', tsConvert);

// Action delegation (avoids inline onclick handlers for strict CSP)
document.getElementById('ferramentas').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-act]');
  if (!btn) return;
  const act = btn.dataset.act;
  if (act === 'fmtJson') fmtJson(Number(btn.dataset.arg || 0));
  else if (act === 'copy') copyEl(btn.dataset.target, btn);
  else if (act === 'decodeJwt') decodeJwt();
  else if (act === 'codec') runCodec(btn.dataset.arg);
  else if (act === 'genUuid') genUuid();
  else if (act === 'tsNow') tsNow();
});

// Leituras
const esc = (s) => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = (u) => {
  try {
    const p = new URL(String(u || ''));
    return (p.protocol === 'https:' || p.protocol === 'http:') ? p.href : '#';
  } catch { return '#'; }
};
const fmtDate = (ts) => {
  if (!ts) return '';
  const d = new Date(ts * 1000);
  const h = (Date.now() - d.getTime()) / 36e5;
  if (h < 1) return 'há menos de 1 h';
  if (h < 24) return 'há ' + Math.floor(h) + ' h';
  return d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });
};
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
      <div class="meta"><strong>${esc(it.source)}</strong>${esc(fmtDate(it.published_ts))}</div>
      <div>
        <h4><a href="${esc(safeUrl(it.url))}" target="_blank" rel="noopener noreferrer">${esc(it.title)}</a></h4>
        ${it.summary ? `<p>${esc(it.summary)}</p>` : ''}
      </div>
    </li>`).join('') : '<li class="empty">Nada encontrado.</li>';
  $('moreBtn').hidden = list.length <= limit;
}
$('readTabs').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-cat]');
  if (!b) return;
  document.querySelectorAll('#readTabs button').forEach(x => x.classList.toggle('active', x === b));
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
    READS = (d.items || []).sort((a, b) => (b.published_ts || 0) - (a.published_ts || 0));
    const when = d.updated_at ? new Date(d.updated_at.replace(' UTC', 'Z').replace(' ', 'T')) : null;
    $('readsMeta').textContent = `${d.feeds_total || ''} fontes` + (when && !isNaN(when) ? ` · atualizado em ${when.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}` : '');
    renderReads();
  })
  .catch(() => { $('readList').innerHTML = '<li class="empty">Não foi possível carregar as leituras.</li>'; });
