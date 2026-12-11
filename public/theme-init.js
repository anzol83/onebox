// Applies the saved theme before first paint to avoid a flash of the wrong theme.
// Loaded as a blocking external script so the Content-Security-Policy needs no inline scripts.
(function () {
  try {
    var key = document.documentElement.getAttribute('data-storage-key') || 'onebox:preferences';
    var saved = JSON.parse(localStorage.getItem(key) || '{}');
    var theme = (saved.state && saved.state.theme) || 'system';
    if (theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.documentElement.classList.add('dark');
    }
  } catch (e) {
    /* storage unavailable: fall back to light theme */
  }
})();
