/* 生日信 · Service Worker
 * - 静态资源（字体 / 脚本 / 样式）：cache-first
 * - 页面（HTML）：network-first，离线时回退缓存
 * - 音频：透传 Range 请求，让浏览器边下载边播放；完整响应再异步缓存
 * 版本号由 build.py 在打包时替换，保证每次部署都能拿到新版本
 */
var BUILD = '20261218134930';
var CACHE = 'hb-' + BUILD;

var FONTS = ["assets/fonts/instrument-0.woff2", "assets/fonts/instrument-1.woff2", "assets/fonts/noto-0.woff2", "assets/fonts/noto-1.woff2", "assets/fonts/noto-10.woff2", "assets/fonts/noto-11.woff2", "assets/fonts/noto-12.woff2", "assets/fonts/noto-13.woff2", "assets/fonts/noto-14.woff2", "assets/fonts/noto-15.woff2", "assets/fonts/noto-16.woff2", "assets/fonts/noto-17.woff2", "assets/fonts/noto-18.woff2", "assets/fonts/noto-19.woff2", "assets/fonts/noto-2.woff2", "assets/fonts/noto-20.woff2", "assets/fonts/noto-21.woff2", "assets/fonts/noto-22.woff2", "assets/fonts/noto-23.woff2", "assets/fonts/noto-24.woff2", "assets/fonts/noto-25.woff2", "assets/fonts/noto-26.woff2", "assets/fonts/noto-27.woff2", "assets/fonts/noto-28.woff2", "assets/fonts/noto-29.woff2", "assets/fonts/noto-3.woff2", "assets/fonts/noto-30.woff2", "assets/fonts/noto-31.woff2", "assets/fonts/noto-32.woff2", "assets/fonts/noto-33.woff2", "assets/fonts/noto-34.woff2", "assets/fonts/noto-35.woff2", "assets/fonts/noto-36.woff2", "assets/fonts/noto-37.woff2", "assets/fonts/noto-38.woff2", "assets/fonts/noto-39.woff2", "assets/fonts/noto-4.woff2", "assets/fonts/noto-40.woff2", "assets/fonts/noto-41.woff2", "assets/fonts/noto-42.woff2", "assets/fonts/noto-43.woff2", "assets/fonts/noto-44.woff2", "assets/fonts/noto-45.woff2", "assets/fonts/noto-46.woff2", "assets/fonts/noto-47.woff2", "assets/fonts/noto-48.woff2", "assets/fonts/noto-49.woff2", "assets/fonts/noto-5.woff2", "assets/fonts/noto-50.woff2", "assets/fonts/noto-51.woff2", "assets/fonts/noto-52.woff2", "assets/fonts/noto-53.woff2", "assets/fonts/noto-54.woff2", "assets/fonts/noto-55.woff2", "assets/fonts/noto-56.woff2", "assets/fonts/noto-57.woff2", "assets/fonts/noto-58.woff2", "assets/fonts/noto-59.woff2", "assets/fonts/noto-6.woff2", "assets/fonts/noto-60.woff2", "assets/fonts/noto-61.woff2", "assets/fonts/noto-62.woff2", "assets/fonts/noto-63.woff2", "assets/fonts/noto-64.woff2", "assets/fonts/noto-65.woff2", "assets/fonts/noto-66.woff2", "assets/fonts/noto-67.woff2", "assets/fonts/noto-68.woff2", "assets/fonts/noto-69.woff2", "assets/fonts/noto-7.woff2", "assets/fonts/noto-70.woff2", "assets/fonts/noto-71.woff2", "assets/fonts/noto-72.woff2", "assets/fonts/noto-73.woff2", "assets/fonts/noto-74.woff2", "assets/fonts/noto-75.woff2", "assets/fonts/noto-76.woff2", "assets/fonts/noto-77.woff2", "assets/fonts/noto-78.woff2", "assets/fonts/noto-79.woff2", "assets/fonts/noto-8.woff2", "assets/fonts/noto-80.woff2", "assets/fonts/noto-81.woff2", "assets/fonts/noto-82.woff2", "assets/fonts/noto-83.woff2", "assets/fonts/noto-84.woff2", "assets/fonts/noto-85.woff2", "assets/fonts/noto-86.woff2", "assets/fonts/noto-9.woff2", "assets/fonts/plex-0.woff2", "assets/fonts/plex-1.woff2", "assets/fonts/plex-2.woff2", "assets/fonts/plex-3.woff2"];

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

/* 音频：优先读完整缓存；未命中时原样透传浏览器的 Range 请求。
   旧实现先把整首歌读进内存、写完缓存后才响应，导致首次播放必须等完整下载。 */
function audioHandler(req, event) {
  var key = new URL('assets/audio/sense-overload.mp3', self.registration.scope).href;
  return caches.open(CACHE).then(function (c) {
    return c.match(key).then(function (hit) {
      if (hit) return respondAudio(req, hit);

      // 不读 body、不改 Range，让源站按需返回 206；Response 会以流的方式交给播放器。
      return fetch(req).then(function (res) {
        // 若浏览器请求到的是完整文件，后台顺手缓存，但不阻塞当前播放。
        if (res && res.ok && res.status === 200) {
          var store = c.put(key, res.clone()).catch(function () {});
          try { event.waitUntil(store); } catch (err) {}
        }
        return res;
      });
    });
  }).catch(function () {
    // Cache API 不可用时仍然直接从源站播放。
    return fetch(req);
  });
}

function respondAudio(req, full) {
  var range = req.headers.get('range');
  if (!range) return Promise.resolve(full);

  return full.arrayBuffer().then(function (buf) {
    var total = buf.byteLength;
    var type = full.headers.get('Content-Type') || 'audio/mpeg';
    var m = /^bytes=(\d*)-(\d*)$/i.exec(range.trim());
    if (!m || (!m[1] && !m[2]) || !total) {
      return new Response(null, {
        status: 416,
        headers: { 'Content-Range': 'bytes */' + total, 'Accept-Ranges': 'bytes' }
      });
    }

    var start, end;
    if (!m[1]) {
      var suffix = parseInt(m[2], 10);
      if (!suffix) {
        return new Response(null, {
          status: 416,
          headers: { 'Content-Range': 'bytes */' + total, 'Accept-Ranges': 'bytes' }
        });
      }
      start = Math.max(total - suffix, 0);
      end = total - 1;
    } else {
      start = parseInt(m[1], 10);
      end = m[2] ? parseInt(m[2], 10) : total - 1;
      end = Math.min(end, total - 1);
    }

    if (!isFinite(start) || !isFinite(end) || start < 0 || start >= total || end < start) {
      return new Response(null, {
        status: 416,
        headers: { 'Content-Range': 'bytes */' + total, 'Accept-Ranges': 'bytes' }
      });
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
    e.respondWith(audioHandler(req, e));
    return;
  }
  if (url.pathname.indexOf('/assets/') !== -1) { e.respondWith(fromCacheFirst(req)); return; }
  e.respondWith(fromCacheFirst(req).catch(function () { return networkFirst(req); }));
});
