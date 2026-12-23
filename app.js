const $ = (s) => document.querySelector(s),
  M = $("main"),
  D = $("#sheet"),
  Z = $("#zoom");
const esc = (x) =>
    String(x).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";"),
  I = (x) => '<i aria-hidden="true" data-lucide="' + x + '"></i>',
  B = (a, t, c = "", l = "", on) =>
    '<button type="button" data-a="' +
    a +
    '" class="' +
    c +
    '" ' +
    (l ? 'aria-label="' + esc(l) + '"' : "") +
    (on == null ? "" : ' aria-pressed="' + on + '"') +
    ">" +
    t +
    "</button>",
  A = (a, i, l) => B(a, I(i), "round", l),
  H = (t, b = "") => '<div class="head"><h2>' + t + "</h2>" + b + "</div>",
  P = (t) => "<section>" + t + "</section>",
  E = (t) => '<p class="note">' + t + "</p>",
  logo = '<img class="logo" src="logo.svg" alt="">',
  brand = logo + "共达";
const defaults = {
  size: 16,
  dark: 0,
  bold: false,
  contrast: false,
  simple: false,
  still: false,
  large: false,
};
let db = {
    ...defaults,
    wing: [0, 2],
    fav: [],
    past: [],
    recent: [],
    notes: [],
  },
  s = { p: "home" },
  stack = [],
  timer,
  speaking = false,
  paused = false,
  sheetKey = "",
  lastFocus;
try {
  Object.assign(db, JSON.parse(localStorage.gongdaV1 || "{}"));
} catch {}
function notify(t, undo = "") {
  clearTimeout(timer);
  $("#toast").innerHTML = t + (undo ? B(undo, "撤销") : "");
  timer = setTimeout(() => ($("#toast").innerHTML = ""), undo ? 5000 : 3000);
}
function save() {
  try {
    localStorage.gongdaV1 = JSON.stringify(db);
    return true;
  } catch {
    notify("浏览器未允许保存，本次操作仅临时有效");
    return false;
  }
}
function style() {
  let r = document.documentElement;
  r.style.fontSize = Math.max(db.size, db.simple ? 18 : 16) + "px";
  r.className =
    ["large", "bold", "simple", "still", "contrast"]
      .filter((x) => db[x] || (db.simple && ["large", "still"].includes(x)))
      .join(" ") +
    (db.dark === 2 ||
    (!db.dark && matchMedia("(prefers-color-scheme: dark)").matches)
      ? " dark"
      : "");
}
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", style);
function sync(push = false) {
  try {
    history[push ? "pushState" : "replaceState"]({ gd: true, s, stack }, "");
  } catch {}
}
function visit(key) {
  db.past = [
    { key, time: Date.now() },
    ...db.past.filter((x) => x.key !== key),
  ].slice(0, 150);
  save();
}
function go(p, params = {}) {
  if(s.p === "receipt" && p !== "receipt") ccReceipt=null;
  s.y = scrollY;
  sync();
  stack.push({ ...s });
  s = { p, ...params };
  sync(true);
  render();
  scrollTo(0, 0);
  if (p !== "search") M.focus({ preventScroll: true });
}
function back() {
  if(s.p === "receipt") ccReceipt=null;
  if (stack.length && history.state?.gd) return history.back();
  s = stack.pop() || { p: "home" };
  render();
  scrollTo(0, s.y || 0);
}
addEventListener("popstate", (ev) => {
  if (!ev.state?.gd) return;
  Z.close();
  D.close();
  if(s.p==="receipt") ccReceipt=null;
  ({ s, stack } = ev.state);
  render();
  scrollTo(0, s.y || 0);
});
const heading = {
  community: "共建中心",
  contribute: "我要共建",
  receipt: "提交凭证",
  track: "进度查询",
  progress: "提交详情",
  home: "首页",
  site: "建筑详情",
  find: "设施",
  me: "我的",
  fav: "我的收藏",
  past: "浏览历史",
  settings: "无障碍设置",
  font: "字体大小",
  form: "意见反馈",
  notes: "反馈记录",
  data: "本地数据管理",
  privacy: "隐私说明",
  about: "关于共达",
  usage: "通行须知",
  help: "使用帮助",
  search: "搜索",
};
const icons = {
  电梯: "arrow-up-down",
  入口: "door-open",
  坡道: "accessibility",
  卫生间: "person-standing",
  楼层: "layers",
  分栋: "building-2",
};
const row = (a, i, t, d = "") =>
  B(
    a,
    I(i) +
      "<span>" +
      t +
      "</span><small>" +
      d +
      "</small>" +
      I("chevron-right"),
    "row",
  );
const tabs = (els, val, a, c = "tabs") =>
  '<div class="' +
  c +
  '">' +
  els
    .map((t, i) => B(a + ":" + i, t, val === i ? "on" : "", "", val === i))
    .join("") +
  "</div>";
const mark = (key) =>
  B(
    "mark:" + key,
    I("bookmark"),
    db.fav.includes(key) ? "round saved" : "round",
    db.fav.includes(key) ? "取消收藏" : "收藏" + catalog[key].label,
    db.fav.includes(key),
  );
const photo = (src, alt, c = "") =>
  '<img class="' + c + '" src="' + src + '" alt="' + esc(alt) + '">';
const empty = (i, t, a = "to:home", l = "返回首页") =>
  '<div class="empty">' +
  I(i) +
  "<h3>" +
  t +
  "</h3>" +
  B(a, l, "link") +
  "</div>";
const full = (o) =>
  o.type === "分栋" || o.type === "楼层"
    ? o.label
    : names[o.k] + " · " + o.label;
