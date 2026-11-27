/* Ground-launched missiles: only 10% actually hunt the player; the rest fly a predictable path. */
(function () {
  'use strict';

  var list = [];
  var timer = 0;

  function reset(firstDelay) {
    list.length = 0;
    timer = firstDelay || 5;
  }

  function wrapAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function spawn(cfg, player, groundY) {
    // 10% of launches are guided. The other 90% fly straight past the plane
    // and stop at a modest altitude, so they are easy to read and dodge.
    var guided = Math.random() < 0.10;
    var offset;
    if (guided) {
      offset = Math.random() * 300 - 150;
    } else {
      var side = Math.random() < 0.5 ? -1 : 1;
      offset = side * (75 + Math.random() * 95);
    }
    var sx = Math.max(45, Math.min(Renderer.W - 45, player.x + offset));
    var angle = -Math.PI / 2 + (Math.random() * 0.36 - 0.18);
    list.push({
      x: sx,
      y: groundY - 2,
      angle: angle,
      cruiseAngle: angle,
      guided: guided,
      ceiling: guided ? Math.max(100, groundY - 560) : groundY - (230 + Math.random() * 170),
      spent: false,
      speed: cfg.homingSpeed * (guided ? 0.55 : 0.42),
      maxSpeed: cfg.homingSpeed * (guided ? 1 : 0.7),
      life: 0
    });
  }

  function update(dt, cfg, player, groundY) {
    timer -= dt;
    if (timer <= 0) {
      spawn(cfg, player, groundY);
      timer = cfg.homingInterval * (0.85 + Math.random() * 0.35);
      AudioFX.launch();
    }
    for (var i = list.length - 1; i >= 0; i--) {
      var m = list[i];
      m.life += dt;

      if (!m.spent && m.y <= m.ceiling) {
        // Reached its altitude limit: nose over and fall away, no more chasing.
        m.y = m.ceiling;
        m.spent = true;
        m.angle = Math.PI / 2;
        m.speed *= 0.65;
      }

      var desired;
      var turnRate;
      if (m.spent) {
        desired = Math.PI / 2;
        turnRate = cfg.homingTurn * 0.4;
      } else if (m.guided) {
        desired = Math.atan2(player.y - m.y, player.x - m.x);
        turnRate = cfg.homingTurn;
      } else {
        desired = m.cruiseAngle;
        turnRate = cfg.homingTurn * 0.15;
      }
      var diff = wrapAngle(desired - m.angle);
      var maxTurn = turnRate * dt;
      m.angle += Math.max(-maxTurn, Math.min(maxTurn, diff));
      m.speed = Math.min(m.maxSpeed, m.speed + m.maxSpeed * dt * 0.7);
      m.x += Math.cos(m.angle) * m.speed * dt;
      m.y += Math.sin(m.angle) * m.speed * dt;

      if (m.y > groundY + 20 || m.y < -90 || m.x < -90 || m.x > Renderer.W + 90 || m.life > 9) {
        list.splice(i, 1);
      }
    }
  }

  function collide(box) {
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      var nx = Math.max(box.x, Math.min(m.x, box.x + box.w));
      var ny = Math.max(box.y, Math.min(m.y, box.y + box.h));
      var dx = m.x - nx;
      var dy = m.y - ny;
      if (dx * dx + dy * dy <= 12 * 12) return m;
    }
    return null;
  }

  function remove(missile) {
    var i = list.indexOf(missile);
    if (i >= 0) list.splice(i, 1);
  }

  function draw(ctx, time) {
    for (var i = 0; i < list.length; i++) Renderer.drawHoming(ctx, list[i], time);
  }

  window.Missiles = {
    reset: reset,
    update: update,
    collide: collide,
    remove: remove,
    draw: draw,
    list: function () { return list; }
  };
})();
