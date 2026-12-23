/* 橘猫快跑 · 程序化像素素材（全部在本地生成，无外部图片依赖） */
(function () {
  'use strict';

  const M = window.Mikan;
  const P = M.PALETTE;
  const U = M.util;
  const INK = P.ink;

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    return { canvas: c, ctx };
  }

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

  /* ============================================================
   *  主角：橘猫「阿橘」 24x24 像素，多帧动画
   * ============================================================ */
  const HEAD = [
    '..OO.......OO..',
    '.OAAO.....OAAO.',
    '.OARAODADOARAO.',
    '.OAAAADADAAAAO.',
    'OAAAAAAAAAAAAAO',
    'OAAAAAAAAAAAAAO',
    'OAAEEAAAAAEEAAO',
    'OAAEWAAAAAEWAAO',
    'OAAEECCCCCEEAAO',
    'OHCCCCCPPCCCCHO',
    '.OACCCOCOCCCAO.',
    '..OOACCCCCAOO..',
  ];
  const HEAD_COLORS = {
    O: INK,
    A: P.orange,
    D: P.orangeDark,
    L: P.orangeLight,
    R: '#ffb38a',
    E: '#2b1f38',
    W: '#ffffff',
    C: P.cream,
    P: '#ff7d86',
    H: '#ff9d86',
  };

  function drawTail(ctx, pts, bob) {
    const path = pts.map(function (p) { return [p[0], p[1] + bob]; });
    const plot = function (size, color) {
      ctx.fillStyle = color;
      const off = size >> 1;
      for (let i = 0; i < path.length - 1; i++) {
        const a = path[i];
        const b = path[i + 1];
        const steps = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), 1);
        for (let s = 0; s <= steps; s++) {
          const x = Math.round(U.lerp(a[0], b[0], s / steps));
          const y = Math.round(U.lerp(a[1], b[1], s / steps));
          ctx.fillRect(x - off, y - off, size, size);
        }
      }
    };
    plot(4, INK);
    plot(2, P.orange);
    const tip = path[path.length - 1];
    rect(ctx, tip[0] - 1, tip[1] - 1, 2, 2, P.cream);
  }

  function drawLeg(ctx, x, y, h, tone) {
    rect(ctx, x, y, 4, h, INK);
    rect(ctx, x + 1, y, 2, Math.max(1, h - 1), tone);
    rect(ctx, x + 1, y + h - 1, 2, 1, P.cream);
  }

  function drawArm(ctx, x, y, raised) {
    rect(ctx, x, y, 4, 4, INK);
    rect(ctx, x + 1, y, 2, 3, P.orange);
    rect(ctx, x + 1, y + (raised ? 0 : 3), 2, 1, P.cream);
  }

  function drawCat(ctx, pose) {
    const bob = pose.bob || 0;
    const tails = [
      [[7, 17], [4, 17], [2, 15], [2, 12], [3, 10], [5, 9]],
      [[7, 17], [4, 17], [3, 15], [3, 12], [4, 10], [6, 9]],
      [[7, 17], [5, 16], [4, 14], [4, 12], [5, 10], [6, 9]],
    ];
    const trailPoses = [
      [[7, 12], [5, 12], [3, 13]],
      [[7, 12], [5, 11], [3, 11]],
      [[7, 12], [5, 13], [3, 14]],
    ];

    drawTail(ctx, tails[pose.tail || 0], bob);

    const legs = pose.legs || [[9, 20, 4, '#e88731'], [14, 20, 4, P.orange]];
    drawLeg(ctx, legs[0][0], legs[0][1], legs[0][2], legs[0][3]);
    drawLeg(ctx, legs[1][0], legs[1][1], legs[1][2], legs[1][3]);

    // 身体
    rect(ctx, 8, 13 + bob, 10, 7, INK);
    rect(ctx, 9, 20 + bob, 8, 1, INK);
    rect(ctx, 9, 14 + bob, 8, 6, P.orange);
    rect(ctx, 10, 20 + bob, 6, 1, P.orange);
    rect(ctx, 12, 15 + bob, 5, 5, P.cream);
    rect(ctx, 11, 19 + bob, 5, 1, P.cream);
    rect(ctx, 9, 15 + bob, 2, 2, P.orangeDark);

    // 围巾飘带
    const trail = trailPoses[pose.tail || 0];
    for (let i = 0; i < trail.length; i++) {
      const p = trail[i];
      rect(ctx, p[0] - 1, p[1] - 1 + bob, 4, 3, INK);
      rect(ctx, p[0], p[1] + bob, 3, 1, i === trail.length - 1 ? P.teal : P.tealDark);
    }

    // 头部
    const ox = 5;
    const oy = bob;
    for (let r = 0; r < HEAD.length; r++) {
      const row = HEAD[r];
      for (let c = 0; c < row.length; c++) {
        const ch = row[c];
        if (ch === '.') continue;
        ctx.fillStyle = HEAD_COLORS[ch];
        ctx.fillRect(ox + c, oy + r, 1, 1);
      }
    }

    // 眼睛状态覆盖
    const eyes = pose.eyes;
    if (eyes === 'blink' || eyes === 'closed') {
      rect(ctx, ox + 3, oy + 6, 2, 3, P.orange);
      rect(ctx, ox + 10, oy + 6, 2, 3, P.orange);
      if (eyes === 'blink') {
        rect(ctx, ox + 2, oy + 7, 4, 1, INK);
        rect(ctx, ox + 9, oy + 7, 4, 1, INK);
      } else {
        rect(ctx, ox + 2, oy + 8, 1, 1, INK);
        rect(ctx, ox + 3, oy + 7, 2, 1, INK);
        rect(ctx, ox + 5, oy + 8, 1, 1, INK);
        rect(ctx, ox + 9, oy + 8, 1, 1, INK);
        rect(ctx, ox + 10, oy + 7, 2, 1, INK);
        rect(ctx, ox + 12, oy + 8, 1, 1, INK);
      }
    } else if (eyes === 'hurt') {
      rect(ctx, ox + 3, oy + 6, 2, 3, P.orange);
      rect(ctx, ox + 10, oy + 6, 2, 3, P.orange);
      [[2, 6], [5, 6], [3, 7], [4, 7], [2, 8], [5, 8]].forEach(function (p) {
        rect(ctx, ox + p[0], oy + p[1], 1, 1, INK);
        rect(ctx, ox + p[0] + 7, oy + p[1], 1, 1, INK);
      });
      rect(ctx, ox + 6, oy + 9, 3, 2, '#7a2e3a');
      rect(ctx, ox + 6, oy + 10, 3, 1, P.coral);
    }

    // 胡须
    rect(ctx, 20, 8 + oy, 2, 1, 'rgba(43,31,56,.5)');
    rect(ctx, 21, 7 + oy, 2, 1, 'rgba(43,31,56,.4)');
    rect(ctx, 20, 10 + oy, 2, 1, 'rgba(43,31,56,.5)');
    rect(ctx, 21, 11 + oy, 2, 1, 'rgba(43,31,56,.4)');

    // 围巾领口
    rect(ctx, 8, 11 + bob, 11, 3, INK);
    rect(ctx, 9, 11 + bob, 9, 1, P.teal);
    rect(ctx, 9, 12 + bob, 8, 1, P.tealDark);
    rect(ctx, 10, 11 + bob, 3, 1, '#8ef0dc');

    // 前爪
    const arm = pose.arm || [16, 15];
    drawArm(ctx, arm[0], arm[1] + (pose.armBob === false ? 0 : bob), pose.raised);
  }

  function buildCat() {
    const baseLegs = [[9, 20, 4, '#e88731'], [14, 20, 4, P.orange]];
    const poses = {
      idle: [
        { bob: 0, tail: 0, legs: baseLegs, arm: [16, 15] },
        { bob: 0, tail: 1, legs: baseLegs, arm: [16, 15] },
        { bob: 1, tail: 2, legs: [[9, 20, 4, '#e88731'], [14, 20, 4, P.orange]], arm: [16, 15], armBob: false },
        { bob: 1, tail: 1, legs: [[9, 20, 4, '#e88731'], [14, 20, 4, P.orange]], arm: [16, 15], armBob: false },
        { bob: 0, tail: 0, legs: baseLegs, arm: [16, 15], eyes: 'blink' },
        { bob: 0, tail: 2, legs: baseLegs, arm: [16, 15] },
      ],
      run: [
        { bob: 0, tail: 0, legs: [[8, 20, 4, '#e88731'], [15, 19, 3, P.orange]], arm: [16, 15] },
        { bob: 1, tail: 1, legs: [[7, 20, 4, '#e88731'], [14, 19, 3, P.orange]], arm: [15, 15] },
        { bob: 1, tail: 2, legs: [[9, 19, 3, '#e88731'], [15, 20, 4, P.orange]], arm: [16, 14] },
        { bob: 0, tail: 1, legs: [[8, 19, 3, '#e88731'], [14, 20, 4, P.orange]], arm: [15, 15] },
        { bob: 0, tail: 0, legs: [[9, 19, 3, '#e88731'], [13, 20, 4, P.orange]], arm: [16, 15] },
        { bob: 1, tail: 2, legs: [[8, 20, 4, '#e88731'], [14, 19, 3, P.orange]], arm: [15, 16] },
      ],
      jump: [
        { bob: 0, tail: 1, legs: [[8, 19, 3, '#e88731'], [15, 18, 3, P.orange]], arm: [18, 12], raised: true },
      ],
      fall: [
        { bob: 0, tail: 2, legs: [[8, 20, 4, '#e88731'], [15, 20, 4, P.orange]], arm: [17, 14], raised: true },
      ],
      hurt: [
        { bob: 0, tail: 2, legs: [[8, 20, 4, '#e88731'], [15, 20, 4, P.orange]], arm: [17, 16], eyes: 'hurt' },
      ],
      cheer: [
        { bob: 0, tail: 0, legs: baseLegs, arm: [18, 10], raised: true, eyes: 'closed' },
        { bob: 1, tail: 1, legs: [[9, 20, 4, '#e88731'], [14, 20, 4, P.orange]], arm: [18, 9], raised: true, eyes: 'closed', armBob: false },
        { bob: 0, tail: 2, legs: baseLegs, arm: [19, 10], raised: true, eyes: 'closed' },
      ],
    };
    const out = {};
    Object.keys(poses).forEach(function (key) {
      out[key] = poses[key].map(function (pose) {
        const c = makeCanvas(24, 24);
        drawCat(c.ctx, pose);
        return c.canvas;
      });
    });
    return out;
  }

  /* ============================================================
   *  煤球怪 20x16
   * ============================================================ */
  function buildEnemy() {
    const frames = [];
    for (let f = 0; f < 4; f++) {
      const c = makeCanvas(20, 16);
      const ctx = c.ctx;
      const bob = [0, 1, 0, 1][f];
      const foot = [0, 1, 0, -1][f];
      const cx = 10;
      const cy = 8 + bob;

      pixelEllipse(ctx, cx, cy, 8, 7, INK);
      pixelEllipse(ctx, cx, cy, 7, 6, '#3b2b57');
      pixelEllipse(ctx, cx, cy + 1, 5, 4, '#49366d');
      pixelEllipse(ctx, cx - 3, cy - 3, 3, 2, '#6d5096');
      rect(ctx, 5, 4 + bob, 2, 1, '#a283c7');
      rect(ctx, 4, 5 + bob, 1, 1, '#a283c7');

      // 小角
      rect(ctx, 3, 2 + bob, 2, 2, INK);
      rect(ctx, 15, 2 + bob, 2, 2, INK);

      // 眼睛
      rect(ctx, 5, 7 + bob, 4, 3, INK);
      rect(ctx, 6, 7 + bob, 3, 3, P.yellow);
      rect(ctx, 7, 8 + bob, 2, 2, INK);
      rect(ctx, 6, 7 + bob, 1, 1, '#fff8dd');
      rect(ctx, 11, 7 + bob, 4, 3, INK);
      rect(ctx, 12, 7 + bob, 3, 3, P.yellow);
      rect(ctx, 13, 8 + bob, 2, 2, INK);
      rect(ctx, 12, 7 + bob, 1, 1, '#fff8dd');

      // 生气的眉毛
      rect(ctx, 5, 6 + bob, 3, 1, INK);
      rect(ctx, 4, 5 + bob, 2, 1, INK);
      rect(ctx, 12, 6 + bob, 3, 1, INK);
      rect(ctx, 14, 5 + bob, 2, 1, INK);

      // 嘴
      rect(ctx, 8, 11 + bob, 4, 1, INK);
      rect(ctx, 7, 12 + bob, 1, 1, INK);
      rect(ctx, 12, 12 + bob, 1, 1, INK);

      // 小脚
      rect(ctx, 3 + foot, 14, 4, 2, INK);
      rect(ctx, 4 + foot, 14, 2, 1, '#6b4c8a');
      rect(ctx, 13 - foot, 14, 4, 2, INK);
      rect(ctx, 14 - foot, 14, 2, 1, '#6b4c8a');

      frames.push(c.canvas);
    }
    return frames;
  }

  /* ============================================================
   *  小鱼干 14x10
   * ============================================================ */
  function buildFish() {
    const frames = [];
    for (let f = 0; f < 4; f++) {
      const c = makeCanvas(14, 10);
      const ctx = c.ctx;
      const tail = [0, 1, 0, -1][f];
      // 尾巴
      rect(ctx, 0, 2 + tail, 2, 2, INK);
      rect(ctx, 1, 3 + tail, 2, 4, INK);
      rect(ctx, 2, 4 + tail, 2, 2, '#ffb347');
      rect(ctx, 1, 4 + tail, 1, 2, '#ff9f43');
      // 背鳍
      rect(ctx, 5, 1, 5, 2, INK);
      rect(ctx, 6, 1, 3, 1, '#ff8a5c');
      // 身体
      rect(ctx, 3, 2, 10, 6, INK);
      rect(ctx, 3, 3, 9, 4, P.yellow);
      rect(ctx, 4, 6, 8, 1, '#ffb347');
      rect(ctx, 5, 3, 3, 1, P.yellowLight);
      // 眼睛
      rect(ctx, 10, 4, 2, 2, INK);
      rect(ctx, 11, 4, 1, 1, '#fffbe8');
      // 鱼鳃与嘴
      rect(ctx, 8, 5, 1, 2, '#e39a3a');
      rect(ctx, 12, 6, 1, 1, INK);
      frames.push(c.canvas);
    }
    return frames;
  }

  /* ============================================================
   *  场景道具
   * ============================================================ */
  function buildTree(pal, tall) {
    const w = 54;
    const h = tall ? 78 : 72;
    const c = makeCanvas(w, h);
    const ctx = c.ctx;
    const cx = 27;
    const trunkTop = h - 31;

    // 树干
    rect(ctx, cx - 3, trunkTop, 7, 31, INK);
    rect(ctx, cx - 2, trunkTop, 5, 30, '#7b4b3a');
    rect(ctx, cx - 2, trunkTop + 2, 1, 18, '#a66a4a');
    rect(ctx, cx + 1, trunkTop, 2, 30, '#5f3a34');
    rect(ctx, cx - 8, trunkTop + 7, 7, 3, INK);
    rect(ctx, cx - 7, trunkTop + 7, 5, 2, '#7b4b3a');

    const cy = tall ? 24 : 26;
    const blobs = tall
      ? [[cx, 14, 12, 10], [cx - 11, 28, 12, 12], [cx + 11, 28, 12, 12], [cx, 35, 18, 14]]
      : [[cx, cy, 21, 17], [cx - 12, cy + 10, 11, 10], [cx + 12, cy + 9, 12, 11], [cx, cy - 11, 12, 10]];

    blobs.forEach(function (b) { pixelEllipse(ctx, b[0], b[1], b[2] + 2, b[3] + 2, INK); });
    blobs.forEach(function (b) { pixelEllipse(ctx, b[0], b[1], b[2], b[3], pal.dark); });
    blobs.forEach(function (b) {
      if (b[3] > 10) pixelEllipse(ctx, b[0] - 1, b[1] - 2, b[2] - 3, b[3] - 3, pal.mid);
    });
    pixelEllipse(ctx, cx - 6, cy - (tall ? 8 : 8), 10, 7, pal.light);
    pixelEllipse(ctx, cx - 9, cy - (tall ? 10 : 10), 4, 3, pal.highlight);
    rect(ctx, cx - 15, cy + 3, 3, 2, pal.highlight);
    rect(ctx, cx + 10, cy - 2, 3, 2, pal.light);
    rect(ctx, cx + 15, cy + 8, 2, 2, pal.light);

    // 小果子
    rect(ctx, cx + 6, cy + 9, 2, 2, pal.fruit);
    rect(ctx, cx - 11, cy + 12, 2, 2, pal.fruit);
    if (tall) rect(ctx, cx + 2, cy + 18, 2, 2, pal.fruit);
    return c.canvas;
  }

  function buildBush(pal) {
    const c = makeCanvas(32, 18);
    const ctx = c.ctx;
    const blobs = [[16, 11, 13, 6], [8, 12, 7, 5], [24, 12, 7, 5]];
    blobs.forEach(function (b) { pixelEllipse(ctx, b[0], b[1], b[2] + 1, b[3] + 1, INK); });
    blobs.forEach(function (b) { pixelEllipse(ctx, b[0], b[1], b[2], b[3], pal.dark); });
    pixelEllipse(ctx, 14, 9, 10, 4, pal.mid);
    pixelEllipse(ctx, 11, 8, 5, 2, pal.light);
    rect(ctx, 21, 9, 2, 2, pal.fruit);
    rect(ctx, 7, 10, 2, 2, pal.fruit);
    return c.canvas;
  }

  function buildSign() {
    const c = makeCanvas(28, 32);
    const ctx = c.ctx;
    // 木桩
    rect(ctx, 12, 14, 4, 18, INK);
    rect(ctx, 13, 14, 2, 17, '#b9794f');
    rect(ctx, 13, 14, 1, 12, '#e2a56d');
    // 木牌
    rect(ctx, 2, 3, 24, 15, INK);
    rect(ctx, 3, 4, 22, 13, '#d59a62');
    rect(ctx, 3, 4, 22, 2, '#f2c486');
    rect(ctx, 3, 14, 22, 3, '#a86846');
    // 指向右的箭头
    rect(ctx, 7, 9, 9, 3, INK);
    rect(ctx, 14, 6, 3, 9, INK);
    rect(ctx, 16, 8, 3, 5, INK);
    rect(ctx, 18, 10, 2, 2, INK);
    // 小钉子
    rect(ctx, 5, 6, 1, 1, INK);
    rect(ctx, 22, 6, 1, 1, INK);
    return c.canvas;
  }

  function buildCheckpoint(active) {
    const c = makeCanvas(28, 56);
    const ctx = c.ctx;
    // 石座
    rect(ctx, 4, 50, 20, 6, INK);
    rect(ctx, 5, 51, 18, 4, '#6c637c');
    rect(ctx, 6, 51, 12, 1, '#958ba6');
    // 灯杆
    rect(ctx, 11, 12, 4, 40, INK);
    rect(ctx, 12, 13, 2, 38, '#c98b5c');
    rect(ctx, 12, 13, 1, 24, '#efb57b');
    // 灯笼
    rect(ctx, 6, 2, 16, 15, INK);
    rect(ctx, 7, 3, 14, 13, active ? '#ffcf5a' : '#263b56');
    rect(ctx, 8, 4, 12, 3, active ? '#fff0a8' : '#3a5872');
    rect(ctx, 9, 7, 10, 7, active ? '#ffb347' : '#1b2c44');
    rect(ctx, 11, 8, 6, 5, active ? '#fff8d6' : '#42647e');
    rect(ctx, 12, 9, 4, 3, active ? '#ffffff' : '#5b7f99');
    // 灯顶与流苏
    rect(ctx, 8, 0, 12, 3, INK);
    rect(ctx, 9, 1, 10, 1, active ? P.coral : '#5d506e');
    rect(ctx, 12, 17, 4, 5, INK);
    rect(ctx, 13, 17, 2, 4, active ? P.coral : '#6d5a7c');
    // 小旗
    const flagColor = active ? P.coral : '#45637a';
    const flagLight = active ? '#ff9a86' : '#5f8098';
    rect(ctx, 15, 22, 10, 3, INK);
    rect(ctx, 15, 25, 8, 3, INK);
    rect(ctx, 15, 28, 6, 3, INK);
    rect(ctx, 16, 23, 8, 2, flagColor);
    rect(ctx, 16, 26, 6, 2, flagColor);
    rect(ctx, 16, 29, 4, 2, flagColor);
    rect(ctx, 16, 23, 4, 1, flagLight);
    if (active) {
      rect(ctx, 3, 8, 2, 2, '#fff0a8');
      rect(ctx, 23, 6, 2, 2, '#fff0a8');
      rect(ctx, 22, 13, 1, 1, P.yellowLight);
    }
    return c.canvas;
  }

  function buildMushroom() {
    const c = makeCanvas(26, 18);
    const ctx = c.ctx;
    // 菌柄
    rect(ctx, 9, 9, 9, 9, INK);
    rect(ctx, 10, 10, 7, 7, '#ffe9c4');
    rect(ctx, 14, 10, 3, 7, '#e7c79d');
    rect(ctx, 11, 11, 2, 4, '#fff8e8');
    // 菌盖轮廓 + 填充
    pixelEllipse(ctx, 13, 7, 13, 8, INK);
    pixelEllipse(ctx, 13, 7, 11.5, 6.5, P.coral);
    pixelEllipse(ctx, 11, 5, 8, 3, '#ff8a70');
    pixelEllipse(ctx, 13, 10, 11, 2, P.coralDark);
    // 奶油斑点
    rect(ctx, 6, 5, 4, 3, P.cream);
    rect(ctx, 7, 4, 2, 1, P.cream);
    rect(ctx, 14, 3, 4, 3, P.cream);
    rect(ctx, 15, 2, 2, 1, P.cream);
    rect(ctx, 18, 8, 3, 2, P.cream);
    rect(ctx, 10, 8, 3, 2, P.cream);
    return c.canvas;
  }

  function buildGate() {
    const c = makeCanvas(86, 106);
    const ctx = c.ctx;
    const post = function (x) {
      rect(ctx, x, 34, 12, 66, INK);
      rect(ctx, x + 1, 35, 10, 64, P.coral);
      rect(ctx, x + 1, 35, 2, 64, '#ff9480');
      rect(ctx, x + 8, 35, 3, 64, P.coralDark);
      // 石座
      rect(ctx, x - 3, 93, 18, 10, INK);
      rect(ctx, x - 2, 94, 16, 8, '#6c637c');
      rect(ctx, x - 1, 95, 12, 2, '#9a90ad');
      rect(ctx, x + 8, 95, 5, 7, '#51495f');
    };
    post(10);
    post(64);

    // 下层横梁
    rect(ctx, 7, 28, 72, 9, INK);
    rect(ctx, 8, 29, 70, 7, P.tealDark);
    rect(ctx, 8, 29, 70, 2, P.teal);
    rect(ctx, 8, 34, 70, 2, '#145e63');

    // 上层大横梁（两端上翘）
    rect(ctx, 0, 8, 7, 10, INK);
    rect(ctx, 1, 9, 5, 8, P.coral);
    rect(ctx, 79, 8, 7, 10, INK);
    rect(ctx, 80, 9, 5, 8, P.coral);
    rect(ctx, 2, 13, 82, 15, INK);
    rect(ctx, 3, 14, 80, 13, P.coral);
    rect(ctx, 3, 14, 80, 3, '#ff9a82');
    rect(ctx, 3, 23, 80, 4, P.coralDark);
    rect(ctx, 5, 12, 76, 2, INK);
    rect(ctx, 8, 15, 70, 1, '#ffd0b8');

    // 中央牌匾
    rect(ctx, 29, 22, 28, 25, INK);
    rect(ctx, 30, 23, 26, 23, P.cream);
    rect(ctx, 31, 24, 24, 21, '#fff8e8');
    rect(ctx, 31, 24, 24, 2, P.yellow);
    rect(ctx, 31, 43, 24, 2, '#e9b25e');
    // 牌匾上的小鱼
    rect(ctx, 36, 31, 12, 7, INK);
    rect(ctx, 35, 33, 2, 3, INK);
    rect(ctx, 48, 32, 3, 5, INK);
    rect(ctx, 37, 32, 10, 5, P.yellow);
    rect(ctx, 37, 35, 10, 2, '#ffb347');
    rect(ctx, 38, 32, 3, 1, P.yellowLight);
    rect(ctx, 44, 33, 2, 2, INK);
    rect(ctx, 44, 33, 1, 1, '#ffffff');
    rect(ctx, 48, 33, 2, 1, '#ffb347');

    // 小彩旗
    const bunting = [
      { x: 17, c: P.yellow, l: P.yellowLight },
      { x: 27, c: P.coral, l: '#ff9a86' },
      { x: 57, c: P.teal, l: '#8ef0dc' },
      { x: 67, c: P.yellow, l: P.yellowLight },
    ];
    bunting.forEach(function (b) {
      for (let i = 0; i < 5; i++) {
        const w = 10 - i * 2;
        rect(ctx, b.x + i, 37 + i, w, 1, INK);
      }
      for (let i = 0; i < 4; i++) {
        const w = 8 - i * 2;
        rect(ctx, b.x + 1 + i, 38 + i, w, 1, i === 0 ? b.l : b.c);
      }
    });

    // 立柱上的小叶子
    rect(ctx, 8, 56, 3, 2, P.grass);
    rect(ctx, 9, 58, 3, 2, P.grassDark);
    rect(ctx, 75, 66, 3, 2, P.grass);
    rect(ctx, 74, 68, 3, 2, P.grassDark);
    return c.canvas;
  }

  function buildSpike() {
    const c = makeCanvas(16, 12);
    const ctx = c.ctx;
    [4, 12].forEach(function (cx) {
      for (let y = 0; y < 11; y++) {
        const w = Math.max(1, Math.round(((y + 1) / 11) * 8));
        rect(ctx, cx - Math.ceil(w / 2), y, w, 1, INK);
        if (w > 2) {
          const iw = w - 2;
          rect(ctx, cx - Math.floor(iw / 2), y, iw, 1, y < 5 ? '#f3f6fa' : '#b9c7d9');
        }
      }
    });
    rect(ctx, 0, 10, 16, 2, INK);
    rect(ctx, 1, 10, 14, 1, '#8794ad');
    return c.canvas;
  }

  /* ============================================================
   *  背景：天空、远山、中景山丘、近景灌木、云、太阳
   * ============================================================ */
  const BAYER = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5],
  ];

  function hexToRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function sampleStops(stops, t) {
    for (let i = 0; i < stops.length - 1; i++) {
      const a = stops[i];
      const b = stops[i + 1];
      if (t >= a[0] && t <= b[0]) {
        const k = (t - a[0]) / Math.max(0.0001, b[0] - a[0]);
        const ca = hexToRgb(a[1]);
        const cb = hexToRgb(b[1]);
        return [
          Math.round(U.lerp(ca[0], cb[0], k)),
          Math.round(U.lerp(ca[1], cb[1], k)),
          Math.round(U.lerp(ca[2], cb[2], k)),
        ];
      }
    }
    return hexToRgb(stops[stops.length - 1][1]);
  }

  function buildSky() {
    const W = M.CONFIG.VIEW_W;
    const H = M.CONFIG.VIEW_H;
    const c = makeCanvas(W, H);
    const ctx = c.ctx;
    const img = ctx.createImageData(W, H);
    const data = img.data;
    const stops = [
      [0.0, '#1f5a8a'],
      [0.2, '#2d86a8'],
      [0.42, '#5cc0b8'],
      [0.58, '#a5dfbd'],
      [0.72, '#ffe3a8'],
      [0.84, '#ffbf88'],
      [1.0, '#ff9a80'],
    ];
    const levels = 22;
    for (let y = 0; y < H; y++) {
      const t = y / (H - 1);
      const f = t * levels;
      const band = Math.floor(f);
      const frac = f - band;
      const c0 = sampleStops(stops, Math.min(1, band / levels));
      const c1 = sampleStops(stops, Math.min(1, (band + 1) / levels));
      for (let x = 0; x < W; x++) {
        const threshold = (BAYER[y & 3][x & 3] + 0.5) / 16;
        const col = frac > threshold ? c1 : c0;
        const i = (y * W + x) * 4;
        data[i] = col[0];
        data[i + 1] = col[1];
        data[i + 2] = col[2];
        data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);

    // 高处的小星点
    const stars = [[36, 16], [84, 30], [132, 12], [208, 24], [262, 14], [318, 34], [420, 18], [452, 42], [24, 50], [180, 46]];
    stars.forEach(function (s, i) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,244,214,.8)' : 'rgba(255,244,214,.45)';
      ctx.fillRect(s[0], s[1], i % 2 ? 1 : 2, i % 2 ? 1 : 2);
    });
    return c.canvas;
  }

  function buildFar() {
    const W = 480;
    const H = 150;
    const c = makeCanvas(W, H);
    const ctx = c.ctx;
    const ridge = function (base, amp, col, colHi, phase, freq) {
      for (let x = 0; x < W; x++) {
        const a = (x / W) * Math.PI * 2;
        const h = base
          + Math.sin(a * 2 + phase) * amp
          + Math.sin(a * 5 + phase * 1.7) * amp * 0.45
          + Math.sin(a * 11 + phase * 0.6) * amp * 0.16;
        const top = Math.round(H - h);
        ctx.fillStyle = col;
        ctx.fillRect(x, top, 1, H - top);
        ctx.fillStyle = colHi;
        ctx.fillRect(x, top, 1, 2);
      }
    };
    ridge(62, 20, '#6e6aa6', '#8f89c2', 0.4, 2);
    ridge(42, 16, '#595b97', '#7679b3', 2.1, 3);

    // 雪顶
    const peaks = [[64, 38], [188, 30], [310, 42], [430, 34]];
    peaks.forEach(function (p) {
      const x = p[0];
      const y = p[1];
      rect(ctx, x, y, 2, 2, '#ffe9c9');
      rect(ctx, x - 2, y + 2, 6, 2, '#ffe9c9');
      rect(ctx, x - 1, y + 4, 4, 2, '#e6d2d6');
      rect(ctx, x - 4, y + 4, 3, 2, '#ffe9c9');
      rect(ctx, x + 3, y + 4, 3, 2, '#ffe9c9');
    });

    // 远飞的小鸟
    [[110, 56], [122, 50], [232, 64], [244, 58], [360, 52]].forEach(function (b, i) {
      ctx.fillStyle = 'rgba(43,44,84,.75)';
      ctx.fillRect(b[0], b[1], 2, 1);
      ctx.fillRect(b[0] - 2, b[1] - 1, 2, 1);
      ctx.fillRect(b[0] + 2, b[1] - 1, 2, 1);
      if (i === 2) ctx.fillRect(b[0] - 4, b[1] - 2, 2, 1);
    });
    return c.canvas;
  }

  function buildMid() {
    const W = 480;
    const H = 96;
    const c = makeCanvas(W, H);
    const ctx = c.ctx;
    const hill = function (base, amp, col, hi, phase, shift) {
      for (let x = 0; x < W; x++) {
        const a = ((x + shift) / W) * Math.PI * 2;
        const h = base + Math.sin(a * 1 + phase) * amp + Math.sin(a * 3 + phase * 2) * amp * 0.3;
        const top = Math.round(H - h);
        ctx.fillStyle = col;
        ctx.fillRect(x, top, 1, H - top);
        ctx.fillStyle = hi;
        ctx.fillRect(x, top, 1, 2);
      }
    };
    hill(54, 16, '#3f8f8b', '#69b7a1', 0.3, 0);
    hill(38, 14, '#2c7278', '#448f8d', 2.2, 90);

    // 山坡上的小房子
    const house = function (x, base, scale) {
      const w = 16 * scale;
      const h = 10 * scale;
      rect(ctx, x, base - h, w, h, '#274f5c');
      rect(ctx, x + 2, base - h + 2, w - 4, h - 2, '#e8c48c');
      rect(ctx, x + w - 5, base - h + 2, 3, h - 2, '#c99a6e');
      for (let i = 0; i < 4; i++) {
        rect(ctx, x - 2 + i, base - h - 8 * scale + i * 2, w + 4 - i * 2, 2, i === 0 ? '#ff8a72' : '#c8544c');
      }
      rect(ctx, x + Math.floor(w / 2) - 1, base - 5, 3, 5, '#3d5a6e');
      rect(ctx, x + 2, base - h + 4, 2, 2, '#ffd166');
    };
    house(64, 66, 1.5);
    house(310, 60, 1.2);
    house(430, 70, 1.8);

    // 山脊上的小树丛
    for (let i = 0; i < 14; i++) {
      const x = 12 + i * 35 + (i % 3) * 6;
      const a = (x / W) * Math.PI * 2;
      const h = 38 + Math.sin(a * 1 + 2.2) * 14 + Math.sin(a * 3 + 4.4) * 4.2;
      const base = H - h;
      const size = 3 + (i % 2);
      rect(ctx, x, base - size * 2, size, size * 2, '#1f565d');
      rect(ctx, x - size + 1, base - size * 2 - 1, size * 2, size + 1, '#256469');
      rect(ctx, x - 1, base - size * 2 - 2, size - 1, 1, '#4a9187');
    }
    return c.canvas;
  }

  function buildNear() {
    const W = 480;
    const H = 60;
    const c = makeCanvas(W, H);
    const ctx = c.ctx;
    const clumps = [
      [34, 50, 26, 14], [62, 54, 18, 10], [210, 52, 32, 16], [246, 55, 20, 10],
      [366, 51, 26, 15], [400, 55, 22, 11], [452, 53, 18, 10],
    ];
    clumps.forEach(function (b, i) {
      pixelEllipse(ctx, b[0], b[1], b[2] + 2, b[3] + 2, '#153f4b');
      pixelEllipse(ctx, b[0], b[1], b[2], b[3], i % 2 ? '#1a4c55' : '#1d5258');
      pixelEllipse(ctx, b[0] - 4, b[1] - 4, b[2] * 0.55, b[3] * 0.45, '#276568');
      rect(ctx, b[0] + 6, b[1] - 3, 2, 2, '#3b7d75');
    });
    return c.canvas;
  }

  function buildCloud(w, h) {
    const c = makeCanvas(w, h);
    const ctx = c.ctx;
    const puffs = [
      [w * 0.28, h * 0.58, w * 0.22, h * 0.34],
      [w * 0.5, h * 0.45, w * 0.26, h * 0.42],
      [w * 0.72, h * 0.62, w * 0.2, h * 0.3],
    ];
    // 底部阴影
    pixelEllipse(ctx, w * 0.5, h * 0.72, w * 0.46, h * 0.24, '#f3c7a2');
    puffs.forEach(function (p) { pixelEllipse(ctx, p[0], p[1] + 2, p[2] + 1, p[3] + 1, '#f3c7a2'); });
    // 云体
    pixelEllipse(ctx, w * 0.5, h * 0.62, w * 0.44, h * 0.3, '#fff4dc');
    puffs.forEach(function (p) { pixelEllipse(ctx, p[0], p[1], p[2], p[3], '#fff4dc'); });
    pixelEllipse(ctx, w * 0.42, h * 0.4, w * 0.2, h * 0.2, '#fffaf0');
    return c.canvas;
  }

  function buildSun() {
    const size = 104;
    const c = makeCanvas(size, size);
    const ctx = c.ctx;
    const cx = 52;
    const cy = 52;
    const halo = [[46, 'rgba(255,211,130,.10)'], [38, 'rgba(255,214,140,.16)'], [32, 'rgba(255,224,158,.22)']];
    halo.forEach(function (h) { pixelEllipse(ctx, cx, cy, h[0], h[0], h[1]); });
    pixelEllipse(ctx, cx, cy, 26, 26, '#ffd98c');
    pixelEllipse(ctx, cx, cy - 1, 24, 24, '#fff0b8');
    pixelEllipse(ctx, cx - 3, cy - 5, 16, 14, '#fff8d8');
    // 复古横条落日
    ctx.clearRect(cx - 28, cy + 10, 56, 2);
    ctx.clearRect(cx - 26, cy + 16, 52, 3);
    ctx.clearRect(cx - 20, cy + 22, 40, 2);
    return c.canvas;
  }

  function buildBackdrop() {
    return {
      sky: buildSky(),
      far: buildFar(),
      mid: buildMid(),
      near: buildNear(),
      sun: buildSun(),
      clouds: [buildCloud(56, 22), buildCloud(40, 16), buildCloud(72, 26)],
    };
  }

  Mikan.buildAssets = function () {
    const green = { dark: '#22665f', mid: '#348c70', light: '#6fc27c', highlight: '#c8ef93', fruit: P.coral };
    const autumn = { dark: '#8a4a55', mid: '#c65f4c', light: '#f28d56', highlight: '#ffd07e', fruit: P.cream };
    const teal = { dark: '#1f5d66', mid: '#2f8580', light: '#63b991', highlight: '#c4eba2', fruit: P.yellow };

    Mikan.assets = {
      cat: buildCat(),
      enemy: buildEnemy(),
      fish: buildFish(),
      trees: [buildTree(green, true), buildTree(autumn, false), buildTree(teal, true)],
      bushes: [buildBush(green), buildBush(teal)],
      sign: buildSign(),
      checkpoint: { off: buildCheckpoint(false), on: buildCheckpoint(true) },
      mushroom: buildMushroom(),
      gate: buildGate(),
      spike: buildSpike(),
      backdrop: buildBackdrop(),
    };
    return Mikan.assets;
  };
})();
