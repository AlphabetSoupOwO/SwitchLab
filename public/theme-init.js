(function () {
  try {
    var t = localStorage.getItem('switchlab_theme_v1');
    var isDark = t !== 'light';
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', isDark ? '#0B0D10' : '#D4DBE3');
    }
  } catch (e) {
    // Ignore storage access errors in restricted frames
  }
})();
