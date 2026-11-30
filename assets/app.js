(() => {
  'use strict';

  const PAGE_SIZE = 10;
  const CONTRIB_PREVIEW = 8;
  const CATEGORIES = {
    ferramentas: 'Ferramentas',
    modelos: 'Modelos',
    infra: 'Infraestrutura',
    pratica: 'Prática',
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

  /* playbook */

  let toastTimer;
  function toast(message) {
    clearTimeout(toastTimer);
    $('toast').textContent = message;
    toastTimer = setTimeout(() => { $('toast').textContent = ''; }, 2000);
  }

  async function copyPrompt(button) {
    const pre = button.closest('.prompt').querySelector('pre');
    try {
      await navigator.clipboard.writeText(pre.textContent);
      toast('Prompt copiado');
    } catch {
      window.getSelection().selectAllChildren(pre);
      toast('Selecionado: copie com Ctrl+C ou ⌘C');
    }
  }

  function filterPrompts(kind) {
    pressOnly($('playTabs'), kind);
    for (const card of $('prompts').children) {
      card.hidden = kind !== '' && !card.dataset.kind.split(' ').includes(kind);
    }
  }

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
        $('radarMeta').textContent = `Lançamentos e publicações direto das fontes. Atualizado ${timeAgo(updated)}.`;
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
    // The lists grow after the browser has already jumped to a linked section.
    const target = location.hash && $(location.hash.slice(1));
    if (target) target.scrollIntoView({ behavior: 'instant' });
  }

  $('playTabs').addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (button) filterPrompts(button.dataset.value);
  });
  $('prompts').addEventListener('click', (event) => {
    const button = event.target.closest('.copy');
    if (button) copyPrompt(button).catch(console.error);
  });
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
