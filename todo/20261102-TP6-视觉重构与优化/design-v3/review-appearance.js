// The local review and the standalone prototype can use separate file origins.
(() => {
  const root = document.documentElement;
  const query = new URLSearchParams(location.search);
  if (query.get('skin') === 'mobile') root.dataset.skin = 'shadcn';
  if (query.get('review') !== '1' || parent === window) return;

  let previous = root.dataset.theme;
  const targetOrigin = location.protocol === 'file:' ? '*' : location.origin;
  window.addEventListener('message', event => {
    if (event.source !== parent || (targetOrigin !== '*' && event.origin !== targetOrigin)) return;
    const value = event.data;
    if (value?.type === 'menote-desktop-view' && ['home','memo','note','table','spec'].includes(value.view)) {
      const tab = document.querySelector('.ins-tab[data-mode="' + value.view + '"]');
      if (tab && !tab.classList.contains('is-on')) tab.click();
      return;
    }
    if (value?.type !== 'menote-review-appearance' || !['light','dark'].includes(value.theme)) return;
    previous = value.theme;
    root.dataset.theme = value.theme;
  });
  new MutationObserver(() => {
    if (root.dataset.theme === previous) return;
    previous = root.dataset.theme;
    parent.postMessage({type:'menote-desktop-appearance', theme:previous}, targetOrigin);
  }).observe(root, {attributes:true, attributeFilter:['data-theme']});
})();
