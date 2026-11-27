/* Theme and difficulty configuration. A new theme every 5 levels. */
(function () {
  'use strict';

  var THEMES = [
    {
      name: 'EARTH UNDER SIEGE',
      sub: 'GIANT ASSAULT',
      skyTop: '#1b0c12', skyMid: '#7a2d18', skyBottom: '#d98438',
      sun: '#ffc25c', far: '#3a1c1b', mid: '#261318',
      ground: '#4a3428', groundTop: '#6b4a32',
      accent: '#ff8a4c', obstacle: 'missile'
    },
    {
      name: "DRAGON'S DENT",
      sub: 'HUNTER SECTOR',
      skyTop: '#07141c', skyMid: '#14535c', skyBottom: '#3fa08f',
      sun: '#9ff5d0', far: '#14404a', mid: '#0c2730',
      ground: '#1e3a35', groundTop: '#2c5a4c',
      accent: '#5effc4', obstacle: 'radar'
    },
    {
      name: 'SKULL ISLAND',
      sub: 'STRAW HAT WATERS',
      skyTop: '#241036', skyMid: '#a63d63', skyBottom: '#f2a05a',
      sun: '#ffe08a', far: '#5a3048', mid: '#331b32',
      ground: '#164858', groundTop: '#247b8a',
      accent: '#ffd166', obstacle: 'sam'
    }
  ];

  var OBSTACLES_PER_LEVEL = 10;

  function configFor(level) {
    var n = Math.max(1, level | 0);
    var themeIndex = Math.floor((n - 1) / 5) % THEMES.length;
    var step = n - 1;
    return {
      level: n,
      themeIndex: themeIndex,
      theme: THEMES[themeIndex],
      speed: Math.min(280, 138 + Math.min(step, 22) * 6.5),
      gap: Math.max(148, 228 - Math.min(step, 18) * 5),
      spacing: Math.max(185, 248 - Math.min(step, 16) * 4),
      homingInterval: Math.max(2.3, 6.4 - Math.min(step, 20) * 0.21),
      homingSpeed: Math.min(315, 165 + Math.min(step, 22) * 7),
      homingTurn: Math.min(2.5, 1.7 + step * 0.035),
      obstaclesPerLevel: OBSTACLES_PER_LEVEL
    };
  }

  window.Levels = {
    themes: THEMES,
    obstaclesPerLevel: OBSTACLES_PER_LEVEL,
    configFor: configFor
  };
})();
