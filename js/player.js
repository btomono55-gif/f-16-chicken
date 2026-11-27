/* F-16 flight physics (Flappy-style flap + gravity). */
(function () {
  'use strict';

  var GRAVITY = 1550;
  var FLAP = -480;
  var MAX_FALL = 680;
  var HIT_W = 38;
  var HIT_H = 24;

  function create() {
    return {
      x: 132,
      y: 380,
      vy: 0,
      angle: 0,
      flame: 0,
      invuln: 0,
      hitW: HIT_W,
      hitH: HIT_H
    };
  }

  function update(p, dt, flap) {
    if (flap) {
      p.vy = FLAP;
      p.flame = 1;
    }
    p.vy = Math.min(MAX_FALL, p.vy + GRAVITY * dt);
    p.y += p.vy * dt;

    var target = Math.max(-0.45, Math.min(1.15, p.vy / 620));
    p.angle += (target - p.angle) * Math.min(1, dt * 9);
    p.flame = Math.max(0, p.flame - dt * 4);
    p.invuln = Math.max(0, p.invuln - dt);
  }

  function box(p) {
    return { x: p.x - HIT_W / 2, y: p.y - HIT_H / 2, w: HIT_W, h: HIT_H };
  }

  window.Player = { create: create, update: update, box: box };
})();
