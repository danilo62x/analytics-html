/* ===== Dados de demonstração — porta fiel de React src/data/mock.ts =====
   Toda a base numérica sai de quatro totais de 30 dias declarados aqui; as
   séries diárias são geradas por PRNG determinístico e normalizadas para
   fechar exatamente nesses totais. Datas são relativas a hoje. */
(function (global) {
  // ---- Avatares ---------------------------------------------------------
  // Conjunto `people` do monorepo (IDs Unsplash já verificados). Esta tela é
  // feita de dados: nenhuma foto de produto, só avatares.
  const PEOPLE = [
    '1500648767791-00dcc994a43e',
    '1494790108377-be9c29b29330',
    '1507003211169-0a1dd7228f2d',
    '1438761681033-6461ffad8d80',
    '1633332755192-727a05c4013d',
    '1573496359142-b8d87734a5a2',
  ];

  function hash(s) {
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h;
  }

  /** URL de avatar determinística por seed — o mesmo nome sempre traz a mesma foto. */
  function anAvatar(seed, size) {
    size = size || 120;
    const id = PEOPLE[hash('an-' + seed) % PEOPLE.length];
    return `https://images.unsplash.com/photo-${id}?w=${size}&h=${size}&fit=crop&q=70&auto=format`;
  }

  // ---- Datas ------------------------------------------------------------

  /** Meia-noite de hoje, no fuso local — âncora de todas as séries. */
  function today() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }

  function isoDay(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function shiftDays(base, days) {
    const d = new Date(base);
    d.setDate(d.getDate() + days);
    return d;
  }

  /** Segunda-feira da semana de uma data. */
  function mondayOf(base) {
    const d = new Date(base);
    const diff = (d.getDay() + 6) % 7;
    d.setDate(d.getDate() - diff);
    return d;
  }

  // ---- Gerador determinístico -------------------------------------------

  function mulberry(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /**
   * Forma de 90 dias: tendência de crescimento suave + sazonalidade semanal
   * (fim de semana mais fraco) + ruído estável. O valor absoluto vem depois,
   * na normalização — é o que garante que o gráfico bata com os KPIs.
   */
  function shape(seed) {
    const rnd = mulberry(seed);
    const base = today();
    const out = [];
    for (let i = 89; i >= 0; i--) {
      const d = shiftDays(base, -i);
      const growth = 1 + (89 - i) * 0.0032;
      const dow = d.getDay();
      const weekly = dow === 0 ? 0.72 : dow === 6 ? 0.78 : dow === 1 ? 1.08 : 1;
      const noise = 0.92 + rnd() * 0.16;
      out.push(growth * weekly * noise);
    }
    return out;
  }

  /**
   * Converte a forma em série diária cujo somatório dos últimos 30 dias é
   * exatamente `target30`. É daí que saem os totais mostrados nos KPIs.
   */
  function series(seed, target30) {
    const raw = shape(seed);
    const sum30 = raw.slice(-30).reduce((a, b) => a + b, 0);
    const k = target30 / sum30;
    const base = today();
    const points = raw.map((v, i) => ({
      date: isoDay(shiftDays(base, -(89 - i))),
      value: Math.max(1, Math.round(v * k)),
    }));
    // Corrige o resíduo do arredondamento no último dia para fechar o total.
    const got = points.slice(-30).reduce((a, p) => a + p.value, 0);
    points[points.length - 1].value = Math.max(1, points[points.length - 1].value + (target30 - got));
    return points;
  }

  // ---- Totais de referência (janela de 30 dias) -------------------------
  // Toda a base numérica do template sai daqui. As telas consomem estes
  // mesmos números por caminhos diferentes, então nada se contradiz.

  const SESSIONS_30D = 412850;
  const SIGNUPS_30D = 9880;
  const UPGRADES_30D = 1180;
  const REVENUE_30D = 486200;

  /** Usuários únicos por janela — não é somatório de série diária. */
  const ACTIVE_USERS = {
    '7d': 14900,
    '30d': 28400,
    '90d': 52600,
  };

  const SESSIONS_SERIES = series(20260808, SESSIONS_30D);
  /** Usuários ativos por dia — cada sessão vale ~1,48 por usuário no período. */
  const DAU_SERIES = SESSIONS_SERIES.map((p) => ({
    date: p.date,
    value: Math.round(p.value / 1.48),
  }));
  const SIGNUPS_SERIES = series(778211, SIGNUPS_30D);
  const UPGRADES_SERIES = series(410093, UPGRADES_30D);
  const REVENUE_SERIES = series(915544, REVENUE_30D);

  // ---- Eventos ----------------------------------------------------------

  const EVENT_SEEDS = [
    {
      id: 'ev-session-start',
      name: 'session_start',
      label: 'Sessão iniciada',
      category: 'navegacao',
      volume: 412850,
      uniqueUsers: 28400,
      trend: 8.4,
      delay: 0,
      properties: [
        { name: 'device', type: 'string', sample: ['desktop', 'mobile', 'tablet'] },
        { name: 'browser', type: 'string', sample: ['Chrome', 'Safari', 'Firefox', 'Edge'] },
        { name: 'country', type: 'string', sample: ['BR', 'PT', 'MX', 'US'] },
        { name: 'is_returning', type: 'boolean', sample: ['true', 'false'] },
      ],
    },
    {
      id: 'ev-page-view',
      name: 'page_view',
      label: 'Página visualizada',
      category: 'navegacao',
      volume: 1284310,
      uniqueUsers: 27960,
      trend: 6.1,
      delay: 1,
      properties: [
        { name: 'path', type: 'string', sample: ['/', '/precos', '/app', '/app/funil'] },
        { name: 'referrer', type: 'string', sample: ['google', 'direto', 'indicacao', 'newsletter'] },
        { name: 'load_ms', type: 'number', sample: ['380', '640', '1120'] },
      ],
    },
    {
      id: 'ev-signup-started',
      name: 'signup_started',
      label: 'Cadastro iniciado',
      category: 'aquisicao',
      volume: 21470,
      uniqueUsers: 14230,
      trend: 11.9,
      delay: 3,
      properties: [
        { name: 'plan_intent', type: 'string', sample: ['essencial', 'crescimento', 'escala'] },
        { name: 'campaign', type: 'string', sample: ['organico', 'newsletter', 'webinar-junho'] },
        { name: 'has_invite', type: 'boolean', sample: ['false', 'true'] },
      ],
    },
    {
      id: 'ev-signup-completed',
      name: 'signup_completed',
      label: 'Cadastro concluído',
      category: 'aquisicao',
      volume: 9880,
      uniqueUsers: 9880,
      trend: 9.2,
      delay: 6,
      properties: [
        { name: 'plan_intent', type: 'string', sample: ['essencial', 'crescimento', 'escala'] },
        { name: 'company_size', type: 'string', sample: ['1-10', '11-50', '51-200', '200+'] },
        { name: 'confirmed_email', type: 'boolean', sample: ['true', 'false'] },
      ],
    },
    {
      id: 'ev-project-created',
      name: 'project_created',
      label: 'Projeto criado',
      category: 'ativacao',
      volume: 7640,
      uniqueUsers: 6420,
      trend: 14.3,
      delay: 42,
      properties: [
        { name: 'environment', type: 'string', sample: ['producao', 'homologacao', 'local'] },
        { name: 'members', type: 'number', sample: ['1', '3', '8', '14'] },
      ],
    },
    {
      id: 'ev-sdk-installed',
      name: 'sdk_installed',
      label: 'SDK instalado',
      category: 'ativacao',
      volume: 5210,
      uniqueUsers: 4980,
      trend: 12.7,
      delay: 96,
      properties: [
        { name: 'sdk', type: 'string', sample: ['javascript', 'react-native', 'php', 'python'] },
        { name: 'version', type: 'string', sample: ['3.2.0', '3.1.4', '2.9.8'] },
      ],
    },
    {
      id: 'ev-event-received',
      name: 'event_received',
      label: 'Primeiro evento recebido',
      category: 'ativacao',
      volume: 4310,
      uniqueUsers: 4310,
      trend: 15.8,
      delay: 128,
      properties: [
        { name: 'source', type: 'string', sample: ['web', 'app', 'servidor'] },
        { name: 'latency_ms', type: 'number', sample: ['120', '340', '890'] },
      ],
    },
    {
      id: 'ev-dashboard-viewed',
      name: 'dashboard_viewed',
      label: 'Painel aberto',
      category: 'engajamento',
      volume: 186420,
      uniqueUsers: 12740,
      trend: 4.6,
      delay: 18,
      properties: [
        { name: 'view', type: 'string', sample: ['visao-geral', 'funil', 'coortes', 'eventos'] },
        { name: 'period', type: 'string', sample: ['7d', '30d', '90d'] },
      ],
    },
    {
      id: 'ev-report-exported',
      name: 'report_exported',
      label: 'Relatório exportado',
      category: 'engajamento',
      volume: 12930,
      uniqueUsers: 3180,
      trend: 21.4,
      delay: 220,
      properties: [
        { name: 'format', type: 'string', sample: ['csv', 'xlsx', 'pdf'] },
        { name: 'rows', type: 'number', sample: ['120', '4800', '25000'] },
      ],
    },
    {
      id: 'ev-alert-triggered',
      name: 'alert_triggered',
      label: 'Alerta disparado',
      category: 'engajamento',
      volume: 3640,
      uniqueUsers: 1520,
      trend: -6.3,
      delay: 380,
      properties: [
        { name: 'channel', type: 'string', sample: ['email', 'slack', 'webhook'] },
        { name: 'severity', type: 'string', sample: ['aviso', 'critico'] },
      ],
    },
    {
      id: 'ev-checkout-started',
      name: 'checkout_started',
      label: 'Checkout iniciado',
      category: 'receita',
      volume: 2870,
      uniqueUsers: 2410,
      trend: 18.2,
      delay: 1440,
      properties: [
        { name: 'plan', type: 'string', sample: ['essencial', 'crescimento', 'escala'] },
        { name: 'cycle', type: 'string', sample: ['mensal', 'anual'] },
        { name: 'coupon', type: 'string', sample: ['nenhum', 'INDICA10', 'ANUAL20'] },
      ],
    },
    {
      id: 'ev-plan-upgraded',
      name: 'plan_upgraded',
      label: 'Plano contratado',
      category: 'receita',
      volume: 1180,
      uniqueUsers: 1180,
      trend: 16.5,
      delay: 1980,
      properties: [
        { name: 'plan', type: 'string', sample: ['essencial', 'crescimento', 'escala'] },
        { name: 'mrr', type: 'number', sample: ['149', '449', '1290'] },
        { name: 'annual', type: 'boolean', sample: ['false', 'true'] },
      ],
    },
  ];

  /** 14 pontos diários coerentes com o volume de 30 dias do evento. */
  function sparkFor(seed) {
    const rnd = mulberry(hash(seed.id));
    const daily = seed.volume / 30;
    const out = [];
    for (let i = 0; i < 14; i++) {
      const drift = 1 + ((i - 6.5) / 13) * (seed.trend / 100);
      out.push(Math.max(1, Math.round(daily * drift * (0.88 + rnd() * 0.24))));
    }
    return out;
  }

  const EVENTS = EVENT_SEEDS.map((s) => ({
    id: s.id,
    name: s.name,
    label: s.label,
    category: s.category,
    volume: s.volume,
    uniqueUsers: s.uniqueUsers,
    trend: s.trend,
    sparkline: sparkFor(s),
    properties: s.properties,
  }));

  /** Minutos medianos entre a etapa anterior do funil e o evento. */
  const STEP_DELAY_MINUTES = {};
  EVENT_SEEDS.forEach((s) => {
    STEP_DELAY_MINUTES[s.id] = s.delay;
  });

  /** Funil de ativação sugerido ao abrir o construtor. */
  const DEFAULT_FUNNEL = [
    'ev-session-start',
    'ev-signup-completed',
    'ev-project-created',
    'ev-event-received',
    'ev-plan-upgraded',
  ];

  // ---- Coortes ----------------------------------------------------------
  // 8 coortes semanais. A soma das 4 mais recentes é exatamente SIGNUPS_30D
  // (9.880) e o total das 8 semanas, 19.760 — o dobro, como manda a série.

  const COHORT_SEEDS = [
    { size: 2290, retention: [100, 61, 47, 40, 35, 32, 30, 28] },
    { size: 2380, retention: [100, 63, 49, 42, 37, 34, 31] },
    { size: 2510, retention: [100, 64, 50, 43, 38, 35] },
    { size: 2700, retention: [100, 66, 52, 45, 40] },
    { size: 2520, retention: [100, 67, 53, 46] },
    { size: 2430, retention: [100, 65, 51] },
    { size: 2560, retention: [100, 68] },
    { size: 2370, retention: [100] },
  ];

  const COHORTS = COHORT_SEEDS.map((c, i) => ({
    cohort: isoDay(mondayOf(shiftDays(today(), -7 * (COHORT_SEEDS.length - 1 - i)))),
    size: c.size,
    retention: c.retention,
  }));

  // ---- Páginas e origens ------------------------------------------------

  const TOP_PAGES = [
    { path: '/', views: 312480, uniques: 24190, avgSeconds: 68 },
    { path: '/app', views: 268940, uniques: 12740, avgSeconds: 214 },
    { path: '/precos', views: 184220, uniques: 16740, avgSeconds: 96 },
    { path: '/app/funil', views: 96310, uniques: 8420, avgSeconds: 187 },
    { path: '/recursos', views: 88640, uniques: 11320, avgSeconds: 74 },
    { path: '/app/coortes', views: 71520, uniques: 6910, avgSeconds: 203 },
    { path: '/blog/retencao-de-produto', views: 54180, uniques: 9640, avgSeconds: 142 },
    { path: '/app/relatorios', views: 42360, uniques: 4870, avgSeconds: 158 },
  ];

  /** Somatório = SESSIONS_30D (412.850) e participação = 100%. */
  const TRAFFIC_SOURCES = [
    { source: 'Busca orgânica', sessions: 148626, share: 36 },
    { source: 'Direto', sessions: 111470, share: 27 },
    { source: 'Indicação', sessions: 61928, share: 15 },
    { source: 'Redes sociais', sessions: 49542, share: 12 },
    { source: 'E-mail', sessions: 28900, share: 7 },
    { source: 'Campanhas pagas', sessions: 12384, share: 3 },
  ];

  // ---- Segmentos --------------------------------------------------------

  const SEGMENTS = [
    {
      id: 'sg-ativados',
      name: 'Contas ativadas',
      description: 'Já receberam o primeiro evento pelo SDK — a fronteira do "aha moment".',
      conditions: [
        { property: 'primeiro_evento', operator: 'eq', value: 'recebido' },
        { property: 'dias_desde_cadastro', operator: 'lt', value: '30' },
      ],
      estimatedUsers: 4310,
      createdAt: isoDay(shiftDays(today(), -63)),
    },
    {
      id: 'sg-trial',
      name: 'Em avaliação',
      description: 'Cadastraram nos últimos 14 dias e ainda não contrataram um plano.',
      conditions: [
        { property: 'plano', operator: 'eq', value: 'avaliacao' },
        { property: 'dias_desde_cadastro', operator: 'lt', value: '14' },
      ],
      estimatedUsers: 3940,
      createdAt: isoDay(shiftDays(today(), -49)),
    },
    {
      id: 'sg-times-grandes',
      name: 'Times grandes',
      description: 'Projetos com mais de dez pessoas — onde a colaboração pesa mais que o preço.',
      conditions: [{ property: 'membros_do_projeto', operator: 'gt', value: '10' }],
      estimatedUsers: 1260,
      createdAt: isoDay(shiftDays(today(), -41)),
    },
    {
      id: 'sg-risco-churn',
      name: 'Risco de churn',
      description: 'Contas pagas sem nenhuma sessão nas últimas duas semanas.',
      conditions: [
        { property: 'plano', operator: 'neq', value: 'avaliacao' },
        { property: 'sessoes_14d', operator: 'lt', value: '1' },
      ],
      estimatedUsers: 610,
      createdAt: isoDay(shiftDays(today(), -28)),
    },
    {
      id: 'sg-mobile',
      name: 'Uso majoritário no celular',
      description: 'Mais da metade das sessões vem de dispositivos móveis.',
      conditions: [{ property: 'dispositivo', operator: 'eq', value: 'mobile' }],
      estimatedUsers: 12180,
      createdAt: isoDay(shiftDays(today(), -21)),
    },
    {
      id: 'sg-indicacao',
      name: 'Vieram por indicação',
      description: 'Chegaram por link de indicação de outro cliente.',
      conditions: [{ property: 'origem', operator: 'contains', value: 'indicacao' }],
      estimatedUsers: 4220,
      createdAt: isoDay(shiftDays(today(), -12)),
    },
  ];

  /** Propriedades disponíveis no construtor de condições. */
  const SEGMENT_PROPERTIES = [
    'plano',
    'origem',
    'dispositivo',
    'pais',
    'membros_do_projeto',
    'dias_desde_cadastro',
    'sessoes_14d',
    'primeiro_evento',
  ];

  // ---- Relatórios -------------------------------------------------------

  const REPORTS = [
    {
      id: 'rp-semanal',
      name: 'Resumo semanal do produto',
      description: 'Usuários ativos, sessões e conversão da semana, com comparação contra a anterior.',
      metric: 'activeUsers',
      period: '7d',
      schedule: 'semanal',
      recipients: ['marina@prisma.com', 'produto@prisma.com'],
      lastRunAt: isoDay(shiftDays(today(), -2)),
    },
    {
      id: 'rp-ativacao',
      name: 'Funil de ativação',
      description: 'Do cadastro ao primeiro evento recebido, etapa a etapa, com tempo médio.',
      metric: 'conversion',
      period: '30d',
      schedule: 'semanal',
      recipients: ['growth@prisma.com'],
      lastRunAt: isoDay(shiftDays(today(), -4)),
    },
    {
      id: 'rp-coortes',
      name: 'Retenção por coorte',
      description: 'Matriz semanal das últimas oito coortes e a curva média de retenção.',
      metric: 'retentionW1',
      period: '90d',
      schedule: 'mensal',
      recipients: ['marina@prisma.com', 'diretoria@prisma.com'],
      lastRunAt: isoDay(shiftDays(today(), -9)),
    },
    {
      id: 'rp-receita',
      name: 'Receita por plano',
      description: 'Contratações e receita nova, quebradas por plano e ciclo de cobrança.',
      metric: 'revenue',
      period: '30d',
      schedule: 'mensal',
      recipients: ['financeiro@prisma.com'],
      lastRunAt: isoDay(shiftDays(today(), -6)),
    },
    {
      id: 'rp-eventos',
      name: 'Eventos com maior volume',
      description: 'Ranking de eventos por disparos e usuários únicos — usado para revisar custo.',
      metric: 'eventVolume',
      period: '30d',
      schedule: 'nenhum',
      recipients: [],
      lastRunAt: isoDay(shiftDays(today(), -15)),
    },
  ];

  // ---- Alertas ----------------------------------------------------------

  const ALERTS = [
    {
      id: 'al-dau',
      name: 'Queda de usuários ativos',
      metric: 'activeUsers',
      operator: 'lt',
      threshold: 7500,
      channel: 'slack',
      active: true,
      triggers: [
        { at: isoDay(shiftDays(today(), -3)), value: 7180 },
        { at: isoDay(shiftDays(today(), -10)), value: 7042 },
        { at: isoDay(shiftDays(today(), -24)), value: 6890 },
      ],
    },
    {
      id: 'al-conversao',
      name: 'Conversão abaixo da meta',
      metric: 'conversion',
      operator: 'lt',
      threshold: 10,
      channel: 'email',
      active: true,
      triggers: [
        { at: isoDay(shiftDays(today(), -7)), value: 9.4 },
        { at: isoDay(shiftDays(today(), -19)), value: 8.8 },
      ],
    },
    {
      id: 'al-volume',
      name: 'Pico de eventos ingeridos',
      metric: 'eventVolume',
      operator: 'gt',
      threshold: 80000,
      channel: 'webhook',
      active: true,
      triggers: [{ at: isoDay(shiftDays(today(), -5)), value: 91340 }],
    },
    {
      id: 'al-receita',
      name: 'Receita diária abaixo do piso',
      metric: 'revenue',
      operator: 'lt',
      threshold: 12000,
      channel: 'email',
      active: false,
      triggers: [
        { at: isoDay(shiftDays(today(), -13)), value: 10480 },
        { at: isoDay(shiftDays(today(), -27)), value: 11260 },
      ],
    },
  ];

  /** Métricas oferecidas em relatórios e alertas. */
  const METRICS = [
    { key: 'activeUsers', unit: 'number' },
    { key: 'sessions', unit: 'number' },
    { key: 'conversion', unit: 'percent' },
    { key: 'revenue', unit: 'currency' },
    { key: 'signups', unit: 'number' },
    { key: 'retentionW1', unit: 'percent' },
    { key: 'eventVolume', unit: 'number' },
  ];

  // ---- Site público -----------------------------------------------------

  const PLANS = [
    {
      id: 'pl-essencial',
      key: 'essencial',
      monthly: 149,
      events: 100000,
      seats: 3,
      retentionMonths: 12,
      featured: false,
      featureKeys: ['events', 'seats', 'retention', 'funnels', 'cohorts', 'export'],
    },
    {
      id: 'pl-crescimento',
      key: 'crescimento',
      monthly: 449,
      events: 1000000,
      seats: 10,
      retentionMonths: 24,
      featured: true,
      featureKeys: ['events', 'seats', 'retention', 'funnels', 'cohorts', 'export', 'segments', 'alerts', 'schedule'],
    },
    {
      id: 'pl-escala',
      key: 'escala',
      monthly: 1290,
      events: 10000000,
      seats: -1,
      retentionMonths: 36,
      featured: false,
      featureKeys: [
        'events',
        'seats',
        'retention',
        'funnels',
        'cohorts',
        'export',
        'segments',
        'alerts',
        'schedule',
        'sso',
        'sla',
        'warehouse',
      ],
    },
  ];

  const FEATURES = [
    { id: 'ft-funnels', icon: 'filter', key: 'funnels', bullets: 3 },
    { id: 'ft-cohorts', icon: 'grid', key: 'cohorts', bullets: 3 },
    { id: 'ft-retention', icon: 'activity', key: 'retention', bullets: 3 },
    { id: 'ft-segments', icon: 'users', key: 'segments', bullets: 3 },
    { id: 'ft-alerts', icon: 'bell', key: 'alerts', bullets: 3 },
  ];

  const TEAM = [
    { id: 1, name: 'Marina Duarte', roleKey: 'about.team.marina.role', bioKey: 'about.team.marina.bio', avatar: anAvatar('marina') },
    { id: 2, name: 'Caio Ferraz', roleKey: 'about.team.caio.role', bioKey: 'about.team.caio.bio', avatar: anAvatar('caio') },
    { id: 3, name: 'Bianca Rosales', roleKey: 'about.team.bianca.role', bioKey: 'about.team.bianca.bio', avatar: anAvatar('bianca') },
    { id: 4, name: 'Otávio Lins', roleKey: 'about.team.otavio.role', bioKey: 'about.team.otavio.bio', avatar: anAvatar('otavio') },
  ];

  const TESTIMONIALS = [
    { id: 1, key: 'lume', name: 'Renata Alves', avatar: anAvatar('renata') },
    { id: 2, key: 'orbita', name: 'Diego Nakamura', avatar: anAvatar('diego') },
    { id: 3, key: 'verde', name: 'Paula Bittencourt', avatar: anAvatar('paula') },
  ];

  const FAQS = [
    { id: 1, questionKey: 'pricing.faq.q1', answerKey: 'pricing.faq.a1' },
    { id: 2, questionKey: 'pricing.faq.q2', answerKey: 'pricing.faq.a2' },
    { id: 3, questionKey: 'pricing.faq.q3', answerKey: 'pricing.faq.a3' },
    { id: 4, questionKey: 'pricing.faq.q4', answerKey: 'pricing.faq.a4' },
    { id: 5, questionKey: 'pricing.faq.q5', answerKey: 'pricing.faq.a5' },
    { id: 6, questionKey: 'pricing.faq.q6', answerKey: 'pricing.faq.a6' },
  ];

  /** Chaves de API mostradas em Configurações (fictícias). */
  const API_KEYS = [
    { id: 'ak-prod', label: 'Produção', token: 'pk_live_9f4c1b7e2a58d3', createdAt: isoDay(shiftDays(today(), -184)), lastUsedAt: isoDay(today()) },
    { id: 'ak-stage', label: 'Homologação', token: 'pk_test_31ade07c9b6f42', createdAt: isoDay(shiftDays(today(), -92)), lastUsedAt: isoDay(shiftDays(today(), -1)) },
    { id: 'ak-ingest', label: 'Ingestão servidor', token: 'sk_live_c58201fa73be49', createdAt: isoDay(shiftDays(today(), -47)), lastUsedAt: isoDay(shiftDays(today(), -3)) },
  ];

  global.Data = {
    anAvatar,
    today,
    isoDay,
    shiftDays,
    mondayOf,
    SESSIONS_30D,
    SIGNUPS_30D,
    UPGRADES_30D,
    REVENUE_30D,
    ACTIVE_USERS,
    SESSIONS_SERIES,
    DAU_SERIES,
    SIGNUPS_SERIES,
    UPGRADES_SERIES,
    REVENUE_SERIES,
    EVENTS,
    STEP_DELAY_MINUTES,
    DEFAULT_FUNNEL,
    COHORTS,
    TOP_PAGES,
    TRAFFIC_SOURCES,
    SEGMENTS,
    SEGMENT_PROPERTIES,
    REPORTS,
    ALERTS,
    METRICS,
    PLANS,
    FEATURES,
    TEAM,
    TESTIMONIALS,
    FAQS,
    API_KEYS,
  };
})(window);