function list(o, mode = "") {
  let t = mode === "door" ? o.label : full(o),
    m = mode === "manage",
    f = mode === "fav";
  return (
    '<div class="line">' +
    B(
      (m ? "pick:" : "open:") + o.key,
      (m ? I(s.sel.includes(o.key) ? "check-circle" : "circle") : "") +
        (o.pic
          ? photo(o.pic, "", "thumb")
          : "<em>" + I(icons[o.type]) + "</em>") +
        "<span><b>" +
        t +
        "</b><small>" +
        o.info +
        (mode === "door" && o.description ? " · " + o.description : "") +
        "</small></span>" +
        (!m && !f ? I("chevron-right") : ""),
      "result",
    ) +
    (f ? mark(o.key) : "") +
    "</div>"
  );
}
function home() {
  return (
    '<div class="bar"><strong>' +
    brand +
    "</strong>" +
    B("to:settings", I("accessibility") + "无障碍", "assist") +
    '</div><div class="hero"><div>' +
    I("map-pin") +
    "重庆师范大学 · 大学城校区</div><h1>今天，<span>想去哪里？</span></h1></div>" +
    B("to:search", I("search") + "搜索楼栋、入口或设施", "search") +
    H("校园建筑", "<small>共 2 处</small>") +
    '<div class="cards">' +
    groups
      .map((g, i) =>
        B(
          "group:" + i,
          photo(outside[i], "") +
            "<span><b>" +
            g +
            "</b><small>" +
            (i ? "1 至 5 栋" : "A 栋、B 栋") +
            "</small></span>" +
            I("chevron-right"),
          "building",
        ),
      )
      .join("") +
    "</div>" + communityEntry()
  );
}
function area(k, f) {
  db.wing[group(k)] = k;
  visit(f ? "f" + k + "-" + f : "b" + k);
  go("site", { k, f: f || 1, tab: f ? 1 : 0 });
}
function site() {
  let { k, f, tab } = s,
    g = group(k),
    doors = all.filter((o) => o.k === k && o.type === "入口"),
    ramps = doors.filter((o) => o.info.includes("坡道")),
    lifts = all.filter((o) => o.k === k && o.type === "电梯");
  let top =
    photo(
      k === 0 || k === 2 ? outside[g] : doors[0].pic,
      names[k] + " 现场实拍",
      "cover",
    ) +
    '<div class="sticky">' +
    tabs(
      g ? [1, 2, 3, 4, 5].map((j) => j + " 栋") : ["A 栋", "B 栋"],
      k - g * 2,
      "wing",
      "seg",
    ) +
    '<div class="stats">' +
    [
      ["入口", doors.length + " 个"],
      ["坡道入口", ramps.length ? ramps.length + " 个" : "待核实"],
      [
        "电梯",
        lifts.length ? lifts.length + " 部" : k === 0 ? "未见" : "本栋无",
      ],
    ]
      .map(([a, b]) => "<div><small>" + a + "</small><b>" + b + "</b></div>")
      .join("") +
    "</div>" +
    tabs(["入口分布", "楼层信息"], tab, "tab", "switch") +
    "</div>";
  if (!tab)
    return (
      top +
      (ramps.length
        ? tabs(
            ["全部入口 " + doors.length, "有坡道 " + ramps.length],
            +!!s.only,
            "only",
          )
        : H("入口记录")) +
      P(
        (s.only && ramps.length ? ramps : doors)
          .map((o) => list(o, "door"))
          .join(""),
      ) +
      E("入口编号沿用勘察表。坡度、门槛与开放情况请现场确认。")
    );
  let block = (i, t, d) =>
    "<article><b>" + I(i) + t + "</b><p>" + d + "</p></article>";
  let add = extra(k, f),
    w = catalog["w" + k],
    conn =
      ([2, 3, 4].includes(k) && f > 5) || ([5, 6].includes(k) && f < 3)
        ? "本层连通情况待核实。"
        : joins[k];
  return (
    top +
    '<div class="floor"><aside>' +
    range(levels[k])
      .reverse()
      .map((i) =>
        B(
          "floor:" + (i + 1),
          i + 1 + "F",
          i + 1 === f ? "on" : "",
          "第" + (i + 1) + "层",
          i + 1 === f,
        ),
      )
      .join("") +
    "</aside>" +
    P(
      H(f + "F · 第" + f + "层", mark("f" + k + "-" + f)) +
        "<p>" +
        use(k, f) +
        "</p>" +
        block(
          "arrow-up-down",
          "电梯",
          lift[k] +
            (lifts.length
              ? lifts.some((o) => o.floor === f)
                ? "本层记录有 " +
                  lifts.find((o) => o.floor === f).label +
                  " 出口。"
                : "本层停靠情况待核实。"
              : ""),
        ) +
        lifts
          .map((o) =>
            B(
              "open:" + o.key,
              (o.pic ? photo(o.pic, "", "mini") : "") +
                o.label +
                I("chevron-right"),
              "link",
            ),
          )
          .join("") +
        block("person-standing", "卫生间", wc[k]) +
        (w
          ? B("open:" + w.key, "查看本栋记录" + I("chevron-right"), "link")
          : "") +
        block("network", "楼栋连通", conn) +
        (add ? "<hr>" + block("info", "其他信息", add) : ""),
    ) +
    "</div>" +
    E("有连接通道不代表全程无台阶。")
  );
}
function facilities() {
  let t = s.filter || 0;
  return (
    tabs(["全部", ...types], t, "filter") +
    groups
      .map((g, i) => {
        let ls = all
          .filter(
            (o) =>
              group(o.k) === i &&
              types.includes(o.type) &&
              (!t || o.type === types[t - 1]),
          )
          .sort(
            (a, b) =>
              a.k - b.k || types.indexOf(a.type) - types.indexOf(b.type),
          );
        return H(g) + P(ls.map((o) => list(o)).join(""));
      })
      .join("") +
    E("仅展示已记录设施。普通卫生间的无障碍配置尚待核实。")
  );
}
function norm(t) {
  return t
    .normalize("NFKC")
    .toUpperCase()
    .replace(/励志/g, "砺志")
    .replace(/厕所|洗手间/g, "卫生间")
    .replace(/[一二三四五]/g, (x) => "一二三四五".indexOf(x) + 1)
    .replace(/[楼栋号座 ·\s]/g, "");
}
function results() {
  let q = (s.q || "").trim(),
    n = norm(q);
  if (!q)
    return (
      (db.recent.length
        ? H("最近搜索", B("clearQ", "清空", "link")) +
          '<div class="tabs">' +
          db.recent.map((x, i) => B("recent:" + i, esc(x))).join("") +
          "</div>"
        : "") +
      H("推荐搜索") +
      P(
        [...groups, ...types]
          .map((x, i) => row("hint:" + i, "search", x))
          .join(""),
      )
    );
  if (!n) return E("请输入建筑名称或设施名称。");
  let html = ["分栋", "入口", "设施"]
    .map((t, i) => {
      let rows = all
        .filter(
          (o) =>
            (t === o.type || (i === 2 && types.includes(o.type))) &&
            [
              full(o),
              groups[group(o.k)] + o.label,
              o.label + names[o.k],
              names[o.k] + o.type,
              o.label,
            ].some((x) => norm(x).includes(n)),
        )
        .map((o) => list(o))
        .join("");
      if (!i)
        rows =
          groups
            .map((x, j) =>
              norm(x).includes(n) ? row("group:" + j, "school", x) : "",
            )
            .join("") + rows;
      return rows ? H(["建筑与分栋", "入口", "设施"][i]) + P(rows) : "";
    })
    .join("");
  return html || empty("search-x", "暂时没有找到相关地点", "again", "重新搜索");
}
function matches() {
  $("#matches").innerHTML = results();
  let q = (s.q || "")
    .trim()
    .replace("励志", "砺志")
    .replace(/厕所|洗手间/, "卫生间");
  if (q)
    document.querySelectorAll("#matches b,#matches .row span").forEach((x) => {
      let t = x.textContent,
        i = t.toUpperCase().indexOf(q.toUpperCase());
      if (i >= 0)
        x.innerHTML =
          esc(t.slice(0, i)) +
          "<mark>" +
          esc(t.slice(i, i + q.length)) +
          "</mark>" +
          esc(t.slice(i + q.length));
    });
  lucide.createIcons();
}
function remember() {
  let q = s.q?.trim();
  if (q) {
    db.recent = [q, ...db.recent.filter((x) => x !== q)].slice(0, 8);
    save();
  }
}
function fav() {
  let set = ["全部", "分栋", "楼层", "入口", "设施"],
    t = s.filter || 0,
    ls = db.fav
      .map((k) => catalog[k])
      .filter(
        (o) =>
          o && (!t || o.type === set[t] || (t === 4 && types.includes(o.type))),
      );
  return (
    tabs(set, t, "filter") +
    (ls.length
      ? P(ls.map((o) => list(o, "fav")).join(""))
      : empty("bookmark", "还没有这类收藏", "to:home", "去看看"))
  );
}
function past() {
  if (!db.past.length) return empty("history", "浏览过的地点会出现在这里");
  let d = new Date();
  d.setHours(0, 0, 0, 0);
  let today = +d;
  d.setDate(d.getDate() - 1);
  return (
    (s.manage
      ? '<div class="bar">' +
        B("delete", "删除所选 (" + s.sel.length + ")", "danger") +
        B("wipe:past", "清空全部", "danger") +
        "</div>"
      : "") +
    ["今天", "昨天", "更早"]
      .map((t, i) => {
        let rows = db.past
          .filter((r) => (r.time >= today ? 0 : r.time >= +d ? 1 : 2) === i)
          .map((r) => list(catalog[r.key], s.manage ? "manage" : ""))
          .join("");
        return rows ? H(t) + P(rows) : "";
      })
      .join("")
  );
}
const toggle = (k, t, i) =>
    B(
      "toggle:" + k,
      I(i) + "<span>" + t + "</span><em></em>",
      "row toggle",
      t,
      db[k],
    ),
  fontRow = () => row("to:font", "type", "字体大小", db.size + " px"),
  simple = () => toggle("simple", "简洁模式", "layout-panel-top"),
  contrast = () => toggle("contrast", "高对比度", "contrast");
