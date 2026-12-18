(function () {
  try {
    var raw = localStorage.getItem('switchlab_theme_v1');
    var theme =
      raw === 'light' || raw === 'mineral'
        ? 'mineral'
        : raw === 'birch'
          ? 'birch'
          : raw === 'moss'
            ? 'moss'
            : 'obsidian';
    var isDark = theme === 'obsidian' || theme === 'moss';
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.dataset.theme = theme;
    var metaColors = {
      obsidian: '#0B0D10',
      mineral: '#D4DBE3',
      birch: '#E4DFD7',
      moss: '#0B1110',
    };
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', metaColors[theme] || '#0B0D10');
    }
  } catch (e) {
    // Ignore storage access errors in restricted frames
  }
})();
