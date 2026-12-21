/* ==========================================================
   ADD-ON LAYER —— 信 · 揉碎 · 音乐（运行在模板脚本之后）
   ========================================================== */
(function () {
  'use strict';

  var html = document.documentElement;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var sstep = function (e0, e1, x) { var t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
  var sm01 = function (t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  var eoc = function (t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); };
  var eio = function (t) { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

  var reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  var fineMQ = window.matchMedia('(hover: hover) and (pointer: fine)');
  var reduce = reduceMQ.matches && !/[?&]motion=(full|on|1)\b/.test(location.search);
  var fine = fineMQ.matches;

  var hasGsap = !!(window.gsap && window.ScrollTrigger);
  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;

  html.classList.add('js');
  if (reduce || !hasGsap) html.classList.add('reduce');
  html.classList.add(hasGsap && !reduce ? 'gsap-on' : 'no-gsap');

  /* ---------- 刷新保护：永远从门页顶部开始 ----------
     浏览器「恢复滚动位置」会把手动滚动到暗场段落（如 Press 段，几乎全黑）后再刷新的页面
     留在原处；若此时门页仍处于锁定状态（iOS Safari / 微信内置浏览器里 overflow:hidden
     并不钳制滚动），就会看到一屏全黑且无法滚动。这里：禁用恢复 + 立即回顶 + 解除锁定。 */
  try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) {}
  function forceTop() {
    var y = window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0;
    if (y !== 0) {
      // 只有「被恢复了滚动位置」才解除门页锁定：这类环境里 locked 反而会把人困在黑屏
      html.classList.remove('locked');
      if (lenis) { try { lenis.start(); } catch (e) {} }
      try { window.scrollTo(0, 0); } catch (e) {}
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }
  }
  forceTop();
  document.addEventListener('DOMContentLoaded', forceTop);
  window.addEventListener('load', function () { forceTop(); window.setTimeout(forceTop, 60); window.setTimeout(forceTop, 250); });
  window.addEventListener('pageshow', function () { forceTop(); window.setTimeout(forceTop, 60); window.setTimeout(forceTop, 250); });
  window.addEventListener('beforeunload', function () { forceTop(); });

  var lenis = null;
  if (hasGsap && !reduce && window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.085, smoothWheel: true, syncTouch: false });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
  }
  function scrollToEl(el) {
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { duration: 1.6, easing: function (t) { return 1 - Math.pow(1 - t, 4); } });
    else window.scrollTo({ top: el.getBoundingClientRect().top + window.pageYOffset, behavior: reduce ? 'auto' : 'smooth' });
  }
  function inViewport(el) {
    if (!el) return false;
    var r = el.getBoundingClientRect();
    return r.top < window.innerHeight && r.bottom > 0;
  }

  function initWinter() {
    var cake = $('#birthdayCake');
    var canvas = document.createElement('canvas');
    canvas.id = 'snowfallCanvas';
    canvas.className = 'snowfall-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);

    var ctx = null;
    try { ctx = canvas.getContext('2d'); } catch (e) {}
    if (!ctx) return;

    var width = 0, height = 0, dpr = 1;
    var enabled = true, flakes = [], bursts = [];
    var raf = 0, staticBurstTimer = null;

    function seedFlakes() {
      var count = clamp(Math.round(width / 30), 24, 52);
      flakes = [];
      for (var i = 0; i < count; i++) {
        flakes.push({
          x: Math.random() * width, y: Math.random() * height,
          r: 0.6 + Math.random() * 1.4,
          speed: 0.12 + Math.random() * 0.4,
          drift: (Math.random() - 0.5) * 0.24,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.1 + Math.random() * 0.24
        });
      }
    }

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seedFlakes();
      if (enabled || bursts.length) requestRender();
    }

    function drawFrame(advance) {
      ctx.clearRect(0, 0, width, height);
      if (enabled) {
        flakes.forEach(function (f) {
          if (advance) {
            f.y += f.speed;
            f.x += f.drift + Math.sin(f.y * 0.012 + f.phase) * 0.13;
            if (f.y > height + 4) { f.y = -4; f.x = Math.random() * width; }
            if (f.x < -4) f.x = width + 4;
            if (f.x > width + 4) f.x = -4;
          }
          ctx.globalAlpha = f.alpha;
          ctx.fillStyle = '#e8f1f4';
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      var keep = [];
      bursts.forEach(function (p) {
        if (advance) {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.012;
          p.age += 1;
        }
        var progress = p.age / p.life;
        if (progress >= 1) return;
        keep.push(p);
        ctx.globalAlpha = 0.72 * (1 - progress);
        ctx.strokeStyle = '#e5eef2';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(p.x - p.r, p.y); ctx.lineTo(p.x + p.r, p.y);
        ctx.moveTo(p.x, p.y - p.r); ctx.lineTo(p.x, p.y + p.r);
        ctx.stroke();
        ctx.fillStyle = '#f4e5c9';
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.7, p.r * 0.28), 0, Math.PI * 2);
        ctx.fill();
      });
      bursts = keep;
      ctx.globalAlpha = 1;
      canvas.classList.toggle('is-visible', enabled || bursts.length > 0);
    }

    function tick() {
      raf = 0;
      drawFrame(true);
      if (!reduce && (enabled || bursts.length)) raf = window.requestAnimationFrame(tick);
    }

    function requestRender() {
      if (reduce) {
        drawFrame(false);
        if (bursts.length) {
          window.clearTimeout(staticBurstTimer);
          staticBurstTimer = window.setTimeout(function () {
            bursts = [];
            drawFrame(false);
          }, 900);
        }
        return;
      }
      if (!raf) raf = window.requestAnimationFrame(tick);
    }

    function burst(x, y) {
      for (var i = 0; i < 22; i++) {
        var angle = Math.random() * Math.PI * 2;
        var speed = 0.45 + Math.random() * 1.65;
        bursts.push({
          x: x, y: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.35,
          r: 1.7 + Math.random() * 2.8,
          life: 38 + Math.floor(Math.random() * 24),
          age: 0
        });
      }
      requestRender();
    }

    if (cake) {
      cake.addEventListener('click', function () {
        var wished = cake.getAttribute('aria-pressed') !== 'true';
        cake.classList.toggle('is-wished', wished);
        cake.setAttribute('aria-pressed', wished ? 'true' : 'false');
        cake.setAttribute('aria-label', wished ? '愿望已收到，再点一次重新许愿' : '点一下蛋糕，许下生日愿望');
        var r = cake.getBoundingClientRect();
        burst(r.left + r.width / 2, r.top + r.height / 2);
      });
    }

    window.addEventListener('resize', resize, { passive: true });
    resize();
  }
  initWinter();

  window.setTimeout(function () { document.body.classList.add('chrome-in'); }, 500);

  // 预载层看门狗：万一入场动画被中断（后台标签、快速连刷），绝不让黑色预载层留在屏幕上
  (function preloaderWatchdog() {
    var done = false;
    function ensure() {
      if (done) return;
      var pre = document.getElementById('preloader');
      if (!pre) { done = true; return; }
      done = true;
      try { pre.remove(); } catch (e) {}
      html.classList.remove('locked');
      forceTop();
    }
    window.addEventListener('load', function () { window.setTimeout(ensure, 3200); });
    window.addEventListener('pageshow', function () { window.setTimeout(ensure, 3200); });
    window.setTimeout(ensure, 9000);   // 兜底：即使 load 事件也没来
  })();

  /* ============================================================
     1 · MUSIC —— 打开自动播放；播放/暂停 3s 淡入淡出
     ============================================================ */
  (function initMusic() {
    var audio = $('#bgm');
    var pill = $('#musicPill');
    var stateEl = $('#mpState');
    if (!audio || !pill) return;

    var TARGET = 0.55;          // 正常播放音量
    var MAXV = 0.92;
    var FADE = 3;               // 播放 / 暂停的淡入淡出时长（秒）
    var blocked = false;        // 自动播放被策略拦截
    var failed = false;         // 两次网络自愈后仍无法加载
    var unlockBound = false;
    var wantPlaying = true;     // 用户意图
    var pausing = false;        // 正在淡出等待暂停
    var pauseTimer = null;
    var retried = 0;
    var SRC0 = audio.getAttribute('src');
    var firstCandleBlown = false;
    var env = 0;                // 0..1 包络
    var envTarget = 0;
    var tail = 1;               // 曲尾退场 / 循环回绕的平滑系数
    var lastT = (window.performance && performance.now) ? performance.now() : Date.now();

    var volWorks = true;
    try { audio.volume = 0.5; volWorks = Math.abs(audio.volume - 0.5) < 0.01; audio.volume = 0; } catch (e) { volWorks = false; }

    function sm01(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }

    function step(now) {
      var dt = Math.min(0.12, Math.max(0.001, (now - lastT) / 1000));
      lastT = now;
      // 包络：3 秒线性推进，再套 S 曲线（听起来像呼吸）
      var step = dt / FADE;
      if (env < envTarget) env = Math.min(envTarget, env + step);
      else if (env > envTarget) env = Math.max(envTarget, env - step);
      var e = sm01(env);
      // 曲尾最后 20s 柔和退场；循环回绕时把系数平滑拉回 1（避免音量跳变）
      var dur = audio.duration || 116;
      var t = audio.currentTime || 0;
      if (!firstCandleBlown && !audio.paused && t >= 1) {
        firstCandleBlown = true;
        document.dispatchEvent(new Event('birthday:music-one-second'));
      }
      var tailDesired = 1 - sm01((t - (dur - 20)) / 20);
      tail += (tailDesired - tail) * Math.min(1, dt * 6);
      audio.volume = clamp(TARGET * e * tail, 0, MAXV);
      // 淡出到 0 后再真正暂停
      if (pausing && env <= 0.001) {
        pausing = false;
        try { audio.pause(); } catch (err) {}
      }
    }
    function loop(now) {
      step(now);
      rafAlive = Date.now();
      window.requestAnimationFrame(loop);
    }
    var rafAlive = 0;
    window.requestAnimationFrame(loop);
    // 后台标签页 / 部分手机浏览器会冻结 rAF：用定时器兜底推进包络，保证不会一直静音
    window.setInterval(function () {
      if (Date.now() - rafAlive > 900) step((window.performance && performance.now) ? performance.now() : Date.now());
    }, 250);

    function bufferedPercent() {
      try {
        var duration = audio.duration;
        var ranges = audio.buffered;
        if (!duration || !isFinite(duration) || !ranges || !ranges.length) return null;
        return clamp(Math.round(ranges.end(ranges.length - 1) / duration * 100), 0, 99);
      } catch (e) { return null; }
    }

    function setState(s) {
      pill.classList.toggle('is-off', s === 'off');
      pill.classList.toggle('is-blocked', s === 'blocked');
      pill.classList.toggle('is-loading', s === 'loading');
      pill.classList.toggle('is-ready', s === 'ready');
      pill.classList.toggle('is-pausing', s === 'pausing');
      pill.classList.toggle('is-error', s === 'error');
      var pressed = s === 'on' || s === 'pausing' || ((s === 'loading' || s === 'ready') && wantPlaying);
      pill.setAttribute('aria-pressed', pressed ? 'true' : 'false');
      var labels = {
        on: '暂停音乐《感官过载》',
        loading: '音乐正在加载，点按可暂停《感官过载》',
        ready: '音乐已就绪，正在准备播放《感官过载》',
        pausing: '音乐正在淡出，点按可恢复播放《感官过载》',
        off: '播放音乐《感官过载》',
        blocked: '点按以启用音乐《感官过载》',
        error: '音乐加载失败，点按重试《感官过载》'
      };
      pill.setAttribute('aria-label', labels[s] || labels.loading);
      if (!stateEl) return;
      if (s === 'loading') {
        var percent = bufferedPercent();
        stateEl.textContent = percent === null ? '正在加载' : '加载中 ' + percent + '%';
      } else {
        stateEl.textContent = s === 'on' ? '正在播放' :
          s === 'ready' ? '已就绪' :
          s === 'pausing' ? '正在淡出' :
          s === 'off' ? '已暂停' :
          s === 'blocked' ? '点按启用' :
          s === 'error' ? '加载失败 · 重试' : '正在加载';
      }
    }
    setState('loading');

    function startPlayback() {
      wantPlaying = true;
      pausing = false;
      blocked = false;
      failed = false;
      window.clearTimeout(pauseTimer);
      envTarget = 1;
      if (env < 0.06) env = 0.06;          // 起播就有声音，不用等淡入跑完
      setState('loading');
      var pr = null, playError = null;
      try { pr = audio.play(); } catch (e) { playError = e; }
      function onPlayRejected() {
        if (!wantPlaying || pausing) return;
        if (audio.error) { recover('play-error'); return; }
        // 被自动播放策略拦截：保持安静，等第一次手势
        blocked = true;
        envTarget = 0; env = 0;
        setState('blocked');
        bindUnlock(true);
      }
      if (pr && pr.then) {
        pr.then(function () {
          if (!wantPlaying || pausing) { try { audio.pause(); } catch (e) {} return; }
          blocked = false;
          failed = false;
          setState('on');
          bindUnlock(false);
        }).catch(onPlayRejected);
      } else if (playError) onPlayRejected();
    }

    function fadePause() {
      wantPlaying = false;
      envTarget = 0;
      window.clearTimeout(pauseTimer);
      if (audio.paused) {
        // 还在等缓冲时直接取消，不让一个挂起的 play() 继续启动音乐
        pausing = false;
        env = 0;
        setState('off');
        try { audio.pause(); } catch (e) {}
        return;
      }
      pausing = true;
      setState('pausing');
      // 后台标签页 rAF 可能不跑：兜底定时器保证淡出后一定停下
      pauseTimer = window.setTimeout(function () {
        if (pausing) { pausing = false; env = 0; envTarget = 0; try { audio.pause(); } catch (e) {} }
      }, FADE * 1000 + 700);
    }

    function onFirstGesture(e) {
      // 点在音乐按钮上时交给按钮自己的 click 处理，避免 pointerdown 先播、click 又把它暂停
      if (e && e.target && e.target.closest && e.target.closest('#musicPill')) return;
      if (blocked || (audio.paused && wantPlaying && !pausing)) startPlayback();
    }
    function bindUnlock(on) {
      if (on && !unlockBound) {
        unlockBound = true;
        ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) {
          window.addEventListener(ev, onFirstGesture, { capture: true, passive: true });
        });
      } else if (!on && unlockBound) {
        unlockBound = false;
        ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) {
          window.removeEventListener(ev, onFirstGesture, { capture: true });
        });
      }
    }

    pill.addEventListener('click', function () {
      if (failed) { retryPlayback(); return; }
      if (blocked) { startPlayback(); return; }
      if (wantPlaying && !pausing) fadePause();
      else startPlayback();
    });
    audio.addEventListener('loadstart', function () {
      if (wantPlaying && !blocked && !failed) setState('loading');
    });
    audio.addEventListener('progress', function () {
      if (wantPlaying && !blocked && !failed && (audio.paused || audio.readyState < 3)) setState('loading');
    });
    audio.addEventListener('canplay', function () {
      if (wantPlaying && audio.paused && !blocked && !failed) setState('ready');
    });
    audio.addEventListener('waiting', function () {
      if (wantPlaying && !pausing && !blocked && !failed) setState('loading');
    });
    audio.addEventListener('stalled', function () {
      if (wantPlaying && !blocked && !failed) setState('loading');
    });
    audio.addEventListener('play', function () {
      if (wantPlaying && !pausing && !blocked && !failed) setState('loading');
    });
    audio.addEventListener('playing', function () {
      if (!wantPlaying || pausing) return;
      blocked = false;
      failed = false;
      retried = 0;
      setState('on');
      bindUnlock(false);
    });
    audio.addEventListener('pause', function () {
      // 系统级暂停（来电、拔耳机、系统媒体面板）
      if (failed) { setState('error'); return; }
      if (!pausing && !blocked) { env = 0; envTarget = 0; wantPlaying = false; setState('off'); }
    });

    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.metadata = new window.MediaMetadata({
          title: '感官过载', artist: '生日快乐 · 沈涵盈', album: '001 / 001'
        });
        navigator.mediaSession.setActionHandler('play', startPlayback);
        navigator.mediaSession.setActionHandler('pause', fadePause);
      } catch (e) {}
    }

    /* 自愈：音频加载失败或长时间不动时，绕过 Service Worker 最多重试两次。 */
    function failPlayback() {
      failed = true;
      blocked = false;
      wantPlaying = false;
      pausing = false;
      env = 0;
      envTarget = 0;
      window.clearTimeout(pauseTimer);
      try { audio.pause(); } catch (e) {}
      bindUnlock(false);
      setState('error');
    }
    function retryPlayback() {
      if (!SRC0) { failPlayback(); return; }
      failed = false;
      blocked = false;
      retried = 0;
      wantPlaying = true;
      pausing = false;
      try { audio.src = SRC0; audio.load(); } catch (e) {}
      startPlayback();
    }
    function recover(why) {
      if (!SRC0 || retried >= 2) { failPlayback(); return; }
      retried += 1;
      failed = false;
      setState(wantPlaying ? 'loading' : 'off');
      var sep = SRC0.indexOf('?') === -1 ? '?' : '&';
      audio.src = SRC0 + sep + 'nosw=1&r=' + retried;
      try { audio.load(); } catch (e) {}
      if (wantPlaying) startPlayback();
      if (window.console) console.warn('[music] recover #' + retried + ' (' + why + ')');
    }
    audio.addEventListener('error', function () { recover('error'); });
    window.setTimeout(function () { if (audio.networkState === 3 && audio.readyState === 0) recover('net-no-source'); }, 6000);
    window.setTimeout(function () { if (wantPlaying && !blocked && audio.paused === false && (audio.currentTime || 0) < 0.05) recover('stalled'); }, 9000);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible' && wantPlaying && !blocked && audio.paused) startPlayback();
    });

    var m = /[?&]seek=([\d.]+)/.exec(location.search);
    if (m) {
      audio.addEventListener('loadedmetadata', function () {
        try { audio.currentTime = parseFloat(m[1]); } catch (e) {}
      });
    }

    // 尽早尝试自动播放；若被浏览器拦截，首个手势会接上（音乐按钮除外）
    var kicked = false;
    function kick() { if (kicked) return; kicked = true; startPlayback(); }
    if (audio.readyState >= 2) window.setTimeout(kick, 30);
    else audio.addEventListener('canplay', function () { window.setTimeout(kick, 30); }, { once: true });
    window.setTimeout(kick, 250);

    window.__music = {
      audio: audio, tryPlay: startPlayback, pause: fadePause, retry: retryPlayback,
      get blocked() { return blocked; }, get failed() { return failed; }, get env() { return env; },
      get pausing() { return pausing; }, get volWorks() { return volWorks; }, recover: recover, FADE: FADE
    };
  })();

  /* ---------- Service Worker：缓存静态资源，音乐由浏览器按 Range 流式加载 ---------- */
  (function initSW() {
    if (!('serviceWorker' in navigator)) return;
    if (!(location.protocol === 'https:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname))) return;

    // 旧版页面被新 SW 接管时自动刷新一次，保证样式 / 脚本和 SW 同版本
    var hadController = !!navigator.serviceWorker.controller;
    var reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!hadController || reloaded) return;
      reloaded = true;
      try { location.reload(); } catch (e) {}
    });

    window.addEventListener('load', function () {
      var meta = document.querySelector('meta[name="build"]');
      var v = meta ? meta.getAttribute('content') : '';
      navigator.serviceWorker.register('sw.js' + (v ? '?v=' + v : '')).then(function (reg) {
        try { if (reg.update) reg.update(); } catch (e) {}
      }).catch(function () {});
    });
  })();

  /* ============================================================
     2 · LIGHTBOX —— 单段放大（点击星光或纸团）
     ============================================================ */
  /* ---------- 动态天数：12 月 19 日当天固定为第 840 天 ---------- */
  var DAY_REFERENCE = new Date(2026, 11, 19);          // 生日锚点：2026-12-19（本地时区零点）
  var DAY_REFERENCE_COUNT = 840;
  function computeDays() {
    var n = new Date();
    var today = new Date(n.getFullYear(), n.getMonth(), n.getDate());
    var offset = Math.round((today.getTime() - DAY_REFERENCE.getTime()) / 86400000);
    return Math.max(0, DAY_REFERENCE_COUNT + offset);
  }
  var DAYS = computeDays();
  function applyDays() {
    $$('[data-days]').forEach(function (el) { el.textContent = String(DAYS); });
    document.title = '致涵盈 · 第 ' + DAYS + ' 天';
    var md = document.querySelector('meta[name="description"]');
    if (md) md.setAttribute('content', '认识涵盈的第 ' + DAYS + ' 天。有些话平时难以开口，今天认真写给你。');
    var og = document.querySelector('meta[property="og:description"]');
    if (og) og.setAttribute('content', '这封信写了 ' + DAYS + ' 天。吹灭蜡烛，才看得清。');
  }
  applyDays();

  var data = [];
  try { data = JSON.parse($('#letterData').textContent); } catch (e) { data = []; }
  // 信件正文里的「第 N 天」同样按当天重算
  data.forEach(function (d) {
    if (d && typeof d.text === 'string') d.text = d.text.replace(/第\s*\d+\s*天/g, '第' + DAYS + '天');
  });

  var LIGHTBOX_SPEC = [
    { idx: [0, 1], no: 'i', note: 'The opening · 认识的第 {D} 天' },
    { idx: [2], no: 'ii', note: 'The first glance · 微凉的秋日' },
    { idx: [3], no: 'iii', note: 'The first winter · 落叶沙沙作响' },
    { idx: [4], no: 'iv', note: 'The fog on the glass · 冬天窗上的雾' },
    { idx: [5], no: 'v', note: 'The winter of 腊梅 · 黑色羽绒服' },
    { idx: [6], no: 'vi', note: 'This winter · 一起考高中' },
    { idx: [7], no: 'vii', note: 'The confession · 我很喜欢你' },
    { idx: [8, 9], no: 'viii', note: null } // 祝福 + 落款
  ];

  function specText(spec) {
    return spec.idx.map(function (i) { return data[i] ? data[i].text : ''; }).filter(Boolean);
  }

  var lbox = null, lboxNo = null, lboxQuote = null, lboxNote = null, lboxFig = null, lboxCur = 0, lboxOpen = false;
  function buildLbox() {
    lbox = document.createElement('div');
    lbox.className = 'lbox';
    lbox.id = 'lbox';
    lbox.setAttribute('role', 'dialog');
    lbox.setAttribute('aria-modal', 'true');
    lbox.innerHTML =
      '<button class="lb-nav lb-prev" type="button" aria-label="上一句"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M15 5l-7 7 7 7"/></svg></button>' +
      '<figure>' +
        '<button class="lb-x" type="button" aria-label="关闭">✕</button>' +
        '<div class="lb-no"><span></span><b></b></div>' +
        '<blockquote></blockquote>' +
        '<figcaption></figcaption>' +
      '</figure>' +
      '<button class="lb-nav lb-next" type="button" aria-label="下一句"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M9 5l7 7-7 7"/></svg></button>';
    document.body.appendChild(lbox);
    lboxNo = $('.lb-no', lbox);
    lboxQuote = $('blockquote', lbox);
    lboxNote = $('figcaption', lbox);
    lboxFig = $('figure', lbox);

    lbox.addEventListener('click', function (e) {
      if (e.target.closest('figure') && !e.target.closest('.lb-x')) return;
      closeLbox();
    });
    $('.lb-x', lbox).addEventListener('click', closeLbox);
    $('.lb-prev', lbox).addEventListener('click', function (e) { e.stopPropagation(); stepLbox(-1); });
    $('.lb-next', lbox).addEventListener('click', function (e) { e.stopPropagation(); stepLbox(1); });
    document.addEventListener('keydown', function (e) {
      if (!lboxOpen) return;
      if (e.key === 'Escape') closeLbox();
      if (e.key === 'ArrowLeft') stepLbox(-1);
      if (e.key === 'ArrowRight') stepLbox(1);
    });
  }
  function stepLbox(d) { showLbox((lboxCur + d + LIGHTBOX_SPEC.length) % LIGHTBOX_SPEC.length, true); }
  function showLbox(i, swap) {
    if (!lbox) buildLbox();
    lboxCur = i;
    var spec = LIGHTBOX_SPEC[i];
    var ps = specText(spec);
    lboxNo.firstElementChild.textContent = 'A Letter · ' + (i + 1) + ' / ' + LIGHTBOX_SPEC.length;
    lboxNo.lastElementChild.textContent = spec.no;
    lboxQuote.innerHTML = '';
    ps.forEach(function (t, k) {
      var p = document.createElement('p');
      p.style.margin = k ? '.85em 0 0' : '0';
      p.textContent = t;
      lboxQuote.appendChild(p);
    });
    lboxNote.textContent = (spec.note || '— 想陪你过每一个生日的人').replace('{D}', DAYS);
    lbox.classList.add('on');
    lboxOpen = true;
    if (lenis) lenis.stop();
    if (hasGsap && !reduce && swap) {
      gsap.fromTo(lboxQuote, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out', overwrite: 'auto' });
    }
  }
  function closeLbox() {
    if (!lbox) return;
    lbox.classList.remove('on');
    lboxOpen = false;
    if (lenis && !lboxOpen) lenis.start();
  }
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && lboxOpen) { /* handled above */ }
  });

  /* ============================================================
     3 · LETTER BLOOM —— 花枝信笺：一枚星光，读一段心意
     ============================================================ */
  var letterSection = $('#letter');
  var letterMarkers = [];
  var letterMode = 'orbit';
  var letterBuilt = false;
  var activeLetter = 0;
  var letterPanel = null;
  var letterCounter = null;
  var letterTitle = null;
  var letterPreview = null;
  var letterOpen = null;

  function previewText(text, limit) {
    var chars = Array.from(String(text || '').replace(/\s+/g, ' ').trim());
    return chars.length > limit ? chars.slice(0, limit).join('') + '…' : chars.join('');
  }

  function makeLetterWreath() {
    var wreath = document.createElement('div');
    wreath.className = 'letter-wreath';
    wreath.setAttribute('aria-hidden', 'true');
    var petals = '';
    for (var i = 0; i < 8; i++) {
      var angle = i * 45;
      petals += '<ellipse cx="400" cy="148" rx="15" ry="37" transform="rotate(' + angle + ' 400 400)"/>';
      petals += '<path d="M400 179 C384 207 385 229 400 247 C415 229 416 207 400 179Z" transform="rotate(' + angle + ' 400 400)"/>';
    }
    wreath.innerHTML = '<svg viewBox="0 0 800 800" focusable="false" aria-hidden="true">' +
      '<circle class="lw-ring lw-ring--outer" cx="400" cy="400" r="337"/>' +
      '<circle class="lw-ring lw-ring--dash" cx="400" cy="400" r="314"/>' +
      '<circle class="lw-ring lw-ring--inner" cx="400" cy="400" r="258"/>' +
      '<circle class="lw-ring lw-ring--core" cx="400" cy="400" r="210"/>' +
      '<g class="lw-petals">' + petals + '</g>' +
      '<path class="lw-cross" d="M400 58v34m0 616v34M58 400h34m616 0h34"/>' +
      '<path class="lw-cross lw-cross--diagonal" d="M158 158l24 24m436 436 24 24m0-484-24 24M182 618l-24 24"/>' +
      '</svg>';
    return wreath;
  }

  function buildLetter() {
    if (letterBuilt) return;
    var root = letterSection;
    if (!root || !data.length) return;
    letterBuilt = true;

    var stage = document.createElement('div');
    stage.className = 'letter-stage';

    var cue = document.createElement('div');
    cue.className = 'letter-cue';
    cue.innerHTML = '<span class="mono lc-txt">05 / A Letter · 藏在花枝里的几句话</span><span class="latin">点亮一枚星光，让一段心意浮现</span>';
    stage.appendChild(cue);
    stage.appendChild(makeLetterWreath());

    var markerGroup = document.createElement('div');
    markerGroup.className = 'letter-markers';
    markerGroup.setAttribute('role', 'group');
    markerGroup.setAttribute('aria-label', '信笺片段，可逐段点亮');

    LIGHTBOX_SPEC.forEach(function (spec, index) {
      var marker = document.createElement('button');
      var note = (spec.note || 'The birthday wish').replace('{D}', DAYS);
      marker.type = 'button';
      marker.className = 'letter-marker';
      marker.setAttribute('aria-label', '第 ' + (index + 1) + ' 段：' + note);
      marker.setAttribute('aria-pressed', 'false');
      marker.style.transitionDelay = (index * 55) + 'ms';
      marker.innerHTML = '<span class="letter-marker__halo" aria-hidden="true"></span><span class="letter-marker__number" aria-hidden="true">' + spec.no + '</span>';
      marker.addEventListener('click', function () { selectLetter(index, true); });
      markerGroup.appendChild(marker);
      letterMarkers.push(marker);
    });
    stage.appendChild(markerGroup);

    letterPanel = document.createElement('article');
    letterPanel.className = 'letter-note';
    letterPanel.setAttribute('aria-label', '信中的一段');

    var copy = document.createElement('div');
    copy.className = 'letter-note__copy';
    copy.setAttribute('aria-live', 'polite');

    var meta = document.createElement('div');
    meta.className = 'letter-note__meta';
    var label = document.createElement('span');
    label.className = 'letter-note__label';
    label.textContent = 'A PRIVATE LETTER';
    letterCounter = document.createElement('span');
    letterCounter.className = 'letter-note__counter';
    meta.appendChild(label);
    meta.appendChild(letterCounter);

    letterTitle = document.createElement('h3');
    letterTitle.className = 'letter-note__title';
    letterPreview = document.createElement('p');
    letterPreview.className = 'letter-note__excerpt';
    copy.appendChild(meta);
    copy.appendChild(letterTitle);
    copy.appendChild(letterPreview);
    letterPanel.appendChild(copy);

    var actions = document.createElement('div');
    actions.className = 'letter-actions';
    var previous = document.createElement('button');
    previous.type = 'button';
    previous.className = 'letter-step';
    previous.setAttribute('aria-label', '上一段');
    previous.textContent = '‹';
    previous.addEventListener('click', function () { selectLetter(activeLetter - 1, true); });

    letterOpen = document.createElement('button');
    letterOpen.type = 'button';
    letterOpen.className = 'letter-open';
    letterOpen.innerHTML = '读完整这一段 <span aria-hidden="true">↗</span>';
    letterOpen.addEventListener('click', function () { showLbox(activeLetter); });

    var next = document.createElement('button');
    next.type = 'button';
    next.className = 'letter-step';
    next.setAttribute('aria-label', '下一段');
    next.textContent = '›';
    next.addEventListener('click', function () { selectLetter(activeLetter + 1, true); });
    actions.appendChild(previous);
    actions.appendChild(letterOpen);
    actions.appendChild(next);
    letterPanel.appendChild(actions);
    stage.appendChild(letterPanel);

    root.innerHTML = '';
    root.appendChild(stage);
    root.dataset.built = '1';

    layoutLetter();
    selectLetter(0, false);
    window.addEventListener('resize', layoutLetter, { passive: true });

    var shown = false;
    function reveal() {
      if (shown) return;
      shown = true;
      stage.classList.add('is-in');
    }
    if ('IntersectionObserver' in window) {
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) { reveal(); observer.disconnect(); }
        });
      }, { threshold: 0.08 });
      observer.observe(root);
      if (inViewport(root)) reveal();
    } else reveal();

    if (hasGsap) ScrollTrigger.refresh();
  }

  function layoutLetter() {
    var root = letterSection;
    var stage = $('.letter-stage', root);
    if (!stage) return;
    var sw = stage.clientWidth || window.innerWidth;
    var sh = stage.clientHeight || window.innerHeight;
    letterMode = (sw < 1000 || sh < 760 || reduce) ? 'flow' : 'orbit';
    root.classList.toggle('flow', letterMode === 'flow');

    var compact = sw <= 720;
    var radiusX = compact
      ? clamp(sw * 0.42, 96, 174)
      : clamp(sw * 0.34, 270, 450);
    var radiusY = compact
      ? clamp(Math.min(sh * 0.32, sw * 0.6), 158, 206)
      : clamp(sh * 0.32, 210, 305);

    letterMarkers.forEach(function (marker, index) {
      var angle = (Math.PI * 2 * index / letterMarkers.length) - Math.PI / 2;
      var petalScale = compact && index % 2 ? 1.28 : 1;
      var x = Math.round(Math.cos(angle) * radiusX * petalScale);
      var y = Math.round(Math.sin(angle) * radiusY * petalScale);
      marker.style.transform = 'translate(-50%,-50%) translate(' + x + 'px,' + y + 'px)';
    });
  }

  function selectLetter(index, animate) {
    if (!LIGHTBOX_SPEC.length || !letterPanel) return;
    activeLetter = ((index % LIGHTBOX_SPEC.length) + LIGHTBOX_SPEC.length) % LIGHTBOX_SPEC.length;
    var spec = LIGHTBOX_SPEC[activeLetter];
    var title = (spec.note || 'The birthday wish · 一份生日祝福').replace('{D}', DAYS);
    var text = specText(spec).join(' ');

    letterMarkers.forEach(function (marker, i) {
      var active = i === activeLetter;
      marker.classList.toggle('is-active', active);
      marker.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    letterCounter.textContent = String(activeLetter + 1).padStart(2, '0') + ' / ' + String(LIGHTBOX_SPEC.length).padStart(2, '0');
    letterTitle.textContent = title;
    letterPreview.textContent = previewText(text, 46);
    letterOpen.setAttribute('aria-label', '阅读第 ' + (activeLetter + 1) + ' 段完整信笺');

    letterPanel.classList.remove('is-changing');
    if (animate) {
      void letterPanel.offsetWidth;
      letterPanel.classList.add('is-changing');
    }
  }

  buildLetter();

  /* ============================================================
     4 · TEAR —— 把信揉碎
     ============================================================ */
  var tearRoot = $('#tear');
  var tearScroll = null, tearStage = null, tearSkin = null, tearSeal = null, tearRibbons = null,
      tearCount = null, tearHoldBtn = null, tearRestoreBtn = null, tearDone = null, tearHead = null,
      tearCut = null, stripWrap = null;
  var stripCells = [];     // {el, x, y, w, h, cx, cy}
  var clusters = [];       // 渲染单元
  var tearProxy = { p: 0 };
  var tearTween = null;
  var tearState = 'idle';  // idle | held | done
  var tearBuilt = false;
  var tearMode = 'hold';   // hold | scroll
  var P_BALL = 36;
  var stripsTotal = 0;
  var sealDelta = { x: 0, y: 0 };
  var tearShadow = null, tearCore = null, ballR = 200, ballYv = -30, ballSY = 0.76;

  var TEAR_HTML =
    '<div class="tear-stage">' +
      '<p class="tear-kicker mono"><span>05b / The Tear</span><span class="k-rule"></span><span>读完之后</span></p>' +
      '<div class="tear-done"><p>松手，它又是一整封</p><span class="latin">it was never really torn</span></div>' +
      '<div class="tear-scroll">' +
        '<div class="tear-skin" aria-hidden="true"></div>' +
        '<span class="tear-core" aria-hidden="true"></span>' +
        '<span class="tear-shadow" aria-hidden="true"></span>' +
        '<div class="tear-ribbons" aria-hidden="true"></div>' +
        '<div class="tear-head"><b>05 / A Letter</b><span>001 / 001 · MMXXVI</span></div>' +
        '<div class="strips" aria-hidden="true"></div>' +
        '<span class="tear-seal" aria-hidden="true"><span>尧</span></span>' +
        '<div class="tear-cut" aria-hidden="true"></div>' +
      '</div>' +
      '<button class="tear-hold" id="tearHold" type="button">' +
        '<span class="th-ring" aria-hidden="true"></span>' +
        '<span class="th-txt"><span class="hold-only">按住 · 把信揉碎</span><span class="scroll-only">继续下滑 · 把信揉碎</span></span>' +
        '<span class="th-sub">hold — let it go</span>' +
      '</button>' +
      '<button class="tear-restore" id="tearRestore" type="button">抚平 · Un-crumple</button>' +
      '<span class="tear-count mono">已揉碎 <b>00</b> / 00 行</span>' +
    '</div>';

  function buildTear() {
    if (!tearRoot) return;
    if (!tearBuilt) {
      tearBuilt = true;
      tearRoot.innerHTML = TEAR_HTML;
      tearStage = $('.tear-stage', tearRoot);
      tearScroll = $('.tear-scroll', tearRoot);
      tearSkin = $('.tear-skin', tearRoot);
      tearSeal = $('.tear-seal', tearRoot);
      tearRibbons = $('.tear-ribbons', tearRoot);
      tearCount = $('.tear-count', tearRoot);
      tearHoldBtn = $('#tearHold', tearRoot);
      tearRestoreBtn = $('#tearRestore', tearRoot);
      tearDone = $('.tear-done', tearRoot);
      tearHead = $('.tear-head', tearRoot);
      tearShadow = $('.tear-shadow', tearRoot);
      tearCore = $('.tear-core', tearRoot);
      tearCut = $('.tear-cut', tearRoot);
      stripWrap = $('.strips', tearRoot);
      bindTear();
      window.addEventListener('resize', function () {
        window.clearTimeout(buildTear._rz);
        buildTear._rz = window.setTimeout(function () {
          var p = tearProxy.p;
          rebuildTear();
          paint(p);
          if (hasGsap) ScrollTrigger.refresh();
        }, 240);
      });
    }
    if (tearMode === 'static') { fillStaticTear(); applyStaticTear(); return; }
    rebuildTear();
    paint(tearProxy.p);
    if (hasGsap) ScrollTrigger.refresh();
  }

  function fillStaticTear() {
    stripWrap.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'tear-flow';
    data.forEach(function (d, i) {
      var p = document.createElement('p');
      p.className = 'tf-p' + (d.cls ? ' ' + d.cls : '');
      p.textContent = d.text;
      wrap.appendChild(p);
    });
    stripWrap.appendChild(wrap);
    var scw = tearScroll.clientWidth || 600;
    tearScroll.style.setProperty('--padx', clamp(scw * 0.075, 20, 56) + 'px');
    stripsTotal = data.length;
  }

  function applyStaticTear() {
    tearScroll.classList.add('flow');
    tearScroll.style.transform = '';
    stripCells = []; clusters = [];
    tearSkin.style.opacity = '1';
    if (tearRibbons) tearRibbons.style.opacity = '0';
    if (tearShadow) tearShadow.style.opacity = '0';
    if (tearCore) tearCore.style.opacity = '0';
    fillCount(0);
  }

  /* ---- 断行测量：Canvas 按字宽精确折行，与 DOM 渲染一一对应 ---- */
  var mCanvas = document.createElement('canvas');
  var mCtx = mCanvas.getContext('2d');

  function breakLines(text, fs, weight, ls, maxW) {
    mCtx.font = weight + ' ' + fs + 'px "Noto Serif SC","Songti SC","SimSun",serif';
    var lines = [], cur = '', curW = 0;
    var NO_START = '，。、；：？！）》」』”’…—·';
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      var w = mCtx.measureText(ch).width + ls * fs;
      if (curW + w > maxW && cur.length && NO_START.indexOf(ch) === -1) {
        lines.push(cur);
        cur = ''; curW = 0;
      }
      cur += ch; curW += w;
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function layoutRows(fs, lhpx, maxW) {
    var gapH = lhpx * 0.5;
    var padX = clamp((tearScroll.clientWidth || 600) * 0.075, 20, 56);
    var padTop = fs * 2.0;
    var padBot = fs * 2.1;
    var rows = [];
    data.forEach(function (d, pi) {
      var cls = d.cls || '';
      var weight = (cls === 'salutation' || cls === 'sign' || cls === 'sig') ? 900 : 400;
      var ls = cls === 'salutation' ? 0.14 : (cls === 'sign' || cls === 'sig') ? 0.1 : 0.05;
      var lines = breakLines(d.text, fs, weight, ls, maxW);
      lines.forEach(function (ln, li) {
        rows.push({ text: ln, cls: cls, pi: pi, first: li === 0 });
      });
    });
    var y = padTop, cells = [];
    rows.forEach(function (r, i) {
      if (i > 0 && rows[i - 1].pi !== r.pi) y += gapH;
      cells.push({ r: r, top: y, bottom: y + lhpx });
      y += lhpx;
    });
    return { cells: cells, contentH: y + padBot, padX: padX, padTop: padTop };
  }

  function rebuildTear() {
    if (!stripWrap) return;
    stripWrap.innerHTML = '';
    stripCells = [];
    clusters = [];

    var vh = window.innerHeight;
    var vw = window.innerWidth;
    var scw = tearScroll.clientWidth || Math.min(680, vw * 0.92);
    var fs = clamp(scw * 0.023, 12.2, 16.4);
    var lh = 1.95;
    var lhpx = fs * lh;
    var padX = clamp(scw * 0.075, 20, 56);
    var maxW = scw - padX * 2;
    var MAXH = Math.max(360, vh * 0.70);

    // 太长就收字号重排（迭代，不递归）
    var lay = layoutRows(fs, lhpx, maxW);
    var guard = 0;
    while (lay.contentH > MAXH && fs > 11.6 && guard++ < 8) {
      fs = Math.max(11.5, fs * Math.max(0.84, Math.sqrt(MAXH / lay.contentH) * 0.985));
      lhpx = fs * lh;
      padX = clamp(scw * 0.075, 20, 56);
      maxW = scw - padX * 2;
      lay = layoutRows(fs, lhpx, maxW);
    }
    var contentH = lay.contentH;
    padX = lay.padX;
    var padTop = lay.padTop;

    tearScroll.style.setProperty('--fs', fs + 'px');
    tearScroll.style.setProperty('--lhpx', lhpx + 'px');
    tearScroll.style.setProperty('--padx', padX + 'px');
    tearScroll.style.height = contentH + 'px';

    // 渲染纸绺
    lay.cells.forEach(function (c) {
      var el = document.createElement('span');
      el.className = 'strip' + (c.r.cls ? ' ' + c.r.cls : '');
      el.textContent = c.r.text;
      el.style.left = padX + 'px';
      el.style.top = c.top + 'px';
      el.style.height = lhpx + 'px';
      el.style.lineHeight = lhpx + 'px';
      stripWrap.appendChild(el);
      stripCells.push({ el: el, top: c.top, bottom: c.bottom, x0: padX, x1: scw - padX });
    });
    stripsTotal = stripCells.length;

    // 量宽
    stripCells.forEach(function (s) {
      var w = s.el.getBoundingClientRect().width;
      s.w = w; s.h = lhpx;
      s.cx = s.x0 + w / 2 - scw / 2;
      s.cy = (s.top + s.bottom) / 2 - contentH / 2;
    });

    tearScroll.style.setProperty('--cx', (scw / 2) + 'px');
    tearScroll.style.setProperty('--cy', (contentH / 2) + 'px');
    // 封蜡：从右下角落款处出发 → 到纸团中心
    var sealW = 52;
    var sealLX = scw - padX * 0.3 - sealW / 2;
    var sealLY = contentH - fs * 0.5 - sealW / 2;
    sealDelta.x = scw / 2 - sealLX;
    sealDelta.y = (contentH / 2 - window.innerHeight * 0.035) - sealLY;
    tearHead.style.paddingLeft = padX + 'px';
    tearHead.style.paddingRight = padX + 'px';
    tearHead.style.top = (padTop * 0.28) + 'px';

    // ---- 分簇 ----
    var isNarrow = vw < 720;
    var targetSize = isNarrow ? 1.55 : 1.5;
    var k = clamp(Math.round(stripsTotal / targetSize), 1, stripsTotal);
    var sizes = [];
    var tot = 0;
    for (var i = 0; i < k; i++) { var s0 = 0.62 + tearRand(i, 11) * 0.76; sizes.push(s0); tot += s0; }
    var bounds = [];
    var acc = 0, line = 0;
    for (var b = 0; b < k; b++) {
      var n = Math.max(1, Math.round(sizes[b] / tot * stripsTotal));
      if (b === k - 1) n = stripsTotal - line;
      if (n <= 0) continue;
      bounds.push([line, Math.min(stripsTotal, line + n)]);
      line += n;
    }

    var R = clamp(Math.min(scw * 0.40, vh * 0.455, 320), 96, 320);
    var ballY = -vh * 0.035;
    var ballScaleY = 0.76;
    ballR = R; ballYv = ballY; ballSY = ballScaleY;

    var cols = isNarrow ? 6 : 8;
    var rowsN = isNarrow ? 6 : 8;

    bounds.forEach(function (bd, ci) {
      var cells = stripCells.slice(bd[0], bd[1]);
      var els = cells.map(function (c) { return c.el; });
      var top = cells[0].top, bottom = cells[cells.length - 1].bottom;
      var cy = (top + bottom) / 2 - contentH / 2;

      var ang = ci * 2.39996323 + 0.4;
      var rad = Math.sqrt((ci + 0.55) / k);
      var bx = Math.cos(ang) * R * 0.94 * rad + (tearRand(ci, 3) - 0.5) * R * 0.16;
      var by = Math.sin(ang) * R * ballScaleY * rad + (tearRand(ci, 5) - 0.5) * R * 0.14 + ballY;

      var ang0 = Math.atan2(by - ballY, bx);
      var tw = (tearRand(ci, 37) - 0.5) * 0.42;          // 切向扭转
      var rr = (tearRand(ci, 47) - 0.5) * 0.14;          // 轻微径向
      var tOff = (tearRand(ci, 83) - 0.5) * R * 0.30;    // 落点沿切向错开，避免整齐对心
      var offX = -Math.sin(ang0) * tOff, offY = Math.cos(ang0) * tOff * 0.78;
      var fb = clampBall(bx + offX, by + offY, ballY, R, ballScaleY, 0.93);
      offX = fb[0] - bx; offY = fb[1] - by;
      // 纸绺沿球面切线方向排布：顶部横、侧面竖 → 外轮廓成圆
      var tang = ang0 + Math.PI / 2;
      var tdeg = tang * 180 / Math.PI;
      while (tdeg > 90) tdeg -= 180;
      while (tdeg < -90) tdeg += 180;
      var cxMean = 0;
      for (var w2 = 0; w2 < cells.length; w2++) cxMean += cells[w2].cx;
      cxMean /= cells.length;
      var c = {
        els: els, back: false,
        cx: cxMean, cy: cy,
        bx: bx + offX, by: by + offY,
        rot: tdeg + (tearRand(ci, 7) - 0.5) * 22,
        aStart: tearRand(ci, 13) * 0.5,
        aDur: 0.32 + tearRand(ci, 17) * 0.14,
        cStart: P_BALL + tearRand(ci, 19) * 10,
        cDur: 8 + tearRand(ci, 23) * 6,
        tStart: 60 + tearRand(ci, 29) * 11,
        tDur: 13 + tearRand(ci, 31) * 7,
        crDx: (-Math.sin(ang0) * tw + Math.cos(ang0) * rr) * R,
        crDy: (Math.cos(ang0) * tw * 0.82 + Math.sin(ang0) * rr) * R * ballScaleY,
        crRot: (tearRand(ci, 43) - 0.5) * 30,
        crSx: (tearRand(ci, 53) - 0.5) * 0.24,
        crSy: (tearRand(ci, 54) - 0.5) * 0.22,
        crSk: (tearRand(ci, 59) - 0.5) * 11,
        tx: 0, ty: 0, trot: 0, sx: 1
      };

      // 球面明暗
      var lr = bx / (R * 0.95);
      var ry = by / (R * ballScaleY);
      var zn = clamp(1 - (lr * lr + ry * ry * 0.7) * 0.55, 0.3, 1);
      var lightX = -0.38, lightY = -0.42;
      var dot = lr * lightX + ry * lightY;
      var bright = clamp(0.70 + 0.30 * zn + 0.22 * dot, 0.46, 1.02);
      var sat = clamp(1.02 - 0.14 * dot - 0.06 * zn, 0.78, 1.12);
      c.bright = bright; c.sat = sat; c.lastF = -1;
      var colN = clamp(Math.floor((lr * 0.9 + 1) / 2 * cols), 0, cols - 1);
      var rowN = clamp(Math.floor((ry * 0.9 + 1) / 2 * rowsN), 0, rowsN - 1);
      var qx = tearRand(colN * 7 + rowN * 13 + 1, 77);
      c.qScale = 0.60 + qx * 0.20;
      c.qDx = (qx - 0.5) * R * 0.16;
      c.qDy = (tearRand(colN + rowN * 5, 79) - 0.5) * R * 0.14;

      els.forEach(function (e) {
        e.style.position = 'absolute';
        e.style.zIndex = String(1 + Math.round((1 - Math.min(1, rad)) * 5 + (ci % 3)));
        // 每个纸绺在球面上的“皱褶格”：决定揉成团后的明暗
        var jy = (e.offsetTop + e.offsetHeight / 2) - contentH / 2;   // 相对纸心
        var gx = Math.round((bx + (tearRand(ci * 31 + 5, 91) - 0.5) * R * 0.5) / (R * 0.26));
        var gy = Math.round((by + jy * 0.16) / (R * 0.21));
        var h1 = hash01(gx * 73856093 ^ gy * 19349663 ^ 0x51ed);
        var h2 = hash01(gx * 83492791 ^ gy * 2971215073);
        e._b = clamp(0.52 + 0.50 * h1 - 0.08 * clamp(ry, 0, 1), 0.42, 1.06);
        e._s = clamp(0.80 + 0.26 * h2, 0.78, 1.08);
      });

      var tAng = ci * 2.39996323 * 1.62 + 1.1;
      var tr = Math.sqrt((ci + 0.6) / k);
      c.tx = Math.cos(tAng) * (scw * 0.40 + vw * 0.42) * tr + (tearRand(ci, 61) - 0.5) * 130;
      c.ty = Math.sin(tAng) * (contentH * 0.42 + vh * 0.40) * tr + (tearRand(ci, 67) - 0.5) * 100;
      if (Math.abs(c.tx) < scw * 0.17 && Math.abs(c.ty) < contentH * 0.13) c.ty += (c.ty >= 0 ? 1 : -1) * contentH * 0.22;
      c.trot = (tearRand(ci, 71) - 0.5) * 120;
      c.sx = 1 + (tearRand(ci, 73) - 0.5) * 0.05;

      clusters.push(c);
    });

    // 纸团背面/夹层：每个纸簇克隆两份，错开角度、半径更小，让纸团密实
    var baseCount = clusters.length;
    for (var rep = 0; rep < 2; rep++) {
      for (var q = 0; q < baseCount; q++) {
        var src = clusters[q];
        var S = q * 7 + rep * 331;
        var dAng = (rep === 0 ? 1 : -1) * (0.5 + tearRand(S, 101) * 0.8);
        var radF = (rep === 0 ? 0.52 : 0.30) + tearRand(S, 103) * 0.34;
        var ca = Math.cos(dAng), sa = Math.sin(dAng);
        var rx0 = src.bx, ry0 = src.by - ballY;
        var nbx = (rx0 * ca - ry0 * sa) * radF;
        var nby = (rx0 * sa + ry0 * ca) * radF + ballY;
        var cb = clampBall(nbx, nby, ballY, R, ballScaleY, 0.95);
        nbx = cb[0]; nby = cb[1];
        var nels = [];
        for (var z = 0; z < src.els.length; z++) {
          var cl = src.els[z].cloneNode(true);
          cl.style.filter = '';
          cl._b = undefined; cl._s = undefined; cl._f = undefined;
          stripWrap.appendChild(cl);
          nels.push(cl);
        }
        var nang0 = Math.atan2(nby - ballY, nbx);
        var ntw = (tearRand(S, 107) - 0.5) * 0.5;
        var nrr = (tearRand(S, 109) - 0.5) * 0.16;
        var ntdeg = (nang0 + Math.PI / 2) * 180 / Math.PI;
        while (ntdeg > 90) ntdeg -= 180;
        while (ntdeg < -90) ntdeg += 180;
        var nc = {
          els: nels, back: true,
          cx: src.cx, cy: src.cy,
          bx: nbx, by: nby,
          rot: ntdeg + (tearRand(S, 113) - 0.5) * 40,
          aStart: clamp(src.aStart + 0.05 + tearRand(S, 127) * 0.20, 0, 0.94 - src.aDur),
          aDur: src.aDur,
          cStart: src.cStart + tearRand(S, 131) * 8,
          cDur: src.cDur,
          tStart: src.tStart + tearRand(S, 137) * 8,
          tDur: src.tDur,
          crDx: (-Math.sin(nang0) * ntw + Math.cos(nang0) * nrr) * R,
          crDy: (Math.cos(nang0) * ntw * 0.82 + Math.sin(nang0) * nrr) * R * ballScaleY,
          crRot: (tearRand(S, 139) - 0.5) * 30,
          crSx: (tearRand(S, 149) - 0.5) * 0.2,
          crSy: (tearRand(S, 151) - 0.5) * 0.18,
          crSk: (tearRand(S, 157) - 0.5) * 10,
          tx: -src.tx * (0.4 + tearRand(S, 163) * 0.5) + (tearRand(S, 167) - 0.5) * 200,
          ty: -src.ty * (0.35 + tearRand(S, 173) * 0.5) + (tearRand(S, 179) - 0.5) * 180,
          trot: (tearRand(S, 181) - 0.5) * 160,
          sx: 1 + (tearRand(S, 191) - 0.5) * 0.06,
          qScale: (rep === 0 ? 0.50 : 0.42) + tearRand(S, 193) * 0.16,
          qDx: (tearRand(S, 197) - 0.5) * R * 0.10,
          qDy: (tearRand(S, 199) - 0.5) * R * 0.10
        };
        (function (nc2, S2, nbx2, nby2, rep2) {
          nc2.els.forEach(function (e) {
            var jy2 = (e.offsetTop + e.offsetHeight / 2) - contentH / 2;
            var gx2 = Math.round(nbx2 / (R * 0.22));
            var gy2 = Math.round((nby2 + jy2 * 0.2) / (R * 0.18));
            var h1b = hash01(gx2 * 73856093 ^ gy2 * 19349663 ^ (rep2 ? 0x77aa : 0x33bb));
            var h2b = hash01(gx2 * 83492791 ^ gy2 * 2971215073);
            e._b = clamp(0.58 + 0.44 * h1b - 0.12 * clamp((nby2 - ballY) / (R * ballScaleY), 0, 1), 0.46, 1.04);
            e._s = clamp(0.80 + 0.24 * h2b, 0.78, 1.08);
            e.style.zIndex = String((rep2 ? 4 : 3) + (S2 % 3));
          });
        })(nc, S, nbx, nby, rep);
        clusters.push(nc);
      }
    }

    fillCount(0);
  }

  function factorize(scale) { /* 预留：整体缩放系数 */ }

  function clampBall(bx, by, ballY, R, ballScaleY, maxF) {
    var ex = bx / R, ey = (by - ballY) / (R * ballScaleY);
    var d = Math.sqrt(ex * ex + ey * ey);
    if (d > maxF) { var k = maxF / d; bx *= k; by = ballY + (by - ballY) * k; }
    return [bx, by];
  }

  function tearRand(i, salt) {
    var x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  function buildRibbons(R, ballY, ballScaleY, pw, ph) {
    var cx = pw / 2, cy = ph / 2 + ballY;
    var Rv = R * ballScaleY;
    var vw = R * 2.6, vh = Rv * 2.6;
    function crescent(rx, ry, rot, a0, a1, th, wob) {
      var pts = [];
      var steps = 34;
      for (var i = 0; i <= steps; i++) {
        var a = lerp(a0, a1, i / steps);
        var w = 1 + (wob || 0) * Math.sin(a * 7 + rx);
        var x = Math.cos(a) * rx * w, y = Math.sin(a) * ry * w;
        var cc = Math.cos(rot), ss = Math.sin(rot);
        pts.push([cx + x * cc - y * ss, cy + x * ss + y * cc]);
      }
      for (var j = steps; j >= 0; j--) {
        var a2 = lerp(a0, a1, j / steps);
        var w2 = 1 + (wob || 0) * Math.sin(a2 * 7 + rx);
        var x2 = Math.cos(a2) * rx * (w2 - th), y2 = Math.sin(a2) * ry * (w2 - th * 1.6);
        var c2 = Math.cos(rot), s2 = Math.sin(rot);
        pts.push([cx + x2 * c2 - y2 * s2, cy + x2 * s2 + y2 * c2]);
      }
      return 'M' + pts.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L') + 'Z';
    }
    tearRibbons.innerHTML =
      '<svg viewBox="0 0 ' + pw + ' ' + ph + '" preserveAspectRatio="none">' +
        '<path fill="#c9bba2" d="' + crescent(R * 0.86, Rv * 1.0, 2.5, 0.55, 2.2, 0.15, 0.05) + '"/>' +
        '<path fill="#efe4cd" d="' + crescent(R * 0.80, Rv * 0.94, -0.55, -2.6, -1.1, 0.13, 0.04) + '"/>' +
        '<path fill="#17110c" opacity=".82" d="' + crescent(R * 0.82, Rv * 0.95, -0.55, -2.3, -1.35, 0.035, 0.03) + '"/>' +
        '<path fill="#d5c7ae" d="' + crescent(R * 0.72, Rv * 0.84, 0.4, -0.4, 0.9, 0.12, 0.04) + '"/>' +
        '<path fill="#A63B2A" opacity=".42" d="' + crescent(R * 0.68, Rv * 0.8, -0.3, -0.15, 0.5, 0.05, 0.03) + '"/>' +
        '<path fill="#e0d4bc" d="' + crescent(R * 0.45, Rv * 0.52, 1.9, 0.6, 2.6, 0.13, 0.07) + '"/>' +
        '<path fill="#17110c" opacity=".78" d="' + crescent(R * 0.47, Rv * 0.54, 1.9, 1.25, 1.95, 0.04, 0.05) + '"/>' +
      '</svg>';
  }

  function fillCount(tornRows) {
    if (!tearCount) return;
    tearCount.innerHTML = '已揉碎 <b>' + String(tornRows).padStart(2, '0') + '</b> / ' + String(stripsTotal).padStart(2, '0') + ' 行';
  }

  /* ---- painter：所有姿态都由一个 p (0..100) 决定 ---- */
  function hash01(n) { n = Math.imul(n ^ 0x9E3779B9, 0x85EBCA6B); n ^= n >>> 13; n = Math.imul(n, 0xC2B2AE35); n ^= n >>> 16; return (n >>> 0) / 4294967295; }

  function paint(p) {
    if (!clusters.length) return;
    var ballRaw = clamp(p / P_BALL, 0, 1);
    var tearFrac = sstep(60, 86, p);

    var sc = -window.innerHeight * 0.10 * eio(ballRaw);
    var sScale = 1 - 0.05 * eio(ballRaw);
    tearScroll.style.transform = 'translate3d(0,' + sc.toFixed(1) + 'px,0) scale(' + sScale.toFixed(4) + ')';

    tearSkin.style.opacity = String(1 - sstep(19, 33, p));
    var eba = eio(ballRaw);
    var sealScale = 1 - 0.28 * eba;
    var sealOp = 1 - sstep(26, 34, p);
    if (p > 72) {
      var back = sstep(72, 86, p);
      sealOp = Math.max(sealOp, back);
      sealScale = 1 - 0.10 * (1 - back) + 0.05 * Math.sin(back * Math.PI);
    }
    sealScale = Math.max(sealScale, 0.55);
    tearSeal.style.opacity = String(clamp(sealOp, 0, 1));
    tearSeal.style.transform = 'translate3d(' + (sealDelta.x * eba).toFixed(1) + 'px,' + (sealDelta.y * eba).toFixed(1) + 'px,0) rotate(-7deg) scale(' + sealScale.toFixed(4) + ')';

    if (tearRibbons) tearRibbons.style.opacity = '0';
    if (tearCore) {
      var cIn = sstep(15, 27, p) * (1 - sstep(58, 68, p));
      tearCore.style.opacity = String(cIn);
      var cSc = 0.80 + 0.20 * eio(ballRaw);
      tearCore.style.width = (ballR * 2 * 0.78 * cSc).toFixed(0) + 'px';
      tearCore.style.height = (ballR * 2 * ballSY * 0.82 * cSc).toFixed(0) + 'px';
      tearCore.style.transform = 'translate(-50%,-50%) translate(0,' + ballYv.toFixed(1) + 'px)' + (p > 60 ? ' scale(' + (1 + 0.06 * sstep(60, 100, p)).toFixed(3) + ')' : '');
    }
    if (tearShadow) {
      var sIn = sstep(23, 33, p) * (1 - sstep(60, 72, p));
      tearShadow.style.opacity = String(sIn);
      var sSc = 0.72 + 0.30 * eio(ballRaw);
      tearShadow.style.width = (ballR * 3.0 * sSc).toFixed(0) + 'px'; tearShadow.style.height = (ballR * 2.6 * sSc).toFixed(0) + 'px';
      tearShadow.style.transform = 'translate(-50%,-50%) translate(0,' + ballYv.toFixed(1) + 'px)';
    }
    if (tearHead) tearHead.style.opacity = String(1 - sstep(3, 14, p));

    for (var i = 0; i < clusters.length; i++) {
      var c = clusters[i];
      var a = sm01((ballRaw - c.aStart) / c.aDur);
      if (c.back) {
        // 副本：静止时隐藏（避免和正面重影），聚拢时淡入、撕散时淡出
        var rop = Math.min(sm01((ballRaw - c.aStart) / 0.10), 1 - sstep(0.30, 0.80, clamp((p - c.tStart) / c.tDur, 0, 1)));
        var rs = rop.toFixed(2);
        if (rs !== c._op) { c._op = rs; for (var oe = 0; oe < c.els.length; oe++) c.els[oe].style.opacity = rs; }
      }
      var ae = eio(a);
      var cq = clamp((p - c.cStart) / c.cDur, 0, 1);
      var t = clamp((p - c.tStart) / c.tDur, 0, 1);
      var te = eoc(t);

      // 位置：初始（0, cy）→ 球面（bx, by）
      var px = c.bx * ae + c.qDx * ae;
      var py = c.cy + (c.by - c.cy) * ae + c.qDy * ae;
      var rot = c.rot * ae;
      var sx = 1 - 0.34 * ae;      // 纸绺贴到球面上会被“压窄”一点
      var sy = 1 - 0.03 * ae;
      var sk = 0;

      // 揉皱：沿球面扭一下、鼓一下，再稍稍收回（并限制在球体范围内）
      if (cq > 0) {
        var amp = eoc(clamp(cq / 0.5, 0, 1)) * (1 - 0.3 * sstep(0.5, 1, cq));
        px += c.crDx * amp; py += c.crDy * amp;
        var cc2 = clampBall(px, py, ballYv, ballR, ballSY, 1.04);
        px = cc2[0]; py = cc2[1];
        rot += c.crRot * amp;
        sx += c.crSx * amp; sy += c.crSy * amp;
        sk += c.crSk * amp;
      }

      // 撕开飞散
      if (t > 0) {
        px = lerp(px, c.tx, te);
        py = lerp(py, c.ty, te);
        rot = lerp(rot, c.trot, te);
        sx = lerp(sx, c.sx, te);
        sy = lerp(sy, 1, te);
        sk = sk * (1 - te);
      }

      var zs = lerp(1, c.qScale, ae) + 0.05 * te;   // 静止=1（原始大小）；揉入球面时收到 qScale
      var dx = px - c.cx;
      var dy = py - c.cy;
      var tr = 'translate3d(' + dx.toFixed(2) + 'px,' + dy.toFixed(2) + 'px,0) rotate(' + rot.toFixed(2) + 'deg)' +
        (Math.abs(sk) > 0.05 ? ' skewX(' + sk.toFixed(2) + 'deg)' : '') +
        ' scale(' + (sx * zs).toFixed(4) + ',' + (sy * zs).toFixed(4) + ')';
      var els = c.els;
      for (var j = 0; j < els.length; j++) els[j].style.transform = tr;

      // 明暗：球面上按“皱褶格子”分片——同一片纸一样亮、相邻片不同亮，读起来才像折皱的纸团
      var fAmt = ae * (1 - te);
      if (Math.abs(fAmt - c.lastF) > 0.04) {
        c.lastF = fAmt;
        for (var k2 = 0; k2 < els.length; k2++) {
          var e = els[k2];
          if (!e._b) e._b = 1;
          var bq = e._b;
          var f = fAmt < 0.02 ? '' : 'brightness(' + lerp(1, bq, fAmt).toFixed(3) + ') saturate(' + lerp(1, e._s || 1, fAmt).toFixed(3) + ')';
          if (e._f !== f) { e._f = f; e.style.filter = f; }
        }
      }
    }

    fillCount(Math.round(tearFrac * stripsTotal));

    if (tearHoldBtn) tearHoldBtn.classList.toggle('is-gone', p > 1.5 || tearState === 'done');
    if (tearDone) tearDone.classList.toggle('on', p >= 90);
    if (tearRestoreBtn) tearRestoreBtn.classList.toggle('on', tearMode === 'hold' && !reduce && p >= 88);
  }

  /* ---- 交互：按住（桌面）/ 滚动（触屏） ---- */
  function bindTear() {
    tearMode = (fine && !reduce) ? 'hold' : 'scroll';
    html.classList.toggle('no-hold', tearMode === 'scroll');

    if (reduce) {
      // 静态整封信：去掉破碎几何，还原为普通流式排版
      tearMode = 'static';
      return;
    }

    if (tearMode === 'scroll') {
      ScrollTrigger.create({
        trigger: '#tear',
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.6,
        onUpdate: function (self) {
          tearProxy.p = self.progress * 100;
          paint(tearProxy.p);
        }
      });
      paint(0);
      return;
    }

    var HOLD_END = 60;
    var RATE = 100 / 6.0; // 每秒揉碎进度（按住约 4 秒揉成团）

    function killTween() { if (tearTween) { tearTween.kill(); tearTween = null; } }

    function down(e) {
      if (e && e.type === 'pointerdown' && tearHoldBtn.setPointerCapture) {
        try { tearHoldBtn.setPointerCapture(e.pointerId); } catch (err) {}
      }
      if (e && e.preventDefault) e.preventDefault();
      if (tearState === 'done') return;
      tearState = 'held';
      tearHoldBtn.classList.add('is-held');
      killTween();
      var remain = Math.max(0, HOLD_END - tearProxy.p);
      tearTween = gsap.to(tearProxy, {
        p: HOLD_END, duration: remain / RATE, ease: 'power1.out', overwrite: true,
        onUpdate: function () { paint(tearProxy.p); },
        onComplete: function () {
          if (tearState === 'held') {
            tearState = 'done';
            tearHoldBtn.classList.remove('is-held');
            runFinish();
          }
        }
      });
    }
    function up() {
      if (tearState !== 'held') return;
      tearHoldBtn.classList.remove('is-held');
      killTween();
      if (tearProxy.p >= HOLD_END - 0.5) return;
      tearState = 'idle';
      var from = tearProxy.p;
      tearTween = gsap.to(tearProxy, {
        p: 0, duration: Math.max(0.6, from / RATE * 1.1), ease: 'power2.inOut', overwrite: true,
        onUpdate: function () { paint(tearProxy.p); },
        onComplete: function () { tearProxy.p = 0; paint(0); }
      });
    }
    function runFinish() {
      killTween();
      tearTween = gsap.to(tearProxy, {
        p: 100, duration: 2.3, ease: 'power2.out', overwrite: true,
        onUpdate: function () { paint(tearProxy.p); },
        onComplete: function () { tearProxy.p = 100; paint(100); }
      });
    }
    function restore(instant) {
      tearState = 'idle';
      if (tearDone) tearDone.classList.remove('on');
      if (tearHoldBtn) tearHoldBtn.classList.remove('is-gone');
      killTween();
      if (instant) { tearProxy.p = 0; paint(0); return; }
      tearTween = gsap.to(tearProxy, {
        p: 0, duration: 2.2, ease: 'power3.inOut', overwrite: true,
        onUpdate: function () { paint(tearProxy.p); },
        onComplete: function () { tearProxy.p = 0; paint(0); }
      });
    }

    tearHoldBtn.addEventListener('pointerdown', down);
    tearHoldBtn.addEventListener('pointerup', up);
    tearHoldBtn.addEventListener('pointercancel', up);
    tearHoldBtn.addEventListener('keydown', function (e) {
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!tearHoldBtn.dataset.held) { tearHoldBtn.dataset.held = '1'; down(e); } }
    });
    tearHoldBtn.addEventListener('keyup', function (e) {
      if (e.key === ' ' || e.key === 'Enter') { delete tearHoldBtn.dataset.held; up(); }
    });
    window.addEventListener('blur', up);
    tearRestoreBtn.addEventListener('click', function () { restore(false); });
  }

  buildTear();

  /* ============================================================
     5 · MOODBAR —— 左侧小圆点导航
     ============================================================ */
  (function initMoodbar() {
    var bar = $('#moodbar');
    if (!bar) return;
    var secs = [
      ['#gate', 'Gate'], ['#proof', 'Proof'], ['#baseline', 'Baseline'], ['#seam', 'Seam'],
      ['#letter', 'Letters'], ['#tear', 'Tear'], ['#press', 'Press'], ['#outro', 'Outro']
    ].map(function (s) {
      var el = $(s[0]);
      if (!el) return null;
      var b = document.createElement('button');
      b.className = 'mood-dot';
      b.type = 'button';
      b.setAttribute('aria-label', '跳到 ' + s[1]);
      b.innerHTML = '<span>' + s[1] + '</span>';
      b.addEventListener('click', function () { scrollToEl(el); });
      bar.appendChild(b);
      return { el: el, dot: b };
    }).filter(Boolean);
    if (!secs.length || !('IntersectionObserver' in window)) return;

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        secs.forEach(function (s) { s.dot.classList.toggle('on', s.el === e.target); });
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
    secs.forEach(function (s) { io.observe(s.el); });
  })();

  /* ============================================================
     6 · 光标热区（模板的光标只绑定了当时已有的元素）
     ============================================================ */
  (function initCursorHot() {
    var c = $('.cursor');
    if (!c) return;
    document.addEventListener('mouseover', function (e) {
      var t = e.target.closest && e.target.closest('a,button,[data-cursor],.mood-dot');
      if (t) c.classList.add('is-hot');
    });
    document.addEventListener('mouseout', function (e) {
      var t = e.target.closest && e.target.closest('a,button,[data-cursor],.mood-dot');
      if (t) c.classList.remove('is-hot');
    });
  })();

  /* ============================================================
     7 · 响应式 & 启动
     ============================================================ */
  var rzT = null;
  window.addEventListener('resize', function () {
    window.clearTimeout(rzT);
    rzT = window.setTimeout(function () { layoutLetter(); }, 180);
  });

  if (hasGsap && !reduce) {
    window.addEventListener('load', function () { ScrollTrigger.refresh(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  }

  window.__letterSite = {
    paintTear: function (v) { tearProxy.p = v; paint(v); },
    openLbox: showLbox, closeLbox: closeLbox,
    rebuild: function () { rebuildTear(); paint(tearProxy.p); },
    get state() { return { days: DAYS, tearP: tearProxy.p, tearState: tearState, mode: tearMode, clusters: clusters.length, strips: stripsTotal, letterMode: letterMode }; }
  };
})();
