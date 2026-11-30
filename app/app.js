/* 视觉参考库 · 看板逻辑。数据来自 data.js（build.py 生成），动画来自 vendor/motion-prompt。 */
(function () {
  "use strict";
  var LIB = window.LIB;
  var MP = window.MotionPrompt;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var PUBLIC = LIB.edition === "public";
  var REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // 衔接、检查清单：build.py 没给数据（或公开版里全是只自用）时整栏不显示
  var CARRIES = (LIB.carries || []).filter(function (k) { return k && k.id && !(PUBLIC && k.public === false); });
  var CARRY_NOT = LIB.carryNot || [];
  var RULE_GROUPS = (LIB.rules || []).filter(function (g) { return g && g.rules && g.rules.length && !(PUBLIC && g.public === false); });
  var RULES = [], ruleGroupOf = {};
  RULE_GROUPS.forEach(function (g) { g.rules.forEach(function (r) { ruleGroupOf[r.id] = g; RULES.push(r); }); });

  var ENGINE_FAMILIES = { "开源动画库": 1, "Lemo 66套": 1, "MG 15套": 1 };
  var CHAR_FAMILIES = { "开源素材资产": 1 };
  function isPureStyle(s) { return !ENGINE_FAMILIES[s.family] && !CHAR_FAMILIES[s.family]; }
  function isCharAsset(s) { return !!CHAR_FAMILIES[s.family] || s.id === "S24" || s.id === "S25"; }
  function isOssAnim(s) { return !!ENGINE_FAMILIES[s.family]; }

  var TABS = [
    { id: "风格", kind: "styles", hint: "纯设计风格（<b>24 套</b>）：每张卡是一套风格的<b>设计参数</b>，小样按参数自动画出。点开可复制 AI 提示词或 <b>OpenCreator JSON</b>。" },
    { id: "架构管线", kind: "pipeline", hint: "<b>OpenCreator v2.0 统一架构</b>：四大生产引擎选型、六步交接流程与全链路硬门禁，一键复制启动命令。" },
    { id: "人物与场景", kind: "chars", hint: "<b>开源免费卡通人物、场景、道具与角色 IP 库</b>，带可视化样图，点开直接复用或导出 OpenCreator 配置。" },
    { id: "开源动画库", kind: "oss_anim", hint: "收录 <b>GitHub 开源动画引擎（A01–A20）、Lemo 66套、MG 套系</b>，可按家族筛选并直接喂给 HyperFrames / OpenCreator。" },
    { id: "分布", kind: "map", hint: "风格里<b>哪些重复、哪里空着</b>。按底色、载体、节奏、人物处理四条轴排；点风格编号看详情。" },
    { id: "口播卡片", kind: "cards", hint: "来自自己的成片。先按<b>口播说到什么</b>选卡，再按版式（A 人物全屏 / B 上卡下人 / C 全屏深色 / S 录屏横屏）排。每张卡带画面特点和音效节奏。" },
    { id: "衔接", kind: "carries", hint: "上一段画面怎么<b>长成</b>下一段，而不是被换掉：交界处要有<b>一个东西活下来</b>，并且移动或缩放到下一段里。小样只是示意，点开看做法。" },
    { id: "检查清单", kind: "rules", hint: "做完一条口播或动效，按这里<b>逐条过一遍</b>。勾选只存在这台电脑的浏览器里，换一条片子前点「清空勾选」。" },
    { id: "动作", kind: "motion", hint: "动画实时播放。点「复制」会带上中文名、<b>英文标准名</b>和<b>精确规格</b>，AI 照着就能做。" },
    { id: "镜头", kind: "motion", hint: "运镜、剪辑和转场的标准叫法。人物推镜、跳切、J/L 型剪辑都在这里。" },
    { id: "图解", kind: "motion", hint: "讲道理时用的图：四象限、金字塔、流程、时间轴、漏斗。" },
    { id: "画面质感", kind: "motion", hint: "光影、色调和画风的名字，用来定整片的质感或生成插图。" },
    { id: "音效", kind: "sfx", hint: "按<b>画面动作</b>分类，和 sfx 技能的动作类型一致。点 ▶ 试听；虚线框是还没收录的。" },
    { id: "收藏", kind: "refs", hint: "刷到的好包装。截图<b>只自用</b>，不进公开版。" },
    { id: "资源", kind: "links", hint: "外部资源只放链接和一句话，用之前看清授权。" }
  ].filter(function (t) {
    if (t.kind === "pipeline") return !!(LIB.pipelines && LIB.pipelines.engines && LIB.pipelines.engines.length);
    if (t.kind === "carries") return CARRIES.length > 0;
    if (t.kind === "rules") return RULES.length > 0;
    return !(PUBLIC && (t.kind === "refs" || t.kind === "map"));
  });

  var saved = {};
  try { saved = JSON.parse(localStorage.getItem("vlib-state") || "{}"); } catch (e) { saved = {}; }
  var state = {
    tab: TABS.some(function (t) { return t.id === saved.tab; }) ? saved.tab : "风格",
    q: "",
    filter: "all",
    pick: saved.pick !== false,
    pub: !!saved.pub,
    sfxHave: "all"
  };
  function persist() {
    try { localStorage.setItem("vlib-state", JSON.stringify({ tab: state.tab, pick: state.pick, pub: state.pub })); } catch (e) { /* 无痕模式 */ }
  }

  function catName(m) {
    var p = packById[m.pack];
    var c = p && p.categories.filter(function (x) { return x.slug === m.category; })[0];
    return c ? c.name : "";
  }
  var tabOf = function (id) { return TABS.filter(function (t) { return t.id === id; })[0]; };
  var packById = {};
  LIB.packs.forEach(function (p) { packById[p.id] = p; });
  var motionById = {};
  LIB.motions.forEach(function (m) { motionById[m.id] = m; });
  var styleById = {};
  LIB.styles.forEach(function (s) { styleById[s.id] = s; });
  var sfxById = {};
  LIB.sfx.forEach(function (e) { sfxById[e.id] = e; });
  var cardById = {};
  (LIB.layouts || []).concat(LIB.cards || []).forEach(function (c) { cardById[c.id] = c; });
  var refById = {};
  LIB.refs.forEach(function (r) { refById[r.id] = r; });
  var carryById = {};
  CARRIES.forEach(function (k) { carryById[k.id] = k; });

  // ------------------------------------------------------------ 数据筛选
  function allItems(tab) {
    switch (tab.kind) {
      case "styles": return LIB.styles.filter(isPureStyle);
      case "pipeline": return (LIB.pipelines && LIB.pipelines.engines) || [];
      case "chars": return LIB.styles.filter(isCharAsset);
      case "oss_anim": return LIB.styles.filter(isOssAnim);
      case "cards": return (LIB.layouts || []).concat(LIB.cards || []);
      case "motion": return LIB.motions.filter(function (m) { return m.tab === tab.id; });
      case "sfx": return LIB.sfx;
      case "refs": return LIB.refs;
      case "links": return LIB.links;
      case "carries": return CARRIES;
      case "rules": return RULES;
      case "map": return [];
    }
    return [];
  }
  function hay(it, kind) {
    switch (kind) {
      case "styles":
      case "chars":
      case "oss_anim":
        return [it.id, it.name, it.en, it.family, it.feel, it.prompt, it.fit.join(" "), it.motionNote || ""].join(" ");
      case "cards": return [it.id, it.name, it.en || "", it.scene || "", it.use, it.look, it.cues || "", it.note || "", "版式" + it.layout].join(" ");
      case "motion": return [it.id, it.name, it.en, it.meaning, it.note, it.ask, it.use, it.tags.join(" "), catName(it)].join(" ");
      case "sfx": return [it.id, it.name, it.use, it.suggest || ""].join(" ");
      case "refs": return [it.id, it.title, it.author, it.look, it.learn.join(" ")].join(" ");
      case "links": return [it.name, it.what, it.license].join(" ");
      case "carries": return [it.id, it.name, it.en, it.what, it.use, it.how].join(" ");
      case "pipeline": return [it.id, it.name, it.en, it.status, it.entry, it.stack, (it.fit || []).join(" ")].join(" ");
      case "rules": return [it.id, it.text, it.check, it.why, (ruleGroupOf[it.id] || {}).name].join(" ");
    }
    return "";
  }
  function matches(it, kind, q) {
    if (!q) return true;
    var h = hay(it, kind).toLowerCase();
    return q.toLowerCase().split(/\s+/).filter(Boolean).every(function (w) { return h.indexOf(w) >= 0; });
  }
  function visibleItems(tab, ignoreChips) {
    var list = allItems(tab).filter(function (it) { return matches(it, tab.kind, state.q); });
    if (state.pub) list = list.filter(function (it) { return it.public !== false; });
    if (ignoreChips) return list;
    if ((tab.kind === "styles" || tab.kind === "oss_anim") && state.filter !== "all") list = list.filter(function (s) { return s.family === state.filter; });
    if (tab.kind === "cards" && state.filter !== "all") {
      list = list.filter(function (c) {
        if (state.filter === "type:layout") return !c.scene;
        if (state.filter === "type:card") return !!c.scene;
        return c.layout === state.filter;
      });
    }
    if (tab.kind === "motion") {
      if (state.filter !== "all") list = list.filter(function (m) { return m.pack === state.filter || m.category === state.filter; });
      if (state.pick && !state.q) list = list.filter(function (m) { return m.pick; });
    }
    if (tab.kind === "sfx" && state.sfxHave !== "all") {
      list = list.filter(function (e) { return state.sfxHave === "have" ? e.files.length : !e.files.length; });
    }
    return list;
  }

  // ------------------------------------------------------------ 顶栏
  function renderStats() {
    var pureN = LIB.styles.filter(isPureStyle).length;
    var charsN = LIB.styles.filter(isCharAsset).length;
    var ossN = LIB.styles.filter(isOssAnim).length;
    var parts = [
      "风格 " + pureN,
      "人物与场景 " + charsN,
      "开源动画库 " + ossN,
      "口播卡片 " + (LIB.cards || []).length
    ];
    if (CARRIES.length) parts.push("衔接 " + CARRIES.length);
    if (RULES.length) parts.push("门禁 " + RULES.length);
    parts = parts.concat(["动作/镜头 " + LIB.motions.length, "音效 " + LIB.sfx.length]);
    if (!PUBLIC) parts.push("收藏 " + LIB.refs.length);
    $("#stats").textContent = parts.join(" · ") + " ｜ 点卡片看详情，支持复制提示词或 OpenCreator JSON";
  }
  function renderTabs() {
    var nav = $("#tabs");
    nav.innerHTML = "";
    TABS.forEach(function (t) {
      var b = document.createElement("button");
      b.className = "tab";
      b.type = "button";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", String(t.id === state.tab));
      var total = t.kind === "map" ? LIB.axes.gaps.length : allItems(t).length;
      var label = esc(t.id) + '<span class="n">' + total + "</span>";
      if (t.kind === "map") label = esc(t.id) + '<span class="n">空' + total + "</span>";
      else if (state.q) {
        var hits = visibleItems(t, true).length;
        label = esc(t.id) + (hits ? '<span class="hit">' + hits + "</span>" : '<span class="n">0</span>');
      }
      b.innerHTML = label;
      b.onclick = function () { switchTab(t.id); };
      nav.appendChild(b);
    });
  }
  function chip(label, pressed, onClick, cls) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "chip" + (cls ? " " + cls : "");
    b.setAttribute("aria-pressed", String(!!pressed));
    b.innerHTML = label;
    b.onclick = onClick;
    return b;
  }
  function sep() { var s = document.createElement("span"); s.className = "sep"; return s; }
  function renderFilters() {
    var box = $("#filters");
    box.innerHTML = "";
    var tab = tabOf(state.tab);
    var setF = function (v) { return function () { state.filter = v; render(); }; };
    if (tab.kind === "styles" || tab.kind === "oss_anim") {
      var pool = allItems(tab);
      box.appendChild(chip("全部 " + pool.length, state.filter === "all", setF("all")));
      LIB.families.forEach(function (f) {
        var n = pool.filter(function (s) { return s.family === f; }).length;
        if (n) box.appendChild(chip(esc(f) + " " + n, state.filter === f, setF(f)));
      });
    }
    if (tab.kind === "cards") {
      var its = allItems(tab);
      var nl = its.filter(function (c) { return !c.scene; }).length;
      box.appendChild(chip("全部", state.filter === "all", setF("all")));
      box.appendChild(chip("版式 " + nl, state.filter === "type:layout", setF("type:layout")));
      box.appendChild(chip("卡片 " + (its.length - nl), state.filter === "type:card", setF("type:card")));
      box.appendChild(sep());
      ["A", "B", "C", "S"].forEach(function (L) {
        var n = its.filter(function (c) { return c.scene && c.layout === L; }).length;
        if (n) box.appendChild(chip("版式 " + L + " · " + n, state.filter === L, setF(L)));
      });
    }
    if (tab.kind === "motion") {
      var picks = allItems(tab).filter(function (m) { return m.pick; }).length;
      if (picks) {
        box.appendChild(chip("★ 只看口播精选 " + picks, state.pick, function () { state.pick = !state.pick; persist(); render(); }, "toggle"));
        box.appendChild(sep());
      }
      box.appendChild(chip("全部", state.filter === "all", setF("all")));
      var packs = LIB.packs.filter(function (p) { return p.tab === tab.id; });
      if (packs.length > 1) {
        packs.forEach(function (p) { box.appendChild(chip(esc(p.title), state.filter === p.id, setF(p.id))); });
      } else if (packs.length === 1) {
        packs[0].categories.forEach(function (c) { box.appendChild(chip(esc(c.name), state.filter === c.slug, setF(c.slug))); });
      }
    }
    if (tab.kind === "sfx") {
      var setH = function (v) { return function () { state.sfxHave = v; render(); }; };
      box.appendChild(chip("全部", state.sfxHave === "all", setH("all")));
      box.appendChild(chip("有本地录音", state.sfxHave === "have", setH("have")));
      box.appendChild(chip("待收录", state.sfxHave === "todo", setH("todo")));
    }
    if (!PUBLIC && (tab.kind === "styles" || tab.kind === "refs" || tab.kind === "cards" || tab.kind === "carries")) {
      if (box.children.length) box.appendChild(sep());
      box.appendChild(chip("只看可公开", state.pub, function () { state.pub = !state.pub; persist(); render(); }, "toggle"));
    }
    box.hidden = !box.children.length;
  }

  // ------------------------------------------------------------ 动画引擎（照 motion-prompt 官网的画法）
  var tiles = new Map();
  var detailTile = null;
  var clock = 0, lastNow = 0;
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      var t = tiles.get(en.target);
      if (!t) return;
      t.visible = en.isIntersecting;
      if (t.visible && REDUCED) paintTile(t, t.m.cycle * 0.4);
    });
  }, { rootMargin: "120px" }) : null;

  function packReady(m) { return !!(MP && MP.packs[m.pack]) && !(MP.failed && MP.failed[m.pack]); }
  function paint(ctx, m, u, scale) {
    var reg = MP.packs[m.pack];
    var cell = reg && reg.cells[+m.no - 1];
    if (!cell) return false;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1; ctx.filter = "none"; ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, m.w * scale, m.h * scale);
    ctx.save();
    if (scale !== 1) ctx.scale(scale, scale);
    try { cell(ctx, m.w, m.h, u); } catch (e) { ctx.restore(); return false; }
    ctx.restore();
    return true;
  }
  function paintTile(t, u) {
    if (t.broken || !packReady(t.m)) return;
    if (!paint(t.ctx, t.m, u, t.scale || 1)) { t.broken = true; t.canvas.parentNode.classList.add("broken"); }
  }
  function register(canvas, m) {
    var t = { canvas: canvas, ctx: canvas.getContext("2d"), m: m, offset: (parseInt(m.id, 10) * 0.618) % 1, visible: !io };
    if (!packReady(m)) canvas.parentNode.classList.add("broken");
    tiles.set(canvas, t);
    if (io) io.observe(canvas);
    if (REDUCED || !io) paintTile(t, m.cycle * 0.4);
  }
  function frame(now) {
    requestAnimationFrame(frame);
    var dt = lastNow ? Math.min((now - lastNow) / 1000, 0.1) : 0;
    lastNow = now;
    if (REDUCED) return;
    clock += dt;
    if (detailTile) {
      detailTile.u = (detailTile.u + dt) % detailTile.m.cycle;
      paintTile(detailTile, detailTile.u);
      return;
    }
    tiles.forEach(function (t) {
      if (!t.visible) return;
      var u = (clock + t.offset * t.m.cycle) % t.m.cycle;
      paintTile(t, u);
    });
  }
  // artstyle 包自带图片：加载完重画一遍
  if (MP) Object.keys(MP.packs).forEach(function (id) {
    var reg = MP.packs[id];
    if (reg && reg.ready && reg.ready.then) reg.ready.then(function () {
      tiles.forEach(function (t) { if (t.m.pack === id && REDUCED) paintTile(t, t.m.cycle * 0.4); });
    }, function () { MP.failed[id] = true; });
  });

  // ------------------------------------------------------------ 风格小样（按 tokens 画 9:16）
  var FONT = {
    sans: '"PingFang SC","Hiragino Sans GB","Noto Sans SC","Microsoft YaHei",sans-serif',
    serif: '"Songti SC","Noto Serif SC","STSong","SimSun",serif',
    mono: '"SF Mono","JetBrains Mono",Menlo,Consolas,"PingFang SC",monospace',
    hand: '"LXGW Marker Gothic","Long Cang","HanziPen SC","Wawati SC","Yuanti SC","PingFang SC",cursive',
    round: '"ZCOOL KuaiLe","Yuanti SC","PingFang SC",sans-serif'
  };
  var ITEMS = ["先删重复", "气口要紧", "字幕逐条改", "音效别太吵"];
  function solid(bg) {
    if (/^#/.test(bg)) return bg;
    var m = String(bg).match(/#[0-9a-fA-F]{6}/);
    return m ? m[0] : "#000";
  }
  function texture(t) {
    var a = t.accent, a2 = t.accent2, h = t.highlight;
    switch (t.texture) {
      case "grid": return "linear-gradient(rgba(90,110,140,.14) 1px,transparent 1px) 0 0/5cqw 5cqw,linear-gradient(90deg,rgba(90,110,140,.14) 1px,transparent 1px) 0 0/5cqw 5cqw";
      case "lines": return "linear-gradient(90deg,transparent 9cqw,rgba(226,72,61,.35) 9cqw,rgba(226,72,61,.35) calc(9cqw + 1px),transparent calc(9cqw + 1px)),repeating-linear-gradient(transparent 0 5.6cqw,rgba(80,110,160,.2) 5.6cqw calc(5.6cqw + 1px))";
      case "dots": return "radial-gradient(rgba(70,60,90,.26) .38cqw,transparent .46cqw) 0 0/4.6cqw 4.6cqw";
      case "kraft": return "radial-gradient(rgba(90,60,30,.12) .3cqw,transparent .5cqw) 0 0/2.2cqw 2.6cqw,radial-gradient(rgba(255,240,210,.14) .25cqw,transparent .45cqw) 1cqw 1.3cqw/3.1cqw 2.7cqw";
      case "cork": return "radial-gradient(rgba(70,40,15,.38) .35cqw,transparent .55cqw) 0 0/2.3cqw 2.1cqw,radial-gradient(rgba(240,200,150,.28) .3cqw,transparent .5cqw) 1.1cqw .9cqw/1.9cqw 2.5cqw";
      case "plain": return "radial-gradient(circle at 50% 30%,rgba(255,255,255,.7),transparent 70%)";
      case "noise": return "radial-gradient(rgba(0,0,0,.05) .2cqw,transparent .3cqw) 0 0/1.3cqw 1.5cqw";
      case "halftone": return "radial-gradient(rgba(0,0,0,.075) .45cqw,transparent .52cqw) 0 0/1.8cqw 1.8cqw";
      case "scanlines": return "repeating-linear-gradient(rgba(255,255,255,.035) 0 1px,transparent 1px 3px)";
      case "swiss": return "repeating-linear-gradient(90deg,rgba(0,0,0,.05) 0 1px,transparent 1px 8.33cqw)";
      case "darkgrid": return "linear-gradient(rgba(230,169,59,.06) 1px,transparent 1px) 0 0/6cqw 6cqw,linear-gradient(90deg,rgba(230,169,59,.06) 1px,transparent 1px) 0 0/6cqw 6cqw";
      case "chalk": return "radial-gradient(ellipse at 22% 30%,rgba(255,255,255,.08),transparent 40%),radial-gradient(ellipse at 78% 68%,rgba(255,255,255,.07),transparent 45%),radial-gradient(ellipse at 40% 92%,rgba(255,255,255,.05),transparent 35%)";
      case "glow": return "radial-gradient(circle at 18% 22%," + a + "66,transparent 38%),radial-gradient(circle at 88% 62%," + a2 + "55,transparent 40%),radial-gradient(circle at 40% 96%," + a + "40,transparent 40%)";
      case "confetti":
        var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 160">' +
          '<circle cx="9" cy="16" r="2.6" fill="' + a + '"/><circle cx="80" cy="48" r="3.4" fill="' + a2 + '"/>' +
          '<path d="M70 10 l6 10 h-12z" fill="' + h + '"/><path d="M8 120 l5 9 h-10z" fill="' + a2 + '"/>' +
          '<path d="M60 140 q3 -4 6 0 t6 0 t6 0" stroke="' + a + '" stroke-width="1.6" fill="none"/>' +
          '<path d="M14 64 q3 -4 6 0 t6 0" stroke="' + a2 + '" stroke-width="1.6" fill="none"/>' +
          '<rect x="78" y="100" width="6" height="6" fill="' + h + '" transform="rotate(20 81 103)"/>' +
          '<circle cx="40" cy="152" r="2" fill="' + h + '"/></svg>';
        return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '") center/100% 100% no-repeat';
    }
    return "";
  }
  function mockHTML(s) {
    var t = s.tokens;
    var tilt = t.tilt == null ? 0 : t.tilt;
    var rots = [-2.2, 1.8, 1.2, -1.6].map(function (r) { return (r * tilt).toFixed(2) + "deg"; });
    var notes = t.notes || [t.surface, t.surface, t.surface, t.surface];
    var bg = [texture(t), t.bg].filter(Boolean).join(",");
    var vars = [
      "--m-ink:" + t.ink, "--m-muted:" + t.muted, "--m-accent:" + t.accent, "--m-accent2:" + t.accent2,
      "--m-hl:" + t.highlight, "--m-surface:" + t.surface, "--m-bgsolid:" + solid(t.bg),
      "--m-title:" + FONT[t.titleFont], "--m-body:" + FONT[t.bodyFont], "--m-label:" + FONT.mono,
      "--m-tw:" + (t.titleWeight || 700), "--r:" + (t.radius * 0.25).toFixed(2) + "cqw",
      "background:" + bg
    ];
    if (t.cardInk) vars.push("--m-cardink:" + t.cardInk);
    if (t.texture === "cork") vars.push("box-shadow:inset 0 0 0 2.6cqw #7A4E26");
    var kind = t.card;
    var title = '剪口播的 <span class="hl"><b>4</b> 个习惯</span>';
    var body = "", extra = "", tag = "";
    var grid = function (inner) { return '<div class="m-body m-grid">' + inner + "</div>"; };
    if (kind === "note" || kind === "panel" || kind === "brutal") {
      body = grid(ITEMS.map(function (x, i) {
        var cls = "m-item" + (kind === "note" && i === 2 ? " ring" : "");
        var tick = kind === "note" && i === 0 ? '<span class="tick">✓</span>' : "";
        return '<div class="' + cls + '" style="--c:' + notes[i % notes.length] + ";--rot:" + rots[i] + '">' + x + tick + "</div>";
      }).join(""));
      tag = '<div class="m-tag">亲测</div>';
    } else if (kind === "glass") {
      body = grid(ITEMS.map(function (x, i) { return '<div class="m-item"><span class="num">0' + (i + 1) + "</span>" + x + "</div>"; }).join(""));
    } else if (kind === "window") {
      extra = '<div class="m-kicker">~/koubo · zsh</div>';
      title = '<span style="color:var(--m-accent)">&gt;</span> 剪口播的 <b>4</b> 个习惯';
      body = '<div class="m-body"><div class="win"><div class="win-bar"><i></i><i></i><i></i></div><div class="win-body">' +
        ITEMS.map(function (x, i) { return '<div><span class="p">$</span> ' + x + (i === 1 ? ' <span class="w">!</span>' : "") + "</div>"; }).join("") +
        '<div><span class="p">$</span> <span class="cur"></span></div></div></div></div>';
    } else if (kind === "rule") {
      extra = '<div class="m-kicker">VOL.24 · 剪辑手记</div>';
      title = '剪口播的<br><b>4</b> 个习惯';
      body = '<div class="m-body rule-list">' + ITEMS.map(function (x, i) { return "<div><span>0" + (i + 1) + "</span>" + x + "</div>"; }).join("") + "</div>";
    } else if (kind === "print") {
      extra = '<div class="mast">剪辑日报</div>';
      title = '剪口播的 <b>4</b> 个习惯';
      body = '<div class="m-body cols"><p>先删重复，再紧气口。同一句说了三遍，只留最顺的那遍。</p><p>字幕逐条改，同音字一个不放过；音效别太吵，压在人声下面。</p></div>';
      tag = '<div class="m-tag">号外</div>';
    } else if (kind === "block") {
      title = '剪口播的<br>4 个习惯';
      body = '<div class="m-body"><div class="big-n">4</div><div class="blk-list">' +
        ITEMS.map(function (x, i) { return "<div><span>STEP 0" + (i + 1) + "</span>" + x + "</div>"; }).join("") + "</div></div>";
    } else if (kind === "line") {
      title = '剪口播的四个习惯';
      extra = '<i class="dot-red"></i>';
      body = '<div class="m-body">' + ITEMS.map(function (x, i) { return '<div class="ln"><span>' + "一二三四"[i] + "</span>" + x + "</div>"; }).join("") + "</div>";
    } else if (kind === "hud") {
      extra = '<div class="hud-bar"><i class="on"></i><i class="on"></i><i></i><i></i><i></i></div><div class="hud"><span class="hud-k">HABITS · 习惯</span><span class="hud-no">No.024</span></div>';
      body = '<div class="m-body">' + ITEMS.map(function (x, i) { return '<div class="hrow"><span>0' + (i + 1) + "</span>" + x + "</div>"; }).join("") + "</div>";
    } else if (kind === "screen") {
      title = '<span class="stbar"></span>第 2 步 · 生成脚本';
      body = '<div class="m-body"><div class="scr"><i class="l1"></i><i class="l2"></i><i class="l3"></i><div class="btn">下一步</div><div class="sbox"><span class="slab">② 点这里</span></div><span class="ring"></span></div></div>';
    } else if (kind === "cutout") {
      title = "";
      body = '<div class="co-word">剪口播</div><div class="co-person"><i class="head"></i><i class="torso"></i></div><div class="co-tag">4 个习惯</div>';
    } else if (kind === "variety") {
      title = "";
      body = '<div class="vw-person"><i class="head"></i><i class="torso"></i></div>' +
        '<div class="vw-flower"><span class="vb">太绝了!</span><span class="vf">太绝了!</span></div>' +
        '<i class="vw-star">!</i><i class="vw-burst">叮!</i><i class="vw-heart"></i>';
    } else if (kind === "chalk") {
      title = '剪口播的 <span class="ck-u">4 个习惯</span>';
      body = '<div class="m-body ck-list">' + ITEMS.map(function (x, i) {
        return '<div class="ck-row' + (i === 2 ? " ring" : "") + '"><span class="ck-n">' + (i + 1) + "</span>" + x + (i === 0 ? '<span class="ck-ok">✓</span>' : "") + "</div>";
      }).join("") + '</div><i class="ck-star">✦</i><i class="ck-arrow"></i>';
    } else if (kind === "bigtype") {
      title = '剪口播<br><span class="hl">4 个</span><br>习惯';
      body = '<div class="m-body">' + ITEMS.map(function (x) { return '<span class="pill">' + x + "</span>"; }).join("") + "</div>";
    }
    var frame = '<div class="m-person frame-' + (t.frame || "circle") + '"></div>';
    var cap = kind === "cutout" ? '<div class="m-cap">每条视频都按这四步走</div>' : kind === "variety" ? '<div class="m-cap">先删重复，<b class="vk">再紧气口</b></div>' : kind === "screen" ? '<div class="m-cap">然后点这个<b style="color:var(--m-accent)">小按钮</b></div>' : '<div class="m-cap">每条视频都按这四步走</div>';
    return '<div class="mock kind-' + kind + '" style="' + esc(vars.join(";")) + '" role="img" aria-label="' + esc(s.name) + ' 小样">' +
      extra + '<div class="m-title">' + title + "</div>" + body + tag + cap + frame + "</div>";
  }

  // ------------------------------------------------------------ 卡片
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function swatches(t) {
    var cs = [solid(t.bg), t.surface, t.ink, t.accent, t.accent2, t.highlight].concat(t.notes || []);
    var seen = {};
    return '<div class="swatches">' + cs.filter(function (c) { if (!c || c === "transparent" || seen[c]) return false; seen[c] = 1; return true; })
      .slice(0, 9).map(function (c) { return '<i style="background:' + esc(c) + '" title="' + esc(c) + '"></i>'; }).join("") + "</div>";
  }
  function styleCard(s, list) {
    var c = el("article", "card clickable");
    c.tabIndex = 0;
    var thumb = s.preview ? '<img src="' + esc(s.preview) + '" alt="' + esc(s.name) + ' 样图" loading="lazy">' : mockHTML(s);
    c.innerHTML = '<div class="style-thumb">' + thumb + "</div>" +
      (s.public ? "" : '<span class="badge private">只自用</span>') +
      '<div class="meta"><div class="row"><span class="id">' + s.id + '</span><span class="name">' + esc(s.name) + '</span><span class="en">' + esc(s.en) + "</span></div>" +
      '<div class="desc">' + esc(s.feel) + "</div>" + swatches(s.tokens) +
      '<div class="tags"><span class="tag">' + esc(s.family) + "</span>" + s.fit.map(function (f) { return '<span class="tag">' + esc(f) + "</span>"; }).join("") + "</div></div>" +
      '<button class="copy" type="button">复制提示词</button>';
    c.querySelector(".copy").onclick = function (ev) { ev.stopPropagation(); copy(styleText(s), "已复制「" + s.name + "」的提示词"); };
    bindOpen(c, function () { openStyle(s, list); });
    return c;
  }
  function cardCard(c, list) {
    var isCard = !!c.scene;
    var el0 = el("article", "card clickable");
    el0.tabIndex = 0;
    el0.innerHTML = '<div class="style-thumb"><img src="' + esc(c.image) + '" alt="' + esc(c.name) + ' 画面" loading="lazy"></div>' +
      (c.public === false ? '<span class="badge private">只自用</span>' : (isCard ? "" : '<span class="badge star">版式</span>')) +
      '<div class="meta"><div class="row"><span class="id">' + c.id + '</span><span class="name">' + esc(c.name) + '</span>' + (isCard ? '<span class="en">' + esc(c.en) + "</span>" : "") + "</div>" +
      '<div class="desc">' + esc(c.use) + "</div>" +
      '<div class="tags">' + (isCard ? '<span class="tag">版式 ' + esc(c.layout) + "</span>" : "") + "</div></div>" +
      '<button class="copy" type="button">复制</button>';
    el0.querySelector(".copy").onclick = function (ev) { ev.stopPropagation(); copy(cardText(c), "已复制 " + c.id + " " + c.name); };
    bindOpen(el0, function () { openCard(c, list); });
    return el0;
  }
  function motionCard(m, list) {
    var c = el("article", "card clickable");
    c.tabIndex = 0;
    c.innerHTML = '<div class="stage"><canvas width="' + m.w + '" height="' + m.h + '"></canvas></div>' +
      (m.pick ? '<span class="badge star">精选</span>' : "") +
      '<div class="meta"><div class="row"><span class="id">#' + m.id + '</span><span class="name">' + esc(m.name) + '</span><span class="en">' + esc(m.en) + "</span></div>" +
      '<div class="desc">' + esc(m.meaning) + "</div>" + (m.note ? '<div class="note">' + esc(m.note) + "</div>" : "") + "</div>" +
      '<button class="copy" type="button">复制</button>';
    register(c.querySelector("canvas"), m);
    c.querySelector(".copy").onclick = function (ev) { ev.stopPropagation(); copy(motionText(m), "已复制 #" + m.id + " " + m.name); };
    bindOpen(c, function () { openMotion(m, list); });
    return c;
  }
  var audio = null, audioBtn = null;
  function play(src, btn) {
    if (audio) { audio.pause(); if (audioBtn) audioBtn.classList.remove("on"); }
    audio = new Audio(src);
    audioBtn = btn || null;
    if (btn) btn.classList.add("on");
    audio.onended = function () { if (btn) btn.classList.remove("on"); };
    audio.play().catch(function () { toast("播放失败：" + src); if (btn) btn.classList.remove("on"); });
  }
  function sfxCard(e) {
    var c = el("article", "card sfx");
    var styles = LIB.styles.filter(function (s) { return s.sfx.indexOf(e.id) >= 0 && (!state.pub || s.public); });
    var inner = '<div class="meta"><div class="row"><span class="name">' + esc(e.name) + '</span><span class="id">' + esc(e.id) + "</span></div>" +
      '<div class="desc">' + esc(e.use) + "</div>";
    if (e.files.length) {
      inner += '<div class="plays">' + e.files.map(function (f, i) {
        return '<button class="play" type="button" data-src="' + esc(f.src) + '" title="《' + esc(f.title) + '》' + esc(f.author) + '">' + (i + 1) + "</button>";
      }).join("") + "</div>";
      var authors = {};
      e.files.forEach(function (f) { if (f.author) authors[f.author] = 1; });
      inner += '<div class="credit">' + esc(e.license) + " · " + esc(Object.keys(authors).join("、")) + (e.note ? " · " + esc(e.note) : "") + "</div>";
    } else {
      inner += '<div class="todo">' + esc(e.suggest || "待收录") + "</div>";
    }
    if (styles.length) inner += '<div class="tags">' + styles.map(function (s) { return '<span class="tag">' + s.id + " " + esc(s.name) + "</span>"; }).join("") + "</div>";
    c.innerHTML = inner + "</div>";
    c.querySelectorAll(".play").forEach(function (b) { b.onclick = function () { play(b.dataset.src, b); }; });
    return c;
  }
  function refCard(r, list) {
    var c = el("article", "card clickable");
    c.tabIndex = 0;
    c.innerHTML = '<div class="ref-thumb"><img src="' + esc(r.frames[0].src) + '" alt="" loading="lazy"></div><span class="badge private">只自用</span>' +
      '<div class="meta"><div class="row"><span class="id">' + r.id + '</span><span class="name">' + esc(r.title) + "</span></div>" +
      '<div class="desc">' + esc(r.author) + " · " + esc(r.platform) + " · " + esc(r.date) + " · " + esc(r.duration) + "</div>" +
      '<div class="desc">' + esc(r.look) + "</div></div>";
    bindOpen(c, function () { openRef(r, list); });
    return c;
  }
  function linkCard(k) {
    return el("article", "card link-card", '<div class="meta"><div class="name">' + esc(k.name) + '</div><div class="desc">' + esc(k.what) +
      '</div><div class="lic">' + esc(k.license) + '</div><a class="go" href="' + esc(k.url) + '" target="_blank" rel="noopener">打开 ↗</a></div>');
  }
  // ------------------------------------------------------------ 衔接小样（DOM + CSS 关键帧，样式在 app.css 的「衔接小样」）
  function cvLoop(n, fn) { var s = ""; for (var i = 0; i < n; i++) s += fn(i); return s; }
  function cvChip(v) {
    return '<i class="ch' + (v.a ? " a" : "") + '" style="--x0:' + v.x0 + "cqw;--y0:" + v.y0 + "cqw;--r0:" + v.r0 + "deg;--xm:" + v.xm + "cqw;--ym:" + v.ym + "cqw;--x1:" + v.x1 + "cqw;--y1:" + v.y1 + "cqw;--dl:" + v.dl + 's"></i>';
  }
  var CV = {
    C01: function () { return '<i class="r1"></i><i class="r2"></i><i class="r3"></i><div class="bx"><b></b><i class="l1"></i><i class="l2"></i><i class="l3"></i></div>'; },
    C02: function () { return '<i class="r1"></i><i class="r2"></i><i class="r3"></i><div class="ns"><i class="hd"></i><i class="bd"></i></div><i class="ring"></i>'; },
    C03: function () {
      return '<div class="gd">' + cvLoop(9, function (i) {
        var c = i % 3, r = Math.floor(i / 3), t = c === 2 && r === 1;
        return '<i class="' + (t ? "t" : "") + '" style="left:' + (4 + c * 32) + "cqw;top:" + (4 + r * 32) + 'cqw">' + (t ? "<b></b><u></u><s></s>" : "") + "</i>";
      }) + "</div>";
    },
    C04: function () { return '<i class="ln"></i><i class="k k1"></i><i class="k k2"></i><i class="k k3"></i><i class="n n1"></i><i class="n n2"></i><i class="n n3"></i><div class="hx"><div class="hy"><i class="hs"></i></div></div>'; },
    C05: function () {
      return '<div class="grp">' + [
        { x0: 6, y0: 10, r0: -18, xm: 0, ym: 28, x1: 8, y1: 44, dl: 0, a: 1 },
        { x0: 64, y0: 8, r0: 14, xm: 50, ym: 22, x1: 30, y1: 44, dl: 0.08 },
        { x0: 8, y0: 76, r0: 10, xm: 30, ym: 72, x1: 52, y1: 44, dl: 0.16 },
        { x0: 72, y0: 78, r0: -12, xm: 84, ym: 60, x1: 74, y1: 44, dl: 0.24 }
      ].map(cvChip).join("") + "</div>";
    },
    C06: function () {
      var xs = [20, 88, 156];
      return '<div class="tr">' + xs.map(function (x, i) { return '<i class="cd' + (i === 1 ? " a" : "") + '" style="left:' + x + 'cqw"></i>'; }).join("") + "</div>" +
        '<div class="tx">' + xs.map(function (x) { return '<div class="tg" style="left:' + (x + 7) + 'cqw"><b></b><i></i></div>'; }).join("") + "</div>" +
        '<i class="dt" style="left:42cqw"></i><i class="dt" style="left:49cqw"></i><i class="dt" style="left:56cqw"></i>';
    },
    C07: function () {
      return '<div class="all"><i class="dk"></i>' + [
        { x0: 8, y0: 12, r0: -16, xm: 12, ym: 30, x1: 23, y1: 40, dl: 0 },
        { x0: 70, y0: 14, r0: 12, xm: 56, ym: 26, x1: 42, y1: 40, dl: 0.08, a: 1 },
        { x0: 40, y0: 80, r0: 8, xm: 66, ym: 62, x1: 61, y1: 40, dl: 0.16 }
      ].map(cvChip).join("") + '<div class="nmw"><i class="nm"></i></div></div>';
    },
    C08: function () { return '<div class="qt"><i class="r1"></i><i class="r2"></i><i class="r3"></i></div><b class="w w1">快</b><b class="w w2">准</b><b class="w w3">省</b>'; },
    C09: function () { return '<div class="dk"><i></i><i></i></div><div class="tc"><i></i><i></i></div><div class="pp"><i class="hd"></i><i class="bd"></i></div>'; },
    C10: function () { return '<i class="c1"></i><i class="c3"></i><div class="bk"><i class="l1"></i><i class="l2"></i></div><b class="kw">复盘</b>'; },
    C11: function () {
      var spots = [[50, 50, 1], [160, 70, 0], [90, 170, 0]];
      return '<div class="sk"><div class="cvs">' + spots.map(function (p) {
        return '<i class="sp' + (p[2] ? " a" : "") + '" style="left:' + (p[0] - 28) + "cqw;top:" + (p[1] - 20) + 'cqw"><b></b><u></u><s></s></i>';
      }).join("") + '</div></div><i class="rec"></i>';
    }
  };
  function cvHTML(k) {
    var f = CV[k.id];
    return '<div class="cv cv-' + esc(k.id) + '" role="img" aria-label="' + esc(k.name) + ' 示意动画">' + (f ? f() : '<span class="cv-none">' + esc(k.id) + "</span>") + "</div>";
  }
  // 屏幕外的小样暂停；减少动态效果时由 CSS 停在中间一帧
  var cvIO = "IntersectionObserver" in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { en.target.classList.toggle("run", en.isIntersecting); });
  }, { rootMargin: "80px" }) : null;
  function watchDemo(node) { if (!node) return; if (cvIO) cvIO.observe(node); else node.classList.add("run"); }
  function carryCard(k, list) {
    var c = el("article", "card clickable");
    c.tabIndex = 0;
    c.innerHTML = '<div class="carry-thumb">' + cvHTML(k) + "</div>" +
      (k.public === false ? '<span class="badge private">只自用</span>' : "") +
      '<div class="meta"><div class="row"><span class="id">' + esc(k.id) + '</span><span class="name">' + esc(k.name) + '</span><span class="en">' + esc(k.en) + "</span></div>" +
      '<div class="desc">' + esc(k.use) + "</div></div>" +
      '<button class="copy" type="button">复制</button>';
    c.querySelector(".copy").onclick = function (ev) { ev.stopPropagation(); copy(carryText(k), "已复制 " + k.id + " " + k.name); };
    watchDemo(c.querySelector(".cv"));
    bindOpen(c, function () { openCarry(k, list); });
    return c;
  }
  function notCarryBox() {
    return el("aside", "notcarry", "<h3>这些不算衔接</h3><ul>" + CARRY_NOT.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>");
  }
  function bindOpen(c, fn) {
    c.addEventListener("click", fn);
    c.addEventListener("keydown", function (ev) { if (ev.key === "Enter") fn(); });
  }

  // ------------------------------------------------------------ 复制给 AI 的文字
  function motionText(m) {
    var lines = ["动作：" + m.name + "（" + m.en + "，Motion Prompt #" + m.id + "）— " + m.meaning];
    if (m.note) lines.push("口播用法：" + m.note);
    lines.push("示范：" + m.ask);
    if (m.spec && m.spec.length) {
      lines.push("规格（照着做）：");
      m.spec.forEach(function (s) { lines.push("- " + s); });
    }
    lines.push("参考动画：https://showheyohtaki.github.io/motion-prompt/#" + m.id);
    return lines.join("\n");
  }
  function styleText(s) {
    var mv = s.motion.map(function (id) { var m = motionById[id]; return id + " " + (m ? m.name + "（" + m.en + "）" : ""); });
    var lines = ["风格：" + s.name + "（" + s.en + "，参考库 " + s.id + "）", s.prompt];
    if (s.avoid) lines.push("避免：" + s.avoid);
    lines.push("字体：" + Object.keys(s.fonts).map(function (k) { return k + "=" + s.fonts[k]; }).join("、"));
    lines.push("动作：" + mv.join("、") + (s.motionNote ? "；" + s.motionNote : ""));
    lines.push("音效：" + s.sfx.map(function (id) { return (sfxById[id] || {}).name || id; }).join("、"));
    lines.push("设计参数：" + JSON.stringify(s.tokens));
    return lines.join("\n");
  }
  function cardText(c) {
    var lines = [];
    if (c.scene) {
      lines.push("口播卡片：" + c.name + "（" + c.en + "，参考库 " + c.id + "，版式 " + c.layout + "）");
      lines.push("什么时候用：" + c.use);
    } else {
      lines.push("版式：" + c.name + "（参考库 " + c.id + "）");
      lines.push("适合：" + c.use);
    }
    lines.push("画面：" + c.look);
    lines.push("节奏和音效：" + c.cues);
    if (c.sfx && c.sfx.length) lines.push("音效动作：" + c.sfx.map(function (id) { return (sfxById[id] || {}).name || id; }).join("、"));
    var st = LIB.styles.filter(function (x) { return (x.cards || []).indexOf(c.id) >= 0; })[0];
    if (st) lines.push("配套风格：" + st.id + " " + st.name + " — " + st.prompt);
    if (c.note) lines.push("注意：" + c.note);
    lines.push("参考画面：" + c.image);
    return lines.join("\n");
  }
  function refText(r) {
    return [r.author + "｜" + r.title + "（" + r.platform + " " + r.date + "）" + r.url, "画面：" + r.look, "要点："]
      .concat(r.learn.map(function (x) { return "- " + x; })).join("\n");
  }
  function carryText(k) {
    var lines = ["衔接：" + k.name + "（" + k.en + "，参考库 " + k.id + "）"];
    if (k.what) lines.push("是什么：" + k.what);
    if (k.use) lines.push("什么时候用：" + k.use);
    if (k.how) lines.push("做法：" + k.how);
    if (k.avoid) lines.push("别这样：" + k.avoid);
    var mv = (k.motion || []).map(function (id) { var m = motionById[id]; return "#" + id + (m ? " " + m.name + "（" + m.en + "）" : ""); });
    if (mv.length) lines.push("相关动作（Motion Prompt 编号）：" + mv.join("、"));
    lines.push("要求：段落交界处是同一个元素活下来，移动或缩放到下一段；不要旧画面淡出、新画面淡入。");
    return lines.join("\n");
  }
  function openCreatorJson(it, kind) {
    if (kind === "style") {
      var t = it.tokens || {};
      return JSON.stringify({
        schema: "opencreator.style_preset.v2",
        styleId: it.id, name: it.name, en: it.en, family: it.family,
        palette: { bg: t.bg, surface: t.surface, ink: t.ink, accent: t.accent, accent2: t.accent2, highlight: t.highlight },
        fonts: it.fonts || {}, motionIds: it.motion || [], sfx: it.sfx || [],
        safeZone: { width: 1080, height: 1920, top: 170, bottom: 440, right: 130 },
        audioGate: { targetLufs: -13, maxTruePeak: -1.0, bgmDuckingDb: -14 }
      }, null, 2);
    }
    if (kind === "motion") {
      return JSON.stringify({
        schema: "opencreator.motion_atom.v2",
        motionId: it.id, name: it.name, en: it.en, pack: it.pack, cycleSec: it.cycle,
        spec: it.spec || [], usage: it.note || it.meaning || ""
      }, null, 2);
    }
    if (kind === "card") {
      return JSON.stringify({
        schema: "opencreator.card_block.v2",
        cardId: it.id, name: it.name, en: it.en || "", layout: it.layout, scene: it.scene || "",
        use: it.use, cues: it.cues || "", sfx: it.sfx || []
      }, null, 2);
    }
    if (kind === "carry") {
      return JSON.stringify({
        schema: "opencreator.carry_transition.v2",
        carryId: it.id, name: it.name, en: it.en, how: it.how || "",
        motionIds: it.motion || [], sfx: it.sfx || []
      }, null, 2);
    }
    return JSON.stringify(it, null, 2);
  }
  function copy(text, msg) {
    var done = function () { toast(msg || "已复制"); };
    if (navigator.clipboard && window.isSecureContext !== false) {
      navigator.clipboard.writeText(text).then(done, function () { fallback(); });
    } else fallback();
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); done(); } catch (e) { toast("复制失败，请手动选择文字"); }
      ta.remove();
    }
  }
  var toastTimer = null;
  function toast(msg) {
    var t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 1800);
  }

  // ------------------------------------------------------------ 详情
  var dlg = $("#detail");
  var nav = { list: [], i: 0, open: null };
  function openDialog(html, list, item, opener) {
    nav.list = list || [item];
    nav.i = Math.max(0, nav.list.indexOf(item));
    nav.open = opener;
    detailTile = null;
    $("#d-body").innerHTML = html;
    dlg.querySelector(".d-nav").hidden = nav.list.length < 2;
    if (!dlg.open) dlg.showModal();
    dlg.scrollTop = 0;
    var id = item.id || "";
    if (id && history.replaceState) history.replaceState(null, "", "#" + id);
    dlg.querySelectorAll("[data-jump]").forEach(function (b) { b.onclick = function () { jump(b.dataset.jump); }; });
    dlg.querySelectorAll("[data-play]").forEach(function (b) { b.onclick = function () { var e = sfxById[b.dataset.play]; if (e && e.files.length) play(e.files[0].src); else toast(e ? "「" + e.name + "」还没收录" : "没有这个音效"); }; });
  }
  function step(d) {
    if (nav.list.length < 2 || !nav.open) return;
    nav.i = (nav.i + d + nav.list.length) % nav.list.length;
    nav.open(nav.list[nav.i], nav.list);
  }
  function jump(id, kind) {
    if (kind === "carry" && carryById[id]) return openCarry(carryById[id], [carryById[id]]);
    if (kind === "style" && styleById[id]) return openStyle(styleById[id], [styleById[id]]);
    if (motionById[id]) return openMotion(motionById[id], [motionById[id]]);
    if (styleById[id]) return openStyle(styleById[id], [styleById[id]]);
    if (refById[id]) return openRef(refById[id], [refById[id]]);
    if (cardById[id]) return openCard(cardById[id], [cardById[id]]);
    if (carryById[id]) return openCarry(carryById[id], [carryById[id]]);
  }
  function sec(title, inner) { return '<div class="d-sec"><h3>' + esc(title) + "</h3>" + inner + "</div>"; }
  function jumpBtn(id) {
    var m = motionById[id], s = styleById[id], cd = cardById[id], ca = carryById[id];
    var label = m ? "#" + id + " " + m.name : s ? id + " " + s.name : cd ? id + " " + cd.name : ca ? id + " " + ca.name : id;
    return '<button class="jump" type="button" data-jump="' + esc(id) + '">' + esc(label) + "</button>";
  }
  function openMotion(m, list) {
    var p = packById[m.pack] || { title: "", categories: [] };
    var cat = p.categories.filter(function (c) { return c.slug === m.category; })[0];
    var usedBy = LIB.styles.filter(function (s) { return s.motion.indexOf(m.id) >= 0 && (!PUBLIC || s.public); });
    var html = '<div class="d-head"><span class="id">#' + m.id + "</span><h2>" + esc(m.name) + '</h2><span class="en">' + esc(m.en) + "</span></div>" +
      '<p class="d-sub">' + esc(p.title) + (cat ? " / " + esc(cat.name) : "") + (m.pick ? " · ★ 口播精选" : "") + "</p>" +
      '<div class="d-grid wide-left"><div><div class="d-stage"><canvas id="d-canvas"></canvas></div></div><div>' +
      sec("含义", "<p>" + esc(m.meaning) + "</p>") +
      (m.note ? sec("口播里什么时候用", "<p>" + esc(m.note) + "</p>") : "") +
      sec("示范说法", '<p class="ask">' + esc(m.ask) + "</p>") +
      '<div class="actions"><button class="btn primary" type="button" id="c-all">复制给 AI（含规格）</button><button class="btn" type="button" id="c-oc">复制 OpenCreator JSON</button><button class="btn" type="button" id="c-name">只复制名称</button></div>' +
      (usedBy.length ? sec("用到它的风格", usedBy.map(function (s) { return jumpBtn(s.id); }).join("")) : "") +
      "</div></div>" +
      (m.spec.length ? sec("规格（英文原文，数字取自动画代码）", '<ul class="spec">' + m.spec.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>") : "") +
      (m.use ? sec("When to use", '<p class="spec">' + esc(m.use) + "</p>") : "") +
      sec("标签", '<div class="tags">' + m.tags.map(function (x) { return '<span class="tag">' + esc(x) + "</span>"; }).join("") + "</div>") +
      sec("来源", '<p class="spec">Motion Prompt #' + m.id + "（MIT © 2026 Shohei Ohtaki）· 代码在 <code>vendor/motion-prompt/packs/" + m.pack + "/pack.js</code> 的 <code>@element " + m.no + "</code> · " +
        '<a href="https://showheyohtaki.github.io/motion-prompt/#' + m.id + '" target="_blank" rel="noopener">在线演示 ↗</a></p>');
    openDialog(html, list, m, openMotion);
    $("#c-all").onclick = function () { copy(motionText(m), "已复制 #" + m.id + "（含规格）"); };
    $("#c-name").onclick = function () { copy("#" + m.id + " " + m.name + "（" + m.en + "）", "已复制名称"); };
    $("#c-oc").onclick = function () { copy(openCreatorJson(m, "motion"), "已复制 OpenCreator JSON"); };
    var cv = $("#d-canvas");
    var scale = 1;
    if (p.scalable) {
      var want = Math.ceil((cv.parentNode.clientWidth || m.w) * (window.devicePixelRatio || 1) / m.w);
      scale = Math.max(1, Math.min(3, want));
    }
    cv.width = m.w * scale; cv.height = m.h * scale;
    detailTile = { canvas: cv, ctx: cv.getContext("2d"), m: m, scale: scale, u: 0 };
    if (!packReady(m)) cv.parentNode.classList.add("broken");
    if (REDUCED) paintTile(detailTile, m.cycle * 0.4);
  }
  function cardsOfStyle(s) { return (s.cards || []).filter(function (id) { return cardById[id]; }); }
  function openCard(c, list) {
    var isCard = !!c.scene;
    var related = isCard ? [] : (c.cards || []).filter(function (id) { return cardById[id]; });
    var styles = LIB.styles.filter(function (x) { return (x.cards || []).indexOf(c.id) >= 0; });
    var html = '<div class="d-head"><span class="id">' + c.id + "</span><h2>" + esc(c.name) + "</h2>" + (isCard ? '<span class="en">' + esc(c.en) + "</span>" : "") + "</div>" +
      '<p class="d-sub">' + (isCard ? "口播卡片 · 版式 " + esc(c.layout) + " · 场景名 " + esc(c.scene) : "版式") + (c.public === false ? " · 只自用" : "") + "</p>" +
      (c.public === false && c.note ? '<p class="warn">' + esc(c.note) + "</p>" : "") +
      '<div class="d-grid"><div><div class="mocks card-shot"><figure><img src="' + esc(c.image) + '" alt=""><figcaption>模板截图（只含卡片区）</figcaption></figure></div></div><div>' +
      sec(isCard ? "口播里什么时候用" : "适合", "<p>" + esc(c.use) + "</p>") +
      sec("画面", "<p>" + esc(c.look) + "</p>") +
      sec("节奏和音效", "<p>" + esc(c.cues) + "</p>" + (c.sfx && c.sfx.length ? '<div style="margin-top:6px">' + c.sfx.map(function (id) { var e = sfxById[id]; return '<button class="jump" type="button" data-play="' + esc(id) + '">▶ ' + esc(e ? e.name : id) + "</button>"; }).join("") + "</div>" : "")) +
      '<div class="actions"><button class="btn primary" type="button" id="c-card">复制给 AI</button><button class="btn" type="button" id="c-oc">复制 OpenCreator JSON</button></div>' +
      (!isCard && related.length ? sec("这个版式里的卡片", "<div>" + related.map(jumpBtn).join("") + "</div>") : "") +
      (isCard ? sec("所在版式", "<div>" + (LIB.layouts || []).filter(function (l) { return l.layout === c.layout; }).map(function (l) { return jumpBtn(l.id); }).join("") + "</div>") : "") +
      (styles.length ? sec("配套风格", "<div>" + styles.map(function (x) { return jumpBtn(x.id); }).join("") + "</div>") : "") +
      (c.note && c.public !== false ? sec("备注", '<p class="spec">' + esc(c.note) + "</p>") : "") +
      (c.ref ? sec("场景代码", '<p class="spec">' + esc(c.ref) + "</p>") : "") +
      "</div></div>" +
      sec("来源", '<p class="spec">' + esc((c.source || {}).credit || "") + "</p>");
    openDialog(html, list, c, openCard);
    $("#c-card").onclick = function () { copy(cardText(c), "已复制 " + c.id + " " + c.name); };
    $("#c-oc").onclick = function () { copy(openCreatorJson(c, "card"), "已复制 OpenCreator JSON"); };
  }
  function openStyle(s, list) {
    var t = s.tokens;
    var mocks = s.preview
      ? '<div class="mocks"><figure><img src="' + esc(s.preview) + '" alt=""><figcaption>样图（人像为占位）</figcaption></figure><figure>' + mockHTML(s) + "<figcaption>参数小样</figcaption></figure></div>"
      : '<div class="mocks" style="max-width:300px;margin:0 auto"><figure>' + mockHTML(s) + "<figcaption>参数小样</figcaption></figure></div>";
    var colorKeys = ["bg", "surface", "ink", "muted", "accent", "accent2", "highlight"];
    var tok = '<div class="tok">' + colorKeys.map(function (k) {
      return '<div><i style="background:' + esc(t[k]) + '"></i><span>' + k + "<br><code>" + esc(t[k]) + "</code></span></div>";
    }).join("") + (t.notes ? t.notes.map(function (c, i) { return '<div><i style="background:' + esc(c) + '"></i><span>note' + (i + 1) + "<br><code>" + esc(c) + "</code></span></div>"; }).join("") : "") + "</div>" +
      '<p class="spec" style="margin-top:8px">卡片 ' + esc(t.card) + " · 纹理 " + esc(t.texture) + " · 圆角 " + esc(t.radius) + " · 阴影 " + esc(t.shadow) +
      " · 标题字 " + esc(t.titleFont) + " " + esc(t.titleWeight || "") + " · 正文字 " + esc(t.bodyFont) + " · 人物框 " + esc(t.frame) + " · 歪斜 " + esc(t.tilt == null ? 0 : t.tilt) + "</p>";
    var src = s.source || {};
    var html = '<div class="d-head"><span class="id">' + s.id + "</span><h2>" + esc(s.name) + '</h2><span class="en">' + esc(s.en) + "</span></div>" +
      '<p class="d-sub">' + esc(s.family) + " · " + esc(s.feel) + " · 适合 " + esc(s.fit.join("、")) + (s.public ? "" : " · 只自用") + "</p>" +
      (s.note ? '<p class="warn">' + esc(s.note) + "</p>" : "") +
      '<div class="d-grid"><div>' + mocks + "</div><div>" +
      sec("提示词", "<p>" + esc(s.prompt) + "</p>") +
      '<div class="actions"><button class="btn primary" type="button" id="c-style">复制给 AI（含参数）</button><button class="btn" type="button" id="c-oc">复制 OpenCreator JSON</button><button class="btn" type="button" id="c-tok">只复制设计参数</button></div>' +
      (s.avoid ? sec("避免", "<p>" + esc(s.avoid) + "</p>") : "") +
      (cardsOfStyle(s).length ? sec("配套口播卡片", "<div>" + cardsOfStyle(s).map(jumpBtn).join("") + "</div>") : "") +
      sec("动作性格", "<div>" + s.motion.map(jumpBtn).join("") + "</div>" + (s.motionNote ? '<p class="spec">' + esc(s.motionNote) + "</p>" : "")) +
      sec("音效", "<div>" + s.sfx.map(function (id) { var e = sfxById[id]; return '<button class="jump" type="button" data-play="' + esc(id) + '">▶ ' + esc(e ? e.name : id) + "</button>"; }).join("") + "</div>") +
      sec("成品字体", '<p class="spec">' + Object.keys(s.fonts).map(function (k) { return k + "：" + esc(s.fonts[k]); }).join(" · ") + "</p>") +
      "</div></div>" +
      sec("设计参数", tok) +
      sec("来源", '<p class="spec">' + esc(src.credit || "") + (src.url ? ' · <a href="' + esc(src.url) + '" target="_blank" rel="noopener">原链接 ↗</a>' : "") + "</p>");
    openDialog(html, list, s, openStyle);
    $("#c-style").onclick = function () { copy(styleText(s), "已复制「" + s.name + "」"); };
    $("#c-tok").onclick = function () { copy(JSON.stringify(t, null, 2), "已复制设计参数"); };
    $("#c-oc").onclick = function () { copy(openCreatorJson(s, "style"), "已复制 OpenCreator JSON"); };
  }
  function openRef(r, list) {
    var html = '<div class="d-head"><span class="id">' + r.id + "</span><h2>" + esc(r.title) + "</h2></div>" +
      '<p class="d-sub">' + esc(r.author) + " · " + esc(r.platform) + " · " + esc(r.date) + " · " + esc(r.duration) + " · " + esc(r.stats) + "</p>" +
      '<p class="warn">别人的作品，截图只作个人学习参考，不放进公开版，也不照搬标志性元素。</p>' +
      '<div class="actions"><a class="btn primary" href="' + esc(r.url) + '" target="_blank" rel="noopener" style="text-decoration:none">打开原视频 ↗</a><button class="btn" type="button" id="c-ref">复制要点</button></div>' +
      '<div class="d-grid"><div>' + sec("画面", "<p>" + esc(r.look) + "</p>") + sec("相关", "<div>" + r.tags.map(jumpBtn).join("") + "</div>") + "</div><div>" +
      sec("学到什么", "<ul>" + r.learn.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>") + "</div></div>" +
      (r.rhythm ? sec("节奏实测", rhythmHTML(r.rhythm)) : "") +
      sec("截图", '<div class="frames">' + r.frames.map(function (f) { return '<figure><img src="' + esc(f.src) + '" alt="" loading="lazy"><figcaption>' + esc(f.cap) + "</figcaption></figure>"; }).join("") + "</div>");
    openDialog(html, list, r, openRef);
    $("#c-ref").onclick = function () { copy(refText(r), "已复制要点"); };
  }
  function sfxBtns(ids) {
    return (ids || []).map(function (id) { var e = sfxById[id]; return '<button class="jump" type="button" data-play="' + esc(id) + '">▶ ' + esc(e ? e.name : id) + "</button>"; }).join("");
  }
  function openCarry(k, list) {
    var src = k.source || {};
    var mv = (k.motion || []).filter(function (id) { return motionById[id]; });
    var cds = (k.cards || []).filter(function (id) { return cardById[id]; });
    var html = '<div class="d-head"><span class="id">' + esc(k.id) + "</span><h2>" + esc(k.name) + '</h2><span class="en">' + esc(k.en) + "</span></div>" +
      '<p class="d-sub">衔接 · ' + (src.type === "own" ? "自写" : "借鉴改写") + (k.public === false ? " · 只自用" : "") + "</p>" +
      '<div class="d-grid"><div><div class="carry-big">' + cvHTML(k) + '</div><p class="mnote carry-cap">示意动画：灰色是画面里的东西，橙色是活下来的那一个。</p></div><div>' +
      (k.what ? sec("是什么", "<p>" + esc(k.what) + "</p>") : "") +
      (k.use ? sec("口播里什么时候用", "<p>" + esc(k.use) + "</p>") : "") +
      '<div class="actions"><button class="btn primary" type="button" id="c-carry">复制给 AI</button><button class="btn" type="button" id="c-oc">复制 OpenCreator JSON</button></div>' +
      (k.how ? sec("做法", "<p>" + esc(k.how) + "</p>") : "") +
      (k.avoid ? sec("别这样", '<p class="avoid">' + esc(k.avoid) + "</p>") : "") +
      "</div></div>" +
      (mv.length ? sec("相关动作", "<div>" + mv.map(jumpBtn).join("") + "</div>") : "") +
      ((k.sfx || []).length ? sec("音效", "<div>" + sfxBtns(k.sfx) + "</div>") : "") +
      (cds.length ? sec("口播卡片", "<div>" + cds.map(jumpBtn).join("") + "</div>") : "") +
      (src.credit ? sec("来源", '<p class="spec">' + esc(src.credit) + "</p>") : "");
    openDialog(html, list, k, openCarry);
    document.body.classList.add("cv-detail");
    var big = dlg.querySelector(".carry-big .cv");
    if (big) big.classList.add("run");
    $("#c-carry").onclick = function () { copy(carryText(k), "已复制 " + k.id + " " + k.name); };
    $("#c-oc").onclick = function () { copy(openCreatorJson(k, "carry"), "已复制 OpenCreator JSON"); };
  }
  // ------------------------------------------------------------ 收藏 · 节奏实测
  function rhythmHTML(rh) {
    var n1 = function (x) { return (+x).toFixed(1); };
    var pct = function (x) { return Math.round(+x * 100) + "%"; };
    var span = function (p) { return p && p.length > 1 ? n1(p[0]) + "–" + n1(p[1]) + " 秒" : ""; };
    var rows = [];
    if (rh.still != null) rows.push(["静止", pct(rh.still), "画面几乎没有变化的时间（人也算在内）"]);
    if (rh.low != null) rows.push(["低动", pct(rh.low), "画面只有很小变化的时间"]);
    if (rh.cuts) rows.push(["切点", rh.cuts.length + " 个", rh.cuts.length ? rh.cuts.map(n1).join("、") + " 秒" : ""]);
    if (rh.bursts) rows.push(["连击", rh.bursts.length + " 处", rh.bursts.map(span).join("、")]);
    if (rh.longestStill && rh.longestStill.length > 1) rows.push(["最长静止", n1(rh.longestStill[1] - rh.longestStill[0]) + " 秒", span(rh.longestStill)]);
    if (rh.shots) rows.push(["镜头", (rh.shots.n != null ? rh.shots.n + " 个" : ""), rh.shots.cv != null ? "时长变异系数 " + (+rh.shots.cv).toFixed(2) + "（低于 0.25 像节拍器）" : ""]);
    var h = '<div class="rhy">' + rows.map(function (r) {
      return '<div><span class="rk">' + esc(r[0]) + '</span><b>' + esc(r[1]) + "</b>" + (r[2] ? '<span class="rv">' + esc(r[2]) + "</span>" : "") + "</div>";
    }).join("") + "</div>";
    if (rh.map) h += '<pre class="rhy-map">' + esc(rh.map) + "</pre>";
    var foot = [];
    if (rh.measured) foot.push("实测于 " + esc(rh.measured));
    if (rh.note) foot.push(esc(rh.note));
    if (foot.length) h += '<p class="mnote">' + foot.join(" · ") + "</p>";
    return h;
  }
  dlg.addEventListener("close", function () {
    detailTile = null;
    document.body.classList.remove("cv-detail");
    if (history.replaceState) history.replaceState(null, "", location.pathname + location.search);
  });
  dlg.addEventListener("click", function (ev) {
    if (ev.target === dlg || ev.target.hasAttribute("data-close")) dlg.close();
    var st = ev.target.getAttribute && ev.target.getAttribute("data-step");
    if (st) step(+st);
  });
  document.addEventListener("keydown", function (ev) {
    if (!dlg.open) {
      if (ev.key === "/" && document.activeElement !== $("#q")) { ev.preventDefault(); $("#q").focus(); }
      return;
    }
    if (ev.key === "ArrowLeft") step(-1);
    if (ev.key === "ArrowRight") step(1);
  });

  // ------------------------------------------------------------ 主渲染
  function switchTab(id) {
    state.tab = id;
    state.filter = "all";
    persist();
    render();
    window.scrollTo({ top: 0 });
  }
  function render() {
    renderTabs();
    renderFilters();
    var tab = tabOf(state.tab);
    if (tab.kind === "map") { renderMap(); return; }
    if (tab.kind === "rules") { renderRules(); return; }
    if (tab.kind === "pipeline") { renderPipeline(); return; }
    $("#map").hidden = true; $("#grid").hidden = false;
    var list = visibleItems(tab);
    var grid = $("#grid");
    if (io) io.disconnect();
    if (cvIO) cvIO.disconnect();
    tiles.clear();
    grid.innerHTML = "";
    grid.className = "grid " + tab.kind;
    var frag = document.createDocumentFragment();
    if (tab.kind === "carries" && !state.q && CARRY_NOT.length) frag.appendChild(notCarryBox());
    list.forEach(function (it) {
      if (tab.kind === "styles" || tab.kind === "chars" || tab.kind === "oss_anim") frag.appendChild(styleCard(it, list));
      else if (tab.kind === "cards") frag.appendChild(cardCard(it, list));
      else if (tab.kind === "motion") frag.appendChild(motionCard(it, list));
      else if (tab.kind === "sfx") frag.appendChild(sfxCard(it));
      else if (tab.kind === "refs") frag.appendChild(refCard(it, list));
      else if (tab.kind === "carries") frag.appendChild(carryCard(it, list));
      else frag.appendChild(linkCard(it));
    });
    grid.appendChild(frag);
    var hint = tab.hint;
    if (tab.kind === "motion" && state.pick && !state.q) hint += " 现在只显示口播精选，关掉上面的「只看口播精选」能看全部。";
    if (state.q) hint = "搜索「<b>" + esc(state.q) + "</b>」：本栏 " + list.length + " 条" + (tab.kind === "motion" ? "（搜索时显示全部，不限精选）" : "") + "。";
    $("#hint").innerHTML = hint;
    var empty = $("#empty");
    empty.hidden = list.length > 0;
    if (!list.length) {
      var others = TABS.filter(function (t) { return t.id !== tab.id && visibleItems(t, true).length; });
      empty.innerHTML = "这里没有符合的卡片。" + (others.length ? "<br>在其他栏里有：" + others.map(function (t) {
        return '<button class="chip" type="button" data-tab="' + esc(t.id) + '">' + esc(t.id) + " " + visibleItems(t, true).length + "</button>";
      }).join("") : "");
      empty.querySelectorAll("[data-tab]").forEach(function (b) { b.onclick = function () { switchTab(b.dataset.tab); }; });
    }
  }
  function renderMap() {
    var AX = LIB.axes;
    var box = $("#map");
    $("#grid").hidden = true; $("#empty").hidden = true; box.hidden = false;
    $("#hint").innerHTML = tabOf("分布").hint;
    var byId = styleById;
    var varOf = {};
    AX.groups.forEach(function (g) { g.variants.forEach(function (v) { varOf[v] = g.main; }); });
    var axv = function (k) { return AX.axes.filter(function (a) { return a.key === k; })[0]; };
    var chipS = function (id) {
      var s = byId[id];
      return '<button type="button" class="mchip' + (varOf[id] ? " variant" : "") + '" data-open="' + id + '" title="' + esc(s.name + (varOf[id] ? "（" + varOf[id] + " 的变种）" : "")) + '">' + id + " " + esc(s.name) + "</button>";
    };
    var h = "";
    // 结论
    var variants = Object.keys(varOf).length;
    h += '<section class="msec"><h3>结论</h3><p>' + LIB.styles.length + " 张风格里，<b>" + variants + " 张是白板便签的变种</b>（只换纸和配色），另有 " + AX.similar.length + " 对接近。真正不同的方向约 <b>" + AX.distinct + " 个</b>。下面几处是空的。</p></section>";
    // 矩阵：载体 × 底色
    var car = axv("carrier").values, tone = axv("tone").values;
    h += '<section class="msec"><h3>载体 × 底色</h3><div class="mtable-wrap"><table class="mtable"><thead><tr><th></th>' + tone.map(function (t) { return "<th>" + esc(t) + "</th>"; }).join("") + "</tr></thead><tbody>";
    car.forEach(function (c) {
      h += "<tr><th>" + esc(c) + "</th>";
      tone.forEach(function (t) {
        var ids = LIB.styles.filter(function (s) { return s.axes.carrier === c && s.axes.tone === t; }).map(function (s) { return s.id; });
        h += '<td class="' + (ids.length ? "" : "mempty") + '">' + (ids.length ? ids.map(chipS).join("") : "空") + "</td>";
      });
      h += "</tr>";
    });
    h += "</tbody></table></div><p class=\"mnote\">虚线框 = 没有风格。淡色的编号是变种，不算新方向。</p></section>";
    // 节奏、人物
    function bars(key) {
      var a = axv(key);
      var rows = a.values.map(function (v) {
        var ids = LIB.styles.filter(function (s) { return s.axes[key] === v; }).map(function (s) { return s.id; });
        return { v: v, ids: ids };
      });
      var mx = Math.max.apply(null, rows.map(function (r) { return r.ids.length; })) || 1;
      return '<div class="mbars"><h4>' + esc(a.name) + "</h4>" + rows.map(function (r) {
        return '<div class="mrow' + (r.ids.length ? "" : " zero") + '"><span class="mlab">' + esc(r.v) + '</span><span class="mbar"><i style="width:' + Math.round(r.ids.length / mx * 100) + '%"></i></span><span class="mnum">' + r.ids.length + "</span></div>";
      }).join("") + "</div>";
    }
    h += '<section class="msec"><h3>节奏和人物处理</h3><div class="mtwo">' + bars("pace") + bars("person") + "</div><p class=\"mnote\">数字是风格数量，0 的行是空白。</p></section>";
    // 变种和接近
    h += '<section class="msec"><h3>重复的</h3><ul class="mlist">';
    AX.groups.forEach(function (g) {
      h += "<li><b>" + esc(g.name) + "</b>：主 " + chipS(g.main) + " 变种 " + g.variants.map(chipS).join("") + "<br><span class=\"mnote\">" + esc(g.note) + "</span></li>";
    });
    AX.similar.forEach(function (p) {
      h += "<li><b>接近</b> " + p.pair.map(chipS).join(" ~ ") + '<br><span class="mnote">相同：' + esc(p.same) + "；区别：" + esc(p.diff) + "</span></li>";
    });
    h += "</ul></section>";
    // 空白
    h += '<section class="msec"><h3>空白（候选类型，还没收录）</h3><div class="mgaps">' + AX.gaps.map(function (g) {
      return '<article class="mgap p-' + (g.priority === "高" ? "hi" : "mid") + '"><div class="mg-head"><span class="id">' + esc(g.id) + '</span><b>' + esc(g.name) + '</b><span class="mg-pri">' + esc(g.priority) + "</span></div>" +
        '<p class="mg-axes">' + esc(g.axes) + "</p><p>" + esc(g.what) + '</p><p class="mnote">为什么：' + esc(g.why) + '</p><p class="mnote">找参考时看：' + esc(g.find) + "</p></article>";
    }).join("") + '</div><p class="mnote">优先级是我按「普通口播用户用得上」排的，不是客观结论。</p></section>';
    box.innerHTML = h;
    box.querySelectorAll("[data-open]").forEach(function (b) { b.onclick = function () { jump(b.dataset.open); }; });
  }
  // ------------------------------------------------------------ 检查清单（勾选存在 localStorage，一条规则一个键）
  var RULE_KEY = "vlib-rule-";
  function ruleDone(id) { try { return localStorage.getItem(RULE_KEY + id) === "1"; } catch (e) { return false; } }
  function setRuleDone(id, on) { try { if (on) localStorage.setItem(RULE_KEY + id, "1"); else localStorage.removeItem(RULE_KEY + id); } catch (e) { /* 无痕模式 */ } }
  function renderRules() {
    var box = $("#map");
    var tab = tabOf(state.tab);
    $("#grid").hidden = true; $("#empty").hidden = true; box.hidden = false;
    var shown = {}, n = 0;
    visibleItems(tab).forEach(function (r) { shown[r.id] = 1; n++; });
    $("#hint").innerHTML = state.q ? "搜索「<b>" + esc(state.q) + "</b>」：本栏 " + n + " 条。" : tab.hint;
    var countText = function () { return "已勾 " + RULES.filter(function (r) { return ruleDone(r.id); }).length + " / " + RULES.length; };
    var h = '<div class="rbar"><span class="mnote" id="r-count">' + countText() + '</span><button class="btn" type="button" id="r-clear">清空勾选</button></div>';
    RULE_GROUPS.forEach(function (g) {
      var rs = g.rules.filter(function (r) { return shown[r.id]; });
      if (!rs.length) return;
      h += '<section class="msec rgroup"><h3>' + esc(g.name) + ' <span class="rn">' + rs.length + " 条</span></h3><ul class=\"rlist\">" + rs.map(function (r) {
        var on = ruleDone(r.id);
        return '<li class="rrow' + (on ? " done" : "") + '"><label><input type="checkbox" data-rule="' + esc(r.id) + '"' + (on ? " checked" : "") + '><span class="rid">' + esc(r.id) + '</span><span class="rbody"><span class="rtext">' + esc(r.text) + "</span>" +
          (r.check ? '<span class="rmeta">怎么查：' + esc(r.check) + "</span>" : "") + (r.why ? '<span class="rmeta">为什么：' + esc(r.why) + "</span>" : "") + "</span></label></li>";
      }).join("") + "</ul></section>";
    });
    if (!n) h += '<p class="empty">没有符合的规则。</p>';
    box.innerHTML = h;
    box.querySelectorAll("[data-rule]").forEach(function (cb) {
      cb.onchange = function () {
        setRuleDone(cb.dataset.rule, cb.checked);
        cb.closest(".rrow").classList.toggle("done", cb.checked);
        $("#r-count").textContent = countText();
      };
    });
    $("#r-clear").onclick = function () { RULES.forEach(function (r) { setRuleDone(r.id, false); }); renderRules(); toast("已清空勾选"); };
  }
  function renderPipeline() {
    var P = LIB.pipelines;
    var box = $("#map");
    $("#grid").hidden = true; $("#empty").hidden = true; box.hidden = false;
    var engines = visibleItems(tabOf("架构管线"));
    $("#hint").innerHTML = state.q ? "搜索「<b>" + esc(state.q) + "</b>」：匹配 " + engines.length + " 条引擎线。" : tabOf("架构管线").hint;
    var h = '<div class="pipe-wrap">';
    h += '<section class="pipe-lead"><h3>OpenCreator 视频与动画统一架构（' + esc(P.version) + ' · ' + esc(P.updatedAt) + '）</h3><p>' + esc(P.summary) + '</p></section>';
    h += '<section class="pipe-metrics">' + (P.metrics || []).map(function (m) {
      return '<div class="pipe-metric"><span class="pk">' + esc(m.k) + '</span><span class="pv">' + esc(m.v) + '</span><span class="pn">' + esc(m.note) + '</span></div>';
    }).join("") + '</section>';
    h += '<section class="msec"><h3>四大生产引擎路由（按视频形态选型）</h3><div class="pipe-engines">' + engines.map(function (e) {
      return '<article class="pipe-eng">' +
        '<div class="pipe-eng-head"><span class="pipe-eng-id">' + esc(e.id) + '</span><h4>' + esc(e.name) + '</h4><span class="pipe-eng-st">' + esc(e.status) + '</span></div>' +
        '<div class="pe-en">' + esc(e.en) + '</div>' +
        '<div class="tags">' + (e.fit || []).map(function (f) { return '<span class="tag">' + esc(f) + '</span>'; }).join("") + '</div>' +
        '<p class="pe-stack">' + esc(e.stack) + '</p>' +
        '<div class="pe-entry">入口：' + esc(e.entry) + '</div>' +
        '<div class="pe-foot"><button class="btn primary" type="button" data-copy-cmd="' + esc(e.id) + '">复制启动命令</button><button class="btn" type="button" data-jump-tab-inline="检查清单">对照 18 条门禁</button></div>' +
        '</article>';
    }).join("") + '</div></section>';
    h += '<section class="msec"><h3>六步交接与防漂移交付链（SHA-256 绑定验收）</h3><div class="pipe-steps">' + (P.handoffSteps || []).map(function (st) {
      return '<div class="pipe-step"><b><i>' + esc(st.no) + '</i>' + esc(st.name) + '</b><span>' + esc(st.detail) + '</span></div>';
    }).join("") + '</div></section>';
    h += '</div>';
    box.innerHTML = h;
    box.querySelectorAll("[data-copy-cmd]").forEach(function (b) {
      b.onclick = function () {
        var eng = (P.engines || []).filter(function (x) { return x.id === b.dataset.copyCmd; })[0];
        if (eng) copy(eng.cmd, "已复制 " + eng.id + " 启动命令");
      };
    });
    box.querySelectorAll("[data-jump-tab-inline]").forEach(function (b) {
      b.onclick = function () { switchTab(b.dataset.jumpTabInline); };
    });
  }
  function renderFoot() {
    $("#foot").innerHTML =
      "<p>动作、镜头、图解、画面质感四栏的动画和文字来自 <a href=\"https://github.com/showheyohtaki/motion-prompt\" target=\"_blank\" rel=\"noopener\">Motion Prompt</a>（MIT © 2026 Shohei Ohtaki），本库只加了中文口播用法。</p>" +
      "<p>纸笔类音效来自 Freesound，均为 CC0；白板系列风格来自 koubo-edit 风格包；口播卡片和 S17 来自自己的成片；其余风格参数为自写。" + (PUBLIC ? "" : "收藏里的截图只作个人学习参考。") + "</p>" +
      (CARRIES.length || RULES.length ? "<p>衔接和检查清单的思路借鉴 <a href=\"https://github.com/feitangyuan/onetake\" target=\"_blank\" rel=\"noopener\">onetake</a>（PolyForm 非商用授权），文字按口播场景自己改写，没有搬代码和图。</p>" : "") +
      "<p>构建于 " + esc(LIB.built) + (PUBLIC ? " · 公开版" : " · 完整版（含只自用内容）") + " · 快捷键：/ 搜索，← → 翻卡片，Esc 关闭</p>";
  }

  var qTimer = null;
  $("#q").addEventListener("input", function (ev) {
    clearTimeout(qTimer);
    qTimer = setTimeout(function () { state.q = ev.target.value.trim(); render(); }, 120);
  });
  document.querySelectorAll("[data-jump-tab]").forEach(function (b) {
    b.addEventListener("click", function () { switchTab(b.dataset.jumpTab); });
  });

  renderStats();
  renderFoot();
  render();
  requestAnimationFrame(frame);
  var hash = decodeURIComponent(location.hash.slice(1));
  if (hash) {
    var target = motionById[hash] || styleById[hash] || refById[hash] || cardById[hash] || carryById[hash];
    if (target) {
      var tabId = motionById[hash] ? target.tab : styleById[hash] ? "风格" : cardById[hash] ? "口播卡片" : carryById[hash] ? "衔接" : "收藏";
      if (tabOf(tabId)) { state.tab = tabId; render(); }
      jump(hash);
    }
  }
})();
