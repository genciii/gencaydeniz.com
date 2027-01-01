/* Light or dark: the system decides, unless you choose. Runs before the first paint. */
const root = document.documentElement;
try { const t = localStorage.getItem('gd-time'); if (t) root.dataset.time = t; } catch {}

addEventListener('DOMContentLoaded', () => {
  document.querySelector('.tools')?.removeAttribute('hidden');
  const button = document.getElementById('time');
  if (!button) return;
  const dark = () => root.dataset.time ? root.dataset.time === 'night' : matchMedia('(prefers-color-scheme: dark)').matches;
  const label = () => { button.textContent = dark() ? 'Change to light' : 'Change to dark'; };
  button.onclick = () => {
    root.dataset.time = dark() ? 'day' : 'night';
    try { localStorage.setItem('gd-time', root.dataset.time); } catch {}
    label();
  };
  label();
});