function me() {
  return (
    P(
      '<div class="profile">' +
        I("circle-user-round") +
        '<div><h2>校园访客</h2><small>使用记录保存在此设备</small></div></div><div class="pair">' +
        ["fav", "past"]
          .map((p, i) =>
            B(
              "to:" + p,
              I(i ? "history" : "bookmark") +
                heading[p] +
                "<b>" +
                db[p].length +
                "</b>",
            ),
          )
          .join("") +
        "</div>",
    ) +
    H("校园共建") + P(row("to:community","hand-heart","共建中心") + row("to:track","clipboard-list","查询提交进度")) +
    H("显示与辅助") +
    P(
      simple() +
        fontRow() +
        contrast() +
        row("to:settings", "accessibility", "更多无障碍设置"),
    ) +
    H("帮助与反馈") +
    P(
      row("to:form", "message-circle", "意见反馈") +
        row("to:notes", "inbox", "反馈记录") +
        row("to:help", "book-open", "使用帮助"),
    ) +
    H("关于与管理") +
    P(
      row("to:data", "database", "本地数据管理") +
        row("to:privacy", "shield", "隐私说明") +
        row("to:about", "info", "关于共达"),
    ) +
    "<footer>共达 GONGDA · V1.1 体验版</footer>"
  );
}
const topics = [
  "信息错误",
  "设施损坏",
  "新增设施",
  "通行障碍",
  "使用建议",
  "其他问题",
];
function form() {
  return P(
    '<form><label>反馈类型<select id="topic">' +
      topics.map((x) => "<option>" + x + "</option>").join("") +
      '</select></label><label>关联地点<input maxlength="80" id="place" placeholder="建筑、楼层或设施（选填）" value="' +
      esc(s.place || "") +
      '"></label><label>问题描述<textarea id="msg" required maxlength="500" placeholder="描述你发现的问题或建议"></textarea></label><small id="count">0 / 500</small>' +
      E("仅保存至此设备，暂不发送给学校或项目组。请勿填写敏感信息。") +
      '<button class="primary">保存至本机</button></form>',
  );
}
const views = {
  community: communityView,
  contribute: contributionView,
  receipt: receiptView,
  track: trackView,
  progress: progressView,
  home,
  find: facilities,
  site,
  me,
  fav,
  past,
  form,
  search: () =>
    '<div class="bar"><div class="search">' +
    I("search") +
    '<input id="q" aria-label="搜索" type="search" maxlength="40" placeholder="搜索楼栋、入口或设施" value="' +
    esc(s.q || "") +
    '"></div>' +
    B("back", "取消", "link") +
    '</div><div id="matches"></div>',
  settings: () =>
    H("外观") +
    tabs(["跟随系统", "浅色", "深色"], db.dark, "dark", "seg") +
    H("阅读与显示") +
    P(
      simple() +
        fontRow() +
        contrast() +
        toggle("bold", "加粗文字", "bold") +
        toggle("still", "减少动态效果", "sparkles") +
        toggle("large", "扩大点击区域", "pointer"),
    ) +
    E("简洁模式会隐藏装饰插画、减少动态效果并扩大操作区域，正文至少 18 px。") +
    H("语音") +
    P(toggle("voice", "显示朗读按钮", "volume-2")) +
    E("在楼栋、入口和设施详情中朗读。可用性取决于设备的中文语音支持。") +
    B("reset", "恢复默认设置", "link"),
  font: () =>
    tabs(["标准", "较大", "大", "特大"], (db.size - 16) / 2, "size", "seg") +
    P(
      "<article><h2>字号预览</h2><p>弘德楼 1 栋的 E01 入口有坡道。</p></article>",
    ) +
    E(db.simple ? "简洁模式下正文至少 18 px。" : "所选字号会应用到所有页面。"),
  notes: () =>
    db.notes.length
      ? db.notes
          .map((x) =>
            P(
              "<article><b>" +
                esc(x.topic) +
                "</b><p>" +
                esc(x.place) +
                "</p><p>" +
                esc(x.text) +
                "</p><small>" +
                esc(x.date) +
                " · 仅本机</small></article>",
            ),
          )
          .join("")
      : empty("inbox", "还没有反馈记录", "to:form", "填写反馈"),
  data: () =>
    P(
      ["fav", "past", "recent", "notes", "contributions"]
        .map((x, i) =>
          row(
            "wipe:" + x,
            "trash-2",
            "清空" + ["收藏", "浏览历史", "搜索记录", "反馈记录", "共建体验记录"][i],
            (db[x] || []).length + " 条",
          ),
        )
        .join(""),
    ) + B("wipe:all", "清除全部本地数据", "danger"),
  help: () =>
    P(
      [
        "查询建筑|首页选楼后切换分栋，查看入口数量、坡道与电梯。",
        "识别入口|选择“有坡道”，点开实拍图核对周围环境。编号不代表朝向。",
        "查看楼层|在楼层信息中选择左侧楼层。横线下方是本层补充信息。",
        "收藏与查找|点书签保存当前对象，在“我的”中按类型查看。",
        "辅助阅读|首页右上角可以调节字号、开启简洁模式或显示朗读按钮。",
        "共建|在首页或设施详情进入共建，提交后保存编号与查询凭证。本体验版仅在设备内模拟。",
      ]
        .map(
          (t) =>
            "<article><b>" +
            t.split("|")[0] +
            "</b><p>" +
            t.split("|")[1] +
            "</p></article>",
        )
        .join(""),
    ) + row("to:usage", "info", "通行须知"),
  about: () =>
    P(
      "<article><strong>" +
        brand +
        "</strong><p>校园无障碍通行信息服务平台 · V1.1 体验版</p><p>让出发前的每一次查询更容易。现收录重庆师范大学大学城校区 2 处建筑、7 个分栋的现场勘察资料。欢迎图为插画，楼栋及入口图来自项目组实拍。</p></article>" +
        row("to:usage", "info", "通行须知") +
        row("to:privacy", "shield", "隐私说明"),
    ),
  privacy: () =>
    P(
      "<article>共达不申请定位或通讯录权限。收藏、历史、设置及反馈由此浏览器保存，不跨设备同步。普通反馈暂不外发。共建体验记录与照片也仅在当前浏览器保存，请勿提交真实个人信息。语音朗读使用设备提供的语音服务。</article>" +
        row("to:data", "database", "管理本地数据"),
    ),
  usage: () =>
    P(
      "<article>记录来自校园实地调研，不代表实时开放情况。坡道的坡度、宽度和门槛仍需现场核实。请结合个人需求和现场标识判断，遇到困难请联系校方工作人员。</article>",
    ),
};
function speech() {
  return db.voice !== false
    ? B("speak", I("volume-2") + "朗读", "link speak") +
        B("stop", I("square") + "停止", "link stop")
    : "";
}
function render() {
  stop();
  style();
  let p = s.p,
    t = p === "site" ? groups[group(s.k)] : heading[p],
    root = ["home", "find", "me"].includes(p);
  document.title = t + " · 共达";
  let head =
    p === "home" || p === "search"
      ? ""
      : '<div class="bar title">' +
        (!root ? A("back", "chevron-left", "返回") : "") +
        "<h1>" +
        t +
        "</h1>" +
        (p === "site"
          ? speech() + mark("b" + s.k)
          : p === "past" && db.past.length
            ? B("manage", s.manage ? "完成" : "管理", "link")
            : "") +
        "</div>";
  M.innerHTML =
    head +
    views[p]() +
    (p === "site"
      ? B("contributeHere", I("hand-heart") + "补充或纠正本栋信息", "community-secondary") +
        B("to:usage", "查看通行须知", "link foot")
      : "");
  $("nav").hidden = !root;
  $("nav").innerHTML = ["home", "find", "me"]
    .map((x, i) =>
      B(
        "to:" + x,
        I(["house", "layout-grid", "user-round"][i]) + heading[x],
        s.p === x ? "on" : "",
        "",
        s.p === x,
      ),
    )
    .join("");
  if (p === "search") {
    matches();
    $("#q").focus();
    $("#q").setSelectionRange($("#q").value.length, $("#q").value.length);
  }
  lucide.createIcons();
}
function detail(key) {
  stop();
  let o = catalog[key];
  sheetKey = key;
  visit(key);
  let hint =
    { 电梯: "开放状态和完整停靠楼层待核实。", 卫生间: "暂未核实无障碍厕位。" }[
      o.type
    ] || "坡度、门槛高度与连续通行条件待核实。";
  D.innerHTML =
    '<div id="handle"><div class="nub"></div><div class="bar"><h2 id="detail">' +
    o.label +
    "</h2>" +
    mark(key) +
    A("close", "x", "关闭") +
    '</div></div><div class="body"><p>' +
    names[o.k] +
    "</p>" +
    speech() +
    (o.pic
      ? B(
          "zoom",
          photo(o.pic, full(o) + " 实拍") + I("expand"),
          "largepic",
          "放大照片",
        )
      : E("暂无对应实拍照片")) +
    "<article><b>" +
    o.info +
    "</b><p>" +
    o.description +
    "</p></article>" +
    E(hint) +
    (o.floor
      ? B(
          "related",
          "查看 " + o.floor + "F 楼层信息" + I("chevron-right"),
          "link",
        )
      : B("related", "查看本栋信息" + I("chevron-right"), "link")) +
    "<hr>" +
    B("contributeHere", I("hand-heart") + "补充或纠正此设施信息", "community-secondary") +
    B("expand", "展开面板", "link foot") +
    '<div role="status" id="notice"></div></div>';
  D.className = "";
  D.showModal();
  D.scrollTop = 0;
  lucide.createIcons();
}
function stop() {
  if (speaking) window.speechSynthesis?.cancel();
  speaking = paused = false;
  document.body.classList.remove("reading");
  document.querySelectorAll(".speak").forEach((b) => {
    b.innerHTML = I("volume-2") + "朗读";
  });
  lucide.createIcons();
}
function speak(b) {
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance)
    return D.open
      ? ($("#notice").textContent = "当前设备暂不支持朗读")
      : notify("当前设备暂不支持朗读");
  if (speaking) {
    paused = !paused;
    paused ? speechSynthesis.pause() : speechSynthesis.resume();
    b.textContent = paused ? "继续" : "暂停";
    return;
  }
  let u = new SpeechSynthesisUtterance(
    (D.open ? D : M).innerText.replace(/朗读|信息有误？反馈一下/g, ""),
  );
  u.lang = "zh-CN";
  u.onend = stop;
  u.onerror = (e) => {
    stop();
    if (!["canceled", "interrupted"].includes(e.error)) {
      if (D.open) $("#notice").textContent = "设备无法朗读，请检查中文语音设置";
      else notify("设备无法朗读，请检查中文语音设置");
    }
  };
  speaking = true;
  b.textContent = "暂停";
  document.body.classList.add("reading");
  speechSynthesis.speak(u);
}
D.addEventListener("close", () => {
  stop();
  sheetKey = "";
});
let start;
D.addEventListener(
  "touchstart",
  (e) => {
    start = e.target.closest("#handle") ? e.touches[0].clientY : null;
  },
  { passive: true },
);
D.addEventListener("touchend", (e) => {
  if (start == null) return;
  let y = e.changedTouches[0].clientY - start;
  if (y > 65) D.close();
  else if (y < -45 && !D.classList.contains("full"))
    D.querySelector('[data-a="expand"]').click();
});
document.addEventListener("input", (e) => {
  if (e.target.id === "q") {
    s.q = e.target.value;
    matches();
  }
  if (e.target.id === "msg")
    $("#count").textContent = e.target.value.length + " / 500";
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && e.target.id === "q") {
    remember();
    e.target.blur();
  }
  if (e.key === "Escape" && !Z.open && !D.open && stack.length) back();
});
document.addEventListener("submit", (e) => {
  if(e.target.id === "contributionForm" || e.target.id === "trackForm") return;
  e.preventDefault();
  let text = $("#msg").value.trim();
  if (!text) return notify("请填写具体说明");
  db.notes.unshift({
    text,
    place: $("#place").value.trim(),
    topic: $("#topic").value,
    date: new Date().toLocaleString("zh-CN"),
  });
  let saved = save();
  s.p = "notes";
  sync();
  render();
  scrollTo(0, 0);
  notify(saved ? "已保存至本机，未发送" : "未允许本地存储，仅本次打开有效");
});
function bookmark(x, undo) {
  let had = db.fav.includes(x);
  db.fav = had ? db.fav.filter((k) => k !== x) : [x, ...db.fav];
  save();
  if (s.p === "fav") render();
  document
    .querySelectorAll('[data-a="mark:' + x + '"]')
    .forEach((b) => (b.outerHTML = mark(x)));
  lucide.createIcons();
  if (D.open) {
    $("#notice").innerHTML = had
      ? "已取消收藏 " + B("undo:" + x, "撤销", "link")
      : "已收藏";
    D.querySelector('[data-a="mark:' + x + '"]').focus({ preventScroll: true });
  } else
    notify(
      undo ? "已撤销" : had ? "已取消收藏" : "已收藏",
      had ? "undo:" + x : "",
    );
}
document.addEventListener("click", (e) => {
  let b = e.target.closest("button[data-a]");
  if (!b) return;
  let [a, x] = b.dataset.a.split(":"),
    i = +x,
    k = s.k,
    oldY = scrollY;
  if (a.startsWith("cc") || a === "contributeHere") return communityAction(a,x);
  switch (a) {
    case "to":
      if (x === s.p) {
        scrollTo(0, 0);
        return;
      }
      if (["home", "find", "me"].includes(x)) {
        s = { p: x };
        stack = [];
        sync();
        render();
        scrollTo(0, 0);
        return;
      }
      return go(x);
    case "group":
      remember();
      return area(db.wing[i]);
    case "open": {
      remember();
      let o = catalog[x];
      if (["分栋", "楼层"].includes(o.type)) return area(o.k, o.floor);
      return detail(x);
    }
    case "back":
      return back();
    case "wing":
      s.k = group(k) * 2 + i;
      s.f = 1;
      s.only = 0;
      db.wing[group(k)] = s.k;
      visit(s.tab ? "f" + s.k + "-1" : "b" + s.k);
      break;
    case "floor":
      s.f = i;
      visit("f" + k + "-" + i);
      break;
    case "tab":
      s.tab = i;
      visit(i ? "f" + k + "-" + s.f : "b" + k);
      break;
    case "only":
      s.only = i;
      break;
    case "filter":
      s.filter = i;
      break;
    case "mark":
    case "undo":
      return bookmark(x, a === "undo");
    case "expand":
      b.textContent = D.classList.toggle("full") ? "收起面板" : "展开面板";
      return;
    case "close":
      D.close();
      return;
    case "related": {
      let o = catalog[sheetKey];
      D.close();
      return area(o.k, o.floor);
    }
    case "zoom": {
      let o = catalog[sheetKey];
      Z.innerHTML =
        A("hide", "x", "关闭照片") +
        B("scale", photo(o.pic, full(o) + " 实拍"), "", "切换图片缩放");
      Z.className = "";
      Z.showModal();
      lucide.createIcons();
      return;
    }
    case "hide":
      return Z.close();
    case "scale":
      Z.classList.toggle("scale");
      return;
    case "speak":
      return speak(b);
    case "stop":
      return stop();
    case "report": {
      let place = D.open
        ? full(catalog[sheetKey])
        : names[k] + (s.tab ? " · " + s.f + "F" : "");
      D.close();
      return go("form", { place });
    }
    case "hint":
      s.q = [...groups, ...types][i];
      break;
    case "recent":
      s.q = db.recent[i];
      break;
    case "again":
      s.q = "";
      break;
    case "clearQ":
      db.recent = [];
      break;
    case "toggle":
      db[x] = !db[x];
      break;
    case "dark":
      db.dark = i;
      break;
    case "size":
      db.size = 16 + 2 * i;
      break;
    case "reset":
      if (!confirm("恢复默认显示和语音设置？")) return;
      Object.assign(db, defaults, { voice: true });
      break;
    case "manage":
      s.manage = !s.manage;
      s.sel = [];
      break;
    case "pick":
      s.sel = s.sel.includes(x) ? s.sel.filter((j) => j !== x) : [...s.sel, x];
      break;
    case "delete":
      if (!s.sel.length) return notify("请先选择记录");
      if (!confirm("删除选中的浏览记录？")) return;
      db.past = db.past.filter((o) => !s.sel.includes(o.key));
      s.manage = false;
      break;
    case "wipe":
      if (
        !confirm(
          "确认清除" +
            (x === "all" ? "全部本机数据及偏好" : "这些本机记录") +
            "？此操作无法撤销。",
        )
      )
        return;
      if (x === "all") {
        Object.assign(db, defaults, {
          voice: true,
          wing: [0, 2],
          fav: [],
          recent: [],
          past: [],
          notes: [],
          contributions: [],
        });
      } else db[x] = [];
      s.manage = false;
      break;
    case "retry": {
      let im = b.previousElementSibling;
      im.hidden = false;
      im.src = im.src;
      b.remove();
      return;
    }
  }
  save();
  sync();
  render();
  scrollTo(0, oldY);
  let focus = Array.from(M.querySelectorAll("[data-a]")).find(
    (v) => v.dataset.a === b.dataset.a,
  );
  if (focus && s.p !== "search") focus.focus({ preventScroll: true });
});
addEventListener(
  "error",
  (e) => {
    let im = e.target;
    if (im.tagName !== "IMG" || im.hidden) return;
    im.hidden = true;
    let x = document.createElement("span");
    x.textContent = "照片暂不可用";
    if (!im.closest("button")) x.innerHTML = B("retry", "重新加载图片", "link");
    im.after(x);
  },
  true,
);
addEventListener("offline", () => notify("网络已断开，已加载的资料仍可查阅"));
if (history.state?.gd) {
  ({ s, stack } = history.state);
}
if (db.voice === undefined) db.voice = true;
if (!Array.isArray(db.contributions)) db.contributions = [];
const ccTypes = ["新增设施","信息纠错","补充照片"];
const ccIcons = ["plus-circle","file-pen-line","camera"];
let ccDraft = null, ccReceipt = null, ccResult = null, ccPhotos = [];
const ccDemo = {id:"GD-DEMO-01",secret:"GONGDA2026",status:"需补充",type:"信息纠错",place:"砺志楼 B 栋 · E01 入口",description:"入口通行情况需要进一步核实。",date:"示例记录",reason:"请补充入口与周边环境的清晰照片。",photos:[]};
function communityEntry(){
  return '<div class="cc-entry"><div class="cc-entry-icon">'+I("hand-heart")+'</div><div><h2>一起共建无障碍校园</h2><p>发现新设施，补充照片或纠正信息。</p></div>'+B("to:community","进入共建","cc-green")+'</div>';
}
function communityView(){
  return '<div class="cc-banner"><div class="cc-eyebrow">'+I("map-pin")+' 重庆师范大学 · 大学城校区</div><h2>让校园信息<br>由我们一起完善。</h2><p>每一条经过核实的信息，都能帮助下一位出发的人。</p>'+B("ccStart",I("plus")+" 我要共建","cc-white")+'</div>'+
  '<div class="cc-notice">'+I("info")+'<span>交互体验版 · 提交仅保存于当前浏览器，不会发送给审核团队。</span></div>'+
  H("校园共建进展","<small>仅统计已审核记录 · 演示</small>")+
  '<div class="cc-stats"><div><b>0</b><span>已采纳贡献</span></div><div><b>0</b><span>新增设施</span></div><div><b>0</b><span>信息更新</span></div></div>'+
  H("我的共建")+
  P(row("to:track","search","查询提交进度","编号 + 凭证")+row("ccStart","square-pen","匿名提交信息") )+
  (db.contributions.length?H("本机提交记录")+P(db.contributions.map(r=>row("ccLocal:"+r.id,"clipboard-list",esc(r.type)+" · "+esc(r.place),esc(r.status))).join("")):"")+
  H("共建须知")+P('<article><b>无需注册，保护隐私</b><p>请仅提交与校园公共通行有关的信息。正式版将由项目团队审核后更新资料。</p></article><article><b>留好查询凭证</b><p>提交后可凭编号和查询凭证查询进度。请勿公开分享查询凭证。</p></article>');
}
function ccInit(k="",facility="",floor=""){
  ccDraft={type:facility?"信息纠错":"新增设施",k:String(k),facility,floor:String(floor||""),kind:"坡道",location:"",description:"",date:new Date().toISOString().slice(0,10),edit:null};
  ccPhotos=[];
}
function ccOptions(items,selected){return items.map(([v,t])=>'<option value="'+esc(v)+'" '+(String(selected)===String(v)?"selected":"")+'>'+esc(t)+'</option>').join("");}
function ccFields(){
 let d=ccDraft, k=d.k, relevant=d.type!=="新增设施";
 let facs=all.filter(o=>k!==""&&k!=="other"&&o.k===+k&&!["分栋","楼层"].includes(o.type));
 return (relevant?'<label>关联设施<select id="ccFacility">'+ccOptions([["","请选择（或选择未找到）"],...facs.map(o=>[o.key,o.label]),["other","未找到对应设施"]],d.facility)+'</select></label>':'<label>设施类别<select id="ccKind">'+ccOptions(["坡道","电梯","入口","卫生间","通道","其他"].map(t=>[t,t]),d.kind)+'</select></label>')+
 '<label>所在楼层<select id="ccFloor">'+ccOptions([["","暂不确定 / 室外"],...range(k!==""&&k!=="other"?levels[+k]:6).map(n=>[n+1,(n+1)+"F"])],d.floor)+'</select></label>';
}
function contributionView(){
 if(!ccDraft) ccInit(s.k??"",s.facility??"",s.floor??"");
 let d=ccDraft;
 return '<div class="cc-form-shell"><div class="cc-notice">'+I("shield-check")+'<span>匿名提交 · 体验数据仅保存本机</span></div><form id="contributionForm">'+
 H("选择共建类型")+'<div class="cc-types">'+ccTypes.map((t,i)=>'<label class="cc-type"><input type="radio" name="ccType" value="'+t+'" '+(t===d.type?"checked":"")+'><span>'+I(ccIcons[i])+'<b>'+t+'</b></span></label>').join("")+'</div>'+
 P('<div class="cc-form-section">'+H("地点与设施")+'<label>校区<input value="重庆师范大学 · 大学城校区" readonly></label><label>楼栋 <span class="cc-required">*</span><select id="ccBuilding" required>'+ccOptions([["","请选择楼栋"],...names.map((n,i)=>[i,n]),["other","其他校内地点"]],d.k)+'</select></label><div id="ccFields">'+ccFields()+'</div><label>具体位置 <span class="cc-required">*</span><input id="ccLocation" required maxlength="100" value="'+esc(d.location)+'" placeholder="如：一楼东侧入口旁"></label></div>')+
 P('<div class="cc-form-section">'+H("现场信息")+'<label>情况说明 <span class="cc-required">*</span><textarea id="ccDescription" maxlength="500" required placeholder="描述设施情况、需要纠正的内容或照片说明">'+esc(d.description)+'</textarea></label><label>观察日期<input type="date" id="ccDate" required value="'+esc(d.date)+'" max="'+new Date().toISOString().slice(0,10)+'"></label><label>现场照片 '+(d.type==="补充照片"?"（必填）":"（选填）")+'</label><div id="ccPhotos">'+ccPhotoMarkup()+'</div><label class="cc-picker">'+I("camera")+' 添加照片 <small>最多 3 张</small><input id="ccFile" type="file" accept="image/*" multiple></label><p class="note">请避免拍入人脸、学号、车牌及其他个人信息。</p></div>')+
 '<label class="cc-consent"><input id="ccConsent" type="checkbox" required> 我确认信息来自现场观察，照片不含他人隐私，并了解正式版须经团队审核。</label><button class="primary cc-submit" type="submit">'+(d.edit?"重新提交":"提交共建信息")+'</button></form></div>';
}
function ccPhotoMarkup(){return '<div class="cc-photos">'+ccPhotos.map((p,i)=>'<div><img src="'+p+'" alt="现场照片 '+(i+1)+'">'+B("ccRemove:"+i,I("x"),"cc-photo-remove","删除照片 "+(i+1))+'</div>').join("")+'</div>';}
function ccRead(){
 if(!$("#ccBuilding")) return;
 Object.assign(ccDraft,{k:$("#ccBuilding").value,facility:$("#ccFacility")?.value||"",kind:$("#ccKind")?.value||ccDraft.kind,floor:$("#ccFloor").value,location:$("#ccLocation").value,description:$("#ccDescription").value,date:$("#ccDate").value});
}
function ccRandom(n){return Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>x.toString(16).padStart(2,"0")).join("").toUpperCase();}
async function ccHash(x){return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(x))),v=>v.toString(16).padStart(2,"0")).join("");}
function receiptView(){
 let r=ccReceipt;if(!r)return E("该凭证已离开当前会话。请使用之前保存的编号和凭证查询。")+B("to:track","查询提交","primary");
 return '<div class="cc-receipt"><div class="cc-success">'+I("check")+'</div><h2>体验提交成功</h2><p>当前状态：待审核 · 仅为本机模拟</p></div>'+
 P('<div class="cc-form-section"><label>提交编号<input readonly value="'+esc(r.id)+'"></label><label>查询凭证<input readonly value="'+esc(r.secret)+'"></label><p class="note">请复制或截图保存。关闭此页后不会再次显示凭证。</p>'+B("ccCopy",I("copy")+" 复制编号与凭证","primary")+'</div>')+
 B("ccTrackReceipt","查看本次进度","community-secondary")+B("ccHome","返回共建中心","link foot");
}
function trackView(){
 return '<div class="cc-notice">'+I("lock-keyhole")+'<span>凭提交编号与查询凭证查询，无需注册。</span></div>'+P('<form id="trackForm"><label>提交编号<input id="ccQueryID" required placeholder="GD-XXXXXXXX"></label><label>查询凭证<input id="ccQuerySecret" required autocomplete="off" placeholder="提交时获得的凭证"></label><p id="ccTrackError" class="cc-error" role="status"></p><button class="primary">查询进度</button></form>')+H("体验示例")+P('<article><b>需要补充信息的示例记录</b><p>点击下方自动填写测试凭证，体验审核反馈与重新提交。</p>'+B("ccDemoFill","使用示例凭证","link")+'</article>');
}
function progressView(){
 let r=ccResult;if(!r)return E("请先查询提交进度。")+B("to:track","查询进度","primary");
 r=db.contributions.find(x=>x.id===r.id)||r;
 return '<div class="cc-progress"><span class="cc-status">'+I(r.status==="已撤回"?"circle-x":r.status==="需补充"?"alert-circle":"clock")+' '+esc(r.status)+'</span><h2>'+esc(r.type)+'</h2><p>'+esc(r.place)+'</p><small>'+esc(r.id)+' · '+esc(r.date)+'</small></div>'+
 P('<article><b>提交内容</b><p>'+esc(r.description)+'</p>'+(r.photos?.length?'<div class="cc-photos">'+r.photos.map(p=>'<div><img src="'+p+'" alt="提交照片"></div>').join("")+'</div>':"")+'</article>')+
 H("审核进度")+P('<div class="cc-timeline"><div><i></i><b>提交成功</b><small>记录已保存</small></div><div><i></i><b>'+esc(r.status)+'</b><small>'+esc(r.reason|| (r.status==="已撤回"?"该体验记录已撤回。":"体验版尚未接入审核后台。"))+'</small></div></div>')+
 (r.status==="需补充"?B("ccEdit","补充信息并重新提交","primary cc-submit"):"")+
 (["待审核","需补充"].includes(r.status)&&r.id!==ccDemo.id?B("ccWithdraw","撤回提交","community-secondary"):"")+
 B("ccHome","返回共建中心","link foot");
}
async function communityAction(a,x){
 switch(a){
 case "ccStart":ccInit();return go("contribute");
 case "contributeHere":{let o=D.open?catalog[sheetKey]:null;D.close();ccInit(o?.k??s.k??"",o?.key||"",o?.floor|| (s.tab?s.f:""));return go("contribute");}
 case "ccRemove":ccPhotos.splice(+x,1);$("#ccPhotos").innerHTML=ccPhotoMarkup();lucide.createIcons();return;
 case "ccCopy":if(!ccReceipt)return;try{await navigator.clipboard.writeText("提交编号："+ccReceipt.id+"\n查询凭证："+ccReceipt.secret);notify("已复制，请妥善保存");}catch{notify("无法自动复制，请长按凭证手动复制");}return;
 case "ccTrackReceipt":ccResult=db.contributions.find(r=>r.id===ccReceipt?.id);ccReceipt=null;return go("progress");
 case "ccHome":ccReceipt=null;return go("community");
 case "ccDemoFill":$("#ccQueryID").value=ccDemo.id;$("#ccQuerySecret").value=ccDemo.secret;return;
 case "ccLocal":go("track");$("#ccQueryID").value=x;return;
 case "ccWithdraw":if(!confirm("确定撤回这条体验提交？"))return;ccResult.status="已撤回";ccResult.reason="由提交者撤回。";save();render();return;
 case "ccEdit":{let r=ccResult;ccInit(r.k??1,r.facility||"e1-0",r.floor||"");Object.assign(ccDraft,{type:r.type,description:r.description,location:r.location||"E01 入口旁",edit:r.id});ccPhotos=[...(r.photos||[])];return go("contribute");}
 }
}
document.addEventListener("change",async e=>{
 if(!$("#contributionForm"))return;
 if(e.target.name==="ccType"||e.target.id==="ccBuilding"){
  let old=ccDraft.k;ccRead();if(e.target.name==="ccType"){ccDraft.type=e.target.value;ccDraft.facility="";}else if(old!==ccDraft.k){ccDraft.facility="";ccDraft.floor="";}
  let checked=$("#ccConsent").checked;M.innerHTML=M.innerHTML.split('<div class="cc-form-shell">')[0]+contributionView();$("#ccConsent").checked=checked;lucide.createIcons();return;
 }
 if(e.target.id==="ccFile"){
  let files=[...e.target.files];e.target.value="";
  for(let f of files){if(ccPhotos.length>=3)break;if(!f.type.startsWith("image/")||f.size>12*1024*1024){notify("请选择 12 MB 以内的图片");continue;}
  try{let bitmap=await createImageBitmap(f);let c=document.createElement("canvas");let ratio=Math.min(1,900/Math.max(bitmap.width,bitmap.height));c.width=Math.max(1,Math.round(bitmap.width*ratio));c.height=Math.max(1,Math.round(bitmap.height*ratio));c.getContext("2d").drawImage(bitmap,0,0,c.width,c.height);bitmap.close();ccPhotos.push(c.toDataURL("image/jpeg",.72));}catch{notify("图片无法读取，请选择 JPG、PNG 或 WebP");}}
  if($("#ccPhotos")){$("#ccPhotos").innerHTML=ccPhotoMarkup();lucide.createIcons();}
 }
});
document.addEventListener("submit",async e=>{
 if(e.target.id==="contributionForm"){
  e.preventDefault();ccRead();let d=ccDraft;
  if(!d.location.trim()||!d.description.trim())return notify("请填写具体位置与情况说明");
  if(d.type!=="新增设施"&&!d.facility)return notify("请选择关联设施");
  if(d.type==="补充照片"&&!ccPhotos.length)return notify("请先添加现场照片");
  let btn=e.target.querySelector("button[type=submit]");btn.disabled=true;
  try{
   let prior=db.contributions.find(r=>r.id===d.edit);let id=prior?.id||"GD-"+ccRandom(4);let secret=ccRandom(12);
   let r={id,hash:await ccHash(secret),status:"待审核",type:d.type,k:d.k,kind:d.kind,facility:d.facility,floor:d.floor,location:d.location.trim(),place:(names[+d.k]||"其他校内地点")+(d.floor?" · "+d.floor+"F":"")+" · "+(catalog[d.facility]?.label||d.location.trim()),description:d.description.trim(),date:d.date,photos:[...ccPhotos]};
   let old=db.contributions;db.contributions=[r,...old.filter(x=>x.id!==r.id)];if(!save()){db.contributions=old;notify("本机空间不足，请减少照片数量后再试");return;}
   ccReceipt={id,secret};ccDraft=null;ccPhotos=[];go("receipt");
  }catch{notify("提交失败，请重试");}finally{btn.disabled=false;}
 }
 if(e.target.id==="trackForm"){
  e.preventDefault();let id=$("#ccQueryID").value.trim().toUpperCase(),secret=$("#ccQuerySecret").value.trim().toUpperCase();
  let r=id===ccDemo.id&&secret===ccDemo.secret?{...ccDemo}:db.contributions.find(x=>x.id===id);
  if(r&&(id===ccDemo.id?secret===ccDemo.secret:r.hash===await ccHash(secret))){ccResult=r;go("progress");}
  else $("#ccTrackError").textContent="编号或凭证不正确，请核对后重试。体验版仅查询本机记录。";
 }
});

sync();
render();
function pin() {
  let bar = $(".title"),
    sticky = $(".sticky");
  if (bar && sticky) sticky.style.top = bar.offsetHeight + "px";
  document.documentElement.classList.toggle("scrolled", scrollY > 35);
}
addEventListener("scroll", pin, { passive: true });
addEventListener("resize", pin);
new MutationObserver(pin).observe(M, { childList: true });
pin();
function ready() {
  document.querySelector("#splash")?.remove();
}
addEventListener("load", ready);
setTimeout(ready, 1200);
