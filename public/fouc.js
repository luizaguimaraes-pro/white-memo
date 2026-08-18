(function() {
  try {
    var match = document.cookie.split('; ').find(function(r){ return r.startsWith('a11y_prefs='); });
    if (!match) return;
    var prefs = JSON.parse(decodeURIComponent(match.slice('a11y_prefs='.length)));
    var root = document.documentElement;
    if (prefs.highContrast)   root.setAttribute('data-high-contrast',   'true');
    if (prefs.reduceMotion)   root.setAttribute('data-reduce-motion',   'true');
    if (prefs.enhancedFocus)  root.setAttribute('data-enhanced-focus',  'true');
    if (prefs.dyslexiaFont)   root.setAttribute('data-dyslexia-font',   'true');
    if (prefs.textSpacing)    root.setAttribute('data-text-spacing',    'true');
    if (prefs.underlineLinks) root.setAttribute('data-underline-links', 'true');
    if (typeof prefs.fontScale === 'number') {
      root.style.setProperty('--a11y-font-scale', String(prefs.fontScale));
    }
  } catch(e) {}
})();
