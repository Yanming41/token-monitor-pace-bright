const FIVE_HOUR_PROVIDERS = new Set([
  'claude',
  'alibaba',
  'antigravity',
  'cline',
  'commandcode',
  'kimi',
  'volcengine',
  'zai',
  'zaiteam'
]);

const KNOWN_QUERY = { version: 1, resource: 'limits' };

function resolveWindowMinutes(provider, win) {
  const explicit = Number(win?.windowMinutes);
  if (Number.isFinite(explicit) && explicit > 0) return explicit;
  const p = String(provider || '').trim().toLowerCase();
  const kind = String(win?.kind || '').trim().toLowerCase();
  if (kind === 'weekly') return 10080;
  if (kind === 'daily') return 1440;
  if (kind === 'session' && FIVE_HOUR_PROVIDERS.has(p)) return 300;
  return null;
}

function computePaceRemainingPercent(provider, win, nowMs = Date.now()) {
  if (!win || win.showMeter === false || win.metric === 'credits') return null;
  if (win.boundaryKind && win.boundaryKind !== 'reset') return null;
  const mins = resolveWindowMinutes(provider, win);
  const resetMs = win.resetsAt ? Date.parse(win.resetsAt) : NaN;
  if (!mins || mins <= 0 || !Number.isFinite(resetMs)) return null;
  const leftMs = resetMs - nowMs;
  const durationMs = mins * 60_000;
  if (leftMs < 0 || leftMs > durationMs) return null;
  return Math.max(0, Math.min(100, (leftMs / durationMs) * 100));
}

function isDarkGlassTheme() {
  try {
    const raw = getComputedStyle(document.documentElement).getPropertyValue('--glass-rgb').trim();
    const parts = raw.split(',').map(v => Number(v.trim()));
    if (parts.length === 3 && parts.every(Number.isFinite)) {
      const lum = (parts[0] * 299 + parts[1] * 587 + parts[2] * 114) / 1000;
      return lum < 140;
    }
  } catch (_) {}
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? true;
}

function syncDarkClass() {
  document.documentElement.classList.toggle('tm-pace-dark', isDarkGlassTheme());
}

function isUsedDisplayMode(item, valueText) {
  const rem = Number(item?.dataset?.limitRemainingPercent);
  const disp = Number(item?.dataset?.limitDisplayPercent);
  if (Number.isFinite(rem) && Number.isFinite(disp) && Math.abs(rem - 50) > 1) {
    if (Math.abs(disp - (100 - rem)) < Math.abs(disp - rem)) return true;
    if (Math.abs(disp - rem) < Math.abs(disp - (100 - rem))) return false;
  }
  return /(?:^|\s|\d%)(?:used|已用|已使用|使用済み|사용)/i.test(String(valueText || ''));
}

function buildWindowIndex(rows) {
  const byReset = new Map();
  for (const row of Array.isArray(rows) ? rows : []) {
    const provider = row?.provider || '';
    for (const win of Array.isArray(row?.windows) ? row.windows : []) {
      const resetMs = win?.resetsAt ? Date.parse(win.resetsAt) : NaN;
      if (!Number.isFinite(resetMs)) continue;
      if (!byReset.has(resetMs)) byReset.set(resetMs, []);
      byReset.get(resetMs).push({ provider, win });
    }
  }
  return byReset;
}

function findMatchingWindow(byReset, resetAt, labelText) {
  const resetMs = resetAt ? Date.parse(resetAt) : NaN;
  if (!Number.isFinite(resetMs)) return null;
  const candidates = byReset.get(resetMs);
  if (!candidates || candidates.length === 0) return null;
  if (candidates.length === 1) return candidates[0];
  const norm = String(labelText || '').trim().toLowerCase();
  const exact = candidates.find(({ win }) => {
    const a = String(win.displayLabel || '').trim().toLowerCase();
    const b = String(win.label || '').trim().toLowerCase();
    const c = String(win.kind || '').trim().toLowerCase();
    return norm && (norm === a || norm === b || norm === c);
  });
  return exact || candidates[0];
}

function decorateLimitsPanel(root, byReset, nowMs) {
  if (!root) return;
  for (const item of root.querySelectorAll('.limit-window[data-limit-reset-at]')) {
    const resetAt = item.dataset.limitResetAt;
    if (!resetAt) continue;
    const meter = item.querySelector('.limit-meter');
    if (!meter) continue;
    const labelText = item.querySelector('.limit-window-text span:first-child')?.textContent || '';
    const valueText = item.querySelector('.limit-window-text span:last-child')?.textContent || '';
    const match = findMatchingWindow(byReset, resetAt, labelText);
    if (!match) continue;
    const paceRemaining = computePaceRemainingPercent(match.provider, match.win, nowMs);
    if (paceRemaining == null) continue;
    const showUsed = isUsedDisplayMode(item, valueText);
    const pos = showUsed ? 100 - paceRemaining : paceRemaining;
    meter.classList.add('tm-pace-active');
    meter.style.setProperty('--tm-pace-pos', `${pos.toFixed(2)}%`);
    let tick = meter.querySelector('.tm-pace-tick');
    if (!tick) {
      tick = document.createElement('span');
      tick.className = 'tm-pace-tick';
      tick.setAttribute('aria-hidden', 'true');
      meter.append(tick);
    }
  }
}

