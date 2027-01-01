/* Remembers the colors that you picked, also on the next page. Without this file you can still pick them, only the memory is gone. */
(() => {
  const root = document.documentElement, dark = matchMedia('(prefers-color-scheme: dark)');
  function show() {
    let pick;
    try { pick = localStorage.colors; } catch {}
    if (pick) root.dataset.colors = pick;
    const button = document.getElementById(pick || (dark.matches ? 'night' : 'day'));
    if (button) button.checked = true;
  }
  show();                                          // before the page is drawn, so nothing flashes
  addEventListener('DOMContentLoaded', show);
  addEventListener('pageshow', show);              // after the back button
  dark.addEventListener('change', show);
  addEventListener('change', e => {
    if (e.target.name != 'colors') return;
    root.dataset.colors = e.target.id;
    try { localStorage.colors = e.target.id; } catch {}
  });
})();
