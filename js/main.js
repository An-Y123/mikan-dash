/* 橘猫快跑 · 界面、输入绑定与主循环 */
(function () {
  'use strict';

  const M = window.Mikan;
  const U = M.util;
  const C = M.CONFIG;
  const L = M.LEVEL;
  const BEST_KEY = 'mikan-dash-best-v1';

  /* ---------------- 像素图标（内联 SVG） ---------------- */
  const ICONS = {
    heart: [
      '.XX.....XX.',
      'XXXX...XXXX',
      'XHHXXXXXXXX',
      'XHXXXXXXXXX',
      'XXXXXXXXXXX',
      '.XXXXXXXXX.',
      '..XXXXXXX..',
      '...XXXXX...',
      '....XXX....',
      '.....X.....',
    ],
    fish: [
      '.....XXXX.....',
      '...XXXXXXXX...',
      '.XXHXXXXXXXXX.',
      'XXXHXXXXXXXXX.',
      '.XXXXXXXXXXX..',
      '..XXXXXXXXX...',
      '....XXXXX.....',
    ],
    star: [
      '....X....',
      '....X....',
      '...XXX...',
      'XXXXXXXXX',
      '.XXXXXXX.',
      '..XXXXX..',
      '...XXX...',
      '..XX.XX..',
      '.X.....X.',
    ],
    clock: [
      '..XXXXX..',
      '.XXXXXXX.',
      'XXX...XXX',
      'XX..X..XX',
      'XX..XX.XX',
      'XX.....XX',
      'XXX...XXX',
      '.XXXXXXX.',
      '..XXXXX..',
    ],
    cat: [
      'X.........X',
      'XX.......XX',
      'XXXXXXXXXXX',
      'XXXXXXXXXXX',
      'XX.XXXXX.XX',
      'XXXXXXXXXXX',
      'XXXX.X.XXXX',
      '.XXXXXXXXX.',
      '..XXXXXXX..',
    ],
  };

  function pixelSvg(name) {
    const rows = ICONS[name];
    const h = rows.length;
    const w = rows[0].length;
    let body = '';
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const ch = rows[y][x];
        if (ch === 'X' || ch === 'H') {
          body += '<rect class="px-' + ch + '" x="' + x + '" y="' + y + '" width="1" height="1"/>';
        }
      }
    }
    return '<svg class="pixel-svg" viewBox="0 0 ' + w + ' ' + h + '" shape-rendering="crispEdges" aria-hidden="true">' + body + '</svg>';
  }

  function injectIcons() {
    document.querySelectorAll('[data-icon]').forEach(function (el) {
      const name = el.getAttribute('data-icon');
      if (ICONS[name]) el.innerHTML = pixelSvg(name);
    });
  }

  /* ---------------- 本地最佳纪录 ---------------- */
  function loadBest() {
    try {
      const raw = localStorage.getItem(BEST_KEY);
      if (!raw) return null;
      const b = JSON.parse(raw);
      if (b && typeof b.time === 'number' && typeof b.stars === 'number') return b;
    } catch (e) { /* 忽略 */ }
    return null;
  }

  function saveBest(best) {
    try {
      localStorage.setItem(BEST_KEY, JSON.stringify(best));
    } catch (e) { /* 忽略 */ }
  }

  function isBetterResult(result, best) {
    if (!best) return true;
    if (result.stars !== best.stars) return result.stars > best.stars;
    return result.time < best.time;
  }

  /* ---------------- 初始化 ---------------- */
  function init() {
    injectIcons();
    M.buildAssets();
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
      document.documentElement.classList.add('has-touch');
    }

    const $ = function (id) { return document.getElementById(id); };
    const canvas = $('game');
    const stage = $('stage');
    const hud = $('hud');
    const heartsEl = $('hearts');
    const fishChip = $('fishChip');
    const fishCountEl = $('fishCount');
    const fishTotalEl = $('fishTotal');
    const timerEl = $('timer');
    const progressFillEl = $('progressFill');
    const progressDotEl = $('progressDot');
    const progressTicksEl = $('progressTicks');
    const zoneBanner = $('zoneBanner');
    const zoneKicker = $('zoneKicker');
    const zoneName = $('zoneName');
    const zoneTip = $('zoneTip');
    const toastEl = $('toast');
    const overlayStart = $('overlayStart');
    const overlayPause = $('overlayPause');
    const overlayResult = $('overlayResult');
    const bestRow = $('bestRow');
    const muteBtn = $('muteBtn');
    const muteLabel = $('muteLabel');
    const soundDot = $('soundDot');
    const fullscreenBtn = $('fullscreenBtn');

    const audio = new M.AudioEngine();
    const input = new M.Input();

    let toastTimer = null;
    let zoneTimer = null;

    /* ---------------- 进度条刻度 ---------------- */
    const ticks = [];
    const startX = L.start.x;
    const spanX = L.finish.triggerX - startX;
    L.checkpoints.forEach(function (cp) {
      const tick = document.createElement('span');
      tick.className = 'progress-tick';
      const pct = U.clamp((cp.x - startX) / spanX, 0, 1) * 100;
      tick.style.left = pct.toFixed(2) + '%';
      progressTicksEl.appendChild(tick);
      ticks.push({ el: tick, pct: pct });
    });

    let ticksOn = -1;
    function updateTicks(progress) {
      const p = progress * 100;
      let count = 0;
      for (let i = 0; i < ticks.length; i++) {
        if (p >= ticks[i].pct - 0.3) count++;
      }
      if (count === ticksOn) return;
      ticksOn = count;
      for (let i = 0; i < ticks.length; i++) {
        ticks[i].el.classList.toggle('is-on', i < count);
      }
    }

    /* ---------------- HUD 同步 ---------------- */
    const hudCache = { hearts: -1, fish: -1, total: -1, time: '', progress: -1 };

    function resetHudCache() {
      hudCache.hearts = -1;
      hudCache.fish = -1;
      hudCache.total = -1;
      hudCache.time = '';
      hudCache.progress = -1;
      ticksOn = -1;
    }

    function renderHearts(count, max) {
      let html = '';
      for (let i = 0; i < max; i++) {
        html += '<span class="heart' + (i < count ? '' : ' is-empty') + '">' + pixelSvg('heart') + '</span>';
      }
      heartsEl.innerHTML = html;
      heartsEl.setAttribute('aria-label', '生命值 ' + count + '/' + max);
    }

    function pulseClass(el, cls) {
      el.classList.remove(cls);
      void el.offsetWidth;
      el.classList.add(cls);
      window.setTimeout(function () { el.classList.remove(cls); }, 420);
    }

    function syncHud() {
      if (game.state === 'title') return;
      const data = game.getHud();

      if (data.hearts !== hudCache.hearts) {
        if (hudCache.hearts >= 0 && data.hearts < hudCache.hearts) pulseClass(heartsEl, 'is-hit');
        renderHearts(data.hearts, data.maxHearts);
        hudCache.hearts = data.hearts;
      }
      if (data.fish !== hudCache.fish || data.totalFish !== hudCache.total) {
        if (hudCache.fish >= 0 && data.fish > hudCache.fish) pulseClass(fishChip, 'is-pop');
        fishCountEl.textContent = String(data.fish);
        fishTotalEl.textContent = String(data.totalFish);
        hudCache.fish = data.fish;
        hudCache.total = data.totalFish;
      }
      const timeText = U.formatTime(data.time);
      if (timeText !== hudCache.time) {
        timerEl.textContent = timeText;
        hudCache.time = timeText;
      }
      const progress = Math.round(data.progress * 1000) / 1000;
      if (progress !== hudCache.progress) {
        const pct = (progress * 100).toFixed(1) + '%';
        progressFillEl.style.width = pct;
        progressDotEl.style.left = pct;
        updateTicks(progress);
        hudCache.progress = progress;
      }
    }

    /* ---------------- 提示与横幅 ---------------- */
    function hideToast() {
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = null;
      toastEl.classList.remove('is-visible');
    }

    function showToast(text, duration) {
      if (toastTimer) clearTimeout(toastTimer);
      toastEl.textContent = text;
      toastEl.classList.remove('is-visible');
      void toastEl.offsetWidth;
      toastEl.classList.add('is-visible');
      toastTimer = window.setTimeout(function () {
        toastEl.classList.remove('is-visible');
        toastTimer = null;
      }, duration || 1900);
    }

    function hideZoneBanner() {
      if (zoneTimer) clearTimeout(zoneTimer);
      zoneTimer = null;
      zoneBanner.classList.remove('is-visible');
    }

    function showZoneBanner(zone) {
      zoneKicker.textContent = zone.label;
      zoneName.textContent = zone.name;
      zoneTip.textContent = zone.tip;
      zoneBanner.classList.remove('is-visible');
      void zoneBanner.offsetWidth;
      zoneBanner.classList.add('is-visible');
      if (zoneTimer) clearTimeout(zoneTimer);
      zoneTimer = window.setTimeout(function () {
        zoneBanner.classList.remove('is-visible');
        zoneTimer = null;
      }, 2200);
    }

    /* ---------------- 最佳纪录展示 ---------------- */
    function renderBestRow() {
      const best = loadBest();
      if (!best) {
        bestRow.innerHTML = '<span>还没有最佳纪录，去写下第一笔吧</span>';
        return;
      }
      let stars = '';
      for (let i = 0; i < 3; i++) {
        stars += '<span class="star' + (i < best.stars ? '' : ' is-empty') + '">' + pixelSvg('star') + '</span>';
      }
      bestRow.innerHTML =
        '<span>最佳纪录</span><b>' + U.formatTime(best.time) + '</b>' +
        '<span>·</span><span>小鱼干 <b>' + best.fish + '/' + best.totalFish + '</b></span>' +
        '<span>·</span><span class="best-stars">' + stars + '</span>';
    }

    /* ---------------- 遮罩与状态 ---------------- */
    const overlays = { start: overlayStart, pause: overlayPause, result: overlayResult };

    function hideOverlays() {
      Object.keys(overlays).forEach(function (key) { overlays[key].classList.add('hidden'); });
    }

    function showOverlay(name) {
      hideOverlays();
      overlays[name].classList.remove('hidden');
    }

    function setStageState(state) {
      stage.dataset.state = state;
      hud.classList.toggle('hidden', state === 'title');
    }

    /* ---------------- 游戏回调 ---------------- */
    const game = new M.Game(canvas, input, audio, {
      onZone: function (zone) {
        showZoneBanner(zone);
      },
      onCheckpoint: function (cp, index, total) {
        showToast('灯笼点亮 · 存档点 ' + (index + 1) + '/' + total);
      },
      onRespawn: function () {
        showToast('掉下去啦，从灯笼处重新出发');
      },
      onFinish: function (result) {
        showResult(result);
      },
    });

    /* ---------------- 流程控制 ---------------- */
    function startRun() {
      audio.init();
      audio.sfx('click');
      input.clear();
      hideToast();
      hideZoneBanner();
      hideOverlays();
      resetHudCache();
      game.start();
      setStageState('playing');
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    }

    function restartRun() {
      startRun();
    }

    function pauseGame() {
      if (!game.pause()) return;
      input.clear();
      hideToast();
      hideZoneBanner();
      setStageState('paused');
      showOverlay('pause');
    }

    function resumeGame() {
      if (!game.resume()) return;
      input.clear();
      hideOverlays();
      setStageState('playing');
    }

    function goTitle() {
      input.clear();
      hideToast();
      hideZoneBanner();
      game.toTitle();
      setStageState('title');
      showOverlay('start');
      resetHudCache();
      renderBestRow();
    }

    function showResult(result) {
      input.clear();
      hideToast();
      hideZoneBanner();
      setStageState('result');
      const win = result.win;

      $('resultEyebrow').textContent = win ? 'STAGE CLEAR' : 'TRY AGAIN';
      $('resultTitle').textContent = win ? '冲线成功！' : '体力耗尽';
      $('resultDesc').textContent = win
        ? '阿橘带着小鱼干冲过了终点，晚风正好。'
        : '阿橘摔倒了，调整节奏再试一次吧。';

      const rankBadge = $('rankBadge');
      rankBadge.className = 'rank-badge rank-' + (win ? result.rank : 'X');
      rankBadge.textContent = win ? result.rank : '!';
      $('rankTitle').textContent = win ? result.title : '再接再厉';

      let starsHtml = '';
      for (let i = 0; i < 3; i++) {
        starsHtml += '<span class="star' + (i < result.stars ? '' : ' is-empty') + '">' + pixelSvg('star') + '</span>';
      }
      $('resultStars').innerHTML = starsHtml;

      $('statTime').textContent = U.formatTime(result.time);
      $('statFish').textContent = result.fish + '/' + result.totalFish;
      $('statHearts').textContent = win ? String(result.hearts) : '0';
      $('statHits').textContent = String(result.hits);

      let note = '';
      if (win) {
        if (result.allFish && result.noHit) {
          note = '<b>完美通关！</b>小鱼干全收集 + 全程无伤，三星「传说橘猫」！';
        } else if (result.allFish) {
          note = '小鱼干全部到手！再试试全程无伤，就能拿到三星评价。';
        } else if (result.noHit) {
          note = '全程零受击！还有小鱼干藏在岔路和高台上。';
        } else {
          note = '已通关！集齐 ' + result.totalFish + ' 条小鱼干并全程无伤，可以拿到三星评价。';
        }
        const best = loadBest();
        if (isBetterResult(result, best)) {
          saveBest({
            time: result.time,
            fish: result.fish,
            totalFish: result.totalFish,
            stars: result.stars,
            rank: result.rank,
          });
          note = '<b>新纪录！</b>' + note;
        }
      } else {
        const pct = Math.round(result.progress * 100);
        note = '本次跑到了全程的 <b>' + pct + '%</b>，已收集 <b>' + result.fish + '/' + result.totalFish + '</b> 条小鱼干。';
      }
      $('resultNote').innerHTML = note;

      showOverlay('result');
      renderBestRow();
    }

    /* ---------------- 声音与全屏 ---------------- */
    function updateMuteUi() {
      muteLabel.textContent = audio.muted ? '音效 关' : '音效 开';
      soundDot.classList.toggle('is-off', audio.muted);
      muteBtn.setAttribute('aria-pressed', String(audio.muted));
    }

    function toggleMute() {
      audio.init();
      const muted = audio.toggleMute();
      updateMuteUi();
      if (!muted) audio.sfx('click');
    }

    muteBtn.addEventListener('click', toggleMute);
    updateMuteUi();

    if (document.documentElement.requestFullscreen) {
      fullscreenBtn.addEventListener('click', function () {
        audio.init();
        audio.sfx('click');
        if (document.fullscreenElement) {
          document.exitFullscreen();
        } else {
          const p = document.documentElement.requestFullscreen();
          if (p && p.catch) p.catch(function () {});
        }
      });
      document.addEventListener('fullscreenchange', function () {
        fullscreenBtn.textContent = document.fullscreenElement ? '退出全屏' : '全屏';
      });
    } else {
      fullscreenBtn.style.display = 'none';
    }

    /* ---------------- 按钮绑定 ---------------- */
    $('startBtn').addEventListener('click', startRun);
    $('pauseBtn').addEventListener('click', function () {
      audio.init();
      pauseGame();
    });
    $('resumeBtn').addEventListener('click', function () {
      audio.sfx('click');
      resumeGame();
    });
    $('restartFromPauseBtn').addEventListener('click', function () {
      audio.sfx('click');
      restartRun();
    });
    $('titleFromPauseBtn').addEventListener('click', function () {
      audio.sfx('click');
      goTitle();
    });
    $('retryBtn').addEventListener('click', function () {
      audio.sfx('click');
      restartRun();
    });
    $('titleFromResultBtn').addEventListener('click', function () {
      audio.sfx('click');
      goTitle();
    });

    /* ---------------- 触屏按键 ---------------- */
    document.querySelectorAll('.touch-btn').forEach(function (btn) {
      const action = btn.getAttribute('data-action');
      const press = function (e) {
        e.preventDefault();
        audio.init();
        input.setVirtual(action, true);
        btn.classList.add('is-down');
        try { btn.setPointerCapture(e.pointerId); } catch (err) { /* 忽略 */ }
      };
      const release = function (e) {
        if (e) e.preventDefault();
        input.setVirtual(action, false);
        btn.classList.remove('is-down');
      };
      btn.addEventListener('pointerdown', press);
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('lostpointercapture', release);
      btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    });

    /* ---------------- 全局快捷键 ---------------- */
    window.addEventListener('keydown', function (e) {
      if (e.repeat) return;
      const state = game.state;

      if (e.code === 'KeyM') {
        toggleMute();
        return;
      }

      if (e.code === 'Enter') {
        if (state === 'title') {
          e.preventDefault();
          startRun();
        } else if (state === 'paused') {
          e.preventDefault();
          resumeGame();
        } else if ((state === 'won' || state === 'lost') && game.resultShown) {
          e.preventDefault();
          restartRun();
        }
        return;
      }

      if (e.code === 'Space') {
        if (state === 'title') {
          e.preventDefault();
          startRun();
        } else if ((state === 'won' || state === 'lost') && game.resultShown) {
          e.preventDefault();
          restartRun();
        }
        return;
      }

      if (e.code === 'KeyP' || e.code === 'Escape') {
        if (state === 'playing') {
          e.preventDefault();
          pauseGame();
        } else if (state === 'paused') {
          e.preventDefault();
          resumeGame();
        }
        return;
      }

      if (e.code === 'KeyR') {
        if (state === 'paused' || ((state === 'won' || state === 'lost') && game.resultShown)) {
          e.preventDefault();
          restartRun();
        }
      }
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden && game.state === 'playing') pauseGame();
    });

    /* ---------------- 主循环（固定 120Hz 物理步长） ---------------- */
    const STEP = 1 / 120;
    let last = performance.now();
    let acc = 0;

    function frame(now) {
      let dt = (now - last) / 1000;
      last = now;
      if (dt > 0.1) dt = 0.1;
      if (dt < 0) dt = 0;
      acc += dt;

      let steps = 0;
      while (acc >= STEP && steps < 24) {
        game.update(STEP);
        acc -= STEP;
        steps++;
      }
      if (steps >= 24) acc = 0;
      if (steps > 0) input.endFrame();

      game.render();
      syncHud();
      requestAnimationFrame(frame);
    }

    // 初始状态
    setStageState('title');
    showOverlay('start');
    renderBestRow();
    requestAnimationFrame(frame);

    // 便于调试与自动化验证
    M.app = {
      game: game,
      input: input,
      audio: audio,
      startRun: startRun,
      restartRun: restartRun,
      pauseGame: pauseGame,
      resumeGame: resumeGame,
      goTitle: goTitle,
      showResult: showResult,
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
