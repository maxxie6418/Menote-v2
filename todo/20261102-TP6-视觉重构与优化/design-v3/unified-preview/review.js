(() => {
  const root = document.documentElement;
  const modes = [...document.querySelectorAll('.review-modes a')];
  const desktop = document.querySelector('.desktop-preview');
  const mobile = document.querySelector('.board');
  const frame = document.getElementById('desktop-frame');
  const source = document.getElementById('desktop-source');
  const desktopUrl = new URL(source.href);
  const targetOrigin = location.protocol === 'file:' ? '*' : location.origin;
  const desktopViews = ['home','memo','note','table','spec'];
  const mobileTabs = ['home','memo','notes','profile'];
  let requestedView;

  function updateAppearance() {
    const theme = root.dataset.theme;
    desktopUrl.searchParams.set('theme', theme);
    desktopUrl.searchParams.set('skin', 'mobile');
    source.href = desktopUrl.href;
    if (frame.hasAttribute('src')) {
      frame.contentWindow.postMessage({type:'menote-review-appearance', theme}, targetOrigin);
    }
  }

  function sendView() {
    if (requestedView) frame.contentWindow.postMessage({type:'menote-desktop-view', view:requestedView}, targetOrigin);
  }

  function showMode() {
    const [requested, view, companion] = location.hash.slice(1).split('/');
    const mode = modes.some(link => link.dataset.preview === requested)
      ? requested
      : (matchMedia('(min-width: 75rem)').matches ? 'compare' : 'mobile');
    const focusWillHide = (mode === 'desktop' && mobile.contains(document.activeElement))
      || (mode === 'mobile' && desktop.contains(document.activeElement));
    root.dataset.previewMode = mode;
    desktop.hidden = mode === 'mobile';
    mobile.hidden = mode === 'desktop';
    requestedView = desktopViews.includes(view) && !desktop.hidden ? view : null;
    if (!desktop.hidden && !frame.hasAttribute('src')) {
      const url = new URL(desktopUrl);
      url.searchParams.set('review', '1');
      if (requestedView) url.searchParams.set('v', requestedView);
      frame.src = url.href;
    } else if (frame.hasAttribute('src')) sendView();
    const tab = mode === 'mobile' ? view : mode === 'compare' ? companion : null;
    if (mobileTabs.includes(tab)) mobile.querySelector(`#tabbar [data-tab="${tab}"]`)?.click();
    for (const link of modes) {
      if (link.dataset.preview === mode) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    if (focusWillHide) modes.find(link => link.dataset.preview === mode).focus({preventScroll:true});
  }

  new MutationObserver(updateAppearance).observe(root, {attributes:true, attributeFilter:['data-theme']});
  frame.addEventListener('load', () => { updateAppearance(); sendView(); });
  window.addEventListener('message', event => {
    if (event.source !== frame.contentWindow || (targetOrigin !== '*' && event.origin !== targetOrigin)) return;
    if (event.data?.type === 'menote-desktop-appearance' && ['light','dark'].includes(event.data.theme)
      && event.data.theme !== root.dataset.theme) document.querySelector('.theme-btn').click();
  });
  window.addEventListener('hashchange', showMode);
  updateAppearance();
  showMode();
})();
