/* 橘猫快跑 · 核心玩法、物理、镜头与渲染 */
(function () {
  'use strict';

  const M = window.Mikan;
  const C = M.CONFIG;
  const L = M.LEVEL;
  const P = M.PALETTE;
  const U = M.util;
  const INK = P.ink;
  const W = C.VIEW_W;
  const H = C.VIEW_H;
  const TITLE_CAM = -260;

  const CLOUDS = [
    { x: 24, y: 30, v: 5.5, img: 0 },
    { x: 150, y: 56, v: 3.2, img: 1 },
    { x: 276, y: 22, v: 4.4, img: 2 },
    { x: 410, y: 68, v: 2.6, img: 0 },
    { x: 536, y: 40, v: 6.2, img: 1 },
  ];
  const WINDMILLS = [
    { x: 560, y: 190, p: 0.2 },
    { x: 1680, y: 188, p: 1.1 },
    { x: 2800, y: 190, p: 2.0 },
    { x: 3880, y: 188, p: 0.7 },
    { x: 5080, y: 190, p: 1.6 },
  ];

  function rect(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }

  function pixelEllipse(ctx, cx, cy, rx, ry, color) {
    ctx.fillStyle = color;
    for (let dy = -ry; dy < ry; dy++) {
      const k = (dy + 0.5) / ry;
      const half = Math.sqrt(Math.max(0, 1 - k * k)) * rx;
      const x0 = Math.round(cx - half);
      const x1 = Math.round(cx + half);
      if (x1 > x0) ctx.fillRect(x0, Math.round(cy + dy), x1 - x0, 1);
    }
  }

  class Game {
    constructor(canvas, input, audio, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.ctx.imageSmoothingEnabled = false;
      this.input = input;
      this.audio = audio;
      this.callbacks = callbacks || {};
      this.A = M.assets;

      this.state = 'title';
      this.ambient = 0;
      this.staticSolids = L.grounds.map(function (g) {
        return { x: g.x, y: g.top, w: g.w, h: H + 80 - g.top, kind: 'ground' };
      }).concat(L.platforms.map(function (p) {
        return { x: p.x, y: p.y, w: p.w, h: 12, kind: 'platform' };
      }));

      this.resetRun();
      this.state = 'title';
    }

    /* ------------------------------------------------------------
     *  状态重置与流程
     * ------------------------------------------------------------ */
    resetRun() {
      this.time = 0;
      this.hearts = C.MAX_HEARTS;
      this.stats = { fish: 0, hits: 0, defeated: 0 };
      this.zoneIndex = 0;
      this.respawnPoint = { x: L.start.x, y: L.start.y };
      this.player = {
        x: L.start.x, y: L.start.y, w: 10, h: 18,
        vx: 0, vy: 0, facing: 1, grounded: true, coyote: 0,
        jumpBuffer: 0, jumpsUsed: 0, invuln: 0, jumpCut: false,
        onPlatform: null, animTime: 0, flipTime: 0, squash: 0, runDust: 0,
      };
      this.fish = L.fish.map(function (f, i) {
        return { x: f[0], y: f[1], taken: false, phase: i * 0.73 };
      });
      this.checkpoints = L.checkpoints.map(function (cp) {
        return { x: cp.x, y: cp.y, active: false };
      });
      this.enemies = L.enemies.map(function (e, i) {
        return {
          min: e.min, max: e.max, y: e.y, speed: e.speed, x: e.start,
          dir: e.start >= (e.min + e.max) / 2 ? -1 : 1,
          dead: false, deadTimer: 0, anim: i * 0.21,
        };
      });
      this.pads = L.pads.map(function (p) {
        return { x: p.x, y: p.y, w: p.w, anim: 0 };
      });
      this.resetMovers();
      this.particles = [];
      this.camX = 0;
      this.shake = 0;
      this.result = null;
      this.resultTimer = 0;
      this.resultShown = false;
      this.winBaseY = 0;
    }

    resetMovers() {
      this.movers = L.movers.map(function (m) {
        const t = (m.phase || 0) * 2;
        const k = t <= 1 ? t : 2 - t;
        return {
          x: m.x + (m.axis === 'x' ? k * m.range : 0),
          y: m.y + (m.axis === 'y' ? k * m.range : 0),
          w: m.w, h: m.h, axis: m.axis, range: m.range, speed: m.speed,
          baseX: m.x, baseY: m.y, t: t, dx: 0, dy: 0, isMover: true,
        };
      });
    }

    start() {
      this.resetRun();
      this.state = 'playing';
      this.audio.init();
      this.audio.startMusic();
      if (this.callbacks.onZone) this.callbacks.onZone(L.zones[0], 0, true);
    }

    toTitle() {
      this.audio.stopMusic();
      this.resetRun();
      this.state = 'title';
    }

    pause() {
      if (this.state !== 'playing') return false;
      this.state = 'paused';
      this.audio.stopMusic();
      this.audio.sfx('pause');
      return true;
    }

    resume() {
      if (this.state !== 'paused') return false;
      this.state = 'playing';
      this.audio.startMusic();
      this.audio.sfx('click');
      return true;
    }

    getHud() {
      const p = this.player;
      return {
        state: this.state,
        hearts: this.hearts,
        maxHearts: C.MAX_HEARTS,
        fish: this.stats.fish,
        totalFish: this.fish.length,
        time: this.time,
        progress: U.clamp((p.x - L.start.x) / (L.finish.triggerX - L.start.x), 0, 1),
      };
    }

    /* ------------------------------------------------------------
     *  主循环
     * ------------------------------------------------------------ */
    update(dt) {
      if (this.state === 'playing') {
        this.updatePlaying(dt);
      } else if (this.state === 'won' || this.state === 'lost') {
        this.updateResult(dt);
      } else if (this.state === 'title') {
        this.ambient += dt;
        this.player.animTime += dt;
        this.updateParticles(dt);
      }
    }

    updatePlaying(dt) {
      this.time += dt;
      this.ambient += dt;
      this.shake = Math.max(0, this.shake - dt * 30);
      this.updateMovers(dt);
      this.updatePlayer(dt);
      this.updateEnemies(dt);
      this.checkPickups();
      this.checkHazards();
      this.updatePads(dt);
      this.updateCamera(dt);
      this.updateParticles(dt);
    }

    updateResult(dt) {
      this.resultTimer += dt;
      this.ambient += dt;
      this.player.animTime += dt;
      this.shake = Math.max(0, this.shake - dt * 30);
      if (this.state === 'won') {
        this.player.y = this.winBaseY - Math.abs(Math.sin(this.player.animTime * 6.5)) * 7;
        if (this.resultTimer < 2.2 && Math.random() < dt * 16) this.spawnConfetti(10);
      }
      this.updateParticles(dt);
      if (!this.resultShown && this.resultTimer >= 0.65) {
        this.resultShown = true;
        if (this.callbacks.onFinish) this.callbacks.onFinish(this.result);
      }
    }

    updateMovers(dt) {
      for (let i = 0; i < this.movers.length; i++) {
        const m = this.movers[i];
        const k0 = m.t <= 1 ? m.t : 2 - m.t;
        m.x = m.baseX + (m.axis === 'x' ? k0 * m.range : 0);
        m.y = m.baseY + (m.axis === 'y' ? k0 * m.range : 0);
        m.t += (m.speed * dt) / m.range;
        if (m.t >= 2) m.t -= 2;
        const k1 = m.t <= 1 ? m.t : 2 - m.t;
        const nx = m.baseX + (m.axis === 'x' ? k1 * m.range : 0);
        const ny = m.baseY + (m.axis === 'y' ? k1 * m.range : 0);
        m.dx = nx - m.x;
        m.dy = ny - m.y;
        m.x = nx;
        m.y = ny;
      }
    }

    updatePads(dt) {
      for (let i = 0; i < this.pads.length; i++) {
        if (this.pads[i].anim > 0) this.pads[i].anim = Math.max(0, this.pads[i].anim - dt);
      }
    }

    updateEnemies(dt) {
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (e.dead) {
          if (e.deadTimer > 0) e.deadTimer = Math.max(0, e.deadTimer - dt);
          continue;
        }
        e.anim += dt;
        e.x += e.dir * e.speed * dt;
        if (e.x <= e.min) { e.x = e.min; e.dir = 1; }
        else if (e.x >= e.max) { e.x = e.max; e.dir = -1; }
      }
    }

    /* ------------------------------------------------------------
     *  玩家物理
     * ------------------------------------------------------------ */
    updatePlayer(dt) {
      const p = this.player;
      const input = this.input;

      p.animTime += dt;
      if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
      if (p.flipTime > 0) p.flipTime = Math.max(0, p.flipTime - dt);
      if (p.squash > 0) p.squash = Math.max(0, p.squash - dt);

      // 站在移动平台上时，先随平台一起移动
      if (p.onPlatform && p.onPlatform.isMover && p.grounded) {
        p.x += p.onPlatform.dx;
        p.y += p.onPlatform.dy;
      }

      const prevBottom = p.y + p.h;

      // 左右移动
      const axis = (input.isDown('right') ? 1 : 0) - (input.isDown('left') ? 1 : 0);
      if (axis !== 0) {
        const accel = p.grounded ? C.ACCEL_GROUND : C.ACCEL_AIR;
        p.vx = U.moveToward(p.vx, axis * C.RUN_SPEED, accel * dt);
        p.facing = axis;
      } else {
        const friction = p.grounded ? C.FRICTION_GROUND : C.FRICTION_AIR;
        p.vx = U.moveToward(p.vx, 0, friction * dt);
      }

      // 土狼时间与跳跃缓冲
      if (input.consume('jump')) p.jumpBuffer = C.JUMP_BUFFER;
      if (p.jumpBuffer > 0) p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
      if (p.grounded) p.coyote = C.COYOTE_TIME;
      else if (p.coyote > 0) p.coyote = Math.max(0, p.coyote - dt);

      // 可变跳跃高度：提前松开按键会截断上升速度
      const jumpHeld = input.isDown('jump');
      if (!jumpHeld && p.jumpCut && p.vy < C.JUMP_CUT_VELOCITY) {
        p.vy = C.JUMP_CUT_VELOCITY;
        p.jumpCut = false;
      }

      if (p.jumpBuffer > 0) {
        if (p.grounded || p.coyote > 0) {
          p.vy = C.JUMP_VELOCITY;
          p.grounded = false;
          p.coyote = 0;
          p.jumpBuffer = 0;
          p.jumpsUsed = 1;
          p.jumpCut = true;
          p.onPlatform = null;
          this.spawnDust(p.x + p.w / 2, p.y + p.h, 6, '#fff4d6');
          this.audio.sfx('jump');
        } else if (p.jumpsUsed < 2) {
          p.vy = C.DOUBLE_JUMP_VELOCITY;
          p.jumpBuffer = 0;
          p.jumpsUsed = 2;
          p.jumpCut = true;
          p.flipTime = 0.3;
          this.spawnRing(p.x + p.w / 2, p.y + p.h / 2, P.yellowLight);
          this.audio.sfx('double');
        }
      }

      // 重力
      p.vy = Math.min(p.vy + C.GRAVITY * dt, C.MAX_FALL);

      // 水平位移与碰撞
      p.x += p.vx * dt;
      if (p.x < 0) { p.x = 0; p.vx = 0; }
      if (p.x + p.w > L.width) { p.x = L.width - p.w; p.vx = 0; }
      this.resolveX(p);

      // 垂直位移与碰撞
      const wasGrounded = p.grounded;
      const fallSpeed = p.vy;
      p.y += p.vy * dt;
      p.grounded = false;
      let landedOn = null;
      let hitCeil = false;

      const testSolids = (list) => {
        for (let i = 0; i < list.length; i++) {
          const s = list[i];
          if (!U.overlap(p, s)) continue;
          if (p.vy >= 0) {
            p.y = s.y - p.h;
            landedOn = s;
          } else {
            p.y = s.y + s.h;
            hitCeil = true;
          }
        }
      };
      testSolids(this.staticSolids);
      testSolids(this.movers);

      if (landedOn) {
        p.grounded = true;
        p.onPlatform = landedOn.isMover ? landedOn : null;
        p.jumpsUsed = 0;
        p.jumpCut = false;
        p.coyote = C.COYOTE_TIME;
        p.flipTime = 0;
        p.vy = 0;
        if (!wasGrounded && fallSpeed > 150) {
          p.squash = 0.12;
          this.spawnDust(p.x + p.w / 2, p.y + p.h, 7, '#ffe9c4');
        }
      } else if (hitCeil) {
        p.vy = 0;
        p.jumpCut = false;
        p.onPlatform = null;
      } else {
        p.onPlatform = null;
      }

      // 弹簧蘑菇
      for (let i = 0; i < this.pads.length; i++) {
        const pad = this.pads[i];
        if (p.vy < 0) continue;
        if (p.x + p.w <= pad.x + 3 || p.x >= pad.x + pad.w - 3) continue;
        const feet = p.y + p.h;
        if (feet >= pad.y - 1 && feet <= pad.y + 10) {
          p.y = pad.y - p.h;
          p.vy = C.BOUNCE_VELOCITY;
          p.grounded = false;
          p.onPlatform = null;
          p.jumpsUsed = 1;
          p.jumpCut = false;
          p.flipTime = 0;
          p.squash = 0.14;
          pad.anim = 0.24;
          this.audio.sfx('bounce');
          this.spawnBurst(pad.x + pad.w / 2, pad.y, [P.coral, P.cream, P.yellow], 8);
          break;
        }
      }

      // 奔跑扬尘
      if (p.grounded && Math.abs(p.vx) > 80) {
        p.runDust += dt;
        if (p.runDust > 0.14) {
          p.runDust = 0;
          this.spawnDust(p.x + p.w / 2 - p.facing * 4, p.y + p.h, 1, 'rgba(255,240,214,.8)');
        }
      } else {
        p.runDust = 0;
      }

      // 掉进深坑
      if (p.y > C.FALL_Y) {
        this.onFall();
        return;
      }

      // 煤球怪碰撞：从上方踩踏可以击败，否则受伤
      const pRect = { x: p.x, y: p.y, w: p.w, h: p.h };
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (e.dead) continue;
        const er = { x: e.x - 7, y: e.y - 12, w: 14, h: 12 };
        if (!U.overlap(pRect, er)) continue;
        if (p.vy > 30 && prevBottom <= er.y + 8) {
          e.dead = true;
          e.deadTimer = 0.42;
          p.y = er.y - p.h;
          p.vy = input.isDown('jump') ? -332 : C.STOMP_VELOCITY;
          p.grounded = false;
          p.onPlatform = null;
          p.jumpsUsed = Math.min(p.jumpsUsed, 1);
          p.jumpCut = false;
          p.flipTime = 0;
          p.squash = 0.08;
          this.stats.defeated++;
          this.shake = Math.max(this.shake, 2.5);
          this.spawnBurst(e.x, er.y, [P.yellow, P.cream, '#b08ad6'], 10);
          this.audio.sfx('stomp');
          break;
        } else if (p.invuln <= 0) {
          this.damage(e.x, 'enemy');
          break;
        }
      }

      // 尖刺
      if (p.invuln <= 0) {
        const pr = { x: p.x + 1, y: p.y + 1, w: p.w - 2, h: p.h - 1 };
        for (let i = 0; i < L.spikes.length; i++) {
          const s = L.spikes[i];
          const sr = { x: s.x + 3, y: s.y - 9, w: s.w - 6, h: 8 };
          if (U.overlap(pr, sr)) {
            this.damage(s.x + s.w / 2, 'spike');
            break;
          }
        }
      }

      // 终点
      const f = L.finish;
      if (p.x + p.w / 2 >= f.triggerX && p.y + p.h > f.y - 100) {
        this.win();
      }
    }

    resolveX(p) {
      const resolve = (list) => {
        for (let i = 0; i < list.length; i++) {
          const s = list[i];
          if (!U.overlap(p, s)) continue;
          if (p.vx > 0) p.x = s.x - p.w;
          else if (p.vx < 0) p.x = s.x + s.w;
          else {
            const pushLeft = p.x + p.w - s.x;
            const pushRight = s.x + s.w - p.x;
            if (pushLeft < pushRight) p.x = s.x - p.w;
            else p.x = s.x + s.w;
          }
          p.vx = 0;
        }
      };
      resolve(this.staticSolids);
      resolve(this.movers);
    }

    /* ------------------------------------------------------------
     *  收集、检查点、受伤、胜负
     * ------------------------------------------------------------ */
    checkPickups() {
      const p = this.player;
      const pr = { x: p.x, y: p.y, w: p.w, h: p.h };

      for (let i = 0; i < this.fish.length; i++) {
        const f = this.fish[i];
        if (f.taken) continue;
        const fr = { x: f.x - 7, y: f.y - 5, w: 14, h: 10 };
        if (U.overlap(pr, fr)) {
          f.taken = true;
          this.stats.fish++;
          this.audio.sfx('collect');
          this.spawnBurst(f.x, f.y, [P.yellow, P.yellowLight, '#ffb347'], 10, true);
        }
      }

      const cx = p.x + p.w / 2;
      for (let i = 0; i < this.checkpoints.length; i++) {
        const cp = this.checkpoints[i];
        if (cp.active || cx < cp.x) continue;
        cp.active = true;
        this.respawnPoint = { x: cp.x + 8, y: cp.y - p.h };
        this.spawnBurst(cp.x, cp.y - 46, [P.yellow, P.yellowLight, P.cream], 16, true);
        this.audio.sfx('checkpoint');
        if (this.callbacks.onCheckpoint) {
          this.callbacks.onCheckpoint(cp, i, this.checkpoints.length);
        }
      }

      while (this.zoneIndex + 1 < L.zones.length && cx >= L.zones[this.zoneIndex + 1].x) {
        this.zoneIndex++;
        this.audio.sfx('zone');
        if (this.callbacks.onZone) this.callbacks.onZone(L.zones[this.zoneIndex], this.zoneIndex, false);
      }
    }

    checkHazards() {
      // 终点触发与尖刺在 updatePlayer 中处理，这里保留扩展位
    }

    damage(sourceX, kind) {
      const p = this.player;
      if (p.invuln > 0 || this.state !== 'playing') return;
      this.stats.hits++;
      this.hearts = Math.max(0, this.hearts - 1);
      p.invuln = C.INVULN_TIME;
      const dir = p.x + p.w / 2 < sourceX ? -1 : 1;
      p.vx = dir * 155;
      p.vy = -215;
      p.grounded = false;
      p.onPlatform = null;
      p.jumpCut = false;
      p.jumpsUsed = 1;
      p.flipTime = 0;
      this.shake = 7;
      this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, [P.coral, P.yellow, P.cream], 14);
      this.audio.sfx('hurt');
      if (this.hearts <= 0) this.lose();
    }

    onFall() {
      this.stats.hits++;
      this.hearts = Math.max(0, this.hearts - 1);
      this.audio.sfx('fall');
      if (this.hearts <= 0) {
        this.player.y = C.FALL_Y + 10;
        this.lose();
        return;
      }
      this.respawn();
    }

    respawn() {
      const p = this.player;
      const sp = this.respawnPoint;
      p.x = sp.x;
      p.y = sp.y;
      p.vx = 0;
      p.vy = 0;
      p.grounded = true;
      p.onPlatform = null;
      p.coyote = C.COYOTE_TIME;
      p.jumpBuffer = 0;
      p.jumpsUsed = 0;
      p.jumpCut = false;
      p.flipTime = 0;
      p.invuln = Math.max(p.invuln, 1.1);
      p.animTime = 0;
      this.camX = U.clamp(sp.x + p.w / 2 - W * 0.38, 0, L.width - W);
      this.shake = 4;
      this.spawnRing(p.x + p.w / 2, p.y + p.h / 2, P.teal);
      if (this.callbacks.onRespawn) this.callbacks.onRespawn();
    }

    win() {
      if (this.state !== 'playing') return;
      const p = this.player;
      this.state = 'won';
      this.resultTimer = 0;
      this.resultShown = false;
      p.vx = 0;
      p.vy = 0;
      p.invuln = 0;
      p.facing = 1;
      p.animTime = 0;
      this.winBaseY = p.y;
      this.audio.stopMusic();
      this.audio.sfx('win');
      this.spawnConfetti(70);
      this.shake = 3;

      const totalFish = this.fish.length;
      const allFish = this.stats.fish === totalFish;
      const noHit = this.stats.hits === 0;
      const stars = 1 + (allFish ? 1 : 0) + (noHit ? 1 : 0);
      const titles = { 3: '传说橘猫', 2: '跑酷达人', 1: '新晋小猫' };
      this.result = {
        win: true,
        time: this.time,
        fish: this.stats.fish,
        totalFish: totalFish,
        hearts: this.hearts,
        hits: this.stats.hits,
        defeated: this.stats.defeated,
        allFish: allFish,
        noHit: noHit,
        stars: stars,
        rank: stars === 3 ? 'S' : stars === 2 ? 'A' : 'B',
        title: titles[stars],
        progress: 1,
      };
    }

    lose() {
      if (this.state !== 'playing') return;
      const p = this.player;
      this.state = 'lost';
      this.resultTimer = 0;
      this.resultShown = false;
      p.vx = 0;
      p.vy = 0;
      p.facing = 1;
      p.animTime = 0;
      this.shake = 8;
      this.audio.stopMusic();
      this.audio.sfx('lose');
      this.result = {
        win: false,
        time: this.time,
        fish: this.stats.fish,
        totalFish: this.fish.length,
        hearts: 0,
        hits: this.stats.hits,
        defeated: this.stats.defeated,
        stars: 0,
        rank: '—',
        title: '',
        progress: U.clamp((p.x - L.start.x) / (L.finish.triggerX - L.start.x), 0, 1),
      };
    }

    updateCamera(dt) {
      const p = this.player;
      const target = U.clamp(p.x + p.w / 2 - W * 0.38, 0, L.width - W);
      this.camX += (target - this.camX) * (1 - Math.exp(-6.5 * dt));
      if (Math.abs(target - this.camX) < 0.05) this.camX = target;
    }

    /* ------------------------------------------------------------
     *  粒子
     * ------------------------------------------------------------ */
    addParticle(pt) {
      if (this.particles.length < 360) this.particles.push(pt);
    }

    spawnDust(x, y, count, color) {
      for (let i = 0; i < count; i++) {
        const life = 0.25 + Math.random() * 0.25;
        this.addParticle({
          x: x + (Math.random() - 0.5) * 8, y: y - Math.random() * 3,
          vx: (Math.random() - 0.5) * 46 - this.player.vx * 0.12,
          vy: -Math.random() * 26 - 4,
          gravity: -12, drag: 0.94, life: life, maxLife: life,
          size: Math.random() > 0.5 ? 2 : 1, color: color,
          shape: 'square', rot: 0, vr: 0,
        });
      }
    }

    spawnBurst(x, y, colors, count, spark) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 35 + Math.random() * 85;
        const life = 0.32 + Math.random() * 0.34;
        this.addParticle({
          x: x, y: y,
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 24,
          gravity: 170, drag: 0.97, life: life, maxLife: life,
          size: spark ? (Math.random() > 0.5 ? 3 : 2) : (Math.random() > 0.5 ? 3 : 2),
          color: colors[Math.floor(Math.random() * colors.length)],
          shape: spark ? 'spark' : 'square',
          rot: Math.random() * 6, vr: (Math.random() - 0.5) * 10,
        });
      }
    }

    spawnRing(x, y, color) {
      this.addParticle({
        x: x, y: y, vx: 0, vy: 0, gravity: 0, drag: 1,
        life: 0.3, maxLife: 0.3, size: 14, color: color,
        shape: 'ring', rot: 0, vr: 0,
      });
    }

    spawnConfetti(count) {
      const f = L.finish;
      const colors = [P.coral, P.yellow, P.teal, P.cream, '#ff9a86', '#7fe3cf'];
      for (let i = 0; i < count; i++) {
        const life = 2.2 + Math.random() * 1.8;
        this.addParticle({
          x: f.x + 43 + (Math.random() - 0.5) * 130,
          y: f.y - 110 + (Math.random() - 0.5) * 34,
          vx: (Math.random() - 0.5) * 170,
          vy: -Math.random() * 190 - 30,
          gravity: 210, drag: 0.985, life: life, maxLife: life,
          size: Math.random() > 0.5 ? 4 : 3,
          color: colors[Math.floor(Math.random() * colors.length)],
          shape: 'confetti',
          rot: Math.random() * 6, vr: (Math.random() - 0.5) * 12,
        });
      }
    }

    updateParticles(dt) {
      const list = this.particles;
      for (let i = list.length - 1; i >= 0; i--) {
        const pt = list[i];
        pt.life -= dt;
        if (pt.life <= 0) {
          list.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += pt.gravity * dt;
        if (pt.drag < 1) {
          const d = Math.pow(pt.drag, dt * 60);
          pt.vx *= d;
          pt.vy *= d;
        }
        pt.rot += pt.vr * dt;
      }
    }

    /* ------------------------------------------------------------
     *  渲染
     * ------------------------------------------------------------ */
    render() {
      const ctx = this.ctx;
      const bg = this.A.backdrop;
      ctx.imageSmoothingEnabled = false;

      const title = this.state === 'title';
      const cam = title ? TITLE_CAM : Math.round(this.camX);
      const shakeX = !title && this.shake > 0 ? Math.round((Math.random() * 2 - 1) * this.shake) : 0;
      const shakeY = !title && this.shake > 0 ? Math.round((Math.random() * 2 - 1) * this.shake * 0.6) : 0;
      const viewCam = cam - shakeX;

      // 天空
      ctx.drawImage(bg.sky, 0, 0);

      // 落日
      const sunX = Math.round(374 - viewCam * 0.025);
      ctx.drawImage(bg.sun, sunX - 52, 78 - 52);

      // 云
      for (let i = 0; i < CLOUDS.length; i++) {
        const c = CLOUDS[i];
        const img = bg.clouds[c.img];
        let sx = (c.x + this.ambient * c.v - viewCam * 0.08) % 620;
        if (sx < 0) sx += 620;
        ctx.drawImage(img, Math.round(sx) - 70, c.y);
      }

      // 远山
      const farOff = (((-viewCam * 0.14) % 480) + 480) % 480;
      ctx.drawImage(bg.far, Math.round(farOff) - 480, 82);
      ctx.drawImage(bg.far, Math.round(farOff), 82);

      // 中景山丘
      const midOff = (((-viewCam * 0.3) % 480) + 480) % 480;
      ctx.drawImage(bg.mid, Math.round(midOff) - 480, 146);
      ctx.drawImage(bg.mid, Math.round(midOff), 146);

      // 风车
      for (let i = 0; i < WINDMILLS.length; i++) {
        const wm = WINDMILLS[i];
        const sx = Math.round(wm.x - viewCam * 0.34);
        if (sx < -40 || sx > W + 40) continue;
        this.drawWindmill(ctx, sx, wm.y, this.ambient, wm.p);
      }

      // 近景灌木
      const nearOff = (((-viewCam * 0.55) % 480) + 480) % 480;
      ctx.drawImage(bg.near, Math.round(nearOff) - 480, 186);
      ctx.drawImage(bg.near, Math.round(nearOff), 186);

      // 地面以下的深谷雾气：让坑洞看起来危险而不是粉色天空
      for (let i = 0; i < 12; i++) {
        ctx.fillStyle = 'rgba(12,18,42,' + (0.08 + i * 0.074).toFixed(3) + ')';
        ctx.fillRect(0, 222 + i * 4, W, 4);
      }

      // 世界层
      ctx.save();
      ctx.translate(-cam + shakeX, shakeY);
      const left = cam - 70;
      const right = cam + W + 70;

      this.drawGrounds(ctx, left, right);
      this.drawDecor(ctx, left, right);
      this.drawPlatforms(ctx, left, right);
      this.drawFinish(ctx);
      this.drawCheckpoints(ctx, left, right);
      this.drawSpikes(ctx, left, right);
      this.drawPads(ctx, left, right);
      this.drawMovers(ctx, left, right);
      this.drawFish(ctx, left, right);
      this.drawEnemies(ctx, left, right);
      this.drawPlayer(ctx);
      this.drawParticles(ctx);
      ctx.restore();

      // 屏幕空间的萤火微尘
      this.drawFireflies(ctx, viewCam);
    }

    drawGrounds(ctx, left, right) {
      for (let i = 0; i < L.grounds.length; i++) {
        const g = L.grounds[i];
        if (g.x + g.w < left || g.x > right) continue;
        const top = g.top;
        const bottom = H + 20;

        // 泥土主体
        rect(ctx, g.x, top + 8, g.w, bottom - top - 8, P.dirt);

        // 土块纹理（按 16px 网格，用哈希保持稳定）
        const sx = Math.max(g.x + 2, Math.floor((left - 16) / 16) * 16);
        const ex = Math.min(g.x + g.w - 2, right + 16);
        for (let tx = sx; tx < ex; tx += 16) {
          for (let ty = top + 14; ty < bottom; ty += 16) {
            const h = U.hash(tx * 0.137 + ty * 0.291 + i * 3.7);
            if (h > 0.74) {
              rect(ctx, tx + 4, ty + 5, 5, 2, P.dirtDark);
              rect(ctx, tx + 5, ty + 4, 3, 1, P.dirtDark);
            } else if (h > 0.52) {
              rect(ctx, tx + 9, ty + 8, 4, 2, P.dirtLight);
              rect(ctx, tx + 10, ty + 7, 2, 1, P.dirtLight);
            } else if (h > 0.34) {
              rect(ctx, tx + 2, ty + 10, 2, 2, '#84513f');
              rect(ctx, tx + 12, ty + 2, 2, 1, '#b07350');
            }
          }
        }

        // 左右边缘暗部与底部压暗
        rect(ctx, g.x, top + 8, 3, bottom - top - 8, P.dirtDark);
        rect(ctx, g.x + g.w - 3, top + 8, 3, bottom - top - 8, P.dirtDark);
        rect(ctx, g.x, 258, g.w, bottom - 258, 'rgba(43,31,56,.22)');

        // 草地顶层
        rect(ctx, g.x, top, g.w, 9, P.grassDark);
        rect(ctx, g.x, top, g.w, 3, P.grassLight);
        rect(ctx, g.x, top + 3, g.w, 3, P.grass);
        rect(ctx, g.x, top + 6, g.w, 3, P.grassDark);
        rect(ctx, g.x, top + 8, g.w, 1, P.grassDeep);
        rect(ctx, g.x, top + 9, g.w, 1, 'rgba(43,31,56,.25)');
        rect(ctx, g.x, top, 2, 9, P.grassDark);
        rect(ctx, g.x + g.w - 2, top, 2, 9, P.grassDark);

        // 草尖与小野花
        for (let x = Math.ceil((Math.max(g.x + 2, left) - 4) / 11) * 11 + 4; x < Math.min(g.x + g.w - 2, right); x += 11) {
          const h = U.hash(x * 0.71 + i * 5.1);
          if (h > 0.55) rect(ctx, x, top - 1, 2, 1, P.grass);
          if (h > 0.78) rect(ctx, x + 2, top - 2, 1, 2, P.grassLight);
          if (h > 0.9) {
            rect(ctx, x + 5, top - 3, 2, 2, h > 0.95 ? P.coral : P.cream);
            rect(ctx, x + 5, top - 1, 1, 2, P.grassDark);
          }
        }

        // 边缘垂草
        rect(ctx, g.x, top + 8, 2, 3, P.grassDark);
        rect(ctx, g.x + 3, top + 8, 1, 2, P.grassDark);
        rect(ctx, g.x + g.w - 2, top + 8, 2, 3, P.grassDark);
        rect(ctx, g.x + g.w - 4, top + 8, 1, 2, P.grassDark);
      }
    }

    drawPlatforms(ctx, left, right) {
      for (let i = 0; i < L.platforms.length; i++) {
        const p = L.platforms[i];
        if (p.x + p.w < left || p.x > right) continue;
        this.drawPlatform(ctx, p.x, p.y, p.w, 12);
      }
    }

    drawPlatform(ctx, x, y, w, h) {
      // 阴影
      rect(ctx, x + 4, y + h + 1, w - 8, 2, 'rgba(30,30,60,.16)');
      // 外轮廓
      rect(ctx, x + 1, y, w - 2, h, INK);
      rect(ctx, x, y + 1, w, h - 2, INK);
      // 草地
      rect(ctx, x + 1, y + 1, w - 2, 5, P.grass);
      rect(ctx, x + 2, y + 1, w - 4, 1, P.grassLight);
      rect(ctx, x + 1, y + 5, w - 2, 1, P.grassDark);
      // 泥土
      rect(ctx, x + 1, y + 6, w - 2, 4, P.dirt);
      rect(ctx, x + 1, y + 9, w - 2, 1, P.dirtDark);
      rect(ctx, x + 2, y + 10, w - 4, 1, INK);
      // 木板缝
      for (let i = 9; i < w - 7; i += 13) rect(ctx, x + i, y + 6, 1, 3, P.dirtDark);
      rect(ctx, x + 5, y + 7, 3, 1, P.dirtLight);
      // 垂下的草叶
      rect(ctx, x + 1, y + 6, 2, 3, P.grassDark);
      rect(ctx, x + w - 3, y + 6, 2, 3, P.grassDark);
      // 顶部草尖
      for (let i = 4; i < w - 3; i += 9) {
        const h = U.hash(x * 0.31 + i * 0.77);
        if (h > 0.5) rect(ctx, x + i, y - 1, 2, 1, P.grass);
        if (h > 0.8) rect(ctx, x + i + 2, y - 2, 1, 2, P.grassLight);
      }
    }

    drawDecor(ctx, left, right) {
      for (let i = 0; i < L.decor.length; i++) {
        const d = L.decor[i];
        if (d.x < left - 50 || d.x > right + 50) continue;
        if (d.type === 'tree') {
          const img = this.A.trees[d.v % this.A.trees.length];
          ctx.drawImage(img, Math.round(d.x - img.width / 2), d.y - img.height);
        } else if (d.type === 'bush') {
          const img = this.A.bushes[d.v || 0];
          ctx.drawImage(img, Math.round(d.x - img.width / 2), d.y - img.height);
        } else if (d.type === 'sign') {
          ctx.drawImage(this.A.sign, Math.round(d.x - 14), d.y - 32);
        }
      }
    }

    drawFinish(ctx) {
      const f = L.finish;
      // 终点格纹带
      for (let i = 0; i < 14; i++) {
        for (let r = 0; r < 2; r++) {
          const col = (i + r) % 2 === 0 ? P.cream : P.coral;
          rect(ctx, f.x - 28 + i * 5, f.y - 10 + r * 5, 5, 5, col);
        }
      }
      ctx.drawImage(this.A.gate, f.x, f.y - 106);
      // 终点处的闪星
      const tw = Math.floor(this.ambient * 3) % 4;
      const stars = [[f.x + 8, f.y - 92], [f.x + 78, f.y - 86], [f.x + 42, f.y - 108], [f.x + 68, f.y - 58]];
      for (let i = 0; i < stars.length; i++) {
        if (i === tw || i === (tw + 2) % 4) {
          const s = stars[i];
          rect(ctx, s[0], s[1], 2, 2, P.yellowLight);
          rect(ctx, s[0] - 1, s[1] + 0, 4, 1, P.yellowLight);
          rect(ctx, s[0] + 0, s[1] - 1, 1, 4, P.yellowLight);
        }
      }
    }

    drawCheckpoints(ctx, left, right) {
      for (let i = 0; i < this.checkpoints.length; i++) {
        const cp = this.checkpoints[i];
        if (cp.x < left - 30 || cp.x > right + 30) continue;
        if (cp.active) {
          const pulse = 0.5 + 0.5 * Math.sin(this.ambient * 4 + i);
          pixelEllipse(ctx, cp.x, cp.y - 46, 13 + pulse * 3, 13 + pulse * 3, 'rgba(255,214,102,.16)');
          pixelEllipse(ctx, cp.x, cp.y - 46, 9 + pulse * 2, 9 + pulse * 2, 'rgba(255,230,150,.22)');
          rect(ctx, cp.x - 16, cp.y - 61, 2, 2, 'rgba(255,240,168,.8)');
          rect(ctx, cp.x + 15, cp.y - 52 - Math.round(pulse * 3), 2, 2, 'rgba(255,240,168,.65)');
        }
        const img = cp.active ? this.A.checkpoint.on : this.A.checkpoint.off;
        ctx.drawImage(img, Math.round(cp.x - 14), cp.y - 55);
      }
    }

    drawSpikes(ctx, left, right) {
      for (let i = 0; i < L.spikes.length; i++) {
        const s = L.spikes[i];
        if (s.x + s.w < left || s.x > right) continue;
        for (let x = s.x; x < s.x + s.w; x += 16) {
          ctx.drawImage(this.A.spike, x, s.y - 12);
        }
      }
    }

    drawPads(ctx, left, right) {
      for (let i = 0; i < this.pads.length; i++) {
        const pad = this.pads[i];
        if (pad.x + pad.w < left || pad.x > right) continue;
        const img = this.A.mushroom;
        if (pad.anim > 0) {
          const k = Math.sin((pad.anim / 0.24) * Math.PI);
          ctx.save();
          ctx.translate(pad.x + 13, pad.y + 14);
          ctx.scale(1 + k * 0.14, 1 - k * 0.22);
          ctx.drawImage(img, -13, -16);
          ctx.restore();
        } else {
          ctx.drawImage(img, pad.x, pad.y - 2);
        }
      }
    }

    drawMovers(ctx, left, right) {
      for (let i = 0; i < this.movers.length; i++) {
        const m = this.movers[i];
        if (m.x + m.w < left || m.x > right) continue;
        // 平台下的连接轨道暗示
        rect(ctx, m.x + 12, m.y + m.h + 2, 2, 2, 'rgba(43,31,56,.28)');
        rect(ctx, m.x + m.w - 14, m.y + m.h + 2, 2, 2, 'rgba(43,31,56,.28)');
        this.drawPlatform(ctx, Math.round(m.x), Math.round(m.y), m.w, m.h);
        // 平台上的小箭头，提示会移动
        const ax = Math.round(m.x + m.w / 2);
        const ay = Math.round(m.y + 3);
        const dir = Math.floor(this.ambient * 2) % 2 === 0 ? 1 : -1;
        rect(ctx, ax - 3 + dir, ay, 2, 1, 'rgba(43,31,56,.45)');
        rect(ctx, ax - 1 + dir, ay - 1, 1, 3, 'rgba(43,31,56,.45)');
      }
    }

    drawFish(ctx, left, right) {
      const frames = this.A.fish;
      for (let i = 0; i < this.fish.length; i++) {
        const f = this.fish[i];
        if (f.taken) continue;
        if (f.x < left - 20 || f.x > right + 20) continue;
        const bob = Math.sin(this.ambient * 3.2 + f.phase) * 2.5;
        const frame = frames[Math.floor(this.ambient * 7 + f.phase) % frames.length];
        const x = Math.round(f.x - 7);
        const y = Math.round(f.y - 5 + bob);
        // 柔光与闪光
        pixelEllipse(ctx, f.x, f.y + bob, 10, 9, 'rgba(255,214,102,.12)');
        ctx.drawImage(frame, x, y);
        const tw = Math.sin(this.ambient * 5 + f.phase * 2);
        if (tw > 0.55) {
          rect(ctx, f.x + 7, y - 3, 1, 1, '#fffbe8');
          rect(ctx, f.x + 6, y - 2, 3, 1, '#fffbe8');
          rect(ctx, f.x + 7, y - 1, 1, 1, '#fffbe8');
        }
      }
    }

    drawEnemies(ctx, left, right) {
      const frames = this.A.enemy;
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (e.x < left - 30 || e.x > right + 30) continue;
        if (e.dead) {
          if (e.deadTimer <= 0) continue;
          const k = e.deadTimer / 0.42;
          ctx.save();
          ctx.globalAlpha = Math.min(1, k * 1.6);
          ctx.translate(Math.round(e.x), e.y);
          ctx.scale(1 + (1 - k) * 0.35, 0.3 + k * 0.25);
          ctx.drawImage(frames[0], -10, -16);
          ctx.restore();
          continue;
        }
        const frame = frames[Math.floor(e.anim * 8) % frames.length];
        const bob = Math.floor(e.anim * 8) % 2;
        // 影子
        pixelEllipse(ctx, e.x, e.y, 8, 2, 'rgba(30,25,55,.25)');
        ctx.save();
        ctx.translate(Math.round(e.x), Math.round(e.y - bob));
        ctx.scale(e.dir, 1);
        ctx.drawImage(frame, -10, -16);
        ctx.restore();
      }
    }

    drawPlayer(ctx) {
      const p = this.player;
      const cat = this.A.cat;
      let frame;
      const moving = Math.abs(p.vx) > 14;

      if (this.state === 'won') {
        const arr = cat.cheer;
        frame = arr[Math.floor(p.animTime * 8) % arr.length];
      } else if (this.state === 'lost') {
        frame = cat.hurt[0];
      } else if (!p.grounded) {
        frame = p.vy < -20 ? cat.jump[0] : cat.fall[0];
      } else if (moving) {
        const arr = cat.run;
        frame = arr[Math.floor(p.animTime * 13) % arr.length];
      } else {
        const arr = cat.idle;
        frame = arr[Math.floor(p.animTime * 7) % arr.length];
      }

      // 影子
      if (p.grounded) {
        pixelEllipse(ctx, p.x + p.w / 2, p.y + p.h, 8, 2.4, 'rgba(30,25,55,.26)');
      }

      ctx.save();
      let alpha = 1;
      if (p.invuln > 0 && this.state === 'playing') {
        alpha = Math.floor(p.invuln * 18) % 2 === 0 ? 0.38 : 1;
      }
      ctx.globalAlpha = alpha;

      const cx = Math.round(p.x + p.w / 2);
      const feet = Math.round(p.y + p.h);
      ctx.translate(cx, feet);
      if (p.flipTime > 0) {
        ctx.rotate(p.facing * (1 - p.flipTime / 0.3) * Math.PI * 2);
      }
      let sx = p.facing;
      let sy = 1;
      if (p.squash > 0) {
        const k = p.squash / 0.12;
        sx *= 1 + 0.12 * k;
        sy *= 1 - 0.14 * k;
      } else if (!p.grounded && this.state === 'playing') {
        sy *= p.vy < 0 ? 1.05 : 0.97;
        sx *= p.vy < 0 ? 0.95 : 1.03;
      }
      ctx.scale(sx, sy);
      ctx.drawImage(frame, -12, -24);
      ctx.restore();
    }

    drawParticles(ctx) {
      const list = this.particles;
      for (let i = 0; i < list.length; i++) {
        const pt = list[i];
        const t = U.clamp(pt.life / pt.maxLife, 0, 1);
        if (pt.shape === 'ring') {
          const k = 1 - t;
          const r = 5 + k * 15;
          ctx.globalAlpha = t * 0.85;
          ctx.fillStyle = pt.color;
          for (let a = 0; a < 8; a++) {
            const ang = (a / 8) * Math.PI * 2;
            ctx.fillRect(Math.round(pt.x + Math.cos(ang) * r) - 1, Math.round(pt.y + Math.sin(ang) * r) - 1, 2, 2);
          }
          continue;
        }
        ctx.globalAlpha = Math.min(1, t * 1.5);
        if (pt.shape === 'spark') {
          ctx.fillStyle = pt.color;
          const x = Math.round(pt.x);
          const y = Math.round(pt.y);
          const s = pt.size;
          ctx.fillRect(x - s, y - 1, s * 2 + 1, 2);
          ctx.fillRect(x - 1, y - s, 2, s * 2 + 1);
        } else if (pt.shape === 'confetti') {
          ctx.save();
          ctx.translate(Math.round(pt.x), Math.round(pt.y));
          ctx.rotate(pt.rot);
          ctx.fillStyle = pt.color;
          const flip = Math.abs(Math.cos(pt.rot * 1.3));
          ctx.fillRect(-pt.size / 2, -pt.size / 2, Math.max(1, pt.size * flip), pt.size);
          ctx.restore();
        } else {
          ctx.fillStyle = pt.color;
          ctx.fillRect(Math.round(pt.x - pt.size / 2), Math.round(pt.y - pt.size / 2), pt.size, pt.size);
        }
      }
      ctx.globalAlpha = 1;
    }

    drawFireflies(ctx, viewCam) {
      for (let i = 0; i < 18; i++) {
        const baseX = U.hash(i * 3.17 + 1.3) * 760;
        let sx = (baseX - viewCam * 0.72 + Math.sin(this.ambient * 0.5 + i) * 12) % 620;
        if (sx < 0) sx += 620;
        sx -= 70;
        if (sx < -4 || sx > W + 4) continue;
        const sy = 140 + U.hash(i * 7.71 + 2.2) * 82 + Math.sin(this.ambient * 1.4 + i * 2.1) * 5;
        const a = 0.18 + 0.38 * Math.abs(Math.sin(this.ambient * 1.7 + i * 1.3));
        ctx.globalAlpha = a;
        ctx.fillStyle = i % 3 === 0 ? '#fff3c4' : '#ffe08a';
        const size = i % 4 === 0 ? 2 : 1;
        ctx.fillRect(Math.round(sx), Math.round(sy), size, size);
        if (i % 5 === 0) {
          ctx.globalAlpha = a * 0.35;
          ctx.fillRect(Math.round(sx) - 2, Math.round(sy), 5, 1);
          ctx.fillRect(Math.round(sx), Math.round(sy) - 2, 1, 5);
        }
      }
      ctx.globalAlpha = 1;
    }

    drawWindmill(ctx, sx, baseY, time, phase) {
      const height = 42;
      // 塔身
      for (let y = 0; y < height; y++) {
        const w = 6 + Math.floor((y * 7) / height);
        const x = sx - Math.floor(w / 2);
        rect(ctx, x - 1, baseY - height + y, w + 2, 1, '#28465e');
        rect(ctx, x, baseY - height + y, w, 1, '#f1d6a6');
        rect(ctx, x, baseY - height + y, 1, 1, '#fff0c9');
        if (w > 6) rect(ctx, x + w - 2, baseY - height + y, 2, 1, '#c8a67d');
      }
      // 塔顶
      for (let i = 0; i < 7; i++) {
        const w = 4 + i * 2;
        rect(ctx, sx - Math.ceil(w / 2) - 1, baseY - height - 7 + i, w + 2, 1, '#28465e');
        rect(ctx, sx - Math.ceil(w / 2), baseY - height - 7 + i, w, 1, i < 2 ? '#ff9a82' : P.coralDark);
      }
      // 门与小窗
      rect(ctx, sx - 2, baseY - 9, 5, 9, '#28465e');
      rect(ctx, sx - 1, baseY - 8, 3, 8, '#6b4a45');
      rect(ctx, sx - 1, baseY - 26, 3, 4, '#28465e');
      rect(ctx, sx, baseY - 25, 1, 2, '#ffd166');

      // 四片风车叶（8 个离散角度，保留像素感）
      const cx = sx;
      const cy = baseY - height - 2;
      const step = Math.floor(time * 6 + phase * 8) % 8;
      const angle = (step / 8) * Math.PI * 2;
      for (let b = 0; b < 4; b++) {
        const a = angle + (b * Math.PI) / 2;
        for (let r = 5; r <= 24; r += 2) {
          const px = Math.round(cx + Math.cos(a) * r);
          const py = Math.round(cy + Math.sin(a) * r);
          if (r >= 13 && r <= 23) {
            rect(ctx, px - 2, py - 2, 4, 4, '#28465e');
            rect(ctx, px - 1, py - 1, 2, 2, r > 19 ? '#fff0c9' : '#ffe3a8');
          } else {
            rect(ctx, px - 1, py - 1, 2, 2, '#28465e');
          }
        }
      }
      rect(ctx, cx - 2, cy - 2, 5, 5, '#28465e');
      rect(ctx, cx - 1, cy - 1, 3, 3, P.yellow);
      rect(ctx, cx, cy, 1, 1, P.coral);
    }
  }

  Mikan.Game = Game;
})();