function decorateHomePanel(root, byReset, nowMs) {
  if (!root) return;
  for (const metric of root.querySelectorAll('.home-limit-window[data-limit-reset-at]')) {
    const resetAt = metric.dataset.limitResetAt;
    if (!resetAt) continue;
    const track = metric.querySelector('.home-limit-track');
    if (!track || track.classList.contains('has-pace')) continue;
    const labelText = metric.querySelector('.home-limit-window-label')?.textContent || '';
    const valueText = metric.querySelector('.home-list-value')?.textContent || '';
    const match = findMatchingWindow(byReset, resetAt, labelText);
    if (!match) continue;
    const paceRemaining = computePaceRemainingPercent(match.provider, match.win, nowMs);
    if (paceRemaining == null) continue;
    const fill = Number(track.dataset.limitFill);
    const rem = Number(metric.dataset.limitRemainingPercent);
    const showUsed = Number.isFinite(fill) && Number.isFinite(rem) && Math.abs(rem - 50) > 1
      ? Math.abs(fill - (100 - rem)) < Math.abs(fill - rem)
      : /(?:^|\s|\d%)(?:used|已用|已使用|使用済み|사용)/i.test(valueText);
    const pos = showUsed ? 100 - paceRemaining : paceRemaining;
    track.classList.add('has-pace');
    track.style.setProperty('--home-limit-pace', `${pos.toFixed(2)}%`);
    if (!track.querySelector('.home-limit-pace')) {
      const tick = document.createElement('span');
      tick.className = 'home-limit-pace';
      tick.setAttribute('aria-hidden', 'true');
      tick.dataset.tmPaceAdded = '1';
      track.append(tick);
    }
  }
}

export async function activate(ctx) {
  syncDarkClass();

  const themeObserver = new MutationObserver(syncDarkClass);
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'class'] });

  let latestRows = [];
  const targets = new Map();
  let applying = false;

  const applyAll = () => {
    if (applying) return;
    applying = true;
    try {
      syncDarkClass();
      const byReset = buildWindowIndex(latestRows);
      const nowMs = Date.now();
      for (const { target, native } of targets.values()) {
        if (!native?.isConnected) continue;
        if (target === 'main.limits.content') decorateLimitsPanel(native, byReset, nowMs);
        else if (target === 'main.home.content') decorateHomePanel(native, byReset, nowMs);
      }
    } finally {
      applying = false;
    }
  };

  let unsubData = null;
  let pendingLoad = null;
  const loadInitial = () => {
    if (pendingLoad) return pendingLoad;
    pendingLoad = (async () => {
      try {
        const initial = await ctx.data.query(KNOWN_QUERY);
        if (Array.isArray(initial?.rows)) {
          latestRows = initial.rows;
          applyAll();
        }
      } catch (_) {}
      finally {
        pendingLoad = null;
      }
    })();
    return pendingLoad;
  };

  try {
    unsubData = await ctx.data.subscribe(KNOWN_QUERY, (msg) => {
      if (msg?.type === 'snapshot' && Array.isArray(msg?.value?.rows)) {
        latestRows = msg.value.rows;
        applyAll();
      } else if (msg?.type === 'invalidate') {
        void loadInitial();
      }
    });
  } catch (_) {}

  void loadInitial();

  const timer = setInterval(applyAll, 30_000);

  ctx.onDispose(() => {
    clearInterval(timer);
    themeObserver.disconnect();
    document.documentElement.classList.remove('tm-pace-dark');
    if (typeof unsubData === 'function') void unsubData();
  });

  return {
    mount(container, context) {
      let observer = null;
      const attach = (c) => {
        if (observer) observer.disconnect();
        const native = c?.native;
        const target = c?.target;
        if (!native || !target) return;
        targets.set(container, { target, native });
        observer = new MutationObserver(() => {
          if (!applying) applyAll();
        });
        observer.observe(native, { childList: true, subtree: true });
        applyAll();
        if (!latestRows.length) void loadInitial();
      };
      attach(context);
      return {
        update(nextContext) {
          attach(nextContext);
        },
        dispose() {
          if (observer) observer.disconnect();
          targets.delete(container);
        }
      };
    }
  };
}
