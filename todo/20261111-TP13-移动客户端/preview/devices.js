(() => {
  const presets = [
    {
      id: 'xiaomi-17', name: '小米 17', panelWidth: 1220, panelHeight: 2656, exampleWidth: 412,
      source: 'https://www.mi.com/global/product/xiaomi-17/specs/'
    },
    {
      id: 'iphone-17', name: 'iPhone 17', panelWidth: 1206, panelHeight: 2622, pixelScale: 3,
      source: 'https://www.apple.com/iphone-17/specs/'
    },
    {
      id: 'iphone-17-pro-max', name: 'iPhone 17 Pro Max', panelWidth: 1320, panelHeight: 2868, pixelScale: 3,
      source: 'https://support.apple.com/en-us/125091'
    }
  ];
  const select = document.querySelector('#device-preset');
  const stage = document.querySelector('.stage');
  const fit = stage.querySelector('.device-fit');
  const spec = document.querySelector('#device-spec');
  const compact = matchMedia('(max-width: 43rem)');
  const visual = window.visualViewport;
  let width;
  let height;
  let frame;

  function resize() {
    frame = 0;
    if (compact.matches) {
      // Safari's keyboard can shrink the visual viewport while the layout viewport is unchanged.
      if (visual && Math.abs(visual.scale - 1) < 0.01) {
        fit.style.setProperty('--device-live-height', visual.height + 'px');
      } else {
        fit.style.removeProperty('--device-live-height');
      }
      return;
    }
    if (!stage.clientWidth) return;

    const css = getComputedStyle(stage);
    const number = value => Number.parseFloat(value) || 0;
    const areaWidth = stage.clientWidth - number(css.paddingLeft) - number(css.paddingRight);
    const viewport = window.innerHeight;
    // When the preview is below the fold, it can still occupy a full viewport once scrolled into view.
    const stageTop = stage.getBoundingClientRect().top + window.scrollY;
    const headerHeight = document.querySelector('.board-head').getBoundingClientRect().height;
    const above = stageTop < viewport / 2 ? stageTop : headerHeight;
    const furniture = number(css.paddingTop) + number(css.paddingBottom) + number(css.rowGap)
      + number(css.borderTopWidth) + number(css.borderBottomWidth) + spec.offsetHeight;
    const areaHeight = Math.max(1, viewport - above - furniture);
    const scale = Math.min(1, areaWidth / width, areaHeight / height);
    if (scale <= 0) return;
    fit.style.setProperty('--device-scale', scale);
    fit.style.setProperty('--device-display-width', width * scale + 'px');
    fit.style.setProperty('--device-display-height', height * scale + 'px');
  }

  function scheduleResize() {
    if (!frame) frame = requestAnimationFrame(resize);
  }

  function choose() {
    const preset = presets.find(device => device.id === select.value);
    width = preset.exampleWidth || preset.panelWidth / preset.pixelScale;
    height = Math.round(width * preset.panelHeight / preset.panelWidth);
    fit.style.setProperty('--device-logical-width', width + 'px');
    fit.style.setProperty('--device-logical-height', height + 'px');
    const logical = document.createElement('span');
    logical.textContent = preset.exampleWidth
      ? `逻辑画布 ${width} × ${height} CSS px（估算）`
      : `逻辑屏幕 ${width} × ${height} pt（@${preset.pixelScale}x）`;
    const panel = document.createElement('span');
    panel.append(`面板 ${preset.panelWidth} × ${preset.panelHeight} px · `);
    const link = document.createElement('a');
    link.href = preset.source;
    link.target = '_blank';
    link.rel = 'noreferrer';
    link.textContent = '官方规格';
    link.setAttribute('aria-label', preset.name + ' 官方屏幕规格（新窗口）');
    panel.append(link);
    spec.replaceChildren(logical, panel);
    scheduleResize();
  }

  for (const preset of presets) select.add(new Option(preset.name, preset.id));
  select.addEventListener('change', choose);
  const observer = new ResizeObserver(scheduleResize);
  observer.observe(stage);
  observer.observe(spec);
  observer.observe(document.querySelector('.board-head'));
  window.addEventListener('resize', scheduleResize);
  visual?.addEventListener('resize', scheduleResize);
  compact.addEventListener('change', scheduleResize);
  choose();
})();
