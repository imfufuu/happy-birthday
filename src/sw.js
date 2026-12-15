/* 生日信 · Service Worker
 * - 静态资源（音乐 / 字体 / 脚本 / 样式）：cache-first，只下载一次
 * - 页面（HTML）：network-first，离线时回退缓存
 * - 音频支持 Range（206），iOS Safari 可正常播放与拖动
 * 版本号由 build.py 在打包时替换，保证每次部署都能拿到新版本
 */
var BUILD = '__BUILD__';
var CACHE = 'hb-' + BUILD;

var FONTS = /*__FONTS__*/ [];

var SHELL = [
  './',
  'index.html',
  'assets/app.css',
  'assets/app.js',
  'assets/icons.js',
  'assets/vendor/gsap.min.js',
  'assets/vendor/ScrollTrigger.min.js',
  'assets/vendor/lenis.min.js',
  'assets/fonts/fonts.css'
].concat(FONTS);

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(SHELL.map(function (u) {
        return c.add(u).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('message', function (e) {
  var d = e.data || {};
  if (d.type === 'warm-audio') {
    // 首次访问就把音乐写进缓存，下次打开无需重新下载。
    // 已有缓存则什么都不做（避免每次访问都多发一次请求）。
    e.waitUntil(
      caches.open(CACHE).then(function (c) {
        return c.match('assets/audio/sense-overload.mp3').then(function (hit) {
          if (hit) return;
          return fetch('assets/audio/sense-overload.mp3').then(function (res) {   // 默认走 HTTP 缓存，通常不会再下载一遍
            if (res && res.ok && res.status === 200) return c.put('assets/audio/sense-overload.mp3', res);
          });
        });
      }).catch(function () {})
    );
  }
});

function isHTML(req) {
  return req.mode === 'navigate' || (req.headers.get('accept') || '').indexOf('text/html') !== -1;
}

function isAudio(url) {
  return /\.mp3($|\?)/.test(url.pathname);
}

function fromCacheFirst(req) {
  return caches.open(CACHE).then(function (c) {
    return c.match(req, { ignoreVary: true, ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        // 字体走 CORS 模式（type 为 'cors'），脚本 / 样式是同源 basic —— 都写进缓存
        if (res && res.ok && res.status === 200 && (res.type === 'basic' || res.type === 'cors' || res.type === 'default')) {
          try { c.put(req, res.clone()); } catch (e) {}
        }
        return res;
      });
    });
  });
}

function networkFirst(req) {
  return fetch(req).then(function (res) {
    if (res && res.ok) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put('index.html', copy).catch(function () {}); });
    }
    return res;
  }).catch(function () {
    return caches.open(CACHE).then(function (c) {
      return c.match('index.html', { ignoreSearch: true }).then(function (hit) { return hit || c.match('./'); });
    }).then(function (hit) { return hit || new Response('离线中，请联网后再打开', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }); });
  });
}

/* 音频：整段缓存 + 支持 Range 请求（206） */
function audioHandler(req) {
  var url = new URL(req.url);
  var key = 'assets/audio/sense-overload.mp3';
  return caches.open(CACHE).then(function (c) {
    return c.match(key).then(function (hit) {
      if (hit) {
        // 防御：缓存里的音频若被截断，丢弃重取，避免「加载了却放不出声」
        return hit.clone().blob().then(function (b) {
          if (b.size > 200000) return respondAudio(req, hit);
          return c.delete(key).then(function () { return audioHandler(req); });
        });
      }
      // 未缓存：自己取完整文件（不带 Range），写缓存，再按 Range 回应
      return fetch(url.href, { cache: 'no-cache' }).then(function (res) {
        if (!res || !res.ok) return res;
        return res.arrayBuffer().then(function (buf) {
          var full = new Response(buf, {
            status: 200,
            headers: { 'Content-Type': 'audio/mpeg', 'Content-Length': buf.byteLength, 'Accept-Ranges': 'bytes' }
          });
          return c.put(key, full.clone()).then(function () { return respondAudio(req, full); });
        });
      });
    });
  }).catch(function () {
    try { return fetch(req); } catch (err) { return new Response('', { status: 504 }); }
  });
}

function respondAudio(req, full) {
  var range = req.headers.get('range');
  return full.arrayBuffer().then(function (buf) {
    var total = buf.byteLength;
    var type = 'audio/mpeg';
    if (!range) {
      return new Response(buf, { status: 200, headers: { 'Content-Type': type, 'Content-Length': total, 'Accept-Ranges': 'bytes' } });
    }
    var m = /bytes=(\d*)-(\d*)/.exec(range) || [];
    var start = m[1] ? parseInt(m[1], 10) : 0;
    var end = m[2] ? Math.min(parseInt(m[2], 10), total - 1) : total - 1;
    if (isNaN(start) || start >= total) {
      return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + total } });
    }
    var chunk = buf.slice(start, end + 1);
    return new Response(chunk, {
      status: 206,
      headers: {
        'Content-Type': type,
        'Content-Length': chunk.byteLength,
        'Content-Range': 'bytes ' + start + '-' + end + '/' + total,
        'Accept-Ranges': 'bytes'
      }
    });
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== location.origin) return;          // 外链（Google Fonts 等）不拦截
  if (url.searchParams.has('nosw')) return;            // 页面请求自愈时直连网络，不经过 SW

  if (isHTML(req)) { e.respondWith(networkFirst(req)); return; }
  if (isAudio(url)) {
    e.respondWith(audioHandler(req).catch(function () {
      try { return fetch(req); } catch (err) { return new Response('', { status: 504 }); }
    }));
    return;
  }
  if (url.pathname.indexOf('/assets/') !== -1) { e.respondWith(fromCacheFirst(req)); return; }
  e.respondWith(fromCacheFirst(req).catch(function () { return networkFirst(req); }));
});
