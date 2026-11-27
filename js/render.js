/* Blocky "Minecraft-like" pixel renderer. Everything is drawn with rects. */
(function () {
  'use strict';

  var W = 540;
  var H = 810;
  var GROUND_H = 46;

  function block(ctx, x, y, w, h, base, light, dark) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    ctx.fillStyle = base;
    ctx.fillRect(x, y, w, h);
    if (light && h > 3) {
      ctx.fillStyle = light;
      ctx.fillRect(x, y, w, Math.max(2, Math.floor(h * 0.16)));
      ctx.fillRect(x, y, Math.max(2, Math.floor(w * 0.16)), h);
    }
    if (dark && h > 3) {
      ctx.fillStyle = dark;
      ctx.fillRect(x, y + h - Math.max(2, Math.floor(h * 0.16)), w, Math.max(2, Math.floor(h * 0.16)));
      ctx.fillRect(x + w - Math.max(2, Math.floor(w * 0.16)), y, Math.max(2, Math.floor(w * 0.16)), h);
    }
  }

  function rect(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function shade(hex, amount) {
    var c = hex.replace('#', '');
    if (c.length !== 6) return hex;
    var r = parseInt(c.substring(0, 2), 16);
    var g = parseInt(c.substring(2, 4), 16);
    var b = parseInt(c.substring(4, 6), 16);
    r = Math.max(0, Math.min(255, r + amount));
    g = Math.max(0, Math.min(255, g + amount));
    b = Math.max(0, Math.min(255, b + amount));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  function sun(ctx, x, y, size, color) {
    var s = Math.floor(size / 4);
    rect(ctx, x - s * 2, y - s, s * 4, s * 2, color);
    rect(ctx, x - s, y - s * 2, s * 2, s * 4, color);
    rect(ctx, x - s * 2 + 3, y - s * 2 + 3, s * 4 - 6, s * 4 - 6, color);
  }

  function drawSky(ctx, theme) {
    var grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, theme.skyTop);
    grad.addColorStop(0.55, theme.skyMid);
    grad.addColorStop(1, theme.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  }

  function farEarth(ctx, theme) {
    // Giant's feet and burning city ruins.
    rect(ctx, 30, 190, 90, 420, theme.far);
    rect(ctx, 18, 560, 118, 52, theme.mid);
    rect(ctx, 410, 150, 105, 470, theme.far);
    rect(ctx, 398, 555, 130, 55, theme.mid);
    rect(ctx, 60, 130, 60, 70, theme.mid);
    rect(ctx, 440, 100, 48, 65, theme.mid);
    for (var i = 0; i < 8; i++) {
      var bx = 150 + i * 30;
      var bh = 60 + (i % 3) * 34;
      rect(ctx, bx, H - GROUND_H - bh, 24, bh, theme.mid);
      if (i % 2 === 0) rect(ctx, bx + 6, H - GROUND_H - bh + 12, 5, 5, theme.accent);
    }
    for (var s = 0; s < 3; s++) {
      var sx = 112 + s * 170;
      for (var k = 0; k < 7; k++) {
        rect(ctx, sx + (k % 2) * 12 - 6, 250 - k * 28, 34 - (k % 2) * 8, 20, theme.far);
      }
    }
  }

  function farDragon(ctx, theme) {
    // Jagged teeth-mountains and a coiled dragon silhouette.
    for (var i = 0; i < 9; i++) {
      var px = i * 66 - 20;
      var ph = 150 + (i % 3) * 80;
      rect(ctx, px, H - GROUND_H - ph, 62, ph, theme.far);
      rect(ctx, px + 18, H - GROUND_H - ph - 46, 26, 46, theme.far);
    }
    for (var c = 0; c < 6; c++) {
      var cx = 70 + c * 74;
      var cy = 300 + Math.sin(c * 1.3) * 90;
      rect(ctx, cx, cy, 74, 34, theme.mid);
      rect(ctx, cx + 24, cy - 22, 30, 22, theme.mid);
    }
    rect(ctx, 360, 238, 80, 54, theme.mid);
    rect(ctx, 428, 252, 38, 24, theme.mid);
    rect(ctx, 405, 254, 8, 8, theme.accent);
    for (var l = 0; l < 5; l++) {
      rect(ctx, 40 + l * 110, H - GROUND_H - 12 - l * 4, 70, 6, theme.accent);
    }
  }

  function farSkull(ctx, theme) {
    // Skull-shaped island and palm silhouettes.
    rect(ctx, 110, 300, 320, 200, theme.far);
    rect(ctx, 150, 260, 240, 60, theme.far);
    rect(ctx, 190, 230, 160, 50, theme.far);
    rect(ctx, 160, 355, 78, 72, theme.skyMid);
    rect(ctx, 300, 355, 78, 72, theme.skyMid);
    rect(ctx, 245, 440, 52, 40, theme.mid);
    for (var t = 0; t < 6; t++) {
      rect(ctx, 244 + t * 9, 478, 6, 32, theme.mid);
    }
    for (var p = 0; p < 4; p++) {
      var px = 30 + p * 150;
      rect(ctx, px, H - GROUND_H - 105, 12, 105, theme.mid);
      rect(ctx, px - 36, H - GROUND_H - 120, 84, 12, theme.mid);
      rect(ctx, px - 24, H - GROUND_H - 136, 60, 12, theme.mid);
      rect(ctx, px - 12, H - GROUND_H - 150, 36, 12, theme.mid);
    }
    rect(ctx, 0, H - GROUND_H - 44, W, 44, theme.far);
  }

  function drawGround(ctx, theme, scroll) {
    var top = H - GROUND_H;
    rect(ctx, 0, top, W, 8, theme.groundTop);
    rect(ctx, 0, top + 8, W, GROUND_H - 8, theme.ground);
    var offset = Math.floor(scroll % 32);
    for (var x = -32; x < W + 32; x += 32) {
      var tx = x - offset;
      rect(ctx, tx + 2, top + 12, 28, 3, shade(theme.ground, 22));
      rect(ctx, tx + 18, top + 28, 12, 3, shade(theme.ground, -24));
      if (theme.obstacle === 'missile') rect(ctx, tx + 6, top + 20, 9, 9, '#5e4330');
      if (theme.obstacle === 'radar') rect(ctx, tx + 8, top + 22, 14, 6, '#2c5a4c');
      if (theme.obstacle === 'sam') rect(ctx, tx + 4, top + 18, 20, 5, '#247b8a');
    }
  }

  function drawBackground(ctx, themeIndex, theme, scroll, time) {
    drawSky(ctx, theme);
    sun(ctx, 420, 150, 96, theme.sun);
    ctx.globalAlpha = 0.28;
    if (themeIndex === 0) farEarth(ctx, theme);
    else if (themeIndex === 1) farDragon(ctx, theme);
    else farSkull(ctx, theme);
    ctx.globalAlpha = 1;
    drawGround(ctx, theme, scroll);
  }

  function drawPlane(ctx, p) {
    ctx.save();
    ctx.translate(Math.round(p.x), Math.round(p.y));
    ctx.rotate(p.angle || 0);
    var flame = p.flame || 0;
    if (flame > 0) {
      rect(ctx, -38, -5, 12, 10, '#ffd25a');
      rect(ctx, -38 - flame * 16, -3, flame * 16 + 4, 6, '#ff6a2a');
    }
    // tail fin
    block(ctx, -24, -21, 9, 17, '#b9c2c9', '#e4eaee', '#6b757d');
    rect(ctx, -22, -17, 5, 5, '#d94b45');
    // chicken wings: layered blocky feathers with golden tips
    block(ctx, -6, -11, 18, 11, '#f0ede1', '#ffffff', '#c6c0ae');
    block(ctx, -11, -19, 9, 10, '#e8e5d7', '#ffffff', '#beb8a5');
    block(ctx, -4, -25, 11, 16, '#f6f4ea', '#ffffff', '#cfc9b6');
    block(ctx, 5, -21, 10, 13, '#ece9dc', '#ffffff', '#c2bcaa');
    rect(ctx, -11, -19, 9, 3, '#f7d774');
    rect(ctx, -4, -25, 11, 4, '#f7d774');
    rect(ctx, 5, -21, 10, 3, '#f7d774');
    rect(ctx, -2, -20, 3, 11, '#d6d0bd');

    block(ctx, -6, 0, 18, 11, '#f0ede1', '#ffffff', '#c6c0ae');
    block(ctx, -11, 9, 9, 10, '#e8e5d7', '#ffffff', '#beb8a5');
    block(ctx, -4, 9, 11, 16, '#f6f4ea', '#ffffff', '#cfc9b6');
    block(ctx, 5, 8, 10, 13, '#ece9dc', '#ffffff', '#c2bcaa');
    rect(ctx, -11, 16, 9, 3, '#f7d774');
    rect(ctx, -4, 22, 11, 3, '#f7d774');
    rect(ctx, 5, 18, 10, 3, '#f7d774');
    rect(ctx, -2, 9, 3, 11, '#d6d0bd');
    // fuselage
    block(ctx, -28, -7, 50, 14, '#c2ccd3', '#eef3f6', '#77828b');
    rect(ctx, -26, -3, 44, 3, '#ffffff');
    rect(ctx, -12, 4, 28, 2, '#8a959e');
    // nose, stepped
    block(ctx, 22, -5, 9, 10, '#b6c0c8', '#e2e9ee', '#69737c');
    block(ctx, 31, -3, 7, 6, '#9aa5ad', '#d0d8de', '#5b656d');
    rect(ctx, 38, -1, 3, 2, '#3d454b');
    // cockpit
    block(ctx, 0, -6, 14, 7, '#1e5368', '#46a3bf', '#0b2b38');
    rect(ctx, 3, -4, 5, 2, '#8de3ff');
    // markings
    rect(ctx, -20, -1, 8, 3, '#d94b45');
    rect(ctx, -10, 1, 6, 2, '#d94b45');
    ctx.restore();
  }

  function missileBody(ctx, x, y0, y1, theme, noseAt) {
    var w = 56;
    var cx = x + w / 2;
    var bodyW = 36;
    var bx = cx - bodyW / 2;
    var noseH = 26;
    var bodyTop = y0;
    var bodyBottom = y1;
    if (noseAt === 'top') bodyTop = y0 + noseH;
    else bodyBottom = y1 - noseH;
    block(ctx, bx, bodyTop, bodyW, Math.max(0, bodyBottom - bodyTop), '#d9dee2', '#ffffff', '#87929a');
    var seg = 34;
    for (var y = bodyTop + 6; y < bodyBottom - 6; y += seg) {
      rect(ctx, bx, y, bodyW, 8, '#c8453e');
      rect(ctx, bx + 3, y + 9, bodyW - 6, 3, '#7d858c');
    }
    // fins near the gap end
    var finY = noseAt === 'top' ? bodyTop - 8 : bodyBottom - 2;
    block(ctx, x + 2, finY, w - 4, 10, '#a8b0b7', '#dfe5e9', '#6b747b');
    // stepped nose pointing at the gap
    if (noseAt === 'top') {
      block(ctx, cx - 14, y0 + 8, 28, 18, '#c8453e', '#f0786a', '#832c2a');
      block(ctx, cx - 9, y0, 18, 12, '#e5e9ec', '#ffffff', '#9aa2a8');
      rect(ctx, cx - 4, y0, 8, 8, theme.accent);
    } else {
      block(ctx, cx - 14, y1 - 26, 28, 18, '#c8453e', '#f0786a', '#832c2a');
      block(ctx, cx - 9, y1 - 12, 18, 12, '#e5e9ec', '#ffffff', '#9aa2a8');
      rect(ctx, cx - 4, y1 - 8, 8, 8, theme.accent);
    }
  }

  function radarBody(ctx, x, y0, y1, theme, noseAt) {
    var w = 56;
    var cx = x + w / 2;
    var bodyTop = noseAt === 'top' ? y0 + 30 : y0;
    var bodyBottom = noseAt === 'top' ? y1 : y1 - 30;
    block(ctx, cx - 13, bodyTop, 26, Math.max(0, bodyBottom - bodyTop), '#6e7d82', '#a4b4b8', '#3b474b');
    for (var y = bodyTop + 10; y < bodyBottom - 8; y += 30) {
      rect(ctx, cx - 22, y, 44, 5, '#4f5f63');
      rect(ctx, cx - 18, y + 6, 36, 3, '#3b474b');
    }
    var dishY = noseAt === 'top' ? y0 + 4 : y1 - 34;
    block(ctx, cx - 25, dishY, 50, 12, '#9fb6b1', '#d8e8e2', '#5b6d68');
    block(ctx, cx - 17, dishY - 10, 34, 10, '#7f9a94', '#bdd4cd', '#475c57');
    rect(ctx, cx - 5, dishY + 2, 10, 8, theme.accent);
    rect(ctx, cx - 2, noseAt === 'top' ? y0 - 8 : y1 - 8, 4, 8, theme.accent);
  }

  function samBody(ctx, x, y0, y1, theme, noseAt) {
    var w = 56;
    var cx = x + w / 2;
    var bodyTop = noseAt === 'top' ? y0 + 34 : y0;
    var bodyBottom = noseAt === 'top' ? y1 : y1 - 34;
    block(ctx, cx - 14, bodyTop, 28, Math.max(0, bodyBottom - bodyTop), '#7b6f62', '#a99b88', '#4a423a');
    for (var y = bodyTop + 12; y < bodyBottom - 6; y += 36) {
      rect(ctx, cx - 20, y, 40, 6, '#51483f');
      rect(ctx, cx - 4, y + 8, 8, 8, '#2f2a26');
    }
    var capY = noseAt === 'top' ? y0 + 2 : y1 - 36;
    block(ctx, x + 2, capY, w - 4, 34, '#4c463f', '#716758', '#29251f');
    for (var i = 0; i < 3; i++) {
      var tx = x + 7 + i * 14;
      if (noseAt === 'top') {
        block(ctx, tx, capY - 10, 9, 32, '#d05a48', '#f48772', '#853328');
        rect(ctx, tx + 3, capY - 14, 3, 6, theme.accent);
      } else {
        block(ctx, tx, capY + 12, 9, 30, '#d05a48', '#f48772', '#853328');
        rect(ctx, tx + 3, capY + 42, 3, 6, theme.accent);
      }
    }
  }

  function drawObstacle(ctx, o, theme) {
    var gapTop = o.gapY - o.gap / 2;
    var gapBottom = o.gapY + o.gap / 2;
    var ground = H - GROUND_H;
    var types = { missile: missileBody, radar: radarBody, sam: samBody };
    var fn = types[theme.obstacle] || missileBody;
    if (gapTop > 4) fn(ctx, o.x, -4, gapTop, theme, 'bottom');
    if (gapBottom < ground) fn(ctx, o.x, gapBottom, ground, theme, 'top');
    // edge markers so the gap is readable
    rect(ctx, o.x, gapTop - 4, o.w, 4, theme.accent);
    rect(ctx, o.x, gapBottom, o.w, 4, theme.accent);
  }

  function drawHoming(ctx, m, time) {
    var trailLen = 18;
    for (var i = 1; i <= 4; i++) {
      ctx.globalAlpha = 0.16 * (5 - i);
      rect(ctx, m.x - Math.cos(m.angle) * i * trailLen - 4, m.y - Math.sin(m.angle) * i * trailLen - 4, 8, 8, i % 2 ? '#ffb347' : '#ff6a2a');
    }
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(Math.round(m.x), Math.round(m.y));
    ctx.rotate(m.angle);
    rect(ctx, -14, -3, 8, 6, '#ff7a2a');
    block(ctx, -10, -5, 20, 10, '#d8dee3', '#ffffff', '#7d878e');
    block(ctx, 10, -3, 9, 6, m.guided ? '#ff3b30' : '#aeb8c0', m.guided ? '#ff9a8f' : '#e6ecef', '#8d2f2a');
    rect(ctx, -8, -11, 10, 6, '#9aa4ab');
    rect(ctx, -8, 5, 10, 6, '#9aa4ab');
    rect(ctx, 14, -2, 4, 4, m.guided ? '#fff2a8' : '#d8dee3');
    ctx.restore();
  }

  function drawChickenBadge(ctx, x, y, time) {
    var bob = Math.sin(time * 4) * 3;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y + bob));
    ctx.globalAlpha = 0.22 + 0.12 * Math.sin(time * 6);
    rect(ctx, -18, -18, 36, 36, '#fff2a8');
    ctx.globalAlpha = 1;
    // pin backing
    rect(ctx, -14, -12, 28, 24, '#899198');
    // body and head
    block(ctx, -12, -10, 24, 20, '#fffdf4', '#ffffff', '#d3cdbb');
    block(ctx, -8, -15, 16, 8, '#fffdf4', '#ffffff', '#d3cdbb');
    // red comb
    rect(ctx, -6, -19, 4, 6, '#d94b45');
    rect(ctx, -1, -21, 4, 8, '#d94b45');
    rect(ctx, 4, -19, 4, 6, '#d94b45');
    // beak and eye
    rect(ctx, 8, -13, 7, 4, '#f7c948');
    rect(ctx, 10, -9, 4, 3, '#e0a92f');
    rect(ctx, 3, -12, 3, 3, '#20252a');
    // wing, tail and feet
    rect(ctx, -8, -2, 9, 8, '#eee9d8');
    rect(ctx, -6, 6, 6, 3, '#d3cdbb');
    rect(ctx, -16, -6, 4, 11, '#f0ede1');
    rect(ctx, -18, -3, 4, 6, '#e0dac7');
    rect(ctx, -3, 10, 3, 5, '#f7c948');
    rect(ctx, 3, 10, 3, 5, '#f7c948');
    ctx.restore();
  }

  function drawParticle(ctx, p) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    rect(ctx, p.x, p.y, p.size, p.size, p.color);
    ctx.globalAlpha = 1;
  }

  window.Renderer = {
    W: W,
    H: H,
    GROUND_H: GROUND_H,
    block: block,
    rect: rect,
    shade: shade,
    drawBackground: drawBackground,
    drawObstacle: drawObstacle,
    drawPlane: drawPlane,
    drawHoming: drawHoming,
    drawChickenBadge: drawChickenBadge,
    drawParticle: drawParticle
  };
})();
