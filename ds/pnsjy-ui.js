/**
 * PNSJY Design System — Zero-dependency Web UI controllers.
 * Works identically in Vanilla ESM, Angular, React, and Next.js.
 */

export const BREAKPOINTS = Object.freeze({
  compactMax: 599,
  mediumMin: 600,
  expandedMin: 840,
  largeMin: 1200,
  xlargeMin: 1600,
});

export function getWindowSizeClass(width = typeof window !== 'undefined' ? window.innerWidth : 1200) {
  if (width >= BREAKPOINTS.xlargeMin) return 'xlarge';
  if (width >= BREAKPOINTS.largeMin) return 'large';
  if (width >= BREAKPOINTS.expandedMin) return 'expanded';
  if (width >= BREAKPOINTS.mediumMin) return 'medium';
  return 'compact';
}

/** Theme controller: light | dark | system, persisted in localStorage. */
export function initTheme(storageKey = 'pnsjy_theme', brand) {
  const root = document.documentElement;
  if (brand) root.setAttribute('data-brand', brand);
  const apply = (mode) => {
    const valid = mode === 'light' || mode === 'dark' ? mode : 'system';
    if (valid === 'system') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', valid);
    try { localStorage.setItem(storageKey, valid); } catch {}
    return valid;
  };
  let saved = 'system';
  try { saved = localStorage.getItem(storageKey) || 'system'; } catch {}
  apply(saved);
  return {
    get: () => {
      try { return localStorage.getItem(storageKey) || 'system'; } catch { return 'system'; }
    },
    set: apply,
    cycle: () => {
      const cur = root.getAttribute('data-theme');
      return apply(cur === 'dark' ? 'light' : cur === 'light' ? 'system' : 'dark');
    },
  };
}

/** Shared Toast queue: max 3 visible, auto-dismiss 4–6s (errors persist until dismissed/actioned). */
export function createToastService(maxVisible = 3) {
  const active = [];
  let region = null;

  function ensureRegion() {
    if (region && document.body.contains(region)) return region;
    region = document.createElement('div');
    region.className = 'pnsjy-toast-region';
    region.setAttribute('role', 'region');
    region.setAttribute('aria-label', 'Notifications');
    document.body.appendChild(region);
    return region;
  }

  function dismiss(el) {
    const idx = active.indexOf(el);
    if (idx >= 0) active.splice(idx, 1);
    el.remove();
  }

  function show(tone, message, opts = {}) {
    const host = ensureRegion();
    while (active.length >= maxVisible) dismiss(active[0]);
    const el = document.createElement('div');
    el.className = 'pnsjy-toast';
    el.dataset.tone = tone;
    el.setAttribute('role', tone === 'error' ? 'alert' : 'status');
    el.setAttribute('aria-live', tone === 'error' ? 'assertive' : 'polite');

    const text = document.createElement('span');
    text.textContent = String(message);
    el.appendChild(text);

    const actions = document.createElement('div');
    actions.style.display = 'flex';
    actions.style.gap = '8px';

    if (opts.action && opts.action.label && typeof opts.action.onClick === 'function') {
      const actBtn = document.createElement('button');
      actBtn.type = 'button';
      actBtn.className = 'pnsjy-btn pnsjy-btn-text';
      actBtn.style.color = 'inherit';
      actBtn.style.minHeight = '36px';
      actBtn.textContent = opts.action.label;
      actBtn.addEventListener('click', () => {
        opts.action.onClick();
        dismiss(el);
      });
      actions.appendChild(actBtn);
    }

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'pnsjy-btn pnsjy-btn-icon';
    closeBtn.style.color = 'inherit';
    closeBtn.style.width = '36px';
    closeBtn.style.height = '36px';
    closeBtn.setAttribute('aria-label', 'Dismiss notification');
    closeBtn.textContent = 'x';
    closeBtn.addEventListener('click', () => dismiss(el));
    actions.appendChild(closeBtn);

    el.appendChild(actions);
    host.appendChild(el);
    active.push(el);

    const duration = opts.duration ?? (tone === 'error' ? 0 : 4500);
    if (duration > 0) setTimeout(() => dismiss(el), duration);
    return () => dismiss(el);
  }

  return {
    success: (msg, opts) => show('success', msg, opts),
    error: (msg, opts) => show('error', msg, opts),
    info: (msg, opts) => show('info', msg, opts),
    warning: (msg, opts) => show('warning', msg, opts),
  };
}

export const toast = typeof document !== 'undefined' ? createToastService() : null;

/** Accessible confirm dialog using native <dialog> (Esc closes, focus restored automatically). */
export function confirmDialog({ title, message, confirmLabel = 'Confirm', cancelLabel = 'Cancel', destructive = false }) {
  return new Promise((resolve) => {
    const prev = document.activeElement;
    const dlg = document.createElement('dialog');
    dlg.className = 'pnsjy-dialog';
    dlg.setAttribute('aria-modal', 'true');

    const body = document.createElement('div');
    body.className = 'pnsjy-dialog-body';
    const h = document.createElement('h2');
    h.className = 'pnsjy-state-title';
    h.textContent = title;
    const p = document.createElement('p');
    p.style.margin = '0';
    p.textContent = message;

    const row = document.createElement('div');
    row.className = 'pnsjy-dialog-actions';
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'pnsjy-btn pnsjy-btn-secondary';
    cancel.textContent = cancelLabel;
    const ok = document.createElement('button');
    ok.type = 'button';
    ok.className = `pnsjy-btn ${destructive ? 'pnsjy-btn-destructive' : 'pnsjy-btn-primary'}`;
    ok.textContent = confirmLabel;

    let done = false;
    const finish = (val) => {
      if (done) return;
      done = true;
      dlg.close();
      dlg.remove();
      if (prev && typeof prev.focus === 'function') prev.focus();
      resolve(val);
    };

    cancel.addEventListener('click', () => finish(false));
    ok.addEventListener('click', () => finish(true));
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); finish(false); });
    dlg.addEventListener('click', (e) => { if (e.target === dlg) finish(false); });

    row.append(cancel, ok);
    body.append(h, p, row);
    dlg.append(body);
    document.body.appendChild(dlg);
    dlg.showModal();
  });
}

/** Wires sticky TopAppBar scroll elevation & collapsible Sidebar toggle. */
export function initShell(shellEl = document.querySelector('.pnsjy-shell')) {
  if (!shellEl) return;
  const topbar = shellEl.querySelector('.pnsjy-topbar');
  if (topbar) {
    const onScroll = () => topbar.setAttribute('data-scrolled', window.scrollY > 4 ? 'true' : 'false');
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }
  const toggleBtn = shellEl.querySelector('[data-pnsjy-sidebar-toggle]');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      const next = shellEl.getAttribute('data-sidebar-collapsed') === 'true' ? 'false' : 'true';
      shellEl.setAttribute('data-sidebar-collapsed', next);
      toggleBtn.setAttribute('aria-expanded', next === 'false' ? 'true' : 'false');
    });
  }
}

/** Standard Service Worker registration + update banner callback. */
export async function registerPwaSw(swUrl = '/sw.js', onUpdate) {
  if (!('serviceWorker' in navigator)) return null;
  const reg = await navigator.serviceWorker.register(swUrl);
  reg.addEventListener('updatefound', () => {
    const next = reg.installing;
    if (!next) return;
    next.addEventListener('statechange', () => {
      if (next.state === 'installed' && navigator.serviceWorker.controller) {
        if (typeof onUpdate === 'function') onUpdate(() => window.location.reload());
      }
    });
  });
  return reg;
}
