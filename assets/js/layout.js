/* ===== Analytics layout (three shells) + shared component library =====
   PUBLIC shell (navbar + footer), APP shell (sidebar + topbar) for app-*.html,
   or BLANK shell (auth / 404). Chooses by <body data-shell>. Exposes UI.* render
   helpers and wires theme/lang/menu handlers. Mirrors the React layouts and the
   components in src/components/an. */
(function (global) {
  const SHELL = (document.body.getAttribute('data-shell') || 'public').toLowerCase();

  function t(key, opts) {
    return global.I18n ? global.I18n.t(key, opts) : key;
  }
  function tArr(key) {
    return global.I18n ? global.I18n.tArr(key) : [];
  }
  function lang() {
    return global.I18n ? global.I18n.getLang() : 'pt-BR';
  }
  const F = global.Format;
  const Q = global.Query;
  const fmt = (v) => F.formatCurrency(v, lang());
  const fmtCompact = (v) => F.formatCompact(v, lang());
  const fmtNumber = (v) => F.formatNumber(v, lang());
  const fmtDate = (v) => F.formatDate(v, lang());
  const fmtDateTime = (v) => F.formatDateTime(v, lang());
  const fmtTime = (v) => F.formatTime(v, lang());
  const fmtPercent = (v, digits) => Q.formatPercent(v, lang(), digits);
  const fmtVolume = (v) => Q.formatVolume(v, lang());
  const fmtMinutes = (v) => Q.formatMinutes(v);
  const fmtSeconds = (v) => Q.formatSeconds(v);
  const fmtDayMonth = (v) => Q.formatDayMonth(v, lang());
  const fmtMetric = (v, unit) => Q.formatMetricValue(v, unit, lang());

  const LANGS = global.I18n ? global.I18n.LANGUAGES : [{ code: 'pt-BR', flag: '🇧🇷', label: 'Português' }];

  // Load shared scripts once (pwa).
  (function loadScriptsOnce() {
    ['assets/js/pwa.js'].forEach((src) => {
      if (!document.querySelector(`script[src="${src}"]`)) {
        const sc = document.createElement('script');
        sc.src = src;
        document.head.appendChild(sc);
      }
    });
  })();

  /** Escape a value before injecting it into markup. */
  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // ============================================================
  // Shared render helpers
  // ============================================================
  function langMenu() {
    return LANGS.map(
      (l) =>
        `<button type="button" class="flex w-full items-center gap-2 px-4 py-2 text-sm hover:bg-gray-50 dark:hover:bg-gray-800 ${
          l.code === lang() ? 'font-medium text-brand-600' : 'text-body'
        }" data-action="set-lang" data-lang="${l.code}"><span>${l.flag}</span> ${l.label}${
          l.code === lang() ? icon('check', { size: 14, className: 'ml-auto' }) : ''
        }</button>`
    ).join('');
  }

  function langDropdown(id) {
    return (
      `<div class="relative" id="${id}"><button type="button" data-action="toggle-lang" data-menu="#${id}-menu" aria-label="Language" class="flex h-10 w-10 items-center justify-center rounded-full border border-themed text-base hover:bg-gray-50 dark:hover:bg-gray-800">${
        LANGS.find((l) => l.code === lang()).flag
      }</button><div id="${id}-menu" class="surface-card absolute right-0 mt-3 w-44 rounded-xl border py-1 shadow-theme-lg hidden z-50">${langMenu()}</div></div>`
    );
  }

  const AVATAR_SIZE = {
    xs: 'h-7 w-7 text-[10px]',
    sm: 'h-9 w-9 text-xs',
    md: 'h-11 w-11 text-sm',
    lg: 'h-14 w-14 text-base',
    xl: 'h-16 w-16 text-lg',
  };

  function initials(name) {
    return String(name || '?')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => (w[0] || '').toUpperCase())
      .join('');
  }

  // avatar(name, size, src) — photo when src is given, initials otherwise.
  function avatar(name, size, src) {
    const dims = AVATAR_SIZE[size] || AVATAR_SIZE.md;
    if (src) {
      return `<img src="${src}" alt="${esc(name || '')}" loading="lazy" class="shrink-0 rounded-full object-cover ${dims}"/>`;
    }
    return `<span class="flex ${dims} shrink-0 items-center justify-center rounded-full bg-brand-500 font-semibold text-white">${esc(
      initials(name)
    )}</span>`;
  }

  const BADGE_COLORS = {
    brand: 'bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400',
    success: 'bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-500',
    warning: 'bg-warning-50 text-warning-700 dark:bg-warning-500/15 dark:text-warning-500',
    error: 'bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-500',
    gray: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
  };
  const BADGE_SOLID = {
    brand: 'bg-brand-500 text-white',
    success: 'bg-success-500 text-white',
    warning: 'bg-warning-500 text-white',
    error: 'bg-error-500 text-white',
    gray: 'bg-gray-500 text-white',
  };
  const BADGE_DOT = {
    brand: 'bg-brand-500',
    success: 'bg-success-500',
    warning: 'bg-warning-500',
    error: 'bg-error-500',
    gray: 'bg-gray-400',
  };

  // badge(label, color, opts) — opts: { variant:'soft'|'solid', dot:bool, icon:string }
  function badge(label, color, opts) {
    color = color || 'brand';
    opts = opts || {};
    const styles = opts.variant === 'solid' ? BADGE_SOLID[color] || BADGE_SOLID.gray : BADGE_COLORS[color] || BADGE_COLORS.gray;
    const dot = opts.dot
      ? `<span class="h-1.5 w-1.5 rounded-full ${opts.variant === 'solid' ? 'bg-white' : BADGE_DOT[color] || BADGE_DOT.gray}"></span>`
      : '';
    const ic = opts.icon ? icon(opts.icon, { size: 12, strokeWidth: 2.2 }) : '';
    return `<span class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${styles}">${dot}${ic}${label}</span>`;
  }

  // ---- Categoria de evento (mirrors EventCategoryBadge) ----
  const CATEGORY_COLOR = {
    navegacao: 'gray',
    aquisicao: 'brand',
    ativacao: 'success',
    engajamento: 'warning',
    receita: 'error',
  };
  function categoryBadge(category) {
    return badge(t('eventCategories.' + category), CATEGORY_COLOR[category] || 'gray');
  }

  // ---- TrendPill ----
  // trendPill(value, opts) — opts: { invert, size }. Positivo sobe, negativo desce.
  function trendPill(value, opts) {
    opts = opts || {};
    const up = value >= 0;
    const good = opts.invert ? !up : up;
    const dim = opts.size === 'sm' ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-0.5 text-xs';
    return (
      `<span class="inline-flex items-center gap-1 rounded-full font-medium ${dim} ${
        good
          ? 'bg-success-50 text-success-600 dark:bg-success-500/15 dark:text-success-500'
          : 'bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-500'
      }">${icon(up ? 'arrow-up' : 'arrow-down', { size: opts.size === 'sm' ? 10 : 12, strokeWidth: 2.5 })}${
        up ? '+' : ''
      }${fmtPercent(value)}</span>`
    );
  }

  const KPI_BG = {
    brand: 'bg-brand-50 dark:bg-brand-500/15',
    success: 'bg-success-50 dark:bg-success-500/15',
    warning: 'bg-warning-50 dark:bg-warning-500/15',
    error: 'bg-error-50 dark:bg-error-500/15',
    info: 'bg-blue-light-50 dark:bg-blue-light-500/15',
  };
  const KPI_FG = {
    brand: 'text-brand-500',
    success: 'text-success-600',
    warning: 'text-warning-600',
    error: 'text-error-500',
    info: 'text-blue-light-500',
  };

  // kpiCard(o) — o: { title, value, icon, accent, hint, delta }
  function kpiCard(o) {
    const accent = o.accent || 'brand';
    return (
      `<div class="surface-card rounded-2xl border p-5 shadow-theme-sm">` +
      `<div class="flex items-start justify-between gap-3">` +
      `<span class="flex h-11 w-11 items-center justify-center rounded-xl ${KPI_BG[accent]}">${icon(o.icon, {
        size: 20,
        className: KPI_FG[accent],
      })}</span>` +
      (o.delta !== undefined && o.delta !== null ? trendPill(o.delta) : '') +
      `</div>` +
      `<p class="mt-4 text-sm text-muted">${o.title}</p>` +
      `<p class="mt-1 text-2xl font-bold text-heading">${o.value}</p>` +
      (o.hint ? `<p class="mt-1 text-xs text-muted">${o.hint}</p>` : '') +
      `</div>`
    );
  }

  // chartCard(o) — o: { title, subtitle, action, body, className }
  function chartCard(o) {
    return (
      `<section class="surface-card rounded-2xl border p-5 shadow-theme-sm md:p-6 ${o.className || ''}">` +
      `<header class="flex flex-wrap items-start justify-between gap-3"><div>` +
      `<h2 class="text-base font-semibold text-heading">${o.title}</h2>` +
      (o.subtitle ? `<p class="mt-0.5 text-xs text-muted">${o.subtitle}</p>` : '') +
      `</div>` +
      (o.action ? `<div class="shrink-0">${o.action}</div>` : '') +
      `</header><div class="mt-5">${o.body || ''}</div></section>`
    );
  }

  // periodSelector(value, size) — botões carregam data-period; a página escuta.
  function periodSelector(value, size) {
    const dim = size === 'sm' ? 'h-8 px-2.5 text-xs' : 'h-9 px-3 text-sm';
    return (
      `<div class="inline-flex rounded-lg border border-themed p-0.5" role="group" aria-label="${t('explore.period')}">` +
      Q.PERIODS.map(
        (p) =>
          `<button type="button" data-period="${p}" aria-pressed="${p === value}" class="${dim} rounded-md font-medium transition ${
            p === value ? 'bg-brand-500 text-white' : 'text-muted hover:text-heading'
          }">${t('explore.periods.' + p)}</button>`
      ).join('') +
      `</div>`
    );
  }

  // ---- Sparkline (SVG puro, porta de an/Sparkline.tsx) ----
  let sparkSeq = 0;
  function sparkline(points, opts) {
    opts = opts || {};
    const width = opts.width || 96;
    const height = opts.height || 28;
    if (!points || points.length < 2) return '';
    const min = Math.min.apply(null, points);
    const max = Math.max.apply(null, points);
    const span = max - min || 1;
    const stepX = width / (points.length - 1);
    const coords = points.map((v, i) => {
      const x = i * stepX;
      const y = height - ((v - min) / span) * (height - 4) - 2;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const stroke = opts.color || (points[points.length - 1] >= points[0] ? '#12b76a' : '#f04438');
    const line = `M${coords.join(' L')}`;
    const area = `${line} L${width},${height} L0,${height} Z`;
    const gid = `an-spark-${++sparkSeq}`;
    return (
      `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" class="overflow-visible" aria-hidden="true">` +
      `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">` +
      `<stop offset="0%" stop-color="${stroke}" stop-opacity="0.28"/>` +
      `<stop offset="100%" stop-color="${stroke}" stop-opacity="0"/></linearGradient></defs>` +
      `<path d="${area}" fill="url(#${gid})"/>` +
      `<path d="${line}" fill="none" stroke="${stroke}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>` +
      `</svg>`
    );
  }

  const METRIC_FILL = {
    brand: 'bg-brand-500',
    success: 'bg-success-500',
    warning: 'bg-warning-500',
    info: 'bg-blue-light-500',
  };

  // metricBar(o) — o: { label, value, share, hint, color }. Linha de ranking.
  function metricBar(o) {
    const color = METRIC_FILL[o.color || 'brand'] || METRIC_FILL.brand;
    return (
      `<li><div class="flex items-baseline justify-between gap-3 text-sm">` +
      `<span class="truncate text-body">${o.label}</span>` +
      `<span class="shrink-0 font-medium text-heading">${o.value}</span></div>` +
      `<div class="mt-2 h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">` +
      `<div class="h-full rounded-full ${color}" style="width:${Math.max(2, Math.min(100, o.share))}%"></div></div>` +
      (o.hint ? `<p class="mt-1 text-xs text-muted">${o.hint}</p>` : '') +
      `</li>`
    );
  }

  /**
   * cohortMatrix(rows, mode) — matriz de retenção desenhada com grid e divs,
   * nada de heatmap do Apex. mode: 'percent' | 'users'.
   */
  function cohortMatrix(rows, mode) {
    mode = mode || 'percent';
    const weeks = Math.max.apply(null, rows.map((r) => r.retention.length));
    const cols = `grid-template-columns:168px 76px repeat(${weeks}, minmax(0, 1fr))`;

    const head =
      `<div class="grid gap-1 text-xs text-muted" style="${cols}">` +
      `<span class="px-2 py-2 font-medium">${t('cohorts.table.cohort')}</span>` +
      `<span class="px-2 py-2 text-right font-medium">${t('cohorts.table.size')}</span>` +
      Array.from({ length: weeks }, (_, w) => `<span class="px-1 py-2 text-center font-medium">${t('cohorts.table.week', { n: w })}</span>`).join('') +
      `</div>`;

    const body = rows
      .map((row) => {
        const cells = Array.from({ length: weeks }, (_, w) => {
          const pct = row.retention[w];
          const observed = pct !== undefined;
          const dark = observed && Q.cellIntensity(pct) > 0.55;
          const bg = observed
            ? `background-color:rgba(70, 95, 255, ${(0.08 + Q.cellIntensity(pct) * 0.82).toFixed(3)})`
            : 'background-color:transparent';
          const title = observed
            ? t('cohorts.cellTitle', { users: fmtNumber(Q.cohortUsers(row, w)), pct: fmtPercent(pct) })
            : t('cohorts.pending');
          const cls = observed
            ? dark
              ? 'text-white'
              : 'text-heading'
            : 'border border-dashed border-themed text-gray-300 dark:text-gray-700';
          const label = observed
            ? mode === 'percent'
              ? fmtPercent(pct, 0)
              : fmtNumber(Q.cohortUsers(row, w))
            : '·';
          return `<span style="${bg}" title="${esc(title)}" class="flex h-11 items-center justify-center rounded-md text-xs font-medium ${cls}">${label}</span>`;
        }).join('');
        return (
          `<div class="grid items-stretch gap-1" style="${cols}">` +
          `<span class="flex items-center px-2 text-sm text-body">${fmtDate(row.cohort)}</span>` +
          `<span class="flex items-center justify-end px-2 text-sm font-medium text-heading">${fmtNumber(row.size)}</span>` +
          cells +
          `</div>`
        );
      })
      .join('');

    return `<div class="overflow-x-auto"><div class="min-w-[720px]">${head}<div class="space-y-1">${body}</div></div></div>`;
  }

  const CONDITION_OPERATORS = ['eq', 'neq', 'contains', 'gt', 'lt'];

  /**
   * conditionBuilder(conditions) — propriedade, operador e valor. As linhas
   * carregam data-cond-index e os controles data-cond-field; a página escuta.
   */
  function conditionBuilder(conditions) {
    const control = 'focus-ring h-10 rounded-lg border border-themed bg-transparent px-3 text-sm text-body';
    const empty = conditions.length
      ? ''
      : `<p class="rounded-lg border border-dashed border-themed px-4 py-6 text-center text-sm text-muted">${t('segments.builder.empty')}</p>`;

    const rows = conditions
      .map((c, index) => {
        const props = Data.SEGMENT_PROPERTIES.map(
          (p) => `<option value="${p}" ${p === c.property ? 'selected' : ''}>${t('segmentProperties.' + p)}</option>`
        ).join('');
        const ops = CONDITION_OPERATORS.map(
          (op) => `<option value="${op}" ${op === c.operator ? 'selected' : ''}>${t('operators.' + op)}</option>`
        ).join('');
        return (
          `<div class="flex flex-wrap items-center gap-2" data-cond-index="${index}">` +
          `<span class="w-14 shrink-0 text-xs font-medium uppercase tracking-wider text-muted">${
            index === 0 ? t('segments.builder.where') : t('segments.builder.and')
          }</span>` +
          `<select aria-label="${t('segments.builder.property')}" data-cond-field="property" class="${control} min-w-40 flex-1">${props}</select>` +
          `<select aria-label="${t('segments.builder.operator')}" data-cond-field="operator" class="${control} w-40">${ops}</select>` +
          `<input aria-label="${t('segments.builder.value')}" data-cond-field="value" value="${esc(c.value)}" placeholder="${t(
            'segments.builder.valuePlaceholder'
          )}" class="${control} min-w-32 flex-1"/>` +
          `<button type="button" data-cond-remove="${index}" aria-label="${t(
            'common.remove'
          )}" class="flex h-10 w-10 items-center justify-center rounded-lg border border-themed text-muted transition hover:text-error-500">${icon('trash', { size: 16 })}</button>` +
          `</div>`
        );
      })
      .join('');

    return (
      `<div class="space-y-3" data-condition-builder>${empty}${rows}` +
      `<button type="button" data-cond-add class="inline-flex items-center gap-2 rounded-lg border border-dashed border-themed px-3 py-2 text-sm font-medium text-brand-600 transition hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-brand-500/10">${icon(
        'plus',
        { size: 16 }
      )}${t('segments.builder.add')}</button></div>`
    );
  }

  // segmentCard(segment, applied) — botões carregam data-segment-action.
  function segmentCard(segment, applied) {
    const conditions = segment.conditions
      .map(
        (c) =>
          `<li class="flex flex-wrap items-center gap-1.5 text-xs">` +
          `<span class="rounded bg-gray-100 px-1.5 py-0.5 font-medium text-body dark:bg-gray-800">${t('segmentProperties.' + c.property, {
            defaultValue: c.property,
          })}</span>` +
          `<span class="text-muted">${t('operators.' + c.operator)}</span>` +
          `<span class="rounded bg-brand-50 px-1.5 py-0.5 font-medium text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">${esc(
            c.value || '—'
          )}</span></li>`
      )
      .join('');

    const btn = (action, ic, title, cls) =>
      `<button type="button" data-segment-action="${action}" data-segment="${segment.id}" title="${title}" class="flex h-9 w-9 items-center justify-center rounded-lg border border-themed transition ${cls}">${icon(
        ic,
        { size: 16 }
      )}</button>`;

    return (
      `<article class="surface-card flex flex-col rounded-2xl border p-5 shadow-theme-sm">` +
      `<header class="flex items-start justify-between gap-3"><div class="min-w-0">` +
      `<h3 class="truncate text-base font-semibold text-heading">${esc(segment.name)}</h3>` +
      `<p class="mt-1 text-xs text-muted">${t('segments.createdAt', { date: fmtDate(segment.createdAt) })}</p></div>` +
      (applied ? badge(t('segments.applied'), 'brand', { icon: 'check' }) : '') +
      `</header>` +
      `<p class="mt-3 line-clamp-2 text-sm text-muted">${esc(segment.description)}</p>` +
      `<ul class="mt-4 space-y-1.5">${conditions}</ul>` +
      `<div class="mt-5 flex items-end justify-between border-t border-themed pt-4"><div>` +
      `<p class="text-xs text-muted">${t('segments.estimated')}</p>` +
      `<p class="text-xl font-bold text-heading">${fmtNumber(segment.estimatedUsers)}</p>` +
      `<p class="text-xs text-muted">${t('segments.shareOfBase', { share: fmtPercent(Q.segmentShare(segment)) })}</p></div>` +
      `<div class="flex items-center gap-1">` +
      btn('apply', 'filter', applied ? t('segments.clear') : t('segments.apply'), applied ? 'text-brand-500' : 'text-muted hover:text-heading') +
      btn('duplicate', 'copy', t('common.duplicate'), 'text-muted hover:text-heading') +
      btn('edit', 'edit', t('common.edit'), 'text-muted hover:text-heading') +
      btn('remove', 'trash', t('common.remove'), 'text-muted hover:text-error-500') +
      `</div></div></article>`
    );
  }

  const CHANNEL_ICON = { email: 'mail', slack: 'slack', webhook: 'link' };

  // alertCard(rule) — botões carregam data-alert-action.
  function alertCard(rule) {
    const metric = Data.METRICS.find((m) => m.key === rule.metric);
    const unit = metric ? metric.unit : 'number';
    const last = rule.triggers[0];

    return (
      `<article class="surface-card rounded-2xl border p-5 shadow-theme-sm">` +
      `<header class="flex items-start justify-between gap-3"><div class="min-w-0">` +
      `<h3 class="truncate text-base font-semibold text-heading">${esc(rule.name)}</h3>` +
      `<p class="mt-1 text-sm text-muted">${t('alerts.ruleSummary', {
        metric: t('metrics.' + rule.metric),
        operator: t('alertOperators.' + rule.operator),
        value: fmtMetric(rule.threshold, unit),
      })}</p></div>` +
      switchToggle(rule.active, `data-alert-action="toggle" data-alert="${rule.id}"`) +
      `</header>` +
      `<div class="mt-4 flex flex-wrap items-center gap-2">` +
      badge(t('alertChannels.' + rule.channel), 'gray', { icon: CHANNEL_ICON[rule.channel] }) +
      badge(rule.active ? t('alerts.active') : t('alerts.paused'), rule.active ? 'success' : 'gray', { dot: true }) +
      badge(t('alerts.triggerCount', { value: rule.triggers.length }), rule.triggers.length > 0 ? 'warning' : 'gray') +
      `</div>` +
      `<p class="mt-4 rounded-lg bg-gray-50 px-3 py-2 text-xs text-muted dark:bg-gray-800/60">${
        last
          ? t('alerts.lastTrigger', { date: fmtDate(last.at), value: fmtMetric(last.value, unit) })
          : t('alerts.neverTriggered')
      }</p>` +
      `<div class="mt-4 flex items-center justify-end gap-1 border-t border-themed pt-4">` +
      `<button type="button" data-alert-action="edit" data-alert="${rule.id}" class="inline-flex items-center gap-1.5 rounded-lg border border-themed px-3 py-1.5 text-xs font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800">${icon(
        'edit',
        { size: 14 }
      )}${t('common.edit')}</button>` +
      `<button type="button" data-alert-action="remove" data-alert="${rule.id}" class="inline-flex items-center gap-1.5 rounded-lg border border-themed px-3 py-1.5 text-xs font-medium text-error-600 transition hover:bg-error-50 dark:hover:bg-error-500/10">${icon(
        'trash',
        { size: 14 }
      )}${t('common.remove')}</button>` +
      `</div></article>`
    );
  }

  // ---- Site público ----
  function pricingCard(plan, annual) {
    const price = annual ? Math.round(plan.monthly * 0.8) : plan.monthly;
    const features = plan.featureKeys
      .map(
        (key) =>
          `<li class="flex items-start gap-2 text-sm text-body">${icon('check', {
            size: 16,
            className: 'mt-0.5 shrink-0 text-success-500',
          })}${t('pricing.features.' + key, {
            events: fmtCompact(plan.events),
            seats: plan.seats === -1 ? t('pricing.unlimited') : plan.seats,
            months: plan.retentionMonths,
          })}</li>`
      )
      .join('');
    return (
      `<article class="surface-card relative flex h-full flex-col rounded-2xl border p-6 shadow-theme-sm ${
        plan.featured ? 'ring-2 ring-brand-500' : ''
      }">` +
      (plan.featured
        ? `<span class="absolute -top-3 left-6 rounded-full bg-brand-500 px-3 py-1 text-xs font-semibold text-white">${t('pricing.mostPopular')}</span>`
        : '') +
      `<h3 class="text-lg font-semibold text-heading">${t('plans.' + plan.key + '.name')}</h3>` +
      `<p class="mt-1 text-sm text-muted">${t('plans.' + plan.key + '.desc')}</p>` +
      `<p class="mt-5 flex items-baseline gap-1"><span class="text-3xl font-bold text-heading">${fmt(price)}</span>` +
      `<span class="text-sm text-muted">${t('pricing.perMonth')}</span></p>` +
      `<p class="mt-1 text-xs text-muted">${t('pricing.includedEvents', { events: fmtCompact(plan.events) })}</p>` +
      `<ul class="mt-6 flex-1 space-y-2.5">${features}</ul>` +
      `<a href="registro.html" class="mt-6 flex h-11 items-center justify-center rounded-xl text-sm font-medium transition ${
        plan.featured
          ? 'bg-brand-500 text-white hover:bg-brand-600'
          : 'border border-themed text-body hover:bg-gray-50 dark:hover:bg-gray-800'
      }">${t('pricing.cta')}</a>` +
      `</article>`
    );
  }

  function featureCard(feature, compact) {
    const bullets = compact
      ? ''
      : `<ul class="mt-4 space-y-2">${Array.from(
          { length: feature.bullets },
          (_, i) =>
            `<li class="flex items-start gap-2 text-sm text-body">${icon('check-circle', {
              size: 16,
              className: 'mt-0.5 text-success-500',
            })}${t('features.' + feature.key + '.bullets.' + i)}</li>`
        ).join('')}</ul>`;
    return (
      `<article class="surface-card h-full rounded-2xl border p-6 shadow-theme-sm">` +
      `<span class="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">${icon(feature.icon, { size: 22 })}</span>` +
      `<h3 class="mt-4 text-lg font-semibold text-heading">${t('features.' + feature.key + '.title')}</h3>` +
      `<p class="mt-2 text-sm text-muted">${t('features.' + feature.key + '.desc')}</p>` +
      bullets +
      `</article>`
    );
  }

  function teamCard(member) {
    return (
      `<article class="surface-card rounded-2xl border p-6 text-center shadow-theme-sm">` +
      `<div class="flex justify-center">${avatar(member.name, 'xl', member.avatar)}</div>` +
      `<h3 class="mt-4 text-base font-semibold text-heading">${esc(member.name)}</h3>` +
      `<p class="mt-0.5 text-sm text-brand-600 dark:text-brand-400">${t(member.roleKey)}</p>` +
      `<p class="mt-3 text-sm text-muted">${t(member.bioKey)}</p></article>`
    );
  }

  // faqAccordion(items, openId) — a página guarda o estado aberto.
  function faqAccordion(items, openId) {
    const rows = items
      .map((item) => {
        const expanded = openId === item.id;
        return (
          `<div>` +
          `<button type="button" data-faq="${item.id}" aria-expanded="${expanded}" class="flex w-full items-center justify-between gap-4 px-5 py-4 text-left">` +
          `<span class="text-sm font-medium text-heading">${t(item.questionKey)}</span>` +
          icon('chevron-down', { size: 18, className: `shrink-0 text-muted transition ${expanded ? 'rotate-180' : ''}` }) +
          `</button>` +
          (expanded ? `<p class="px-5 pb-5 text-sm text-muted">${t(item.answerKey)}</p>` : '') +
          `</div>`
        );
      })
      .join('');
    return `<div class="divide-y divide-[color:var(--tx-border)] overflow-hidden rounded-2xl border border-themed surface-card">${rows}</div>`;
  }

  // filterBar(o) — o: { search, placeholder, controls, action }
  function filterBar(o) {
    o = o || {};
    return (
      `<div class="surface-card mb-5 flex flex-col gap-3 rounded-xl border p-4 lg:flex-row lg:items-center">` +
      (o.placeholder !== undefined
        ? `<div class="relative w-full lg:max-w-xs"><span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">${icon('search', {
            size: 16,
          })}</span><input data-filter-search value="${esc(o.search || '')}" placeholder="${esc(
            o.placeholder
          )}" class="focus-ring w-full rounded-lg border border-themed bg-transparent py-2 pr-3 pl-9 text-sm text-body"/></div>`
        : '') +
      (o.controls ? `<div class="flex flex-wrap items-center gap-3">${o.controls}</div>` : '') +
      (o.action ? `<div class="lg:ml-auto">${o.action}</div>` : '') +
      `</div>`
    );
  }

  // ============================================================
  // Genéricos: page header / breadcrumb / tabs / modal / drawer / tabela
  // ============================================================
  function breadcrumb(items) {
    const lis = items
      .map((item, i) => {
        const last = i === items.length - 1;
        const ic = item.icon ? icon(item.icon, { size: 15 }) : '';
        const content =
          item.href && !last
            ? `<a href="${item.href}" class="inline-flex items-center gap-1.5 text-muted transition hover:text-brand-600 dark:hover:text-brand-400">${ic}${item.label}</a>`
            : `<span ${last ? 'aria-current="page"' : ''} class="inline-flex items-center gap-1.5 ${
                last ? 'font-medium text-heading' : 'text-muted'
              }">${ic}${item.label}</span>`;
        const sep = !last ? icon('chevron-right', { size: 14, className: 'text-gray-400' }) : '';
        return `<li class="flex items-center gap-1.5">${content}${sep}</li>`;
      })
      .join('');
    return `<nav aria-label="Breadcrumb"><ol class="flex flex-wrap items-center gap-1.5 text-sm">${lis}</ol></nav>`;
  }

  function pageHeader(o) {
    return (
      `<div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div>` +
      (o.crumbs && o.crumbs.length ? `<div class="mb-2">${breadcrumb(o.crumbs)}</div>` : '') +
      `<h1 class="text-2xl font-bold text-heading">${o.title}</h1>` +
      (o.subtitle ? `<p class="mt-1 text-sm text-muted">${o.subtitle}</p>` : '') +
      `</div>` +
      (o.action ? `<div class="shrink-0">${o.action}</div>` : '') +
      `</div>`
    );
  }

  // switchToggle(checked, attrs, size)
  function switchToggle(checked, attrs, size) {
    const sm = size === 'sm';
    return (
      `<button type="button" role="switch" aria-checked="${!!checked}" ${attrs || ''} class="relative inline-flex shrink-0 items-center rounded-full transition ${
        sm ? 'h-5 w-9' : 'h-6 w-11'
      } ${checked ? 'bg-brand-500' : 'bg-gray-200 dark:bg-gray-700'}"><span class="inline-block transform rounded-full bg-white shadow-theme-xs transition ${
        sm ? 'h-4 w-4' : 'h-5 w-5'
      } ${checked ? (sm ? 'translate-x-4' : 'translate-x-5') : 'translate-x-1'}"></span></button>`
    );
  }

  function emptyState(o) {
    o = o || {};
    return (
      `<div class="flex flex-col items-center justify-center py-16 text-center">` +
      `<span class="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">${icon(
        o.icon || 'package',
        { size: 28 }
      )}</span>` +
      `<h3 class="mt-5 text-lg font-semibold text-heading">${o.title || ''}</h3>` +
      (o.description ? `<p class="mt-2 max-w-sm text-sm text-muted">${o.description}</p>` : '') +
      (o.action ? `<div class="mt-6">${o.action}</div>` : '') +
      `</div>`
    );
  }

  // tabs(items, active) — items: [{ label, icon, content }]. A página escuta onTabChange.
  function tabs(items, active) {
    active = active || 0;
    const heads = items
      .map(
        (it, i) =>
          `<button type="button" role="tab" aria-selected="${i === active}" data-tab="${i}" class="-mb-px inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium transition ${
            i === active
              ? 'border-brand-500 text-brand-600 dark:text-brand-400'
              : 'border-transparent text-muted hover:border-gray-300 hover:text-body dark:hover:border-gray-700'
          }">${it.icon ? icon(it.icon, { size: 16 }) : ''}${it.label}</button>`
      )
      .join('');
    return (
      `<div data-tabs><div class="flex gap-1 overflow-x-auto border-b border-themed no-scrollbar" role="tablist">${heads}</div>` +
      `<div data-tab-panel class="pt-5 text-sm text-body" role="tabpanel">${items[active] ? items[active].content : ''}</div></div>`
    );
  }

  // modal(id, opts) — opts: { title, subtitle, body, footer, size }. Hidden by default.
  const MODAL_SIZE = { sm: 'max-w-sm', md: 'max-w-md', lg: 'max-w-2xl', xl: 'max-w-4xl' };
  function modal(id, opts) {
    opts = opts || {};
    return (
      `<div id="${id}" class="fixed inset-0 z-[80] hidden" data-modal>` +
      `<div class="absolute inset-0 bg-gray-900/60 backdrop-blur-sm" data-modal-close></div>` +
      `<div class="relative flex min-h-full items-center justify-center p-4"><div class="surface-card w-full ${
        MODAL_SIZE[opts.size] || MODAL_SIZE.md
      } overflow-hidden rounded-2xl border shadow-theme-xl">` +
      `<header class="flex items-center justify-between border-b border-themed px-5 py-4"><div><h3 class="text-base font-semibold text-heading" data-modal-title>${
        opts.title || ''
      }</h3><p class="mt-0.5 text-xs text-muted" data-modal-subtitle>${opts.subtitle || ''}</p></div>` +
      `<button type="button" data-modal-close aria-label="${t('common.close')}" class="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">${icon('x', { size: 20 })}</button></header>` +
      `<div class="max-h-[75vh] overflow-y-auto px-5 py-5" data-modal-body>${opts.body || ''}</div>` +
      (opts.footer
        ? `<footer class="flex items-center justify-end gap-2 border-t border-themed px-5 py-3" data-modal-footer>${opts.footer}</footer>`
        : '') +
      `</div></div></div>`
    );
  }
  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('hidden');
  }
  function closeModal(id) {
    const el = typeof id === 'string' ? document.getElementById(id) : id;
    if (el) el.classList.add('hidden');
  }

  // drawer(id, opts) — right-side panel. opts: { title, subtitle, body, footer, width }
  function drawer(id, opts) {
    opts = opts || {};
    return (
      `<div id="${id}" class="fixed inset-0 z-[70] hidden" data-drawer>` +
      `<div class="absolute inset-0 bg-gray-900/50" data-drawer-close></div>` +
      `<aside class="surface-card absolute right-0 top-0 flex h-full w-full ${
        opts.width || 'max-w-md'
      } flex-col border-l shadow-theme-xl" role="dialog">` +
      `<div class="flex items-start justify-between border-b border-themed px-5 py-4"><div>` +
      `<h2 class="text-lg font-semibold text-heading" data-drawer-title>${opts.title || ''}</h2>` +
      `<p class="mt-0.5 text-xs text-muted" data-drawer-subtitle>${opts.subtitle || ''}</p></div>` +
      `<button type="button" data-drawer-close aria-label="${t('common.close')}" class="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:text-heading">${icon('x', { size: 20 })}</button></div>` +
      `<div class="flex-1 overflow-y-auto px-5 py-4" data-drawer-body>${opts.body || ''}</div>` +
      `<div class="border-t border-themed px-5 py-4" data-drawer-footer>${opts.footer || ''}</div>` +
      `</aside></div>`
    );
  }
  function openDrawer(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('hidden');
  }
  function closeDrawer(id) {
    const el = typeof id === 'string' ? document.getElementById(id) : id;
    if (el) el.classList.add('hidden');
  }

  // dataTable(opts) — opts: { id, columns:[{key,header,sortable,render}], rows, pageSize, searchable, searchKeys }
  const TABLES = {};
  function dataTable(opts) {
    const id = opts.id;
    TABLES[id] = { ...opts, page: 1, sortKey: null, sortDir: 'asc', search: '' };
    return `<div id="${id}" data-table></div>`;
  }
  function setTableRows(id, rows) {
    if (TABLES[id]) {
      TABLES[id].rows = rows;
      TABLES[id].page = 1;
      renderTable(id);
    }
  }
  function tablePagination(page, pages) {
    if (pages <= 1) return '';
    return (
      `<div class="flex items-center justify-between border-t border-themed px-5 py-3"><span class="text-xs text-muted">${page} / ${pages}</span><div class="flex gap-2"><button type="button" data-table-prev ${
        page <= 1 ? 'disabled' : ''
      } class="flex h-9 items-center gap-1 rounded-lg border border-themed px-3 text-sm text-body disabled:opacity-40">${icon('chevron-left', { size: 14 })}${t('common.previous')}</button><button type="button" data-table-next ${
        page >= pages ? 'disabled' : ''
      } class="flex h-9 items-center gap-1 rounded-lg border border-themed px-3 text-sm text-body disabled:opacity-40">${t('common.next')}${icon('chevron-right', { size: 14 })}</button></div></div>`
    );
  }
  function searchRows(list, query, keys) {
    const q = (query || '').trim().toLowerCase();
    if (!q) return list;
    return list.filter((row) =>
      keys.some((k) => {
        const v = k.split('.').reduce((o, kk) => (o == null ? o : o[kk]), row);
        return v != null && String(v).toLowerCase().includes(q);
      })
    );
  }
  function sortRows(list, key, dir) {
    if (!key) return list;
    const out = [...list];
    out.sort((a, b) => {
      const av = a[key],
        bv = b[key];
      if (av == null) return 1;
      if (bv == null) return -1;
      if (typeof av === 'number' && typeof bv === 'number') return dir === 'desc' ? bv - av : av - bv;
      const cmp = String(av).localeCompare(String(bv));
      return dir === 'desc' ? -cmp : cmp;
    });
    return out;
  }
  function renderTable(id) {
    const cfg = TABLES[id];
    const wrap = document.getElementById(id);
    if (!cfg || !wrap) return;
    const pageSize = cfg.pageSize || 10;
    const searchable = cfg.searchable !== false;
    const searchKeys = cfg.searchKeys || cfg.columns.filter((c) => c.key).map((c) => c.key);

    let rows = cfg.rows;
    if (searchable) rows = searchRows(rows, cfg.search, searchKeys);
    rows = sortRows(rows, cfg.sortKey, cfg.sortDir);
    const total = rows.length;
    const pages = Math.max(1, Math.ceil(total / pageSize));
    if (cfg.page > pages) cfg.page = pages;
    const start = (cfg.page - 1) * pageSize;
    const view = rows.slice(start, start + pageSize);

    const head = cfg.columns
      .map((c) => {
        const sortable = c.sortable !== false && c.key;
        const arrow =
          sortable && cfg.sortKey === c.key ? icon(cfg.sortDir === 'asc' ? 'arrow-up' : 'arrow-down', { size: 12 }) : '';
        return `<th class="px-5 py-3.5 text-left font-medium text-muted ${sortable ? 'cursor-pointer select-none' : ''}" ${
          sortable ? `data-sort="${c.key}"` : ''
        }><span class="inline-flex items-center gap-1.5">${c.header}${arrow}</span></th>`;
      })
      .join('');

    const body = view.length
      ? view
          .map(
            (row, i) =>
              `<tr class="border-b border-themed last:border-0 hover:bg-gray-50 dark:hover:bg-white/5">` +
              cfg.columns.map((c) => `<td class="px-5 py-3.5 text-sm text-body">${c.render ? c.render(row, i) : row[c.key]}</td>`).join('') +
              `</tr>`
          )
          .join('')
      : `<tr><td colspan="${cfg.columns.length}" class="px-5 py-12 text-center text-sm text-muted">${t('common.noResults')}</td></tr>`;

    wrap.innerHTML =
      (searchable
        ? `<div class="mb-4"><div class="relative max-w-xs"><span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">${icon('search', { size: 16 })}</span><input type="search" data-table-search value="${esc(
            cfg.search
          )}" placeholder="${t('common.search')}" class="h-10 w-full rounded-lg border border-themed bg-transparent pl-9 pr-3 text-sm text-body outline-none focus:border-brand-300 focus-ring"/></div></div>`
        : '') +
      `<div class="surface-card overflow-hidden rounded-2xl border"><div class="overflow-x-auto"><table class="w-full text-sm"><thead><tr class="border-b border-themed bg-gray-50/50 dark:bg-gray-900/30">${head}</tr></thead><tbody>${body}</tbody></table></div>${tablePagination(
        cfg.page,
        pages
      )}</div>`;
  }

  // ============================================================
  // ApexCharts — registro por id, com destroy antes de re-render
  // ============================================================
  const CHARTS = {};

  /** Mesmos padrões do wrapper React ui/ApexChart.tsx. */
  function chartBase() {
    const dark = UIState.get().darkMode;
    const fg = dark ? '#98a2b3' : '#667085';
    return {
      chart: { fontFamily: 'Outfit, sans-serif', foreColor: fg, toolbar: { show: false }, zoom: { enabled: false } },
      colors: ['#465fff', '#12b76a', '#f79009', '#f04438', '#0ba5ec'],
      grid: { borderColor: dark ? '#1f2937' : '#e4e7ec', strokeDashArray: 4 },
      tooltip: { theme: dark ? 'dark' : 'light' },
      legend: { labels: { colors: fg } },
      dataLabels: { enabled: false },
      stroke: { curve: 'smooth', width: 2 },
    };
  }

  const NESTED_CHART_KEYS = ['chart', 'grid', 'tooltip', 'legend', 'dataLabels', 'stroke'];

  /** chart(elId, options) — cria (ou recria) o gráfico dentro de #elId. */
  function chart(elId, options) {
    if (typeof ApexCharts === 'undefined') return null;
    const el = document.getElementById(elId);
    if (!el) return null;
    if (CHARTS[elId]) {
      CHARTS[elId].destroy();
      delete CHARTS[elId];
    }
    const base = chartBase();
    const merged = Object.assign({}, base, options);
    NESTED_CHART_KEYS.forEach((k) => {
      if (options[k]) merged[k] = Object.assign({}, base[k], options[k]);
    });
    const c = new ApexCharts(el, merged);
    c.render();
    CHARTS[elId] = c;
    return c;
  }

  function destroyCharts() {
    Object.keys(CHARTS).forEach((k) => {
      CHARTS[k].destroy();
      delete CHARTS[k];
    });
  }

  /** funnelOptions(steps, height) — funil como barras horizontais. */
  function funnelOptions(steps, height) {
    return {
      chart: { type: 'bar', height: height || 300 },
      series: [{ name: t('funnel.usersSeries'), data: steps.map((s) => s.users) }],
      plotOptions: { bar: { horizontal: true, borderRadius: 6, barHeight: '62%', distributed: true } },
      legend: { show: false },
      colors: ['#465fff', '#5b73ff', '#7592ff', '#9cb9ff', '#c2d6ff', '#dde9ff'],
      dataLabels: {
        enabled: true,
        formatter: (value) => fmtNumber(value),
        style: { fontSize: '12px', fontWeight: 600, colors: ['#101828'] },
        offsetX: 28,
      },
      xaxis: {
        categories: steps.map((s) => s.label),
        labels: { formatter: (value) => fmtNumber(Number(value)) },
      },
      tooltip: { y: { formatter: (value) => fmtNumber(value) } },
    };
  }

  // ============================================================
  // Chrome: public navbar / footer
  // ============================================================
  const PUBLIC_LINKS = [
    { href: 'recursos.html', key: 'nav.features' },
    { href: 'precos.html', key: 'nav.pricing' },
    { href: 'sobre.html', key: 'nav.about' },
    { href: 'contato.html', key: 'nav.contact' },
  ];

  function brandLogo(size, rounded) {
    return `<span class="flex h-9 w-9 items-center justify-center ${
      rounded || 'rounded-xl'
    } bg-brand-500 text-white shadow-theme-md">${icon('activity', { size: size || 18 })}</span>`;
  }

  function renderPublicNavbar() {
    const dark = UIState.get().darkMode;
    const isAuth = Auth.isAuthenticated();
    const here = window.location.pathname.split('/').pop() || 'index.html';
    const links = PUBLIC_LINKS.map(
      (l) =>
        `<a href="${l.href}" class="rounded-lg px-3 py-2 text-sm font-medium transition ${
          l.href === here ? 'text-brand-600 dark:text-brand-400' : 'text-body hover:text-heading'
        }">${t(l.key)}</a>`
    ).join('');
    const mobileLinks = PUBLIC_LINKS.map(
      (l) =>
        `<a href="${l.href}" class="rounded-lg px-3 py-2.5 text-sm font-medium text-body hover:bg-gray-50 dark:hover:bg-gray-800">${t(l.key)}</a>`
    ).join('');

    const account = isAuth
      ? `<a href="app.html" class="hidden h-10 items-center rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600 sm:flex">${t('nav.dashboard')}</a>`
      : `<a href="login.html" class="hidden h-10 items-center rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800 sm:flex">${t(
          'nav.login'
        )}</a><a href="registro.html" class="hidden h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600 sm:flex">${icon(
          'rocket',
          { size: 16 }
        )}${t('nav.trial')}</a>`;

    const mobileAccount = isAuth
      ? `<a href="app.html" class="flex h-11 items-center justify-center rounded-lg bg-brand-500 text-sm font-medium text-white">${t('nav.dashboard')}</a>`
      : `<a href="login.html" class="flex h-11 items-center justify-center rounded-lg border border-themed text-sm font-medium text-body">${t(
          'nav.login'
        )}</a><a href="registro.html" class="flex h-11 items-center justify-center rounded-lg bg-brand-500 text-sm font-medium text-white">${t('nav.trial')}</a>`;

    return (
      `<div class="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">` +
      `<a href="index.html" class="flex items-center gap-2.5">${brandLogo()}<span class="text-lg font-bold text-heading">${t('brand')}</span></a>` +
      `<nav class="ml-6 hidden items-center gap-1 lg:flex">${links}</nav>` +
      `<div class="ml-auto flex items-center gap-1 sm:gap-2">` +
      `<button type="button" data-action="toggle-dark" aria-label="${t('common.theme')}" class="flex h-10 w-10 items-center justify-center rounded-full border border-themed text-body transition hover:bg-gray-50 dark:hover:bg-gray-800">${icon(
        dark ? 'sun' : 'moon',
        { size: 18 }
      )}</button>` +
      langDropdown('tx-lang') +
      account +
      `<button type="button" data-action="toggle-mobile-menu" class="flex h-10 w-10 items-center justify-center rounded-lg text-body lg:hidden" aria-label="Menu">${icon('menu', { size: 22 })}</button>` +
      `</div></div>` +
      `<div id="tx-mobile-menu" class="surface-card border-t border-themed lg:hidden hidden"><nav class="flex flex-col gap-1 px-4 py-4 sm:px-6">${mobileLinks}<div class="mt-2 flex flex-col gap-2 border-t border-themed pt-3">${mobileAccount}</div></nav></div>`
    );
  }

  function renderPublicFooter() {
    const year = new Date().getFullYear();
    const links = [
      ['nav.features', 'recursos.html'],
      ['nav.pricing', 'precos.html'],
      ['nav.trial', 'registro.html'],
      ['nav.about', 'sobre.html'],
      ['nav.contact', 'contato.html'],
    ]
      .map(([key, href]) => `<a href="${href}" class="text-muted transition hover:text-brand-600">${t(key)}</a>`)
      .join('');
    const social = ['github', 'slack', 'globe']
      .map(
        (ic) =>
          `<a href="#" aria-label="${ic}" class="flex h-9 w-9 items-center justify-center rounded-full border border-themed text-muted transition hover:text-brand-500">${icon(ic, { size: 16 })}</a>`
      )
      .join('');
    return (
      `<div class="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">` +
      `<div class="flex flex-col items-start justify-between gap-8 lg:flex-row">` +
      `<div class="max-w-sm"><a href="index.html" class="flex items-center gap-2.5">${brandLogo()}<span class="text-lg font-bold text-heading">${t(
        'brand'
      )}</span></a><p class="mt-4 text-sm text-muted">${t('landing.footer.tagline')}</p></div>` +
      `<div class="flex flex-wrap gap-x-10 gap-y-2 text-sm">${links}</div>` +
      `</div>` +
      `<div class="mt-10 flex flex-col items-center justify-between gap-4 border-t border-themed pt-6 sm:flex-row"><p class="text-xs text-muted">© ${year} ${t(
        'brand'
      )}. ${t('landing.footer.rights')}</p><div class="flex items-center gap-3">${social}</div></div>` +
      `</div>`
    );
  }

  // ============================================================
  // Chrome: app sidebar / topbar / footer
  // ============================================================
  const APP_SECTIONS = [
    {
      titleKey: 'appNav.explore',
      items: [
        { href: 'app.html', labelKey: 'appNav.overview', icon: 'dashboard' },
        { href: 'app-funil.html', labelKey: 'appNav.funnel', icon: 'filter' },
        { href: 'app-coortes.html', labelKey: 'appNav.cohorts', icon: 'grid' },
        { href: 'app-eventos.html', labelKey: 'appNav.events', icon: 'activity' },
      ],
    },
    {
      titleKey: 'appNav.data',
      items: [
        { href: 'app-segmentos.html', labelKey: 'appNav.segments', icon: 'users' },
        { href: 'app-relatorios.html', labelKey: 'appNav.reports', icon: 'file-text' },
        { href: 'app-alertas.html', labelKey: 'appNav.alerts', icon: 'bell' },
      ],
    },
    {
      titleKey: 'appNav.settingsSection',
      items: [{ href: 'app-configuracoes.html', labelKey: 'appNav.settings', icon: 'settings' }],
    },
  ];

  function renderSidebar() {
    const collapsed = UIState.get().sidebarCollapsed;
    const here = window.location.pathname.split('/').pop() || 'app.html';
    const navCls = (active) =>
      `group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${collapsed ? 'justify-center' : ''} ${
        active ? 'is-sidebar-active' : 'is-sidebar-inactive'
      }`;

    const sections = APP_SECTIONS.map(
      (section) =>
        `<nav>${
          collapsed ? '' : `<h3 class="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider">${t(section.titleKey)}</h3>`
        }<ul class="flex flex-col gap-1">${section.items
          .map((item) => {
            const active = item.href === here;
            return `<li><a href="${item.href}" class="${navCls(active)}" ${
              collapsed ? `title="${t(item.labelKey)}"` : ''
            }>${icon(item.icon, { size: 20 })}${collapsed ? '' : `<span class="flex-1">${t(item.labelKey)}</span>`}</a></li>`;
          })
          .join('')}</ul></nav>`
    ).join('');

    return (
      `<div class="flex items-center pt-7 pb-6 ${collapsed ? 'justify-center' : 'justify-between'}">` +
      `<a href="app.html" class="flex items-center gap-2.5"><span class="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500 text-white shadow-theme-sm">${icon(
        'activity',
        { size: 18 }
      )}</span>${collapsed ? '' : `<span data-brand-text class="text-lg font-semibold">${t('brand')}</span>`}</a>` +
      (collapsed
        ? ''
        : `<button type="button" data-action="toggle-sidebar" class="is-sidebar-inactive hidden h-8 w-8 items-center justify-center rounded-lg border border-themed lg:flex" title="${t(
            'appNav.collapse'
          )}">${icon('chevron-right', { size: 14, className: 'rotate-180' })}</button>`) +
      `</div>` +
      `<div class="flex flex-col gap-5 overflow-y-auto no-scrollbar pb-4">${sections}</div>` +
      `<div class="mt-auto space-y-3 border-t border-themed py-4">` +
      (collapsed
        ? ''
        : `<div class="rounded-xl bg-brand-50 p-4 dark:bg-brand-500/10"><p class="text-xs font-medium text-muted">${t(
            'appNav.proTitle'
          )}</p><p class="mt-0.5 text-sm font-semibold text-heading">${t(
            'appNav.proDesc'
          )}</p><a href="app-funil.html" class="mt-3 flex h-9 w-full items-center justify-center rounded-lg bg-brand-500 text-xs font-medium text-white transition hover:bg-brand-600">${t(
            'appNav.openFunnel'
          )}</a></div>`) +
      `<button type="button" data-action="logout" class="${navCls(false)} w-full" ${
        collapsed ? `title="${t('appNav.logout')}"` : ''
      }>${icon('logout', { size: 20 })}${collapsed ? '' : `<span>${t('appNav.logout')}</span>`}</button>` +
      `</div>`
    );
  }

  const NOTIFICATIONS = [
    { id: 1, key: 'alertFired', name: 'Queda de usuários ativos', timeKey: 'notifications.minutesAgo', amount: 6, read: false },
    { id: 2, key: 'reportReady', name: 'Resumo semanal do produto', timeKey: 'notifications.minutesAgo', amount: 42, read: false },
    { id: 3, key: 'segmentGrew', name: 'Contas ativadas', timeKey: 'notifications.hoursAgo', amount: 3, read: true },
  ];

  function renderTopbar() {
    const dark = UIState.get().darkMode;
    const user = Auth.getUser();
    const notifs = NOTIFICATIONS.map(
      (n) =>
        `<li class="flex gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-800"><span class="mt-1 flex h-2 w-2 shrink-0 rounded-full ${
          n.read ? 'bg-gray-300' : 'bg-brand-500'
        }"></span><div class="flex-1"><p class="text-sm font-medium text-heading">${t('notifications.' + n.key, {
          name: n.name,
        })}</p><p class="text-xs text-muted">${t(n.timeKey, { count: n.amount })}</p></div></li>`
    ).join('');

    return (
      `<div class="flex flex-grow items-center justify-between gap-4 px-4 py-3 md:px-6 2xl:px-10">` +
      `<div class="flex items-center gap-3">` +
      `<button type="button" data-action="toggle-sidebar-responsive" class="flex h-10 w-10 items-center justify-center rounded-lg border border-themed text-muted hover:bg-gray-50 dark:hover:bg-gray-800" aria-label="Toggle sidebar">${icon(
        'menu',
        { size: 20 }
      )}</button>` +
      `<a href="app-funil.html" class="hidden h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600 sm:flex">${icon(
        'filter',
        { size: 18 }
      )}${t('appNav.funnel')}</a>` +
      `</div>` +
      `<div class="flex items-center gap-2">` +
      `<a href="index.html" class="hidden h-10 items-center gap-2 rounded-lg border border-themed px-3 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800 sm:flex">${icon(
        'globe',
        { size: 16 }
      )}${t('brand')}</a>` +
      langDropdown('tx-app-lang') +
      `<button type="button" data-action="toggle-dark" class="flex h-10 w-10 items-center justify-center rounded-full border border-themed text-muted hover:bg-gray-50 dark:hover:bg-gray-800" aria-label="${t(
        'common.theme'
      )}">${icon(dark ? 'sun' : 'moon', { size: 18 })}</button>` +
      `<div class="relative" id="tx-notif"><button type="button" data-action="toggle-menu" data-menu="#tx-notif-menu" class="relative flex h-10 w-10 items-center justify-center rounded-full border border-themed text-muted hover:bg-gray-50 dark:hover:bg-gray-800" aria-label="${t(
        'appNav.notifications'
      )}">${icon('bell', {
        size: 18,
      })}<span class="absolute top-1.5 right-1.5 flex h-2 w-2"><span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-error-400 opacity-75"></span><span class="relative inline-flex h-2 w-2 rounded-full bg-error-500"></span></span></button>` +
      `<div id="tx-notif-menu" class="surface-card absolute right-0 mt-3 w-80 rounded-xl border shadow-theme-lg hidden z-50"><div class="flex items-center justify-between border-b border-themed px-4 py-3"><p class="text-sm font-semibold text-heading">${t(
        'appNav.notifications'
      )}</p></div><ul class="max-h-72 divide-y divide-[color:var(--tx-border)] overflow-y-auto">${notifs}</ul></div></div>` +
      `<div class="relative" id="tx-profile"><button type="button" data-action="toggle-menu" data-menu="#tx-profile-menu" class="ml-1 flex items-center gap-3"><span class="hidden text-right lg:block"><span class="block text-sm font-medium text-heading">${esc(
        (user && user.name) || 'Convidado'
      )}</span><span class="block text-xs text-muted">${esc((user && user.role) || '—')}</span></span>${avatar(
        (user && user.name) || '?',
        'md'
      )}${icon('chevron-down', { size: 16, className: 'text-muted' })}</button>` +
      `<div id="tx-profile-menu" class="surface-card absolute right-0 mt-3 w-56 rounded-xl border shadow-theme-lg hidden z-50"><div class="border-b border-themed px-4 py-3"><p class="text-sm font-medium text-heading">${esc(
        (user && user.name) || 'Convidado'
      )}</p><p class="text-xs text-muted">${esc((user && user.email) || '')}</p></div>` +
      `<ul class="py-1"><li><a href="app-configuracoes.html" class="flex items-center gap-2 px-4 py-2 text-sm text-body hover:bg-gray-50 dark:hover:bg-gray-800">${icon(
        'settings',
        { size: 16 }
      )} ${t('appNav.settings')}</a></li></ul>` +
      `<div class="border-t border-themed py-1"><button type="button" data-action="logout" class="flex w-full items-center gap-2 px-4 py-2 text-sm text-error-600 hover:bg-error-50 dark:hover:bg-error-500/10">${icon(
        'logout',
        { size: 16 }
      )} ${t('appNav.logout')}</button></div></div></div>` +
      `</div></div>`
    );
  }

  function renderAppFooter() {
    const year = new Date().getFullYear();
    return (
      `<div class="flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">` +
      `<p class="text-xs text-muted">© ${year} ${t('brand')}. ${t('landing.footer.rights')}</p>` +
      `<div class="flex items-center gap-4 text-xs text-muted"><a href="#" class="hover:text-brand-500">${t(
        'landing.footer.docs'
      )}</a><a href="#" class="hover:text-brand-500">${t('landing.footer.help')}</a><a href="#" class="hover:text-brand-500">${t(
        'landing.footer.privacy'
      )}</a></div></div>`
    );
  }

  // ============================================================
  // Cookie banner + toasts
  // ============================================================
  function renderCookieBanner() {
    const ui = UIState.get();
    if (!ui.showCookieBanner) return '';
    return (
      `<div class="fixed inset-x-0 bottom-0 z-[60] p-4"><div class="surface-card mx-auto flex max-w-3xl flex-col gap-4 rounded-2xl border p-5 shadow-theme-xl sm:flex-row sm:items-center">` +
      `<span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">${icon('cookie', { size: 22 })}</span>` +
      `<div class="flex-1"><p class="text-sm font-semibold text-heading">${t('cookie.title')}</p>` +
      `<p class="mt-0.5 text-xs text-muted">${t('cookie.desc')} <a href="#" class="font-medium text-brand-500 hover:text-brand-600">${t(
        'cookie.policy'
      )}</a></p></div>` +
      `<div class="flex shrink-0 items-center gap-2">` +
      `<button type="button" data-action="decline-cookies" class="focus-ring rounded-lg border border-themed px-4 py-2 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800">${t(
        'cookie.decline'
      )}</button>` +
      `<button type="button" data-action="accept-cookies" class="focus-ring rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600">${t(
        'cookie.accept'
      )}</button>` +
      `</div></div></div>`
    );
  }
  function updateCookieBanner() {
    const el = document.getElementById('tx-cookie');
    if (el) el.innerHTML = renderCookieBanner();
  }

  const TOAST_STYLES = {
    success: { border: 'border-success-200 dark:border-success-500/30', icon: 'check', color: 'text-success-500' },
    error: { border: 'border-error-200 dark:border-error-500/30', icon: 'x', color: 'text-error-500' },
    warning: { border: 'border-warning-200 dark:border-warning-500/30', icon: 'bell', color: 'text-warning-500' },
    info: { border: 'border-blue-light-200 dark:border-blue-light-500/30', icon: 'bell', color: 'text-blue-light-500' },
  };
  function notify(message, type, duration) {
    type = type || 'info';
    duration = duration || 4000;
    const s = TOAST_STYLES[type] || TOAST_STYLES.info;
    const stack = document.getElementById('tx-toast-stack');
    if (!stack) {
      console.log('[notify]', message);
      return;
    }
    const el = document.createElement('div');
    el.className =
      'pointer-events-auto flex w-80 items-start gap-3 rounded-lg border bg-white p-4 shadow-theme-md dark:bg-gray-dark ' + s.border;
    el.innerHTML =
      '<span class="' + s.color + '">' + icon(s.icon, { size: 20 }) + '</span>' +
      '<div class="flex-1"><p class="text-sm font-medium text-heading">' + esc(message) + '</p></div>' +
      '<button type="button" class="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">' + icon('x', { size: 16 }) + '</button>';
    el.querySelector('button').addEventListener('click', () => el.remove());
    stack.appendChild(el);
    setTimeout(() => el.remove(), duration);
  }

  // ============================================================
  // DOM update helpers
  // ============================================================
  function updateNavbar() {
    const el = document.getElementById('tx-navbar');
    if (el) el.innerHTML = renderPublicNavbar();
  }
  function updateFooter() {
    const el = document.getElementById('tx-footer');
    if (el) el.innerHTML = renderPublicFooter();
  }
  function updateSidebar() {
    const el = document.getElementById('tx-sidebar');
    if (!el) return;
    el.style.width = UIState.get().sidebarCollapsed ? '90px' : '280px';
    el.innerHTML = renderSidebar();
  }
  function updateTopbar() {
    const el = document.getElementById('tx-topbar');
    if (el) el.innerHTML = renderTopbar();
  }
  function updateAppFooter() {
    const el = document.getElementById('tx-app-footer');
    if (el) el.innerHTML = renderAppFooter();
  }
  function updateSidebarMobile() {
    const el = document.getElementById('tx-sidebar');
    const overlay = document.getElementById('tx-sidebar-overlay');
    if (!el) return;
    const open = UIState.get().sidebarMobileOpen;
    el.classList.toggle('translate-x-0', open);
    el.classList.toggle('-translate-x-full', !open);
    if (overlay) overlay.classList.toggle('hidden', !open);
  }

  // ============================================================
  // Event delegation
  // ============================================================
  function closeAllMenus(except) {
    document.querySelectorAll('[id$="-menu"]').forEach((m) => {
      if (m !== except) m.classList.add('hidden');
    });
  }

  function handleClick(e) {
    const trigger = e.target.closest(
      '[data-action], [data-sort], [data-table-prev], [data-table-next], [data-tab], [data-period], [data-modal-close], [data-drawer-close]'
    );

    if (
      !trigger ||
      ((trigger.getAttribute('data-action') || '').indexOf('toggle-menu') === -1 &&
        trigger.getAttribute('data-action') !== 'toggle-lang')
    ) {
      closeAllMenus();
    }
    if (!trigger) return;

    if (trigger.hasAttribute('data-period')) {
      if (typeof global.onPeriodChange === 'function') global.onPeriodChange(trigger.getAttribute('data-period'));
      return;
    }

    if (trigger.hasAttribute('data-tab')) {
      const wrap = trigger.closest('[data-tabs]');
      if (wrap && typeof global.onTabChange === 'function') global.onTabChange(Number(trigger.getAttribute('data-tab')), wrap);
      return;
    }

    if (trigger.hasAttribute('data-sort')) {
      const wrap = trigger.closest('[data-table]');
      const cfg = TABLES[wrap.id];
      const key = trigger.getAttribute('data-sort');
      if (cfg.sortKey === key) cfg.sortDir = cfg.sortDir === 'asc' ? 'desc' : 'asc';
      else {
        cfg.sortKey = key;
        cfg.sortDir = 'asc';
      }
      renderTable(wrap.id);
      return;
    }
    if (trigger.hasAttribute('data-table-prev') || trigger.hasAttribute('data-table-next')) {
      const wrap = trigger.closest('[data-table]');
      const cfg = TABLES[wrap.id];
      cfg.page += trigger.hasAttribute('data-table-next') ? 1 : -1;
      renderTable(wrap.id);
      return;
    }

    if (trigger.hasAttribute('data-modal-close')) {
      closeModal(trigger.closest('[data-modal]'));
      return;
    }
    if (trigger.hasAttribute('data-drawer-close')) {
      closeDrawer(trigger.closest('[data-drawer]'));
      return;
    }

    const action = trigger.getAttribute('data-action');
    switch (action) {
      case 'toggle-dark':
        UIState.toggleDarkMode();
        if (SHELL === 'public') updateNavbar();
        else if (SHELL === 'app') updateTopbar();
        if (typeof global.onThemeChange === 'function') setTimeout(global.onThemeChange, 50);
        break;
      case 'toggle-lang':
      case 'toggle-menu': {
        e.stopPropagation();
        const sel = trigger.getAttribute('data-menu');
        const menu = sel && document.querySelector(sel);
        closeAllMenus(menu);
        if (menu) menu.classList.toggle('hidden');
        break;
      }
      case 'set-lang':
        e.stopPropagation();
        closeAllMenus();
        if (global.I18n) global.I18n.setLang(trigger.getAttribute('data-lang'));
        break;
      case 'toggle-mobile-menu':
        if (document.getElementById('tx-mobile-menu')) document.getElementById('tx-mobile-menu').classList.toggle('hidden');
        break;
      case 'toggle-sidebar':
        UIState.toggleSidebar();
        updateSidebar();
        break;
      case 'toggle-sidebar-responsive':
        if (window.innerWidth < 1024) UIState.toggleSidebarMobile();
        else {
          UIState.toggleSidebar();
          updateSidebar();
        }
        break;
      case 'close-sidebar-mobile':
        UIState.toggleSidebarMobile(false);
        break;
      case 'logout':
        Auth.logout();
        window.location.href = 'login.html';
        break;
      case 'accept-cookies':
        UIState.acceptCookies();
        updateCookieBanner();
        break;
      case 'decline-cookies':
        UIState.declineCookies();
        updateCookieBanner();
        break;
      case 'open-cookie-banner':
        UIState.openCookieBanner();
        updateCookieBanner();
        break;
    }
  }

  function handleInput(e) {
    const search = e.target.closest('[data-table-search]');
    if (search) {
      const wrap = search.closest('[data-table]');
      const cfg = TABLES[wrap.id];
      cfg.search = search.value;
      cfg.page = 1;
      renderTable(wrap.id);
      const input = document.querySelector(`#${wrap.id} [data-table-search]`);
      if (input) {
        input.focus();
        const v = input.value;
        input.setSelectionRange(v.length, v.length);
      }
    }
  }

  // ============================================================
  // Init
  // ============================================================
  function buildPublicShell(inner) {
    return (
      `<div class="flex min-h-screen flex-col" style="background-color:var(--tx-body-bg)">` +
      `<header id="tx-navbar" class="surface-header sticky top-0 z-40 border-b border-themed backdrop-blur"></header>` +
      `<main id="tx-main" class="flex-1">${inner}</main>` +
      `<footer id="tx-footer" class="border-t border-themed surface-card"></footer>` +
      `<div id="tx-cookie"></div>` +
      `<div id="tx-toast-stack" class="pointer-events-none fixed top-4 right-4 z-[100] flex flex-col gap-2"></div>` +
      `</div>`
    );
  }

  function buildAppShell(inner) {
    return (
      `<div class="flex h-screen overflow-hidden" style="background-color:var(--tx-body-bg)">` +
      `<aside id="tx-sidebar" class="surface-sidebar fixed left-0 top-0 z-50 flex h-screen flex-col overflow-y-hidden border-r px-4 transition-transform duration-300 -translate-x-full lg:static lg:translate-x-0" style="width:280px"></aside>` +
      `<div id="tx-sidebar-overlay" class="fixed inset-0 z-40 bg-gray-900/50 lg:hidden hidden" data-action="close-sidebar-mobile"></div>` +
      `<div class="relative flex flex-1 flex-col overflow-x-hidden overflow-y-auto">` +
      `<header id="tx-topbar" class="surface-header sticky top-0 z-30 flex w-full border-b"></header>` +
      `<main class="flex-1"><div class="mx-auto max-w-screen-2xl p-4 md:p-6 2xl:p-10">${inner}</div></main>` +
      `<footer id="tx-app-footer" class="surface-header border-t px-4 py-4 md:px-6 2xl:px-10"></footer>` +
      `</div>` +
      `<div id="tx-cookie"></div>` +
      `<div id="tx-toast-stack" class="pointer-events-none fixed top-4 right-4 z-[100] flex flex-col gap-2"></div>` +
      `</div>`
    );
  }

  function buildBlankShell(inner) {
    return inner + `<div id="tx-toast-stack" class="pointer-events-none fixed top-4 right-4 z-[100] flex flex-col gap-2"></div>`;
  }

  function init() {
    const app = document.getElementById('app');
    if (!app) return;

    if (SHELL === 'app' || document.body.getAttribute('data-guard') === 'true') {
      if (!Auth.requireAuth()) return;
    }

    const inner = app.innerHTML;
    if (SHELL === 'app') app.outerHTML = buildAppShell(inner);
    else if (SHELL === 'blank') app.outerHTML = buildBlankShell(inner);
    else app.outerHTML = buildPublicShell(inner);

    global.UIToast = notify;
    global.notify = notify;

    const renderChrome = () => {
      if (SHELL === 'public') {
        updateNavbar();
        updateFooter();
        updateCookieBanner();
      } else if (SHELL === 'app') {
        updateSidebar();
        updateTopbar();
        updateAppFooter();
        updateSidebarMobile();
        updateCookieBanner();
      }
    };
    renderChrome();

    // Surface the cookie banner on first visit (no choice persisted yet).
    if (SHELL !== 'blank' && !UIState.get().cookiesAccepted) {
      setTimeout(() => {
        UIState.openCookieBanner();
        updateCookieBanner();
      }, 800);
    }

    document.addEventListener('i18n:changed', () => {
      renderChrome();
      if (typeof global.renderPage === 'function') global.renderPage();
    });

    UIState.subscribe(() => {
      if (SHELL === 'app') updateSidebarMobile();
    });

    document.addEventListener('click', handleClick);
    document.addEventListener('input', handleInput);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeAllMenus();
        const open = document.querySelectorAll('[data-modal]:not(.hidden), [data-drawer]:not(.hidden)');
        open.forEach((m) => m.classList.add('hidden'));
        // Deixa a página limpar o rascunho que abriria o modal de novo.
        if (open.length && typeof global.onModalClose === 'function') global.onModalClose();
        if (UIState.get().sidebarMobileOpen) UIState.toggleSidebarMobile(false);
      }
    });

    if (global.I18n) global.I18n.whenReady(() => typeof global.renderPage === 'function' && global.renderPage());
    else if (typeof global.renderPage === 'function') global.renderPage();
  }

  // Expose helpers for pages.
  global.UI = {
    t,
    tArr,
    lang,
    esc,
    fmt,
    fmtCompact,
    fmtNumber,
    fmtDate,
    fmtDateTime,
    fmtTime,
    fmtPercent,
    fmtVolume,
    fmtMinutes,
    fmtSeconds,
    fmtDayMonth,
    fmtMetric,
    icon,
    notify,
    avatar,
    badge,
    categoryBadge,
    trendPill,
    kpiCard,
    chartCard,
    periodSelector,
    sparkline,
    metricBar,
    cohortMatrix,
    conditionBuilder,
    segmentCard,
    alertCard,
    pricingCard,
    featureCard,
    teamCard,
    faqAccordion,
    filterBar,
    emptyState,
    breadcrumb,
    pageHeader,
    switchToggle,
    tabs,
    modal,
    openModal,
    closeModal,
    drawer,
    openDrawer,
    closeDrawer,
    dataTable,
    setTableRows,
    renderTable,
    chart,
    destroyCharts,
    funnelOptions,
    brandLogo,
  };
  global.Layout = { init, updateNavbar, updateFooter, updateSidebar, updateTopbar };

  if (document.getElementById('app')) init();
  else document.addEventListener('DOMContentLoaded', init);
})(window);
