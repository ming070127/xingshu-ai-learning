(() => {
  'use strict';
  const surface = '.app, .lab-shell, .learning-shell';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let active = null;

  function control(target) {
    if (!(target instanceof Element)) return null;
    const button = target.closest('button');
    return button && !button.matches(':disabled, [aria-disabled="true"], .project-handle') &&
      button.closest(surface) && !button.closest('[inert]') ? button : null;
  }

  function clear() {
    if (!active) return;
    clearTimeout(active.timer);
    active.layer.remove();
    active.button.classList.remove('stellar-feedback-anchor');
    active = null;
  }

  function dismiss() {
    if (!active) return;
    if (reduced.matches) {
      clear();
      return;
    }
    clearTimeout(active.timer);
    active.layer.classList.add('is-leaving');
    active.timer = setTimeout(clear, 150);
  }

  function show(button, event, kind) {
    clear();
    const box = button.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const x = Math.min(box.width, Math.max(0, event.clientX - box.left));
    const y = Math.min(box.height, Math.max(0, event.clientY - box.top));
    const radius = Math.hypot(Math.max(x, box.width-x), Math.max(y, box.height-y));
    const layer = document.createElement('span');
    layer.className = 'stellar-feedback';
    layer.setAttribute('aria-hidden', 'true');
    layer.dataset.stellarInput = kind;
    layer.style.setProperty('--stellar-x', x / box.width * 100 + '%');
    layer.style.setProperty('--stellar-y', y / box.height * 100 + '%');
    layer.style.setProperty('--stellar-diameter', Math.ceil(radius * 2.15) + 'px');
    layer.style.setProperty('--stellar-orbit', Math.ceil(Math.hypot(box.width, box.height)) + 'px');
    for (const name of ['stellar-feedback-edge', 'stellar-feedback-wave']) {
      const part = document.createElement('span');
      part.className = name;
      layer.append(part);
    }
    if (getComputedStyle(button).position === 'static') button.classList.add('stellar-feedback-anchor');
    button.append(layer);
    active = {button, layer, pointer: event.pointerId, timer: null};
    if (kind === 'touch') active.timer = setTimeout(dismiss, reduced.matches ? 230 : 850);
  }

  document.addEventListener('pointerover', event => {
    if (event.pointerType === 'touch' || event.buttons) return;
    const button = control(event.target);
    const previous = event.relatedTarget;
    if (button && (!(previous instanceof Node) || !button.contains(previous))) show(button, event, 'hover');
  });
  document.addEventListener('pointerout', event => {
    if (active?.layer.dataset.stellarInput !== 'hover' || !active.button.contains(event.target)) return;
    const next = event.relatedTarget;
    if (!(next instanceof Node) || !active.button.contains(next)) dismiss();
  });
  document.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch' || !event.isPrimary) return;
    const button = control(event.target);
    if (button) show(button, event, 'touch');
  }, {passive: true});
  document.addEventListener('pointercancel', event => {
    if (active?.pointer === event.pointerId) clear();
  });
  window.addEventListener('blur', clear);
  document.addEventListener('visibilitychange', () => { if (document.hidden) clear(); });
})();
