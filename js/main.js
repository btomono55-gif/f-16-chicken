/* Game loop, states, HUD and input for F16 Flap Siege. */
(function () {
  'use strict';

  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  var W = Renderer.W;
  var H = Renderer.H;
  var groundY = H - Renderer.GROUND_H;
  var HIGH_KEY = 'f16flap_high';

  var state = 'MENU';
  var player = Player.create();
  var cfg = Levels.configFor(1);
  var level = 1;
  var score = 0;
  var lives = 3;
  var passedInLevel = 0;
  var high = loadHigh();
  var time = 0;
  var last = 0;
  var flapQueued = false;
  var shake = 0;
  var restartCooldown = 0;
  var banner = { text: '', sub: '', t: 0 };
  var particles = [];
  var floaters = [];

  function loadHigh() {
    try { return parseInt(localStorage.getItem(HIGH_KEY) || '0', 10) || 0; }
    catch (e) { return 0; }
  }

  function saveHigh(v) {
    try { localStorage.setItem(HIGH_KEY, String(v)); } catch (e) { /* storage optional */ }
  }

  function explode(x, y, count, colors) {
    for (var i = 0; i < count; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = 60 + Math.random() * 210;
      var life = 0.35 + Math.random() * 0.5;
      particles.push({
        x: x, y: y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 50,
        size: 5 + Math.floor(Math.random() * 7),
        color: colors[i % colors.length],
        life: life,
        maxLife: life
      });
    }
  }

  function resetGame() {
    player = Player.create();
    level = 1;
    score = 0;
    lives = 3;
    passedInLevel = 0;
    cfg = Levels.configFor(level);
    Obstacles.reset();
    Missiles.reset(6.5);
    particles.length = 0;
    floaters.length = 0;
    shake = 0;
    flapQueued = true;
    banner = { text: 'LEVEL 1', sub: cfg.theme.name, t: 1.8 };
  }

  function start() {
    AudioFX.init();
    AudioFX.start();
    resetGame();
    state = 'PLAYING';
  }

  function loseLife(x, y, force) {
    if (state !== 'PLAYING' || (!force && player.invuln > 0)) return;
    lives--;
    player.invuln = 1.5;
    explode(x, y, 22, ['#ff8a4c', '#ffd25a', '#d94b45', '#e8eef2']);
    shake = 0.35;
    AudioFX.hit();
    if (lives <= 0) {
      state = 'GAMEOVER';
      AudioFX.over();
      if (score > high) { high = score; saveHigh(high); }
      restartCooldown = 0.8;
    }
  }

  function levelUp() {
    var oldTheme = cfg.themeIndex;
    level++;
    cfg = Levels.configFor(level);
    AudioFX.level();
    var changed = cfg.themeIndex !== oldTheme;
    banner = {
      text: 'LEVEL ' + level,
      sub: changed ? 'NEW SECTOR: ' + cfg.theme.name : cfg.theme.name,
      t: changed ? 2.4 : 1.5
    };
    if (changed) {
      explode(player.x + 70, player.y, 14, [cfg.theme.accent, '#ffffff']);
    }
  }

  function tryCollectChicken() {
    if (state !== 'PLAYING') return null;
    var chicken = Obstacles.collectChicken(Player.box(player), time);
    if (!chicken) return null;
    var label = '+1 LIFE';
    if (lives < 5) lives++;
    else label = 'MAX LIVES';
    explode(chicken.x, chicken.y, 12, ['#fff2a8', '#ffffff', '#f7c948']);
    AudioFX.pickup();
    floaters.push({ text: label, x: chicken.x, y: chicken.y - 12, life: 1.1, maxLife: 1.1 });
    return label;
  }

  function updateParticles(dt) {
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life -= dt;
      p.vy += 420 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0 || p.y > groundY) particles.splice(i, 1);
    }
    for (var j = floaters.length - 1; j >= 0; j--) {
      var f = floaters[j];
      f.life -= dt;
      f.y -= 42 * dt;
      if (f.life <= 0) floaters.splice(j, 1);
    }
  }

  function update(dt) {
    time += dt;
    shake = Math.max(0, shake - dt);
    restartCooldown = Math.max(0, restartCooldown - dt);
    updateParticles(dt);

    if (state === 'MENU') {
      player.y = 390 + Math.sin(time * 2.2) * 12;
      player.angle = Math.sin(time * 2.2) * 0.09;
      player.flame = 0.35;
      return;
    }

    if (state === 'GAMEOVER') {
      player.vy = Math.min(650, player.vy + 900 * dt);
      player.y = Math.min(groundY - player.hitH / 2, player.y + player.vy * dt);
      player.angle = Math.min(1.2, player.angle + dt * 2);
      return;
    }

    var flap = flapQueued;
    flapQueued = false;
    Player.update(player, dt, flap);
    if (flap) AudioFX.flap();

    if (player.y - player.hitH / 2 < 8) {
      player.y = 8 + player.hitH / 2;
      player.vy = 0;
    }
    if (player.y + player.hitH / 2 > groundY) {
      // Hitting the ground always costs a life - no camping on the runway.
      loseLife(player.x, groundY - 6, true);
      if (state === 'PLAYING') {
        player.y = 210;
        player.vy = -80;
        player.angle = 0;
      }
    }

    var passed = Obstacles.update(dt, cfg, player.x, groundY);
    if (passed > 0) {
      score += passed;
      passedInLevel += passed;
      while (state === 'PLAYING' && passedInLevel >= cfg.obstaclesPerLevel) {
        passedInLevel -= cfg.obstaclesPerLevel;
        levelUp();
      }
    }

    Missiles.update(dt, cfg, player, groundY);

    tryCollectChicken();

    if (state === 'PLAYING' && player.invuln <= 0) {
      var hitBox = Player.box(player);
      var obstacle = Obstacles.collide(hitBox);
      if (obstacle) {
        loseLife(player.x, player.y);
      } else {
        var missile = Missiles.collide(hitBox);
        if (missile) {
          explode(missile.x, missile.y, 10, ['#ff8a4c', '#ffffff', '#d94b45']);
          Missiles.remove(missile);
          loseLife(player.x, player.y);
        }
      }
    }

    if (banner.t > 0) banner.t -= dt;
  }

  function text(str, x, y, size, color, align) {
    ctx.font = 'bold ' + size + 'px "Courier New", monospace';
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillText(str, x + 2, y + 2);
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }

  function drawHUD() {
    ctx.fillStyle = 'rgba(8,10,14,0.62)';
    ctx.fillRect(0, 0, W, 54);
    ctx.fillStyle = cfg.theme.accent;
    ctx.fillRect(0, 52, W, 2);

    text('LIVES', 16, 18, 13, '#aab6c0');
    var slots = Math.max(3, lives);
    for (var i = 0; i < slots; i++) {
      var iconX = 16 + i * 20;
      ctx.fillStyle = i < lives ? '#e8f0f5' : '#39424a';
      ctx.fillRect(iconX, 30, 13, 3);
      ctx.fillRect(iconX + 4, 27, 8, 10);
      ctx.fillRect(iconX + 6, 25, 4, 13);
      ctx.fillStyle = i < lives ? '#d94b45' : '#39424a';
      ctx.fillRect(iconX + 2, 33, 4, 3);
    }

    text('LEVEL ' + level, W / 2, 27, 20, '#ffffff', 'center');
    text(cfg.theme.name, W / 2, 44, 10, cfg.theme.accent, 'center');

    text('SCORE', W - 18, 17, 13, '#aab6c0', 'right');
    text(String(score), W - 18, 37, 22, '#ffffff', 'right');
    text('BEST ' + Math.max(high, score), W - 18, 47, 10, cfg.theme.accent, 'right');
  }

  function drawBanner() {
    var a = Math.min(1, banner.t * 1.6);
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(8,10,14,0.75)';
    ctx.fillRect(0, H / 2 - 56, W, 104);
    ctx.fillStyle = cfg.theme.accent;
    ctx.fillRect(120, H / 2 - 56, 300, 3);
    ctx.fillRect(120, H / 2 + 45, 300, 3);
    text(banner.text, W / 2, H / 2 - 14, 40, '#ffffff', 'center');
    text(banner.sub, W / 2, H / 2 + 24, 15, cfg.theme.accent, 'center');
    ctx.globalAlpha = 1;
  }

  function drawMenu() {
    ctx.fillStyle = 'rgba(6,8,12,0.58)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(8,10,14,0.85)';
    ctx.fillRect(40, 210, W - 80, 320);
    ctx.fillStyle = cfg.theme.accent;
    ctx.fillRect(40, 210, W - 80, 5);
    ctx.fillRect(40, 525, W - 80, 5);

    text('F16', W / 2, 272, 62, '#ffffff', 'center');
    text('FLAP SIEGE', W / 2, 326, 34, cfg.theme.accent, 'center');
    text('BLOCKY SKIES / 3 LIVES', W / 2, 372, 14, '#aab6c0', 'center');
    text('TAP / SPACE TO CLIMB', W / 2, 412, 16, '#ffffff', 'center');
    text('DODGE MISSILES & SAM SITES', W / 2, 446, 13, '#aab6c0', 'center');
    text('EVERY 5 LEVELS: NEW SECTOR', W / 2, 476, 13, '#aab6c0', 'center');
    text('CHICKEN PIN = +1 LIFE', W / 2, 502, 13, '#f7d774', 'center');

    if (Math.floor(time * 2) % 2 === 0) {
      text('> PRESS SPACE / TAP TO START <', W / 2, 610, 18, '#ffffff', 'center');
    }
    text('BEST ' + high, W / 2, 660, 14, cfg.theme.accent, 'center');
  }

  function drawGameOver() {
    ctx.fillStyle = 'rgba(6,8,12,0.68)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(8,10,14,0.9)';
    ctx.fillRect(50, 255, W - 100, 300);
    ctx.fillStyle = '#d94b45';
    ctx.fillRect(50, 255, W - 100, 5);
    ctx.fillRect(50, 550, W - 100, 5);
    text('MISSION FAILED', W / 2, 320, 36, '#ff6a5e', 'center');
    text('SCORE  ' + score, W / 2, 390, 24, '#ffffff', 'center');
    text('LEVEL  ' + level, W / 2, 428, 20, '#aab6c0', 'center');
    text('BEST  ' + high + (score >= high && score > 0 ? '  (NEW!)' : ''), W / 2, 462, 18, cfg.theme.accent, 'center');
    if (restartCooldown <= 0 && Math.floor(time * 2) % 2 === 0) {
      text('> TAP / SPACE TO RESTART <', W / 2, 515, 17, '#ffffff', 'center');
    }
  }

  function draw() {
    ctx.save();
    if (shake > 0) {
      var mag = (shake / 0.35) * 9;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }
    Renderer.drawBackground(ctx, cfg.themeIndex, cfg.theme, Obstacles.getScroll(), time);
    Obstacles.draw(ctx, cfg.theme, time);
    Missiles.draw(ctx, time);

    for (var i = 0; i < particles.length; i++) Renderer.drawParticle(ctx, particles[i]);

    if (state !== 'GAMEOVER' && (player.invuln <= 0 || Math.floor(time * 14) % 2 === 0)) {
      Renderer.drawPlane(ctx, player);
    }
    ctx.restore();

    drawHUD();
    for (var fi = 0; fi < floaters.length; fi++) {
      ctx.globalAlpha = Math.min(1, floaters[fi].life / floaters[fi].maxLife * 1.8);
      text(floaters[fi].text, floaters[fi].x, floaters[fi].y, 17, '#fff2a8', 'center');
      ctx.globalAlpha = 1;
    }
    if (state === 'PLAYING' && banner.t > 0) drawBanner();
    if (state === 'MENU') drawMenu();
    if (state === 'GAMEOVER') drawGameOver();
  }

  function onInput(e) {
    if (e && e.preventDefault) e.preventDefault();
    if (state === 'MENU') { start(); return; }
    if (state === 'GAMEOVER') {
      if (restartCooldown <= 0) start();
      return;
    }
    flapQueued = true;
  }

  window.addEventListener('keydown', function (e) {
    if (e.repeat) return;
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.key === ' ') onInput(e);
  });
  window.addEventListener('pointerdown', onInput, { passive: false });

  function frame(ts) {
    if (!last) last = ts;
    var dt = Math.min(0.033, (ts - last) / 1000);
    last = ts;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  }

  /* Small helper for manual testing / debugging in the browser console. */
  window.F16Debug = {
    snapshot: function () {
      return {
        state: state, level: level, score: score, lives: lives, time: Math.round(time * 100) / 100,
        theme: cfg.theme.name, obstacles: Obstacles.count(),
        missiles: Missiles.list().length,
        guided: Missiles.list().filter(function (m) { return m.guided; }).length,
        particles: particles.length
      };
    },
    setLevel: function (n) {
      level = Math.max(1, n | 0);
      cfg = Levels.configFor(level);
      passedInLevel = 0;
      banner = { text: 'LEVEL ' + level, sub: cfg.theme.name, t: 2 };
    },
    pass: function (n) {
      var count = Math.max(1, n | 0);
      score += count;
      passedInLevel += count;
      while (passedInLevel >= cfg.obstaclesPerLevel) {
        passedInLevel -= cfg.obstaclesPerLevel;
        levelUp();
      }
    },
    spawnChickenOnPlane: function () {
      var list = Obstacles.list();
      if (!list.length) Obstacles.update(2, cfg, -100, groundY);
      var o = list[0];
      o.chicken = { taken: false, offsetY: 0, phase: 0 };
      o.x = player.x - o.w / 2;
      o.gapY = player.y;
      o.gap = Math.max(o.gap, 80);
      return true;
    },
    grabChicken: tryCollectChicken
  };

  requestAnimationFrame(frame);
})();
