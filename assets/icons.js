(function () {
  var P = {
    'arrow-right': '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    'arrow-up': '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
    'flame': '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>'
  };
  window.lucide = window.lucide || {
    createIcons: function (opts) {
      var sw = (opts && opts.attrs && opts.attrs['stroke-width']) || 1.5;
      Array.prototype.forEach.call(document.querySelectorAll('i[data-lucide]'), function (el) {
        var name = el.getAttribute('data-lucide');
        if (!P[name]) return;
        var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        var attrs = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': sw, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'data-lucide': name };
        if (el.getAttribute('aria-hidden')) attrs['aria-hidden'] = el.getAttribute('aria-hidden');
        if (el.getAttribute('class')) attrs['class'] = el.getAttribute('class');
        Object.keys(attrs).forEach(function (k) { svg.setAttribute(k, attrs[k]); });
        svg.innerHTML = P[name];
        el.parentNode.replaceChild(svg, el);
      });
    }
  };
})();
