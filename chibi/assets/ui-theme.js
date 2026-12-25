// Apply the saved appearance before the stylesheet paints the page.
(() => {
  const key = 'chibi-ui-theme-v1';
  const system = matchMedia('(prefers-color-scheme: dark)');
  let choice;
  try { choice = localStorage.getItem(key); } catch { }
  if (!['light', 'dark'].includes(choice)) choice = null;

  function apply() {
    const dark = (choice || (system.matches ? 'dark' : 'light')) === 'dark';
    document.documentElement.dataset.uiTheme = dark ? 'dark' : 'light';
    const button = document.getElementById('ui-theme-toggle');
    if (!button) return;
    const next = dark ? 'light' : 'dark';
    button.setAttribute('aria-label', `切换到${dark ? '浅色' : '深色'}模式`);
    button.title = `切换到${dark ? '浅色' : '深色'}模式`;
    document.getElementById('ui-theme-label').textContent = dark ? '浅色模式' : '深色模式';
  }

  apply();
  system.addEventListener('change', () => { if (!choice) apply(); });
  document.addEventListener('DOMContentLoaded', () => {
    apply();
    document.getElementById('ui-theme-toggle').addEventListener('click', () => {
      choice = document.documentElement.dataset.uiTheme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(key, choice); } catch { }
      apply();
    });
  });
})();
