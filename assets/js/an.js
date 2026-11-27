/* ===== Store do domínio — mirrors React useAnalyticsStore + useExploreStore =====
   Eventos, segmentos, relatórios e alertas em "an-data"; período, etapas do
   funil em construção e segmento aplicado em "an-explore". */
(function (global) {
  const STORAGE_KEY = 'an-data';
  const EXPLORE_KEY = 'an-explore';

  function clone(v) {
    return JSON.parse(JSON.stringify(v));
  }

  let sequence = 0;
  const nextId = (prefix) => `${prefix}-${Date.now().toString(36)}${(++sequence).toString(36)}`;
  const todayIso = () => new Date().toISOString().slice(0, 10);

  function seed() {
    return {
      events: clone(Data.EVENTS),
      segments: clone(Data.SEGMENTS),
      reports: clone(Data.REPORTS),
      alerts: clone(Data.ALERTS),
    };
  }

  let state = seed();
  const listeners = new Set();

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        state = {
          events: p.events || state.events,
          segments: p.segments || state.segments,
          reports: p.reports || state.reports,
          alerts: p.alerts || state.alerts,
        };
      }
    } catch (_) {}
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function emit() {
    persist();
    listeners.forEach((cb) => cb(state));
  }

  function get() {
    return state;
  }

  function subscribe(cb) {
    listeners.add(cb);
    return () => listeners.delete(cb);
  }

  // ---- Segmentos ----
  function addSegment(data) {
    const segment = {
      ...data,
      conditions: data.conditions.map((c) => ({ ...c })),
      id: nextId('sg'),
      estimatedUsers: Query.estimateSegment(data.conditions),
      createdAt: todayIso(),
    };
    state.segments = [segment, ...state.segments];
    emit();
    return segment;
  }
  function updateSegment(id, patch) {
    state.segments = state.segments.map((s) => {
      if (s.id !== id) return s;
      const next = { ...s, ...patch };
      // A audiência é recalculada sempre que as condições mudam.
      if (patch.conditions) next.estimatedUsers = Query.estimateSegment(patch.conditions);
      return next;
    });
    emit();
  }
  function removeSegment(id) {
    state.segments = state.segments.filter((s) => s.id !== id);
    emit();
  }
  function duplicateSegment(id) {
    const source = state.segments.find((s) => s.id === id);
    if (!source) return undefined;
    const copy = {
      ...source,
      id: nextId('sg'),
      name: `${source.name} (cópia)`,
      conditions: source.conditions.map((c) => ({ ...c })),
      createdAt: todayIso(),
    };
    state.segments = [copy, ...state.segments];
    emit();
    return copy;
  }

  // ---- Relatórios ----
  function addReport(data) {
    const report = {
      ...data,
      recipients: [...data.recipients],
      id: nextId('rp'),
      lastRunAt: todayIso(),
    };
    state.reports = [report, ...state.reports];
    emit();
    return report;
  }
  function updateReport(id, patch) {
    state.reports = state.reports.map((r) => (r.id === id ? { ...r, ...patch } : r));
    emit();
  }
  function removeReport(id) {
    state.reports = state.reports.filter((r) => r.id !== id);
    emit();
  }
  function runReport(id) {
    state.reports = state.reports.map((r) => (r.id === id ? { ...r, lastRunAt: todayIso() } : r));
    emit();
  }

  // ---- Alertas ----
  function addAlert(data) {
    const alert = { ...data, id: nextId('al'), triggers: [] };
    state.alerts = [alert, ...state.alerts];
    emit();
    return alert;
  }
  function updateAlert(id, patch) {
    state.alerts = state.alerts.map((a) => (a.id === id ? { ...a, ...patch } : a));
    emit();
  }
  function removeAlert(id) {
    state.alerts = state.alerts.filter((a) => a.id !== id);
    emit();
  }
  function toggleAlert(id) {
    state.alerts = state.alerts.map((a) => (a.id === id ? { ...a, active: !a.active } : a));
    emit();
  }

  function reset() {
    state = seed();
    emit();
  }

  load();

  // ---- Exploração (chave "an-explore") ----
  let explore = {
    period: '30d',
    funnelSteps: [...Data.DEFAULT_FUNNEL],
    appliedSegment: null,
  };
  const exploreListeners = new Set();

  try {
    const raw = localStorage.getItem(EXPLORE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      explore = {
        period: p.period || '30d',
        funnelSteps: Array.isArray(p.funnelSteps) ? p.funnelSteps : [...Data.DEFAULT_FUNNEL],
        appliedSegment: p.appliedSegment || null,
      };
    }
  } catch (_) {}

  function explorePersist() {
    try {
      localStorage.setItem(EXPLORE_KEY, JSON.stringify(explore));
    } catch (_) {}
  }
  function exploreEmit() {
    explorePersist();
    exploreListeners.forEach((cb) => cb(explore));
  }

  const Explore = {
    get: () => explore,
    subscribe(cb) {
      exploreListeners.add(cb);
      return () => exploreListeners.delete(cb);
    },
    setPeriod(period) {
      explore = { ...explore, period };
      exploreEmit();
    },
    addStep(eventId) {
      if (explore.funnelSteps.includes(eventId)) return;
      explore = { ...explore, funnelSteps: [...explore.funnelSteps, eventId] };
      exploreEmit();
    },
    removeStep(index) {
      explore = { ...explore, funnelSteps: explore.funnelSteps.filter((_, i) => i !== index) };
      exploreEmit();
    },
    moveStep(index, direction) {
      const steps = [...explore.funnelSteps];
      const target = index + direction;
      if (target < 0 || target >= steps.length) return;
      const tmp = steps[index];
      steps[index] = steps[target];
      steps[target] = tmp;
      explore = { ...explore, funnelSteps: steps };
      exploreEmit();
    },
    setSteps(ids) {
      explore = { ...explore, funnelSteps: [...ids] };
      exploreEmit();
    },
    resetFunnel() {
      explore = { ...explore, funnelSteps: [...Data.DEFAULT_FUNNEL] };
      exploreEmit();
    },
    applySegment(id) {
      explore = { ...explore, appliedSegment: id };
      exploreEmit();
    },
    reset() {
      explore = { period: '30d', funnelSteps: [...Data.DEFAULT_FUNNEL], appliedSegment: null };
      exploreEmit();
    },
  };

  global.AN = {
    get,
    subscribe,
    addSegment,
    updateSegment,
    removeSegment,
    duplicateSegment,
    addReport,
    updateReport,
    removeReport,
    runReport,
    addAlert,
    updateAlert,
    removeAlert,
    toggleAlert,
    reset,
    Explore,
  };
})(window);
