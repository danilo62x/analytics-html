/* ===== Consultas sobre os dados — porta de React src/data/query.ts =====
   Mais os formatadores de métrica de src/lib/metrics.ts, que andam junto com
   as consultas (percentual, duração, volume e valor por unidade). */
(function (global) {
  const D = global.Data;
  const F = global.Format;

  // ---- Janela de análise ------------------------------------------------

  const PERIODS = ['7d', '30d', '90d'];

  function periodDays(period) {
    return period === '7d' ? 7 : period === '30d' ? 30 : 90;
  }

  /** Últimos N dias da série. */
  function windowOf(points, period) {
    return points.slice(-periodDays(period));
  }

  /** Janela imediatamente anterior, do mesmo tamanho — base das variações. */
  function previousWindowOf(points, period) {
    const n = periodDays(period);
    return points.slice(Math.max(0, points.length - n * 2), points.length - n);
  }

  function sumOf(points) {
    return points.reduce((acc, p) => acc + p.value, 0);
  }

  function round1(v) {
    return Math.round(v * 10) / 10;
  }

  /** Variação percentual da janela contra a anterior. */
  function deltaOf(points, period) {
    const now = sumOf(windowOf(points, period));
    const before = sumOf(previousWindowOf(points, period));
    if (!before) return 0;
    return round1(((now - before) / before) * 100);
  }

  // ---- KPIs -------------------------------------------------------------

  /** Usuários únicos na janela — não é somatório da série diária. */
  function activeUsers(period) {
    return D.ACTIVE_USERS[period];
  }

  function sessionsTotal(period) {
    return sumOf(windowOf(D.SESSIONS_SERIES, period));
  }

  function signupsTotal(period) {
    return sumOf(windowOf(D.SIGNUPS_SERIES, period));
  }

  function upgradesTotal(period) {
    return sumOf(windowOf(D.UPGRADES_SERIES, period));
  }

  function revenueTotal(period) {
    return sumOf(windowOf(D.REVENUE_SERIES, period));
  }

  /** Cadastros que viraram plano pago na janela, em %. */
  function conversionRate(period) {
    const signups = signupsTotal(period);
    if (!signups) return 0;
    return round1((upgradesTotal(period) / signups) * 100);
  }

  function avgSessionsPerUser(period) {
    return round1(sessionsTotal(period) / activeUsers(period));
  }

  /** Ticket médio das contratações da janela. */
  function avgTicket(period) {
    const upgrades = upgradesTotal(period);
    if (!upgrades) return 0;
    return Math.round(revenueTotal(period) / upgrades);
  }

  function dauSeries(period) {
    return windowOf(D.DAU_SERIES, period);
  }

  function sessionsSeries(period) {
    return windowOf(D.SESSIONS_SERIES, period);
  }

  function revenueSeries(period) {
    return windowOf(D.REVENUE_SERIES, period);
  }

  function signupsSeries(period) {
    return windowOf(D.SIGNUPS_SERIES, period);
  }

  // ---- Eventos ----------------------------------------------------------

  function eventById(list, id) {
    return list.find((e) => e.id === id);
  }

  function filterEvents(list, f) {
    f = f || {};
    const term = (f.search || '').trim().toLowerCase();
    return list.filter((e) => {
      if (f.category && f.category !== 'all' && e.category !== f.category) return false;
      if (!term) return true;
      return e.name.toLowerCase().includes(term) || e.label.toLowerCase().includes(term);
    });
  }

  function topEvents(list, n) {
    n = n == null ? 6 : n;
    return [...list].sort((a, b) => b.volume - a.volume).slice(0, n);
  }

  /** Volume total ingerido na janela — usado no consumo do plano. */
  function totalVolume(list, period) {
    const base = list.reduce((acc, e) => acc + e.volume, 0);
    return Math.round((base / 30) * periodDays(period));
  }

  /** Escala um número de 30 dias para a janela pedida. */
  function scaleToPeriod(value, period) {
    return Math.round((value * sessionsTotal(period)) / D.SESSIONS_30D);
  }

  function topPages(period) {
    return D.TOP_PAGES.map((p) => ({
      ...p,
      views: scaleToPeriod(p.views, period),
      uniques: Math.min(activeUsers(period), scaleToPeriod(p.uniques, period)),
    }));
  }

  function trafficSources(period) {
    return D.TRAFFIC_SOURCES.map((s) => ({ ...s, sessions: scaleToPeriod(s.sessions, period) }));
  }

  // ---- Funil ------------------------------------------------------------

  /**
   * Monta o funil na ordem escolhida. Cada etapa é limitada pelos usuários
   * únicos do próprio evento e pelos que sobreviveram à etapa anterior, então
   * o funil nunca mostra mais gente do que existe na base.
   */
  function buildFunnel(list, ids) {
    const steps = [];
    let previous = 0;
    ids.forEach((id, index) => {
      const event = eventById(list, id);
      if (!event) return;
      const users =
        index === 0 ? event.uniqueUsers : Math.min(Math.round(previous * 0.97), event.uniqueUsers);
      const dropoff = index === 0 || previous === 0 ? 0 : round1(((previous - users) / previous) * 100);
      steps.push({
        eventId: id,
        label: event.label,
        users,
        dropoff,
        avgMinutes: index === 0 ? 0 : (D.STEP_DELAY_MINUTES[id] != null ? D.STEP_DELAY_MINUTES[id] : 30),
      });
      previous = users;
    });
    return steps;
  }

  /** Conversão da primeira à última etapa, em %. */
  function funnelConversion(steps) {
    if (steps.length < 2 || !steps[0].users) return 0;
    return round1((steps[steps.length - 1].users / steps[0].users) * 100);
  }

  /** Etapa com a maior perda — o gargalo que o time precisa atacar. */
  function worstStep(steps) {
    return steps.slice(1).sort((a, b) => b.dropoff - a.dropoff)[0];
  }

  /** Tempo total mediano do funil, em minutos. */
  function funnelMinutes(steps) {
    return steps.reduce((acc, s) => acc + s.avgMinutes, 0);
  }

  // ---- Coortes ----------------------------------------------------------

  /** Curva média ponderada pelo tamanho das coortes que observaram a semana. */
  function retentionCurve(rows) {
    const weeks = Math.max(...rows.map((r) => r.retention.length));
    const curve = [];
    for (let w = 0; w < weeks; w++) {
      let weighted = 0;
      let size = 0;
      rows.forEach((r) => {
        if (r.retention[w] === undefined) return;
        weighted += r.retention[w] * r.size;
        size += r.size;
      });
      curve.push(size ? round1(weighted / size) : 0);
    }
    return curve;
  }

  /** Usuários ainda ativos em cada célula da matriz. */
  function cohortUsers(row, week) {
    const pct = row.retention[week];
    if (pct === undefined) return 0;
    return Math.round((row.size * pct) / 100);
  }

  function cohortTotalUsers(rows) {
    return rows.reduce((acc, r) => acc + r.size, 0);
  }

  /** 0..1 para pintar a célula da matriz por intensidade. */
  function cellIntensity(pct) {
    return Math.min(1, Math.max(0, pct / 100));
  }

  // ---- Segmentos --------------------------------------------------------

  function segmentById(list, id) {
    return list.find((s) => s.id === id);
  }

  function conditionHash(c) {
    const s = `${c.property}|${c.operator}|${c.value}`;
    let h = 7;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h;
  }

  /**
   * Estimativa determinística da audiência de um segmento: cada condição corta
   * uma fatia previsível da base, e o resultado nunca ultrapassa os usuários
   * ativos de 30 dias.
   */
  function estimateSegment(conditions) {
    const base = D.ACTIVE_USERS['30d'];
    if (conditions.length === 0) return base;
    const factor = conditions.reduce((acc, c) => acc * (0.22 + (conditionHash(c) % 55) / 100), 1);
    return Math.max(40, Math.round(base * factor));
  }

  /** Participação do segmento na base ativa, em %. */
  function segmentShare(segment) {
    return round1((segment.estimatedUsers / D.ACTIVE_USERS['30d']) * 100);
  }

  // ---- Relatórios e alertas ---------------------------------------------

  function reportById(list, id) {
    return list.find((r) => r.id === id);
  }

  function scheduledReports(list) {
    return list.filter((r) => r.schedule !== 'nenhum');
  }

  function alertById(list, id) {
    return list.find((a) => a.id === id);
  }

  function activeAlerts(list) {
    return list.filter((a) => a.active);
  }

  function totalTriggers(list) {
    return list.reduce((acc, a) => acc + a.triggers.length, 0);
  }

  /** Disparos de todas as regras, do mais recente para o mais antigo. */
  function triggerHistory(list) {
    return list
      .flatMap((rule) => rule.triggers.map((t) => ({ rule, at: t.at, value: t.value })))
      .sort((a, b) => (a.at < b.at ? 1 : -1));
  }

  // ---- Métricas (porta de src/lib/metrics.ts) ---------------------------

  const CHART_LOCALE = { 'pt-BR': 'pt-BR', en: 'en-US', es: 'es-ES' };

  /** Dia/mês numérico — curto o bastante para o eixo X de 90 pontos. */
  function formatDayMonth(iso, lang) {
    const locale = CHART_LOCALE[lang] || CHART_LOCALE['pt-BR'];
    return new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit' }).format(new Date(iso));
  }

  /** Percentual com no máximo uma casa: 4,2% */
  function formatPercent(value, lang, digits) {
    digits = digits == null ? 1 : digits;
    const rounded = Number(value.toFixed(digits));
    return `${F.formatNumber(rounded, lang)}%`;
  }

  /** Duração curta a partir de segundos: 214 -> "3m34s". */
  function formatSeconds(seconds) {
    const m = Math.floor(seconds / 60);
    const s = Math.round(seconds % 60);
    if (m === 0) return `${s}s`;
    return `${m}m${String(s).padStart(2, '0')}s`;
  }

  /** Duração a partir de minutos: 1980 -> "1d9h", 96 -> "1h36". */
  function formatMinutes(minutes) {
    if (minutes <= 0) return '—';
    const d = Math.floor(minutes / 1440);
    const h = Math.floor((minutes % 1440) / 60);
    const m = Math.round(minutes % 60);
    if (d > 0) return h > 0 ? `${d}d${h}h` : `${d}d`;
    if (h > 0) return m > 0 ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`;
    return `${m}min`;
  }

  /** Valor de uma métrica formatado conforme a unidade declarada em METRICS. */
  function formatMetricValue(value, unit, lang) {
    if (unit === 'percent') return formatPercent(value, lang);
    if (unit === 'currency') return F.formatCurrency(value, lang);
    return F.formatNumber(value, lang);
  }

  /** Volume grande, sempre compacto: 1284310 -> "1,3 mi". */
  function formatVolume(value, lang) {
    return F.formatCompact(value, lang);
  }

  global.Query = {
    PERIODS,
    periodDays,
    windowOf,
    previousWindowOf,
    sumOf,
    deltaOf,
    round1,
    activeUsers,
    sessionsTotal,
    signupsTotal,
    upgradesTotal,
    revenueTotal,
    conversionRate,
    avgSessionsPerUser,
    avgTicket,
    dauSeries,
    sessionsSeries,
    revenueSeries,
    signupsSeries,
    eventById,
    filterEvents,
    topEvents,
    totalVolume,
    topPages,
    trafficSources,
    buildFunnel,
    funnelConversion,
    worstStep,
    funnelMinutes,
    retentionCurve,
    cohortUsers,
    cohortTotalUsers,
    cellIntensity,
    segmentById,
    estimateSegment,
    segmentShare,
    reportById,
    scheduledReports,
    alertById,
    activeAlerts,
    totalTriggers,
    triggerHistory,
    formatDayMonth,
    formatPercent,
    formatSeconds,
    formatMinutes,
    formatMetricValue,
    formatVolume,
  };
})(window);
