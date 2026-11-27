/* Static vertical obstacles: missiles, radars or SAM sites depending on theme. */
(function () {
  'use strict';

  var list = [];
  var spawnTimer = 0;
  var scroll = 0;

  function reset() {
    list.length = 0;
    spawnTimer = 1.1;
    scroll = 0;
  }

  function spawn(cfg, groundY) {
    var minY = cfg.gap / 2 + 105;
    var maxY = groundY - cfg.gap / 2 - 90;
    if (maxY < minY) maxY = minY;
    var gapY = minY + Math.random() * (maxY - minY);
    var hasChicken = Math.random() < 0.32;
    list.push({
      x: Renderer.W + 24,
      w: 56,
      gap: cfg.gap,
      gapY: gapY,
      passed: false,
      wobble: Math.random() * Math.PI * 2,
      chicken: hasChicken ? {
        taken: false,
        offsetY: (Math.random() * 2 - 1) * Math.max(0, cfg.gap / 2 - 26),
        phase: Math.random() * Math.PI * 2
      } : null
    });
  }

  function update(dt, cfg, playerX, groundY) {
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawn(cfg, groundY);
      spawnTimer = cfg.spacing / cfg.speed;
    }
    var passedNow = 0;
    for (var i = list.length - 1; i >= 0; i--) {
      var o = list[i];
      o.x -= cfg.speed * dt;
      scroll += cfg.speed * dt;
      if (!o.passed && o.x + o.w < playerX) {
        o.passed = true;
        passedNow++;
      }
      if (o.x + o.w < -30) list.splice(i, 1);
    }
    return passedNow;
  }

  function collide(box) {
    for (var i = 0; i < list.length; i++) {
      var o = list[i];
      if (box.x + box.w < o.x || box.x > o.x + o.w) continue;
      var top = o.gapY - o.gap / 2;
      var bottom = o.gapY + o.gap / 2;
      if (box.y < top || box.y + box.h > bottom) return o;
    }
    return null;
  }

  function collectChicken(box, time) {
    for (var i = 0; i < list.length; i++) {
      var o = list[i];
      if (!o.chicken || o.chicken.taken) continue;
      var cx = o.x + o.w / 2;
      var cy = o.gapY + o.chicken.offsetY + Math.sin(time * 4 + o.chicken.phase) * 3;
      var nx = Math.max(box.x, Math.min(cx, box.x + box.w));
      var ny = Math.max(box.y, Math.min(cy, box.y + box.h));
      var dx = cx - nx;
      var dy = cy - ny;
      if (dx * dx + dy * dy <= 18 * 18) {
        o.chicken.taken = true;
        return { x: cx, y: cy };
      }
    }
    return null;
  }

  function draw(ctx, theme, time) {
    for (var i = 0; i < list.length; i++) {
      var o = list[i];
      Renderer.drawObstacle(ctx, o, theme);
      if (o.chicken && !o.chicken.taken) {
        Renderer.drawChickenBadge(ctx, o.x + o.w / 2, o.gapY + o.chicken.offsetY + Math.sin(time * 4 + o.chicken.phase) * 3, time + o.chicken.phase);
      }
    }
  }

  window.Obstacles = {
    reset: reset,
    update: update,
    collide: collide,
    collectChicken: collectChicken,
    draw: draw,
    getScroll: function () { return scroll; },
    count: function () { return list.length; },
    list: function () { return list; }
  };
})();
