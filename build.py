#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""组装站点（外链资源版）：模板 + 信 + 揉碎 + 音乐

输出（= 工作区根 = 部署站点根）：
  index.html
  assets/app.css
  assets/app.js
  assets/icons.js
  assets/vendor/{gsap,ScrollTrigger,lenis}.min.js
  assets/fonts/fonts.css + *.woff2（按用字子集化）
  assets/audio/sense-overload.mp3
"""
import json, pathlib, re, shutil

ROOT = pathlib.Path(__file__).parent      # 站点根
SRC = ROOT / "src"
ASSETS = ROOT / "assets"

tpl = (SRC / "index.template.html").read_text(encoding="utf-8")
extra_css = (SRC / "app.css").read_text(encoding="utf-8")
js = (SRC / "app.js").read_text(encoding="utf-8")

# ---------- 0. 重建 assets/ ----------
if ASSETS.exists():
    shutil.rmtree(ASSETS)
for sub in ("vendor", "fonts", "audio"):
    (ASSETS / sub).mkdir(parents=True)

# ---------- 1. 信件数据 ----------
lines = [l.strip() for l in (SRC / "letter.txt").read_text(encoding="utf-8").split("\n") if l.strip()]
assert len(lines) == 10, len(lines)  # 称呼 + 8 段 + 落款
data = []
for i, l in enumerate(lines):
    d = {"text": l}
    if i == 0: d["cls"] = "salutation"   # 涵盈：
    elif i == 8: d["cls"] = "sign"       # 生日快乐，涵盈。愿新的一岁……
    elif i == 9: d["cls"] = "sig"        # ——想陪你过每一个生日的人
    data.append(d)

# ---------- 2. 文案替换（把信揉进模板） ----------
def rep(old, new, count=1):
    global tpl
    assert old in tpl, "未找到：" + old[:60]
    tpl = tpl.replace(old, new, count)

rep("<title>生日快乐，沈涵盈 · A Private Edition</title>", "<title>致涵盈 · 第 @@D@@ 天</title>")
rep('content="一张只印一份的生日校样，在暗房里由一支蜡烛供光。为沈涵盈，写于二〇二六。"',
    'content="认识涵盈的第 @@D@@ 天。有些话平时难以开口，今天认真写给你。"')
rep('<meta property="og:title" content="生日快乐，沈涵盈">', '<meta property="og:title" content="致涵盈 · 生日快乐">')
rep('<meta property="og:description" content="一张只印一份的生日校样。吹灭蜡烛，才看得清。">',
    '<meta property="og:description" content="这封信写了 @@D@@ 天。吹灭蜡烛，才看得清。">')
rep("family=IBM+Plex+Mono:wght@400&", "family=IBM+Plex+Mono:wght@400;500&")
rep('<span class="mono">For the one who keeps the light on</span>', '<span class="mono"><span class="dyn-days" data-days>@@D@@</span> days · and counting</span>')
rep('<span>01 / The Proof</span><span class="k-rule"></span><span>Printed once</span>',
    '<span>01 / <span class="dyn-days" data-days>@@D@@</span> Days</span><span class="k-rule"></span><span>Printed once</span>')
rep("""          一张只印一份的校样 · 二〇二六""", """          认识你的第 @@DS@@ 天 · 二〇二六""")
rep('<span class="mono">Set in Noto Serif SC + Instrument Serif</span>', '<span class="mono"><span class="dyn-days" data-days>@@D@@</span> days, still counting</span>')

old_mq = re.search(r'<div class="marquee-track">.*?</div>', tpl, re.S).group(0)
phrases = [
    ("Happy Birthday", "生日快乐，涵盈"),
    ("Day <span class=\"dyn-days\" data-days>@@D@@</span>", "认识的第 @@DS@@ 天"),
    ("The first glance", "微凉的秋日"),
    ("腊梅 &amp; 黑色羽绒服", "第二个冬天"),
    ("一起考高中", "a direction we share"),
    ("Still counting", "还有很多个冬天"),
]
track = "\n".join(f'      <span>{a} <b>{b}</b></span>' for a, b in phrases * 2)
tpl = tpl.replace(old_mq, '<div class="marquee-track">\n' + track + '\n    </div>')

rep('<span class="mono">Shen Hanying — Tan Yao</span>', '<span class="mono">Day <span class="dyn-days" data-days>@@D@@</span> · Shen Hanying — Tan Yao</span>')
rep("<p>比如，你比你以为的要好得多。</p>", "<p>比如，那一眼到现在，已经 @@DS@@ 天。</p>")
rep('<p class="mono press-meta">A Private Edition · 001 / 001 · MMXXVI</p>',
    '<p class="mono press-meta">第 @@DS@@ 天 · A Private Edition · 001 / 001</p>')
rep("<span>谈尧 · 二〇二六</span>", "<span>谈尧 · 认识你的第 @@DS@@ 天</span>")

# ---------- 2b. 去掉「或者，直接进去」通道 ----------
_skip = re.search(r'\n\s*<button class="skip mono" id="skip">.*?</button>', tpl, re.S)
assert _skip, "skip button not found"
tpl = tpl[: _skip.start()] + tpl[_skip.end():]

# ---------- 3. 换掉 05 letter 段，插入 05b tear 段 ----------
m = re.search(r'  <!-- 05 · letter -->.*?</section>\n', tpl, re.S)
assert m, "letter section not found"
letter_new = '''  <!-- 05 · letter —— 八张纸片，一封信（内容由脚本按信件数据生成） -->
  <section class="scene letter" id="letter" aria-label="信 · 八张纸片">
    <noscript><div class="noscript-letter">NOSCRIPT_LETTER_HTML</div></noscript>
  </section>

  <!-- 05b · tear —— 把信揉碎（桌面按住纸团 / 触屏随滚动） -->
  <section class="tear" id="tear" aria-label="把信揉碎">
  </section>
'''
tpl = tpl[:m.start()] + letter_new + tpl[m.end():]

# noscript 兜底：整封信以普通段落放进 05 段
_ns = "".join('<p class="' + ("sal " if d.get("cls") == "salutation" else "") + '">' + d["text"] + "</p>" for d in data)
tpl = tpl.replace("NOSCRIPT_LETTER_HTML", _ns, 1)
extra_css += ("\n.noscript-letter{width:min(640px,90vw);margin:0 auto;background:var(--paper);color:#241d16;"
              "padding:clamp(28px,5vw,60px);line-height:2.15;letter-spacing:.05em;font-size:15px}"
              ".noscript-letter p+p{margin-top:.85em}\n")

# ---------- 3c. 头部脚本：禁用滚动位置恢复（刷新永远从门页顶部开始）----------
old_head = "<script>document.documentElement.classList.add('js');</script>"
assert old_head in tpl
tpl = tpl.replace(old_head, "<script>document.documentElement.classList.add('js');try{history.scrollRestoration='manual';}catch(e){}</script>", 1)

# ---------- 4. 第三方库 → assets/vendor/ ----------
VENDOR = SRC / "vendor"
for tag, name in [
    ('<script src="https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/gsap.min.js"></script>', "gsap.min.js"),
    ('<script src="https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/ScrollTrigger.min.js"></script>', "ScrollTrigger.min.js"),
    ('<script src="https://cdn.jsdelivr.net/npm/lenis@1/dist/lenis.min.js"></script>', "lenis.min.js"),
]:
    assert tag in tpl, tag
    shutil.copyfile(VENDOR / name, ASSETS / "vendor" / name)
    tpl = tpl.replace(tag, '<script src="assets/vendor/' + name + '"></script>', 1)

# lucide 图标 shim → assets/icons.js
ICON_SHIM = """(function () {
  var P = {
    'arrow-right': '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    'arrow-up': '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
    'flame': '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>'
  };
  window.lucide = window.lucide || {
    createIcons: function (opts) {
      var sw = (opts && opts.attrs && opts.attrs['stroke-width']) || 1.5;
      Array.prototype.forEach.call(document.querySelectorAll('i[data-lucide]'), function (el) {
        var name = el.getAttribute('data-lucide');
        if (!P[name]) return;
        var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        var attrs = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': sw, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'data-lucide': name };
        if (el.getAttribute('aria-hidden')) attrs['aria-hidden'] = el.getAttribute('aria-hidden');
        if (el.getAttribute('class')) attrs['class'] = el.getAttribute('class');
        Object.keys(attrs).forEach(function (k) { svg.setAttribute(k, attrs[k]); });
        svg.innerHTML = P[name];
        el.parentNode.replaceChild(svg, el);
      });
    }
  };
})();
"""
(ASSETS / "icons.js").write_text(ICON_SHIM, encoding="utf-8")
lucide_tag = '<script src="https://cdn.jsdelivr.net/npm/lucide@0.469.0/dist/umd/lucide.min.js"></script>'
assert lucide_tag in tpl
tpl = tpl.replace(lucide_tag, '<script src="assets/icons.js"></script>', 1)

# 没用到的 Tailwind 浏览器版直接去掉
tw_tag = '<script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script>' + chr(10)
assert tw_tag in tpl
tpl = tpl.replace(tw_tag, "", 1)

# ---------- 5. 子集字体 → assets/fonts/ ----------
font_manifest = json.loads((SRC / "fonts" / "manifest.json").read_text())
FAM_NAMES = {"noto": "Noto Serif SC", "instrument": "Instrument Serif", "plex": "IBM Plex Mono"}
font_css = []
for mf in font_manifest:
    shutil.copyfile(SRC / "fonts" / "subset" / mf["file"], ASSETS / "fonts" / mf["file"])
    font_css.append(
        "@font-face{font-family:'" + FAM_NAMES[mf["fam"]] + "';font-style:" + mf["style"] + ";font-weight:" + mf["weight"] +
        ";font-display:swap;src:url(./" + mf["file"] + ") format('woff2');" +
        ("unicode-range:" + mf["range"] + ";" if mf.get("range") else "") + "}"
    )
(ASSETS / "fonts" / "fonts.css").write_text("/* 按页面用字子集化的 Noto Serif SC / Instrument Serif / IBM Plex Mono */\n" + "\n".join(font_css) + "\n", encoding="utf-8")
anchor = '<link rel="preconnect" href="https://fonts.googleapis.com">'
assert anchor in tpl
tpl = tpl.replace(anchor, '<link rel="stylesheet" href="assets/fonts/fonts.css">\n' + anchor, 1)

# ---------- 5b. Service Worker（音乐/字体只下一次）+ build 版本号 ----------
import time as _time
BUILD_ID = _time.strftime("%Y%m%d%H%M%S", _time.gmtime())
sw_src = SRC / "sw.js"
if sw_src.exists():
    sw_out = ROOT / "sw.js"
    font_files = sorted(p.name for p in (ASSETS / "fonts").glob("*.woff2"))
    sw_js = sw_src.read_text(encoding="utf-8").replace("__BUILD__", BUILD_ID)
    sw_js = sw_js.replace("/*__FONTS__*/ []", json.dumps(["assets/fonts/" + f for f in font_files]))
    assert "__BUILD__" not in sw_js and "__FONTS__" not in sw_js
    sw_out.write_text(sw_js, encoding="utf-8")
    if '<meta name="build"' not in tpl:
        assert '<meta name="theme-color"' in tpl
        tpl = tpl.replace('<meta name="theme-color"', '<meta name="build" content="' + BUILD_ID + '">\n<meta name="theme-color"', 1)

# ---------- 6. 扩展样式 → assets/app.css ----------
(ASSETS / "app.css").write_text("/* ===== 扩展层：信 · 揉碎 · 音乐 ===== */\n" + extra_css, encoding="utf-8")
assert "</style>" in tpl
tpl = tpl.replace("</style>", '</style>\n<link rel="stylesheet" href="assets/app.css">', 1)

# ---------- 7. 固定 UI（音乐钮、侧栏导航） ----------
fixed_ui = '''
  <!-- winter + music controls, mood nav -->
  <button class="snow-pill" id="snowToggle" type="button" aria-label="开启飘雪氛围" aria-pressed="false">
    <span class="snow-glyph" aria-hidden="true">❄</span><span class="snow-label">让雪落一会儿</span>
  </button>
  <button class="music-pill" id="musicPill" type="button" aria-label="音乐《感官过载》开关" aria-pressed="false">
    <span class="mp-bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
    <span class="mp-text">感官过载</span>
    <span class="mp-sep" aria-hidden="true"></span>
    <span class="mp-state" id="mpState">On air</span>
  </button>
  <nav class="moodbar" id="moodbar" aria-label="章节导航"></nav>
'''
assert "</main>" in tpl
tpl = tpl.replace("</main>", fixed_ui + "\n</main>", 1)

# ---------- 8. 音频 + 数据 + 脚本 ----------
audio_src = next((p for p in (SRC / "audio").glob("*.mp3")), None)
assert audio_src, "缺少 src/audio/*.mp3"
shutil.copyfile(audio_src, ASSETS / "audio" / "sense-overload.mp3")
data_tag = ('\n<script type="application/json" id="letterData">'
            + json.dumps(data, ensure_ascii=False)
            + "</script>\n")
inject = (
    data_tag
    + '<audio id="bgm" preload="auto" loop playsinline src="assets/audio/sense-overload.mp3"></audio>\n'
    + '<script src="assets/app.js"></script>\n'
)
assert "</body>" in tpl
tpl = tpl.replace("</body>", inject + "</body>", 1)
(ASSETS / "app.js").write_text(js, encoding="utf-8")

DEFAULT_DAYS = 840   # 静态默认值（2026-12-14 生日当天为第 840 天），运行时由 JS 按访客日期重算
tpl = tpl.replace("@@DS@@", '<span class="dyn-days" data-days>' + str(DEFAULT_DAYS) + "</span>")
tpl = tpl.replace("@@D@@", str(DEFAULT_DAYS))
assert "@@" not in tpl.replace("@@ -", ""), "未解析的占位符"
out = ROOT / "index.html"
out.write_text(tpl, encoding="utf-8")

total = sum(p.stat().st_size for p in ASSETS.rglob("*") if p.is_file()) + out.stat().st_size
print("built", out, f"{out.stat().st_size/1024:.0f} KB (+ assets {sum(p.stat().st_size for p in ASSETS.rglob('*') if p.is_file())/1024/1024:.2f} MB, total {total/1024/1024:.2f} MB)")
