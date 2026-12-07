(() => {
  const AREA_LABELS = {
    sistemas: 'Sistemas',
    plataforma: 'Plataforma',
    backend: 'Backend',
    seguranca: 'Segurança',
    salvos: 'Salvos',
  };

  const SLIDES = [
    {
      kicker: 'Critério Técnico',
      title: 'Código gerado por IA escala rápido. Critério arquitetural escala com segurança.',
      lead: 'Para avançar de júnior a staff, o diferencial deixou de ser digitar sintaxe — está em modelar limites, diagnosticar produção e sustentar decisões sob pressão.',
      cta: 'Explorar matriz de evolução',
      href: '#trilhas',
      secondaryCta: 'Abrir playbooks de campo',
      secondaryHref: '#playbooks',
      img: '/assets/img/hero-craft.jpg',
      alt: 'Engenheiros colaborando em estação moderna de trabalho',
    },
    {
      kicker: 'Produção & Mudança',
      title: 'Do deploy ao pós-morte: o que separa código funcional de engenharia resiliente.',
      lead: 'Playbooks objetivos para migrar bancos sem downtime, revisar PRs gerados por IA e escrever ADRs que realmente protegem o time.',
      cta: 'Abrir playbooks de campo',
      href: '#playbooks',
      secondaryCta: 'Ver matriz de evolução',
      secondaryHref: '#trilhas',
      img: '/assets/img/track-career.jpg',
      alt: 'Mesa limpa com notebook e caderno de anotações técnicas',
    },
    {
      kicker: 'Leitura Primária',
      title: 'Sinais técnicos diretos: segurança, sistemas distribuídos e plataforma sem hype.',
      lead: 'Acompanhe artigos de times que operam infraestrutura crítica no dia a dia — sem traduções apressadas ou caça-clique.',
      cta: 'Explorar radar curado',
      href: '#radar',
      secondaryCta: 'Abrir playbooks de campo',
      secondaryHref: '#playbooks',
      img: '/assets/img/track-ai.jpg',
      alt: 'Estação escura com terminal de linha de comando e código em tela',
    },
  ];

  const LEVELS = {
    junior: {
      badge: 'Nível 01 · Fundamentos Executáveis',
      headline: 'Dominar o ciclo completo de entrega sem terceirizar entendimento para a IA',
      desc: 'Quem começa forte constrói base sólida em HTTP, SQL, controle de versão e testes reais. Usar copilots para acelerar boilerplates só funciona quando você sabe explicar cada linha em revisão.',
      pillars: [
        {
          kicker: 'Escopo & Autonomia',
          title: 'Tarefas bem delimitadas com validação própria',
          body: 'Implementa endpoints, correções e componentes seguindo padrões do repositório, reproduzindo bugs localmente antes de propor correção.',
        },
        {
          kicker: 'Arquitetura & Dados',
          title: 'Leitura consciente de contratos e queries',
          body: 'Entende chaves primárias, índices básicos, nulabilidade, timeouts e códigos HTTP em vez de tratar ORM e frameworks como caixa-preta.',
        },
        {
          kicker: 'Produção & Segurança',
          title: 'Zero segredo em código e logs diagnósticos',
          body: 'Valida entrada na borda, evita concatenar SQL/HTML manualmente e consulta stack traces e métricas em homologação antes de abrir PR.',
        },
        {
          kicker: 'Rigor com IA',
          title: 'Revisar cada sugestão como código de terceiros',
          body: 'Nunca cola snippet sem rodar testes relevantes e confirmar que não introduziu dependência fantasma, vazamento de erro ou regra inventada.',
        },
      ],
      ready: 'Explica o porquê da solução na review, escreve testes que falhariam sem o fix e lê diffs inteiros antes do commit.',
      trap: 'Armadilha comum: acumular badges de frameworks sem dominar depuração, Git rebase/diff e modelagem relacional básica.',
    },
    pleno: {
      badge: 'Nível 02 · Autonomia Ponta a Ponta',
      headline: 'Transformar problemas ambíguos em entregas previsíveis e reversíveis',
      desc: 'Em nível pleno, você deixa de esperar especificação linha a linha: investiga impacto em serviços vizinhos, estima risco de deploy e garante rollback limpo.',
      pillars: [
        {
          kicker: 'Escopo & Autonomia',
          title: 'Dono da feature do desenho ao pós-deploy',
          body: 'Quebra demandas em PRs pequenos, antecipa dependências entre API/banco/fila e comunica desvios de escopo antes da reta final.',
        },
        {
          kicker: 'Arquitetura & Dados',
          title: 'Idempotência, migrações e estados de erro',
          body: 'Projeta APIs tolerantes a retry, aplica expand-and-contract em schemas críticos e evita locks longos em tabelas quentes.',
        },
        {
          kicker: 'Produção & Segurança',
          title: 'Observabilidade e defesa em profundidade',
          body: 'Instrumenta logs estruturados sem PII, cria alertas acionáveis por sintoma (latência/erro p95) e aplica least privilege em tokens e filas.',
        },
        {
          kicker: 'Rigor com IA',
          title: 'Especificação clara e suíte de regressão',
          body: 'Usa agentes para acelerar refactors e casos de teste, mas fixa invariantes e critérios de aceite manualmente antes da execução.',
        },
      ],
      ready: 'Entrega mudanças em sistemas existentes reduzindo dívida acidental e resolve incidentes de média complexidade sem escalonamento cego.',
      trap: 'Armadilha comum: confundir complexidade acidental (microsserviços ou eventos prematuros) com maturidade arquitetural.',
    },
    senior: {
      badge: 'Nível 03 · Arquitetura & Multiplicação',
      headline: 'Reduzir risco sistêmico e elevar o teto técnico do time inteiro',
      desc: 'Sênior não é apenas quem resolve o bug mais difícil: é quem enxerga acoplamentos ocultos, simplifica sistemas inteiros e evita meses de retrabalho antes da primeira linha de código.',
      pillars: [
        {
          kicker: 'Escopo & Autonomia',
          title: 'Navega fronteiras entre múltiplos sistemas',
          body: 'Transforma objetivos de negócio vagos em RFCs curtas, alinhando trade-offs de consistência, latência, custo e prazo com produto e segurança.',
        },
        {
          kicker: 'Arquitetura & Dados',
          title: 'Modos de falha e simplicidade estrutural',
          body: 'Modela backpressure, circuit breaking, consistência eventual real e sabe dizer não a abstrações desnecessárias ou tecnologia por modismo.',
        },
        {
          kicker: 'Produção & Segurança',
          title: 'Post-mortems sem culpa e hardening contínuo',
          body: 'Conduz análise de causa raiz atacando falhas de processo, automatiza gates de supply-chain/CSP/auth e acompanha SLOs reais.',
        },
        {
          kicker: 'Rigor com IA',
          title: 'Curadoria de padrões, context engineering e revisão crítica',
          body: 'Define invariantes, linters e checks automatizados que impedem que código gerado por IA degrade consistência e segurança da base.',
        },
      ],
      ready: 'Outros engenheiros tomam decisões melhores depois de conversar 20 minutos com você ou ler um ADR seu.',
      trap: 'Armadilha comum: virar gargalo de aprovação manual em vez de construir guardrails e autonomia para o time.',
    },
    staff: {
      badge: 'Nível 04 · Direção Técnica & Alavancagem',
      headline: 'Alinhar arquitetura de longo prazo ao impacto durável da organização',
      desc: 'No nível Staff, o código mais importante muitas vezes é o que você evita que dez squads precisem manter por três anos — e as pontes técnicas que destravam a empresa inteira.',
      pillars: [
        {
          kicker: 'Escopo & Autonomia',
          title: 'Direção transversal entre squads e domínios',
          body: 'Identifica gargalos organizacionais e técnicos invisíveis localmente (contratos compartilhados, build lento, acoplamento de dados) e define roteiros factíveis.',
        },
        {
          kicker: 'Arquitetura & Dados',
          title: 'Evolução incremental sem big-bang rewrite',
          body: 'Desenha estratégias strangler, fronteiras de dados e contratos estáveis que permitem trocar motores internos sem paralisar entregas.',
        },
        {
          kicker: 'Produção & Segurança',
          title: 'Arquitetura segura por padrão (secure by default)',
          body: 'Constrói fundações onde o caminho mais fácil para qualquer squad já nasce com OAuth PKCE, zero segredos estáticos, telemetria e auditoria.',
        },
        {
          kicker: 'Rigor com IA',
          title: 'Governança técnica para velocidade sustentável',
          body: 'Desenha fluxos de verificação independente, qualidade de repositório e políticas claras para que o ganho de velocidade não vire crise de confiabilidade.',
        },
      ],
      ready: 'Seus planos atravessam trimestres com adoção voluntária dos times porque resolvem dores reais com custo explícito.',
      trap: 'Armadilha comum: viver em diagramas desconectados da produção ou perder contato com a fricção real enfrentada por quem faz deploy.',
    },
  };

  const PLAYBOOKS = [
    {
      id: 'expand-contract',
      tag: 'Dados & Produção · 6 min',
      title: 'Migrações críticas em produção sem downtime',
      summary: 'Como evoluir schemas e contratos em produção usando Expand & Contract, backfill idempotente e corte reversível.',
      bullets: [
        'Nunca renomeie coluna ou remova campo em uso num único deploy; adicione a nova estrutura compatível primeiro.',
        'Garanta dual-write ou leitura resiliente antes do backfill em lotes pequenos com throttle para não saturar IOPS.',
        'Só remova colunas/rotas antigas após confirmar métricas zeradas por pelo menos um ciclo completo de rollback seguro.',
      ],
      checklist: [
        'Nova coluna aceita NULL ou possui default sem rewrite completo de tabela.',
        'Código em produção lê ambos formatos antes de iniciar escrita no novo formato.',
        'Plano de rollback validado em staging sem perda de dados novos gravados pós-deploy.',
      ],
    },
    {
      id: 'ai-code-review',
      tag: 'Qualidade & IA · 5 min',
      title: 'Revisão de alto sinal na era de PRs gerados por IA',
      summary: 'Modelos acertam sintaxe e erram contexto silencioso. Um roteiro prático para pegar bugs sutis antes do merge.',
      bullets: [
        'Comece pelas bordas: autenticação, autorização (IDOR/tenant), validação de input e comportamento sob concorrência ou falha parcial.',
        'Desconfie de helpers duplicados, mocks permissivos que escondem bugs reais e tratamentos genéricos de erro que engolem falha silenciosamente.',
        'Exija prova de execução com os testes reais alterados na mesma entrega — código plausível não é sinônimo de código verificado.',
      ],
      checklist: [
        'Nenhum segredo, URL interna ou fallback inseguro introduzido em config.',
        'Lockfile/dependências auditadas se algum pacote novo surgiu na árvore.',
        'Condições de corrida, paginação, timezone e limites de tamanho verificados.',
      ],
    },
    {
      id: 'security-ci-zero-trust',
      tag: 'AppSec & Plataforma · 7 min',
      title: 'Segurança prática: do CSP estrito ao CI sem segredos soltos',
      summary: 'Controles concretos que protegem aplicações web e pipelines contra XSS, vazamento de credenciais e supply-chain.',
      bullets: [
        'Em frontends modernos, elimine inline scripts, style="", on*= e innerHTML para sustentar CSP estrito + Trusted Types.',
        'Em pipelines GitHub Actions, fixe Actions externas no commit SHA completo de 40 caracteres e prefira OIDC em vez de chaves permanentes.',
        'Em fluxos OAuth públicos ou híbridos, exija PKCE S256, validação estrita de redirect/origin e cookies HttpOnly/SameSite ou tokens escopados.',
      ],
      checklist: [
        'Cabeçalhos HSTS, X-Content-Type-Options, Frame-Options e CSP validados em resposta real.',
        'SAST, auditoria de dependências e scan passivo rodam antes do deploy.',
        'Falhas de validação sempre fecham o acesso (fail-closed) e retornam 401/403 sem vazar stack.',
      ],
    },
    {
      id: 'adr-rfc-decisions',
      tag: 'Arquitetura & Liderança · 5 min',
      title: 'ADRs e RFCs curtos que destravam decisões',
      summary: 'Documentação técnica só é lida quando cabe em uma tela, registra o que foi descartado e define quando reavaliar.',
      bullets: [
        'Abra com o problema mensurável e restrições reais (latência, equipe, custo, compliance) — nunca com a ferramenta escolhida.',
        'Liste pelo menos duas alternativas viáveis e os custos específicos de cada uma; decisão sem alternativa documentada vira dogma.',
        'Defina explicitamente qual métrica ou limite de escala aciona revisão futura da arquitetura escolhida.',
      ],
      checklist: [
        'Contexto em 5 linhas + alternativas com prós, contras e custo de reversão.',
        'Impacto em segurança, observabilidade e operação explicitado.',
        'Data e responsáveis claros antes de iniciar implementação pesada.',
      ],
    },
  ];

  const SAVED_KEY = 'zanarelli_dev_saved_v1';
  const PAGE_SIZE = 12;

  let items = [];
  let saved = new Set();
  let filter = 'all';
  let query = '';
  let visible = PAGE_SIZE;
  let slideIdx = 0;
  let paused = false;
  let timer = null;
  let activeLevel = 'junior';
  let lastTriggerEl = null;

  const $ = (s) => document.querySelector(s);

  function loadSaved() {
    try {
      const raw = JSON.parse(localStorage.getItem(SAVED_KEY) || '[]');
      if (Array.isArray(raw)) saved = new Set(raw.filter((v) => typeof v === 'string'));
    } catch {
      saved = new Set();
    }
    syncSavedBadge();
  }

  function persistSaved() {
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify([...saved]));
    } catch {}
    syncSavedBadge();
  }

  function syncSavedBadge() {
    const el = $('#savedCount');
    if (el) el.textContent = String(saved.size);
  }

  function showToast(msg) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    setTimeout(() => {
      if (el.textContent === msg) el.textContent = '';
    }, 2200);
  }

  function hostOf(url) {
    try {
      return new URL(url).hostname.replace(/^www\./, '');
    } catch {
      return '';
    }
  }

  function safeUrl(url) {
    try {
      const parsed = new URL(url, location.origin);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : '#';
    } catch {
      return '#';
    }
  }

  function relativeDate(ts) {
    if (!ts) return 'recente';
    const diff = Math.max(0, Math.floor(Date.now() / 1000 - ts));
    const h = Math.floor(diff / 3600);
    if (h < 1) return 'agora';
    if (h < 24) return `${h}h atrás`;
    const d = Math.floor(h / 24);
    if (d === 1) return 'ontem';
    if (d < 30) return `${d}d atrás`;
    return new Date(ts * 1000).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
  }

  function itemId(item) {
    return item.hash || item.url || '';
  }

  function toggleSave(id) {
    if (!id) return;
    if (saved.has(id)) {
      saved.delete(id);
      showToast('Removido dos salvos.');
    } else {
      saved.add(id);
      showToast('Salvo na sua lista de leitura.');
    }
    persistSaved();
    renderNewsroom();
    renderRadar();
  }

  function setSlide(idx) {
    slideIdx = (idx + SLIDES.length) % SLIDES.length;
    const s = SLIDES[slideIdx];
    const kicker = $('#heroKicker');
    const title = $('#heroTitle');
    const lead = $('#heroLead');
    const cta = $('#heroCta');
    const sec = $('#heroSecondary');
    const img = $('#heroImg');
    if (kicker) kicker.textContent = s.kicker;
    if (title) title.textContent = s.title;
    if (lead) lead.textContent = s.lead;
    if (cta) {
      cta.textContent = s.cta;
      cta.setAttribute('href', s.href);
    }
    if (sec) {
      sec.textContent = s.secondaryCta;
      sec.setAttribute('href', s.secondaryHref);
    }
    if (img) {
      img.setAttribute('src', s.img);
      img.setAttribute('alt', s.alt);
    }
    document.querySelectorAll('#heroDots .rail-dot').forEach((d, i) => {
      d.setAttribute('aria-selected', String(i === slideIdx));
    });
  }

  function startCarousel() {
    clearInterval(timer);
    if (paused || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    timer = setInterval(() => setSlide(slideIdx + 1), 8500);
  }

  function renderMatrix(levelKey) {
    const data = LEVELS[levelKey] || LEVELS.junior;
    activeLevel = levelKey in LEVELS ? levelKey : 'junior';

    document.querySelectorAll('#matrixTabs button').forEach((btn) => {
      btn.setAttribute('aria-selected', String(btn.dataset.level === activeLevel));
    });

    const badge = $('#matrixBadge');
    const headline = $('#matrixHeadline');
    const desc = $('#matrixDesc');
    const grid = $('#matrixGrid');
    const signals = $('#matrixSignals');
    if (badge) badge.textContent = data.badge;
    if (headline) headline.textContent = data.headline;
    if (desc) desc.textContent = data.desc;

    if (grid) {
      const frag = document.createDocumentFragment();
      for (const p of data.pillars) {
        const card = document.createElement('article');
        card.className = 'matrix-card';

        const k = document.createElement('span');
        k.className = 'matrix-kicker';
        k.textContent = p.kicker;

        const h = document.createElement('h4');
        h.textContent = p.title;

        const body = document.createElement('p');
        body.textContent = p.body;

        card.append(k, h, body);
        frag.appendChild(card);
      }
      grid.replaceChildren(frag);
    }

    if (signals) {
      const makeSignal = (label, text, cls) => {
        const box = document.createElement('div');
        box.className = `signal-box ${cls}`;
        const strong = document.createElement('strong');
        strong.textContent = label;
        const p = document.createElement('p');
        p.textContent = text;
        box.append(strong, p);
        return box;
      };
      signals.replaceChildren(
        makeSignal('Sinal de prontidão', data.ready, 'signal-good'),
        makeSignal('Armadilha para evitar', data.trap, 'signal-warn')
      );
    }
  }

  function renderPlaybooks() {
    const grid = $('#playbookGrid');
    if (!grid) return;
    const frag = document.createDocumentFragment();
    for (const pb of PLAYBOOKS) {
      const card = document.createElement('article');
      card.className = 'playbook-card';

      const tag = document.createElement('span');
      tag.className = 'playbook-tag';
      tag.textContent = pb.tag;

      const h3 = document.createElement('h3');
      h3.textContent = pb.title;

      const p = document.createElement('p');
      p.textContent = pb.summary;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'circle-link playbook-open';
      btn.dataset.playbook = pb.id;
      btn.textContent = 'Ler playbook completo ';
      const arrow = document.createElement('span');
      arrow.className = 'circle-arrow';
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = '→';
      btn.appendChild(arrow);

      card.append(tag, h3, p, btn);
      frag.appendChild(card);
    }
    grid.replaceChildren(frag);
  }

  function openPlaybook(id, triggerEl) {
    const pb = PLAYBOOKS.find((p) => p.id === id);
    const dialog = $('#guideDialog');
    const title = $('#guideTitle');
    const tag = $('#guideTag');
    const body = $('#guideBody');
    if (!pb || !dialog || !title || !tag || !body) return;

    lastTriggerEl = triggerEl || document.activeElement;
    tag.textContent = pb.tag;
    title.textContent = pb.title;

    const frag = document.createDocumentFragment();
    const intro = document.createElement('p');
    intro.className = 'guide-summary';
    intro.textContent = pb.summary;
    frag.appendChild(intro);

    const hPrinc = document.createElement('h3');
    hPrinc.textContent = 'Princípios de execução';
    frag.appendChild(hPrinc);

    const ul = document.createElement('ul');
    ul.className = 'guide-list';
    for (const line of pb.bullets) {
      const li = document.createElement('li');
      li.textContent = line;
      ul.appendChild(li);
    }
    frag.appendChild(ul);

    const hCheck = document.createElement('h3');
    hCheck.textContent = 'Checklist antes de concluir';
    frag.appendChild(hCheck);

    const checkUl = document.createElement('ul');
    checkUl.className = 'guide-checklist';
    for (const item of pb.checklist) {
      const li = document.createElement('li');
      li.textContent = item;
      checkUl.appendChild(li);
    }
    frag.appendChild(checkUl);

    body.replaceChildren(frag);
    if (!dialog.open) dialog.showModal();
    try {
      history.replaceState(null, '', `#playbook=${pb.id}`);
    } catch {}
    $('#guideClose')?.focus();
  }

  function closePlaybook() {
    const dialog = $('#guideDialog');
    if (!dialog || !dialog.open) return;
    dialog.close();
  }

  function buildSaveBtn(id) {
    const isSaved = saved.has(id);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'save-btn';
    btn.setAttribute('aria-pressed', String(isSaved));
    btn.setAttribute('aria-label', isSaved ? 'Remover dos salvos' : 'Salvar leitura');
    btn.textContent = isSaved ? 'Salvo' : 'Salvar';
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      toggleSave(id);
    });
    return btn;
  }

  function selectTopStories(all) {
    const picked = [];
    const seenSources = new Set();
    for (const it of all) {
      if (!it.summary) continue;
      if (seenSources.has(it.source)) continue;
      seenSources.add(it.source);
      picked.push(it);
      if (picked.length === 3) break;
    }
    for (const it of all) {
      if (picked.length === 3) break;
      if (!picked.includes(it)) picked.push(it);
    }
    return picked;
  }

  function renderNewsroom() {
    const grid = $('#newsroomGrid');
    if (!grid) return;
    const stories = selectTopStories(items);
    if (!stories.length) {
      const empty = document.createElement('p');
      empty.className = 'empty';
      empty.textContent = 'Nenhuma publicação recente disponível agora.';
      grid.replaceChildren(empty);
      return;
    }
    const frag = document.createDocumentFragment();
    for (const it of stories) {
      const card = document.createElement('article');
      card.className = 'news-card';

      const head = document.createElement('div');
      head.className = 'news-card-top';
      const meta = document.createElement('span');
      meta.className = 'news-meta';
      const domain = hostOf(it.url);
      const hostSuffix = domain ? ` (${domain})` : '';
      meta.textContent = `${AREA_LABELS[it.category] || 'Engenharia'} · ${it.source}${hostSuffix}`;
      head.append(meta, buildSaveBtn(itemId(it)));

      const h3 = document.createElement('h3');
      h3.textContent = it.title;

      const p = document.createElement('p');
      p.textContent = it.summary || 'Leitura técnica selecionada direto da fonte primária.';

      const foot = document.createElement('div');
      foot.className = 'news-card-foot';
      const when = document.createElement('span');
      when.className = 'news-when';
      when.textContent = relativeDate(it.published_ts);

      const link = document.createElement('a');
      link.className = 'circle-link';
      link.href = safeUrl(it.url);
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = 'Ler na fonte ';
      const arrow = document.createElement('span');
      arrow.className = 'circle-arrow';
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = '↗';
      link.appendChild(arrow);

      foot.append(when, link);
      card.append(head, h3, p, foot);
      frag.appendChild(card);
    }
    grid.replaceChildren(frag);
  }

  function filteredItems() {
    const q = query.trim().toLowerCase();
    return items.filter((it) => {
      if (filter === 'salvos') {
        if (!saved.has(itemId(it))) return false;
      } else if (filter !== 'all' && it.category !== filter) {
        return false;
      }
      if (!q) return true;
      return `${it.title} ${it.source} ${it.summary || ''}`.toLowerCase().includes(q);
    });
  }

  function renderRadar() {
    const ul = $('#radarList');
    const more = $('#radarMore');
    if (!ul) return;
    const list = filteredItems();
    const slice = list.slice(0, visible);
    if (!slice.length) {
      const li = document.createElement('li');
      li.className = 'empty';
      li.textContent =
        filter === 'salvos'
          ? 'Você ainda não salvou leituras. Clique em "Salvar" em qualquer card para montar sua fila.'
          : 'Nenhuma leitura corresponde a este filtro.';
      ul.replaceChildren(li);
      if (more) more.hidden = true;
      return;
    }

    const frag = document.createDocumentFragment();
    for (const it of slice) {
      const li = document.createElement('li');

      const a = document.createElement('a');
      a.href = safeUrl(it.url);
      a.target = '_blank';
      a.rel = 'noopener noreferrer';

      const origin = document.createElement('span');
      origin.className = 'origin';
      const domain = hostOf(it.url);
      const domainSuffix = domain ? ` · ${domain}` : '';
      origin.textContent = `${AREA_LABELS[it.category] || 'Engenharia'} · ${it.source}${domainSuffix}`;

      const title = document.createElement('span');
      title.className = 'title';
      title.textContent = it.title;

      a.append(origin, title);
      if (it.summary) {
        const sum = document.createElement('span');
        sum.className = 'summary';
        sum.textContent = it.summary;
        a.appendChild(sum);
      }

      const when = document.createElement('span');
      when.className = 'when';
      when.textContent = relativeDate(it.published_ts);
      a.appendChild(when);

      const bar = document.createElement('div');
      bar.className = 'radar-item-actions';
      bar.appendChild(buildSaveBtn(itemId(it)));

      li.append(a, bar);
      frag.appendChild(li);
    }
    ul.replaceChildren(frag);
    if (more) more.hidden = slice.length >= list.length;
  }

  function setRadarFilter(nextFilter) {
    filter = nextFilter;
    visible = PAGE_SIZE;
    document.querySelectorAll('#radarTabs button').forEach((x) => {
      x.setAttribute('aria-pressed', String(x.dataset.filter === filter));
    });
    renderRadar();
  }

  function bindEvents() {
    document.querySelectorAll('#heroDots .rail-dot').forEach((dot, i) => {
      dot.addEventListener('click', () => {
        setSlide(i);
        startCarousel();
      });
    });

    const pause = $('#heroPause');
    pause?.addEventListener('click', () => {
      paused = !paused;
      pause.setAttribute('aria-pressed', String(paused));
      pause.textContent = paused ? '▶' : 'II';
      pause.setAttribute('aria-label', paused ? 'Retomar rotação' : 'Pausar rotação');
      startCarousel();
    });

    $('#matrixTabs')?.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-level]');
      if (!btn) return;
      renderMatrix(btn.dataset.level);
      try {
        history.replaceState(null, '', `#trilha=${btn.dataset.level}`);
      } catch {}
    });

    $('#playbookGrid')?.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-playbook]');
      if (!btn) return;
      openPlaybook(btn.dataset.playbook, btn);
    });

    $('#guideClose')?.addEventListener('click', closePlaybook);
    $('#guideDialog')?.addEventListener('click', (e) => {
      if (e.target === $('#guideDialog')) closePlaybook();
    });
    $('#guideDialog')?.addEventListener('close', () => {
      if (location.hash.startsWith('#playbook=')) {
        try {
          history.replaceState(null, '', '#playbooks');
        } catch {}
      }
      if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
        lastTriggerEl.focus();
      }
    });

    document.querySelectorAll('#radarTabs button').forEach((b) => {
      b.addEventListener('click', () => setRadarFilter(b.dataset.filter || 'all'));
    });

    $('#radarSearch')?.addEventListener('input', (e) => {
      query = e.target.value;
      visible = PAGE_SIZE;
      renderRadar();
    });

    $('#radarMore')?.addEventListener('click', () => {
      visible += PAGE_SIZE;
      renderRadar();
    });

    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-open-saved]')) {
        setRadarFilter('salvos');
        $('#radar')?.scrollIntoView({ behavior: 'smooth' });
      }
    });
  }

  function restoreFromHash() {
    const hash = location.hash;
    if (hash.startsWith('#trilha=')) {
      const lv = hash.slice('#trilha='.length);
      if (lv in LEVELS) renderMatrix(lv);
    } else if (hash.startsWith('#playbook=')) {
      const pbId = hash.slice('#playbook='.length);
      if (PLAYBOOKS.some((p) => p.id === pbId)) openPlaybook(pbId);
    }
  }

  async function init() {
    loadSaved();
    renderMatrix(activeLevel);
    renderPlaybooks();
    bindEvents();
    setSlide(0);
    startCarousel();
    restoreFromHash();

    try {
      const r = await fetch('/data/dev-feed.json', { cache: 'no-store' });
      if (!r.ok) throw new Error(r.status);
      const data = await r.json();
      items = Array.isArray(data.items) ? data.items : [];
      const meta = $('#radarMeta');
      if (meta && data.updated_at) {
        const sources = new Set(items.map((x) => x.source)).size;
        meta.textContent = `${items.length} publicações técnicas de ${sources} fontes primárias · atualizado em ${data.updated_at}`;
      }
      renderNewsroom();
      renderRadar();
    } catch {
      const grid = $('#newsroomGrid');
      const ul = $('#radarList');
      if (grid) {
        const p = document.createElement('p');
        p.className = 'empty';
        p.textContent = 'Não foi possível carregar as publicações agora.';
        grid.replaceChildren(p);
      }
      if (ul) {
        const li = document.createElement('li');
        li.className = 'empty';
        li.textContent = 'Radar indisponível no momento.';
        ul.replaceChildren(li);
      }
    }
  }

  init().catch(() => {});
})();
