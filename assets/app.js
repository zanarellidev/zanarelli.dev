(() => {
  'use strict';

  const PAGE_SIZE = 8;
  const CONTRIB_PREVIEW = 8;
  const CATEGORIES = {
    seguranca: 'Segurança',
    plataforma: 'Plataforma',
    sistemas: 'Sistemas',
    backend: 'Backend & Dados',
  };

  const $ = (id) => document.getElementById(id);

  function el(tag, props, ...children) {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children.filter(Boolean));
    return node;
  }

  function safeUrl(url) {
    try {
      const parsed = new URL(url);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : null;
    } catch { return null; }
  }

  function timeAgo(date) {
    const minutes = Math.max(0, Math.round((Date.now() - date.getTime()) / 60000));
    if (minutes < 60) return `há ${minutes} min`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return `há ${hours} h`;
    const days = Math.round(hours / 24);
    return days === 1 ? 'há 1 dia' : `há ${days} dias`;
  }

  const shortDate = (date) => date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });

  function row(url, origin, title, summary, when) {
    const link = el('a', { href: url, target: '_blank', rel: 'noopener noreferrer' },
      el('span', { className: 'origin', textContent: origin }),
      el('span', { className: 'body' },
        el('span', { className: 'title', textContent: title }),
        summary && el('span', { className: 'summary', textContent: summary })),
      el('span', { className: 'when', textContent: when }));
    return el('li', {}, link);
  }

  function pressOnly(group, value) {
    for (const button of group.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset.value === value));
    }
  }

  /* toast */

  let toastTimer;
  function toast(message) {
    clearTimeout(toastTimer);
    $('toast').textContent = message;
    toastTimer = setTimeout(() => { $('toast').textContent = ''; }, 2000);
  }

  /* workbench (100% client-side) */

  const setWbStatus = (id, msg, kind) => {
    const node = $(id);
    if (!node) return;
    node.textContent = msg;
    node.className = 'wb-status' + (kind ? ` ${kind}` : '');
  };

  $('toolList').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-tool]');
    if (!button) return;
    const tool = button.dataset.tool;
    for (const tab of $('toolList').querySelectorAll('button[data-tool]')) {
      tab.setAttribute('aria-selected', String(tab === button));
    }
    for (const panel of document.querySelectorAll('.tool-panel')) {
      const match = panel.id === `tool-${tool}`;
      panel.classList.toggle('active', match);
      panel.hidden = !match;
    }
  });

  function b64urlDecode(s) {
    const norm = s.replace(/-/g, '+').replace(/_/g, '/');
    const pad = norm + '='.repeat((4 - (norm.length % 4)) % 4);
    return new TextDecoder().decode(Uint8Array.from(atob(pad), (c) => c.charCodeAt(0)));
  }

  function decodeJwt() {
    const parts = $('jwtIn').value.trim().split('.');
    if (parts.length < 2) return setWbStatus('jwtStatus', 'formato inválido', 'err');
    try {
      const h = JSON.parse(b64urlDecode(parts[0]));
      const p = JSON.parse(b64urlDecode(parts[1]));
      $('jwtHeader').value = JSON.stringify(h, null, 2);
      $('jwtPayload').value = JSON.stringify(p, null, 2);
      if (String(h.alg || '').toLowerCase() === 'none') {
        setWbStatus('jwtStatus', 'alerta: alg=none', 'err');
      } else if (p.exp) {
        const d = new Date(p.exp * 1000);
        const expired = Date.now() > d.getTime();
        setWbStatus('jwtStatus', (expired ? 'expirado em ' : 'válido até ') + d.toLocaleString('pt-BR'), expired ? 'err' : 'ok');
      } else {
        setWbStatus('jwtStatus', 'decodificado (sem exp)', 'ok');
      }
    } catch (err) {
      setWbStatus('jwtStatus', err.message, 'err');
    }
  }

  function fmtJson(spaces) {
    try {
      const obj = JSON.parse($('jsonIn').value);
      const out = spaces ? JSON.stringify(obj, null, spaces) : JSON.stringify(obj);
      $('jsonOut').value = out;
      setWbStatus('jsonStatus', `válido (${out.length} bytes)`, 'ok');
    } catch (err) {
      setWbStatus('jsonStatus', err.message, 'err');
    }
  }

  function bytesToB64(bytes) {
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    }
    return btoa(bin);
  }

  function runCodec(mode) {
    const val = $('codecIn').value;
    try {
      let out = '';
      if (mode === 'b64e') out = bytesToB64(new TextEncoder().encode(val));
      if (mode === 'b64d') out = new TextDecoder().decode(Uint8Array.from(atob(val.trim()), (c) => c.charCodeAt(0)));
      if (mode === 'urle') out = encodeURIComponent(val);
      if (mode === 'urld') out = decodeURIComponent(val);
      $('codecOut').value = out;
      setWbStatus('codecStatus', 'ok', 'ok');
    } catch (err) {
      setWbStatus('codecStatus', err.message, 'err');
    }
  }

  const hex = (buf) => Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  $('hashIn').addEventListener('input', async () => {
    const v = $('hashIn').value;
    if (!v) { $('sha256Out').value = ''; $('sha512Out').value = ''; return; }
    const data = new TextEncoder().encode(v);
    $('sha256Out').value = hex(await crypto.subtle.digest('SHA-256', data));
    $('sha512Out').value = hex(await crypto.subtle.digest('SHA-512', data));
  });

  function genUuid() { $('uuidOut').value = crypto.randomUUID(); }
  genUuid();

  function runRegex() {
    const pat = $('rxPattern').value;
    const flags = $('rxFlags').value;
    const txt = $('rxText').value;
    if (!pat) { $('rxOut').value = ''; return setWbStatus('rxStatus', '', ''); }
    try {
      const rx = new RegExp(pat, flags.includes('g') ? flags : `${flags}g`);
      const out = [];
      let total = 0;
      for (const m of txt.matchAll(rx)) {
        total++;
        if (out.length < 500) out.push(`${m.index}\t${m[0]}`);
        if (total >= 5000) break;
      }
      $('rxOut').value = out.join('\n') + (total > 500 ? `\n... (${total - 500} omitidas)` : '');
      setWbStatus('rxStatus', total + (total === 1 ? ' correspondência' : ' correspondências'), total ? 'ok' : '');
    } catch (err) {
      setWbStatus('rxStatus', err.message, 'err');
    }
  }
  ['rxPattern', 'rxFlags', 'rxText'].forEach((id) => $(id).addEventListener('input', runRegex));

  function tsConvert() {
    const v = $('tsIn').value.trim();
    if (!v) {
      ['tsUnix', 'tsIso', 'tsLocal'].forEach((i) => { $(i).value = ''; });
      return setWbStatus('tsStatus', '', '');
    }
    const d = /^-?\d+$/.test(v) ? new Date(v.length > 11 ? Number(v) : Number(v) * 1000) : new Date(v);
    if (Number.isNaN(d.getTime())) return setWbStatus('tsStatus', 'valor não reconhecido', 'err');
    $('tsUnix').value = Math.floor(d.getTime() / 1000);
    $('tsIso').value = d.toISOString();
    $('tsLocal').value = d.toLocaleString('pt-BR', { dateStyle: 'full', timeStyle: 'long' });
    setWbStatus('tsStatus', 'convertido', 'ok');
  }
  function tsNow() { $('tsIn').value = Math.floor(Date.now() / 1000); tsConvert(); }
  $('tsIn').addEventListener('input', tsConvert);

  $('bancada').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-act]');
    if (!button) return;
    const act = button.dataset.act;
    if (act === 'decodeJwt') decodeJwt();
    else if (act === 'fmtJson') fmtJson(Number(button.dataset.arg || 0));
    else if (act === 'codec') runCodec(button.dataset.arg);
    else if (act === 'genUuid') genUuid();
    else if (act === 'tsNow') tsNow();
    else if (act === 'copyVal') {
      const target = $(button.dataset.target);
      if (target && target.value && navigator.clipboard) {
        navigator.clipboard.writeText(target.value).then(() => toast('Copiado')).catch(() => {});
      }
    }
  });

  /* runbooks copy */

  async function copyRunbook(button) {
    const pre = button.closest('.prompt').querySelector('pre');
    try {
      await navigator.clipboard.writeText(pre.textContent);
      toast('Comando copiado');
    } catch {
      window.getSelection().selectAllChildren(pre);
      toast('Selecionado: copie com Ctrl+C ou ⌘C');
    }
  }

  $('prompts').addEventListener('click', (event) => {
    const button = event.target.closest('.copy');
    if (button) copyRunbook(button).catch(console.error);
  });

  /* radar */

  const radar = { items: [], category: '', query: '', shown: PAGE_SIZE };
  const categoryLabel = (key) => CATEGORIES[key] || key.charAt(0).toUpperCase() + key.slice(1);

  function renderRadar() {
    const query = radar.query.trim().toLowerCase();
    const found = radar.items.filter((item) =>
      (!radar.category || item.category === radar.category) &&
      (!query || `${item.title} ${item.source} ${item.summary || ''}`.toLowerCase().includes(query)));

    const rows = found.slice(0, radar.shown).map((item) => row(
      item.href, item.source, item.title, item.summary,
      item.published_ts ? timeAgo(new Date(item.published_ts * 1000)) : ''));
    $('radarList').replaceChildren(...(rows.length
      ? rows
      : [el('li', { className: 'empty', textContent: 'Nada encontrado.' })]));
    $('radarMore').hidden = found.length <= radar.shown;
  }

  function renderRadarTabs() {
    const keys = [...new Set(radar.items.map((item) => item.category))];
    const order = Object.keys(CATEGORIES);
    const rank = (key) => (order.indexOf(key) + 1) || order.length + 1;
    keys.sort((a, b) => rank(a) - rank(b));
    $('radarTabs').replaceChildren(...['', ...keys].map((key) => {
      const button = el('button', { type: 'button', textContent: key ? categoryLabel(key) : 'Tudo' });
      button.dataset.value = key;
      return button;
    }));
    pressOnly($('radarTabs'), radar.category);
  }

  /* contributions */

  function renderContributions(list, limit) {
    $('contribList').replaceChildren(...(list.length
      ? list.slice(0, limit).map((pr) => row(pr.href, pr.repo, pr.title, '', shortDate(new Date(pr.merged_at))))
      : [el('li', { className: 'empty', textContent: 'Lista indisponível no momento.' })]));
    $('contribMore').hidden = list.length <= limit;
  }

  /* data */

  const linkable = (list) => (Array.isArray(list) ? list : [])
    .map((entry) => ({ ...entry, href: safeUrl(entry.url) }))
    .filter((entry) => entry.href && entry.title);

  async function load() {
    try {
      const response = await fetch('/data/dev-feed.json', { cache: 'no-store' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();

      radar.items = linkable(data.items);
      renderRadarTabs();
      renderRadar();
      if (data.updated_at) {
        const updated = new Date(data.updated_at.replace(' UTC', 'Z').replace(' ', 'T'));
        $('radarMeta').textContent = `Publicações técnicas direto das fontes. Atualizado ${timeAgo(updated)}.`;
      }
      $('statSources').textContent = data.feeds_total || '–';

      const contributions = linkable(data.contributions);
      renderContributions(contributions, CONTRIB_PREVIEW);
      $('contribMore').addEventListener('click', () => renderContributions(contributions, contributions.length));
      if (contributions.length) {
        $('statPrs').textContent = contributions.length;
        $('statProjects').textContent = new Set(contributions.map((pr) => pr.repo)).size;
      }
    } catch (error) {
      const message = `Não foi possível carregar os dados (${error.message}).`;
      for (const id of ['radarList', 'contribList']) {
        $(id).replaceChildren(el('li', { className: 'empty', textContent: message }));
      }
    }
    const target = location.hash && $(location.hash.slice(1));
    if (target) target.scrollIntoView({ behavior: 'instant' });
  }

  $('radarTabs').addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    Object.assign(radar, { category: button.dataset.value, shown: PAGE_SIZE });
    pressOnly($('radarTabs'), radar.category);
    renderRadar();
  });
  $('radarSearch').addEventListener('input', (event) => {
    Object.assign(radar, { query: event.target.value, shown: PAGE_SIZE });
    renderRadar();
  });
  $('radarMore').addEventListener('click', () => {
    radar.shown += PAGE_SIZE;
    renderRadar();
  });

  load().catch(console.error);
})();
