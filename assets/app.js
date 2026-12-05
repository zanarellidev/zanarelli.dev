(() => {
  'use strict';

  const PAGE_SIZE = 9;
  const CATEGORIES = {
    seguranca: 'Segurança',
    plataforma: 'Plataforma & Cloud',
    sistemas: 'Sistemas & Carreira',
    backend: 'Backend & IA',
  };

  const SLIDES = [
    {
      title: 'Estamos construindo o próximo capítulo de quem desenvolve software',
      cta: 'Explorar trilhas',
      href: '#frentes',
      img: '/assets/img/hero-craft.jpg',
      alt: 'Engenheiros colaborando em estação moderna de trabalho',
    },
    {
      title: 'E mostrando o que realmente faz um dev evoluir de júnior a referência',
      cta: 'Como evoluir',
      href: '#pilares',
      img: '/assets/img/track-career.jpg',
      alt: 'Ambiente claro de engenharia de software com monitor duplo',
    },
    {
      title: 'Da engenharia assistida por IA às arquiteturas que escalam em produção',
      cta: 'Explorar tendências',
      href: '#radar',
      img: '/assets/img/track-ai.jpg',
      alt: 'Hardware minimalista de computação e IA sob luz natural',
    },
    {
      title: 'Com uma comunidade aberta que aprende, debate e cresce junto',
      cta: 'Participar da comunidade',
      href: '#comunidade',
      img: '/assets/img/community-studio.jpg',
      alt: 'Desenvolvedores debatendo arquitetura em mesa iluminada',
    },
  ];

  const NEWSROOM_IMAGES = [
    '/assets/img/track-ai.jpg',
    '/assets/img/track-career.jpg',
    '/assets/img/community-studio.jpg',
  ];

  const $ = (id) => document.getElementById(id);

  function el(tag, props, ...children) {
    const { dataset, ...rest } = props || {};
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(rest)) {
      if (k.startsWith('aria-') || k.startsWith('data-')) node.setAttribute(k, v);
      else node[k] = v;
    }
    if (dataset) Object.assign(node.dataset, dataset);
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

  function pressOnly(group, value) {
    for (const button of group.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset.value === value));
    }
  }

  /* Sticky frosted header */
  const header = $('siteHeader');
  if (header) {
    const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* Open auth modal from CTA buttons */
  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-open-auth]');
    if (!trigger) return;
    const authBtn = $('authBtn');
    if (authBtn) authBtn.click();
  });

  /* Hero Story Carousel */
  let currentSlide = 0;
  let paused = false;
  let slideTimer = null;

  function showSlide(index) {
    currentSlide = ((index % SLIDES.length) + SLIDES.length) % SLIDES.length;
    const s = SLIDES[currentSlide];
    const titleEl = $('heroTitle');
    const ctaEl = $('heroCta');
    const imgEl = $('heroImg');
    if (titleEl) titleEl.textContent = s.title;
    if (ctaEl) {
      ctaEl.textContent = s.cta;
      ctaEl.setAttribute('href', s.href);
    }
    if (imgEl) {
      imgEl.src = s.img;
      imgEl.alt = s.alt;
    }
    const dots = $('heroDots');
    if (dots) {
      for (const dot of dots.querySelectorAll('.rail-dot')) {
        dot.setAttribute('aria-selected', String(Number(dot.dataset.slide) === currentSlide));
      }
    }
  }

  function startAutoSlide() {
    clearInterval(slideTimer);
    if (!paused) {
      slideTimer = setInterval(() => showSlide(currentSlide + 1), 7000);
    }
  }

  if ($('heroDots')) {
    $('heroDots').addEventListener('click', (event) => {
      const dot = event.target.closest('button[data-slide]');
      if (!dot) return;
      showSlide(Number(dot.dataset.slide));
      startAutoSlide();
    });
  }

  if ($('heroPause')) {
    $('heroPause').addEventListener('click', () => {
      paused = !paused;
      $('heroPause').setAttribute('aria-pressed', String(paused));
      $('heroPause').setAttribute('aria-label', paused ? 'Retomar rotação automática' : 'Pausar rotação automática');
      $('heroPause').textContent = paused ? '▶' : 'II';
      startAutoSlide();
    });
  }
  startAutoSlide();

  /* Newsroom Top 3 diverse highlights */
  function renderNewsroom(items) {
    const grid = $('newsroomGrid');
    if (!grid) return;
    const picked = [];
    const usedSources = new Set();
    for (const item of items) {
      if (picked.length >= 3) break;
      if (!usedSources.has(item.source)) {
        usedSources.add(item.source);
        picked.push(item);
      }
    }
    for (const item of items) {
      if (picked.length >= 3) break;
      if (!picked.includes(item)) picked.push(item);
    }

    const cards = picked.map((item, idx) => {
      const catName = CATEGORIES[item.category] || item.category;
      const when = item.published_ts ? timeAgo(new Date(item.published_ts * 1000)) : '';
      return el('article', { className: 'news-card' },
        el('div', { className: 'news-thumb' },
          el('img', { src: NEWSROOM_IMAGES[idx % NEWSROOM_IMAGES.length], alt: item.title, width: 1200, height: 896 })),
        el('span', { className: 'news-meta', textContent: `${item.source} · ${catName}${when ? ` · ${when}` : ''}` }),
        el('h3', { textContent: item.title }),
        item.summary && el('p', { textContent: item.summary }),
        el('a', { className: 'circle-link', href: item.href, target: '_blank', rel: 'noopener noreferrer' },
          el('span', { className: 'circle-arrow', textContent: '→' }),
          el('span', { textContent: 'Ler mais' })));
    });
    grid.replaceChildren(...cards);
  }

  /* Radar */
  const radar = { items: [], category: '', query: '', shown: PAGE_SIZE };
  const categoryLabel = (key) => CATEGORIES[key] || key.charAt(0).toUpperCase() + key.slice(1);

  function radarCard(item) {
    const when = item.published_ts ? timeAgo(new Date(item.published_ts * 1000)) : '';
    const link = el('a', { href: item.href, target: '_blank', rel: 'noopener noreferrer' },
      el('span', { className: 'origin', textContent: `${item.source} · ${categoryLabel(item.category)}` }),
      el('span', { className: 'title', textContent: item.title }),
      item.summary && el('span', { className: 'summary', textContent: item.summary }),
      el('span', { className: 'when', textContent: when }));
    return el('li', {}, link);
  }

  function renderRadar() {
    const query = radar.query.trim().toLowerCase();
    const found = radar.items.filter((item) =>
      (!radar.category || item.category === radar.category) &&
      (!query || `${item.title} ${item.source} ${item.summary || ''}`.toLowerCase().includes(query)));

    const cards = found.slice(0, radar.shown).map(radarCard);
    $('radarList').replaceChildren(...(cards.length
      ? cards
      : [el('li', { className: 'empty', textContent: 'Nenhuma leitura encontrada para este filtro.' })]));
    $('radarMore').hidden = found.length <= radar.shown;
  }

  function buildRadarTabs() {
    const counts = {};
    for (const item of radar.items) counts[item.category] = (counts[item.category] || 0) + 1;
    const categories = Object.keys(CATEGORIES).filter((k) => counts[k])
      .concat(Object.keys(counts).filter((k) => !CATEGORIES[k]).sort());
    const tabs = [['', 'Tudo']].concat(categories.map((k) => [k, categoryLabel(k)]));
    $('radarTabs').replaceChildren(...tabs.map(([value, label], idx) =>
      el('button', { type: 'button', textContent: label, 'aria-pressed': String(idx === 0), dataset: { value } })));
  }

  $('radarTabs').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-value]');
    if (!button) return;
    radar.category = button.dataset.value;
    radar.shown = PAGE_SIZE;
    pressOnly($('radarTabs'), radar.category);
    renderRadar();
  });

  $('radarSearch').addEventListener('input', (event) => {
    radar.query = event.target.value;
    radar.shown = PAGE_SIZE;
    renderRadar();
  });

  $('radarMore').addEventListener('click', () => {
    radar.shown += PAGE_SIZE;
    renderRadar();
  });

  async function loadData() {
    try {
      const resp = await fetch('/data/dev-feed.json', { cache: 'no-cache' });
      if (!resp.ok) throw new Error(resp.statusText);
      const data = await resp.json();

      radar.items = (data.items || [])
        .map((item) => ({ ...item, href: safeUrl(item.url) }))
        .filter((item) => item.href);

      if (radar.items.length) {
        renderNewsroom(radar.items);
      }
      buildRadarTabs();
      renderRadar();
      $('radarMeta').textContent = `${data.feeds_ok || 0} de ${data.feeds_total || 0} fontes selecionadas · atualizado continuamente`;
    } catch {
      $('radarList').replaceChildren(el('li', { className: 'empty', textContent: 'Radar temporariamente indisponível.' }));
    }
  }

  loadData();
})();
