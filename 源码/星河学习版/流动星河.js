(() => {
  'use strict';
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 720px)');
  const workPanels = '#courseWorkbench :is(#courseHost,.studio-directory,.studio-lesson)';
  const surfaces = [
    '.app', '.stage', '.topbar', '.rail', '.reader', '.reader-nav', '.footer',
    '.learning-shell', '#learnMain', '#learnNav', '.learning-header', '.learn-unit-outline',
    '.lab-shell', '.lab-body', '.lab-header', '.lab-plot-wrap', '.cosmic-panel', '.experience-picker',
    '.experience-view-menu', '.experience-view-options', '.lab-event', '.lab-catalog', '.lab-license',
    '.panel-cosmos', '.galactic-frame', '#regressionStudio',
    workPanels, '#courseWorkbench :is(.ml-evidence,.ml-task,.ml-metrics,.cr-lab,.studio-chart,.zx-chart)'
  ].join(',');
  const streams = '.stage, #algorithmLab .lab-body, .lab-plot-wrap, #regressionStudio, .reg-fit-preview, #courseWorkbench, #learningHub';
  const headers = '.app .topbar, #algorithmLab .lab-header, #learningHub .learning-header, #courseWorkbench .lab-header';
  const layers = new Map();
  const controls = new Map();
  const storageKey = 'zhixu.galaxy-flow.trial';
  let paused = false;
  try { paused = localStorage.getItem(storageKey) === 'paused'; } catch {}
  let frame = 0, queued = 0, drawnAt = 0, elapsed = 0;
  const ribbon = Array.from({length: 78}, (_, i) => ({
    offset: (i * .61803399) % 1,
    speed: .030 + (i % 9) * .004,
    spread: (((i * .717317) % 1) - .5),
    size: i % 11 === 0 ? 1.5 : i % 4 === 0 ? 1 : .55,
    tint: i % 5 < 3 ? '#c7dfff' : i % 5 === 3 ? '#d8bdff' : '#f6e4bd',
  }));

  function compensate(host, entry) {
    if (!entry.backdrop) return;
    entry.backdrop.style.translate = host.scrollLeft || host.scrollTop
      ? host.scrollLeft + 'px ' + host.scrollTop + 'px' : '';
  }

  const visibility = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
    for (const update of entries) {
      const host = update.target.matches('.flow-stardust')
        ? update.target.parentElement?.parentElement : update.target;
      const entry = layers.get(host);
      if (!entry) continue;
      entry.onScreen = update.isIntersecting;
      updateVisibility(host, entry);
    }
    ensureFrame();
  }) : null;

  function updateVisibility(host, entry) {
    host.toggleAttribute('data-flow-visible', entry.onScreen && !host.closest('[inert], [hidden]'));
  }

  function setup(host) {
    // Decorative SVG borders already have their own layers.
    const paint = getComputedStyle(host);
    const image = paint.backgroundImage;
    const movingImage = image.includes('url(');
    const sky = host.matches('.lab-shell') ? getComputedStyle(host, '::before') : null;
    const hasSky = sky?.backgroundImage.includes('url(');
    const workPanel = host.matches(workPanels);
    const particles = workPanel || host.matches(streams);
    const existingDecoration = host.matches('.lab-plot-wrap,.panel-cosmos,.galactic-frame');
    if (!movingImage && !hasSky && !particles && !existingDecoration) return;
    const entry = {onScreen: !visibility, backdrop:null, canvas:null, context:null, width:0, height:0, workPanel};
    if (movingImage || hasSky || particles) {
      const sheet = document.createElement('div');
      sheet.className = 'flow-backdrop';
      sheet.setAttribute('aria-hidden', 'true');
      if (movingImage) {
        const texture = makeTexture(paint);
        if (host.matches('.rail,.reader,.cosmic-panel,.lab-header,.topbar,.footer')) {
          texture.style.setProperty('--flow-duration', '21s');
          texture.style.animationDelay = '-' + ((layers.size * 3.7) % 16).toFixed(1) + 's';
        }
        sheet.append(texture);
        host.setAttribute('data-flow-painted', '');
      }
      if (hasSky) {
        sheet.append(makeTexture(sky));
        host.setAttribute('data-flow-sky', '');
      }
      if (particles) {
        entry.canvas = document.createElement('canvas');
        entry.canvas.className = 'flow-stardust';
        entry.context = entry.canvas.getContext('2d');
        sheet.append(entry.canvas);
        resize?.observe(host);
      }
      if (workPanel) host.setAttribute('data-flow-work-panel', '');
      if (paint.position === 'static') host.setAttribute('data-flow-position', '');
      host.prepend(sheet);
      entry.backdrop = sheet;
      compensate(host, entry);
    }
    host.setAttribute('data-flow-surface', '');
    layers.set(host, entry);
    visibility?.observe(workPanel ? entry.canvas : host);
    updateVisibility(host, entry);
    if (particles) size(entry);
  }

  const images = ['experience-sky','galactic-atlas','surface-stars','surface-dust'].map(name => {
    const value = getComputedStyle(root).getPropertyValue('--'+name).trim();
    return [value, 'var(--'+name+')'];
  });
  function textureImage(source) {
    for (const [url, property] of images) if (url) source = source.replaceAll(url, property);
    return source;
  }
  function makeTexture(styles) {
    const texture = document.createElement('div');
    texture.className = 'flow-texture';
    texture.style.backgroundImage = textureImage(styles.backgroundImage);
    texture.style.backgroundSize = styles.backgroundSize;
    texture.style.backgroundPosition = styles.backgroundPosition;
    texture.style.backgroundRepeat = styles.backgroundRepeat;
    return texture;
  }

  function size(entry) {
    const width = Math.max(1, entry.canvas.clientWidth);
    const height = Math.max(1, entry.canvas.clientHeight);
    if (width === entry.width && height === entry.height) return;
    entry.width = width;
    entry.height = height;
    entry.canvas.width = width;
    entry.canvas.height = height;
    paintRibbon(entry);
  }

  function curve(a,b,c,d,t) {
    const v = 1-t;
    return v*v*v*a + 3*v*v*t*b + 3*v*t*t*c + t*t*t*d;
  }
  function paintRibbon(entry) {
    const ctx = entry.context;
    if (!ctx) return;
    const {width:w, height:h} = entry;
    ctx.clearRect(0,0,w,h);
    const count = entry.workPanel ? (mobile.matches ? 25 : 48) : (mobile.matches ? 43 : ribbon.length);
    for (let i=0; i<count; i++) {
      const star = ribbon[i];
      const t = (star.offset + elapsed * star.speed) % 1;
      const lower = i % 3 !== 0;
      const x = (lower ? curve(.14,-.18,.37,1.14,t) : curve(-.13,.40,.98,1.06,t)) * w;
      const y = entry.workPanel
        ? (lower ? curve(.43,1.21,.97,.89,t) : curve(.23,-.12,.02,.36,t)) * h
        : (lower ? curve(-.17,1.23,1.13,.80,t) : curve(.26,-.13,.01,.8,t)) * h;
      const px = x + star.spread * Math.min(w * .11, 84);
      const py = y + star.spread * Math.min(h * .16, 96);
      const edge = Math.min(t*11, (1-t)*11, 1);
      const light = .7 + .3*Math.sin(elapsed*1.5+i*1.7);
      ctx.globalAlpha = edge * light * (star.size>1 ? .92 : .59);
      ctx.fillStyle = star.tint;
      ctx.fillRect(px-star.size/2,py-star.size/2,star.size,star.size);
      if (star.size>1) {
        ctx.globalAlpha *= .28;
        ctx.fillRect(px-3,py-.35,6,.7);
        ctx.fillRect(px-.35,py-3,.7,6);
      }
    }
    ctx.globalAlpha = 1;
  }

  const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(updates => {
    for (const {target} of updates) {
      const entry = layers.get(target);
      if (entry?.canvas) size(entry);
    }
  }) : null;

  const playing = () => !paused && !reduced.matches && !document.hidden;
  function animate(now) {
    frame = 0;
    if (!playing()) return;
    if (now-drawnAt >= (mobile.matches ? 42 : 33)) {
      elapsed += drawnAt ? Math.min((now-drawnAt)/1000,.065) : 0;
      drawnAt = now;
      for (const [host,entry] of layers) {
        if (entry.canvas && host.hasAttribute('data-flow-visible')) paintRibbon(entry);
      }
    }
    ensureFrame();
  }
  function ensureFrame() {
    if (frame || !playing()) return;
    for (const [host,entry] of layers) {
      if (entry.canvas && host.hasAttribute('data-flow-visible')) {
        frame = requestAnimationFrame(animate);
        return;
      }
    }
    drawnAt = 0;
  }

  function refreshPlayback() {
    root.classList.toggle('flow-playing', playing());
    if (!playing()) {
      cancelAnimationFrame(frame);
      frame = drawnAt = 0;
    }
    const enabled = !paused && !reduced.matches;
    for (const {button, status} of controls.values()) {
      button.setAttribute('aria-pressed', String(enabled));
      button.setAttribute('aria-disabled', String(reduced.matches));
      button.title = reduced.matches ? '系统已开启减少动态效果' : enabled ? '暂停星河流动' : '继续星河流动';
      const label = enabled ? '流动' : '静止';
      if (status.textContent !== label) status.textContent = label;
    }
    ensureFrame();
  }

  function scan() {
    queued = 0;
    for (const [host, entry] of layers) if (!host.isConnected) {
      visibility?.unobserve(entry.workPanel ? entry.canvas : host);
      resize?.unobserve(host);
      layers.delete(host);
    } else {
      // The workbench replaces its contents when a different project is opened.
      if (entry.backdrop && entry.backdrop.parentElement !== host) {
        host.prepend(entry.backdrop);
        if (entry.canvas) size(entry);
      }
      updateVisibility(host, entry);
    }
    for (const [header] of controls) if (!header.isConnected) controls.delete(header);
    for (const host of document.querySelectorAll(surfaces)) {
      if (!layers.has(host)) setup(host);
    }
    for (const header of document.querySelectorAll(headers)) if (!controls.has(header)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn flow-toggle';
      button.setAttribute('aria-label','星河动效');
      button.innerHTML = '星河<span class="flow-toggle-state"></span>';
      button.addEventListener('click', () => {
        if (reduced.matches) return;
        paused = !paused;
        try { localStorage.setItem(storageKey, paused ? 'paused' : 'playing'); } catch {}
        refreshPlayback();
      });
      header.append(button);
      controls.set(header, {button, status:button.querySelector('.flow-toggle-state')});
    }
    root.classList.add('flow-ready');
    refreshPlayback();
  }
  function schedule() {
    if (!queued) queued = requestAnimationFrame(scan);
  }

  scan();
  new MutationObserver(schedule).observe(document.body, {
    subtree:true, childList:true, attributes:true, attributeFilter:['hidden','inert'],
  });
  document.addEventListener('scroll', event => {
    const host = event.target;
    const entry = layers.get(host);
    if (entry) compensate(host, entry);
  }, {capture:true, passive:true});
  document.addEventListener('visibilitychange', refreshPlayback);
  reduced.addEventListener('change', refreshPlayback);
})();
