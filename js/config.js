/* 橘猫快跑 · 配置与关卡数据 */
(function () {
  'use strict';

  const Mikan = (window.Mikan = window.Mikan || {});

  Mikan.CONFIG = {
    VIEW_W: 480,
    VIEW_H: 270,
    FLOOR: 222,
    MAX_HEARTS: 3,

    // 玩家手感参数（像素 / 秒）
    RUN_SPEED: 128,
    ACCEL_GROUND: 1500,
    ACCEL_AIR: 1050,
    FRICTION_GROUND: 1900,
    FRICTION_AIR: 420,
    GRAVITY: 1050,
    JUMP_VELOCITY: -356,
    DOUBLE_JUMP_VELOCITY: -326,
    JUMP_CUT_VELOCITY: -250,
    BOUNCE_VELOCITY: -474,
    STOMP_VELOCITY: -286,
    MAX_FALL: 520,
    COYOTE_TIME: 0.1,
    JUMP_BUFFER: 0.12,
    INVULN_TIME: 1.35,
    FALL_Y: 288,
  };

  // 美术调色板：暖色夕阳 + 青绿山野
  Mikan.PALETTE = {
    ink: '#2b1f38',
    inkSoft: '#3d2c4d',
    cream: '#fff4d6',
    paper: '#ffe6b8',
    coral: '#ff6b5e',
    coralDark: '#d94a48',
    yellow: '#ffd166',
    yellowLight: '#fff0a8',
    orange: '#f59a3c',
    orangeDark: '#d9772b',
    orangeLight: '#ffc15a',
    teal: '#2fb7a5',
    tealDark: '#1b7d7c',
    skyTop: '#1f5f8f',
    skyMid: '#62c2bb',
    skyLow: '#ffe2a6',
    dirt: '#9a5f47',
    dirtDark: '#6f423c',
    dirtLight: '#c5835a',
    grassLight: '#c9f27a',
    grass: '#86d968',
    grassDark: '#4aa85c',
    grassDeep: '#2f7d5b',
  };

  // 关卡：一条 5520px 的横版赛道，分三段
  // 坐标以画布 480x270 为基准，地面顶部 y = 222
  const LEVEL = {
    width: 5520,
    start: { x: 72, y: 204 },
    zones: [
      { x: 0, name: '青草坡', label: '第一段 · 青草坡', tip: '向前冲，别忘了沿途的小鱼干' },
      { x: 1840, name: '风车谷', label: '第二段 · 风车谷', tip: '踩上蘑菇借力，坐稳移动平台' },
      { x: 3620, name: '晚霞岭', label: '第三段 · 晚霞岭', tip: '拾级而上，终点就在前面' },
    ],

    // 实心地面块（会一直画到画面底部）
    grounds: [
      { x: 0, w: 560, top: 222 },
      { x: 632, w: 348, top: 222 },
      { x: 1050, w: 340, top: 222 },
      { x: 1466, w: 294, top: 222 },
      { x: 1832, w: 468, top: 222 },
      { x: 2600, w: 450, top: 222 },
      { x: 3120, w: 420, top: 222 },
      { x: 3612, w: 408, top: 222 },
      { x: 4260, w: 480, top: 222 },
      { x: 4828, w: 692, top: 222 },
    ],

    // 悬空草地平台（实心，厚 12px）
    platforms: [
      { x: 250, y: 190, w: 64 },
      { x: 1130, y: 182, w: 80 },
      { x: 2140, y: 150, w: 90 },
      { x: 2780, y: 182, w: 64 },
      { x: 3220, y: 150, w: 86 },
      { x: 3736, y: 184, w: 64 },
      { x: 3836, y: 150, w: 64 },
      { x: 3936, y: 116, w: 80 },
      { x: 4040, y: 150, w: 72 },
      { x: 4160, y: 186, w: 72 },
      { x: 4762, y: 198, w: 60 },
    ],

    // 移动平台：axis 为移动轴，range 为单向行程，speed 为往返速度
    movers: [
      { x: 2318, y: 204, w: 64, h: 10, axis: 'x', range: 24, speed: 30, phase: 0 },
      { x: 2452, y: 188, w: 64, h: 10, axis: 'x', range: 24, speed: 28, phase: 0.5 },
    ],

    spikes: [
      { x: 392, w: 32, y: 222 },
      { x: 1252, w: 48, y: 222 },
      { x: 1940, w: 48, y: 222 },
      { x: 2968, w: 32, y: 222 },
      { x: 3412, w: 48, y: 222 },
      { x: 4600, w: 48, y: 222 },
      { x: 5096, w: 48, y: 222 },
    ],

    // 弹簧蘑菇：踩中顶部会弹起
    pads: [
      { x: 2086, y: 212, w: 26 },
      { x: 3168, y: 212, w: 26 },
    ],

    // 煤球怪巡逻区间（min / max 为怪物中心点活动范围，y 为脚底）
    enemies: [
      { min: 770, max: 900, y: 222, speed: 30, start: 820 },
      { min: 1520, max: 1650, y: 222, speed: 34, start: 1560 },
      { min: 2720, max: 2860, y: 222, speed: 32, start: 2780 },
      { min: 4390, max: 4520, y: 222, speed: 34, start: 4440 },
      { min: 4900, max: 5010, y: 222, speed: 36, start: 4960 },
    ],

    // 15 条小鱼干：部分放在必经之路上，部分需要绕路或二段跳
    fish: [
      [170, 202],
      [282, 170],
      [408, 168],
      [596, 170],
      [842, 170],
      [1170, 162],
      [1602, 170],
      [2185, 130],
      [2352, 186],
      [2812, 162],
      [3272, 130],
      [3868, 130],
      [3976, 96],
      [4624, 164],
      [5120, 164],
    ],

    checkpoints: [
      { x: 690, y: 222 },
      { x: 1710, y: 222 },
      { x: 2670, y: 222 },
      { x: 3680, y: 222 },
      { x: 4310, y: 222 },
      { x: 5190, y: 222 },
    ],

    finish: { x: 5340, y: 222, w: 80, h: 100, triggerX: 5380 },

    // 场景装饰（全部不参与碰撞，绘制在角色后方）
    decor: [
      { type: 'tree', v: 0, x: 38, y: 222 },
      { type: 'bush', x: 138, y: 222 },
      { type: 'tree', v: 2, x: 482, y: 222 },
      { type: 'bush', x: 668, y: 222 },
      { type: 'tree', v: 1, x: 938, y: 222 },
      { type: 'bush', x: 1072, y: 222 },
      { type: 'tree', v: 0, x: 1352, y: 222 },
      { type: 'bush', x: 1490, y: 222 },
      { type: 'tree', v: 2, x: 1738, y: 222 },
      { type: 'bush', x: 1872, y: 222 },
      { type: 'tree', v: 1, x: 2030, y: 222 },
      { type: 'bush', x: 2282, y: 222 },
      { type: 'tree', v: 0, x: 2648, y: 222 },
      { type: 'bush', x: 2920, y: 222 },
      { type: 'tree', v: 2, x: 3032, y: 222 },
      { type: 'bush', x: 3144, y: 222 },
      { type: 'tree', v: 1, x: 3480, y: 222 },
      { type: 'bush', x: 3708, y: 222 },
      { type: 'tree', v: 0, x: 3652, y: 222 },
      { type: 'bush', x: 3994, y: 222 },
      { type: 'tree', v: 2, x: 4360, y: 222 },
      { type: 'bush', x: 4700, y: 222 },
      { type: 'tree', v: 1, x: 4860, y: 222 },
      { type: 'bush', x: 5040, y: 222 },
      { type: 'tree', v: 0, x: 5470, y: 222 },
      { type: 'sign', x: 106, y: 222 },
      { type: 'sign', x: 2284, y: 222 },
      { type: 'sign', x: 5180, y: 222 },
    ],
  };

  Mikan.LEVEL = LEVEL;

  // 通用小工具
  Mikan.util = {
    clamp(v, min, max) {
      return v < min ? min : v > max ? max : v;
    },
    lerp(a, b, t) {
      return a + (b - a) * t;
    },
    moveToward(v, target, maxDelta) {
      if (Math.abs(target - v) <= maxDelta) return target;
      return v + Math.sign(target - v) * maxDelta;
    },
    overlap(a, b) {
      return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    },
    // 可复现的伪随机，保证像素纹理不闪烁
    hash(n) {
      const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
      return s - Math.floor(s);
    },
    pad2(n) {
      return n < 10 ? '0' + n : '' + n;
    },
    formatTime(sec) {
      const totalTenths = Math.floor(sec * 10);
      const m = Math.floor(totalTenths / 600);
      const s = Math.floor((totalTenths % 600) / 10);
      const t = totalTenths % 10;
      return Mikan.util.pad2(m) + ':' + Mikan.util.pad2(s) + '.' + t;
    },
  };
})();
