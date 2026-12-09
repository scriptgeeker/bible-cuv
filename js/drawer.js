"use strict";
/* ================= 抽屉：目录 / 搜索 / 书签 / 进度 / 设置 ================= */
document.querySelectorAll("[data-tab]").forEach(btn => btn.onclick = () => { setTab(btn.dataset.tab); });
function setTab(tab) {
  S.tab = tab;
  document.querySelectorAll(".tab").forEach(t => t.setAttribute("aria-selected", String(t.dataset.tab === tab)));
  setDrawer(true);
  renderDrawer();
  if (tab === "search") setTimeout(() => { const el = $("q"); if (el) el.focus(); }, 40);
}
$("drawerBtn").onclick = () => setDrawer(!drawerOpen);
$("scrim").onclick = () => setDrawer(false);
$("drawerClose").onclick = () => setDrawer(false);
let tocFocus = false;
$("curBtn").onclick = () => { S.tocBook = null; tocFocus = true; setTab("toc"); };
$("tocJump").onclick = () => { S.tocBook = S.code; setTab("toc"); };

const TABS = { toc: renderToc, search: renderSearch, marks: renderMarks, progress: renderProgress, settings: renderSettings };
function renderDrawer() { (TABS[S.tab] || renderToc)(); }

function renderToc() {
  const box = $("tbody");
  if (!S.tocBook) {
    let html = '<div class="sec">旧约 · 39</div><div class="grid">';
    BOOKS.forEach((b) => { if (b.testament === "OT") html += bookBtn(b); });
    html += '</div><div class="sec">新约 · 27</div><div class="grid">';
    BOOKS.forEach((b) => { if (b.testament === "NT") html += bookBtn(b); });
    box.innerHTML = html + "</div>";
    if (tocFocus) {
      tocFocus = false;
      const el = box.querySelector(".bk.on");
      if (el) requestAnimationFrame(() => el.scrollIntoView({ block: "center" }));
    }
  } else {
    const b = BOOKS[BY[S.tocBook]];
    let html = '<div class="back"><button id="tocBack">‹ 全部书卷</button></div><h1 class="ch" style="font-size:1.1em">' + esc(b.name)
      + ' <span class="ab">' + esc(b.abbr || "") + '</span></h1>'
      + '<div class="count">' + b.text.length + " 章 · 已读 " + (readMap[b.code] || []).length + "</div><div class=\"grid cgrid\">";
    b.text.forEach((_, i) => {
      const on = b.code === S.code && i + 1 === S.ch;
      html += '<button class="' + (on ? "on" : isRead(b.code, i + 1) ? "rdw" : "") + '" data-c="' + (i + 1) + '">' + (i + 1) + "</button>";
    });
    box.innerHTML = html + "</div>";
    $("tocBack").onclick = () => { S.tocBook = null; renderToc(); };
    box.querySelectorAll(".cgrid button").forEach(btn => btn.onclick = () => {
      goto(S.tocBook, +btn.dataset.c);
      if (isMobile()) setDrawer(false);
    });
  }
}
function bookBtn(b) {
  const done = (readMap[b.code] || []).length;
  const cls = "bk" + (done === b.text.length ? " done" : "") + (b.code === S.code ? " on" : "");
  return '<button class="' + cls + '" data-code="' + b.code + '"><div class="n"><span class="ab">' + esc(b.abbr || "") + "</span>"
    + '<span>' + esc(b.name) + '</span></div><div class="p">' + (done ? done + "/" : "") + b.text.length + " 章</div></button>";
}
$("tbody").addEventListener("click", (e) => {
  const bk = e.target.closest("[data-code]");
  if (!bk) return;
  if (S.tab !== "toc") {
    S.tab = "toc";
    document.querySelectorAll(".tab").forEach(t => t.setAttribute("aria-selected", String(t.dataset.tab === "toc")));
  }
  S.tocBook = bk.dataset.code;
  renderToc();
});

// 输入框常驻、只重绘结果区，避免中文输入法组字时失焦；输入做轻量防抖
let searchTimer = 0;
function renderSearch() {
  const box = $("tbody");
  let opts = '<option value="">全部书卷</option>';
  BOOKS.forEach(b => { opts += '<option value="' + b.code + '"' + (S.scope === b.code ? " selected" : "") + ">" + esc(b.name) + "</option>"; });
  box.innerHTML = '<div class="field"><input id="q" type="search" placeholder="输入经文关键词" value="' + esc(S.query) + '"><select id="scope">' + opts + '</select></div><div id="sres"></div>';
  const q = $("q");
  const runNow = () => { S.query = q.value.trim(); S.results = runSearch(); renderResults(); };
  const run = () => { clearTimeout(searchTimer); searchTimer = setTimeout(runNow, 120); };
  q.addEventListener("input", (e) => { if (e.isComposing) return; run(); });
  q.addEventListener("compositionend", run);
  q.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { clearTimeout(searchTimer); runNow(); } });
  $("scope").onchange = (e) => { clearTimeout(searchTimer); S.scope = e.target.value; S.results = runSearch(); renderResults(); };
  renderResults();
}
function renderResults() {
  const box = $("sres"); if (!box) return;
  let html;
  if (!S.query) html = '<div class="empty">支持整句与词组，例如「耶和华是我的牧者」。<br>结果上限 200 条，点击进入。</div>';
  else if (!S.results.length) html = '<div class="empty">未找到「' + esc(S.query) + "」</div>";
  else {
    html = '<div class="count">约 ' + S.results.length + " 处" + (S.results.length >= 200 ? "（已截断）" : "") + "</div>";
    S.results.forEach(r => {
      html += '<div class="card" data-j="' + r.code + "-" + r.ch + "-" + r.v + '"><div class="hd"><button class="ref">' + esc(refLabel(r.code, r.ch, r.v)) + "</button></div>"
        + '<div class="txt">' + snippet(r.text, r.at, S.query.length) + "</div></div>";
    });
  }
  box.innerHTML = html;
  wireJump(box);
}
function runSearch() {
  const q = S.query; if (q.length < 1) return [];
  const out = [];
  for (const b of BOOKS) {
    if (S.scope && b.code !== S.scope) continue;
    for (let ci = 0; ci < b.text.length; ci++) {
      const list = b.text[ci];
      for (let vi = 0; vi < list.length; vi++) {
        const at = list[vi].indexOf(q);
        if (at >= 0) { out.push({ code: b.code, ch: ci + 1, v: vi + 1, text: list[vi], at }); if (out.length >= 200) return out; }
      }
    }
  }
  return out;
}
function snippet(t, at, len) {
  const s = Math.max(0, at - 28), e = Math.min(t.length, at + len + 42);
  return (s > 0 ? "…" : "") + esc(t.slice(s, at)) + "<mark>" + esc(t.slice(at, at + len)) + "</mark>" + esc(t.slice(at + len, e)) + (e < t.length ? "…" : "");
}

function renderMarks() {
  const box = $("tbody");
  if (!marks.length) { box.innerHTML = '<div class="empty">还没有书签。<br>按住拖动选中经文，再点「书签」即可收藏。</div>'; return; }
  let html = '<div class="count">' + marks.length + " 条 · 按加入时间倒序</div>";
  marks.forEach(m => {
    const list = versesOf(m.code, m.ch) || [];
    const body = list.slice(m.vs - 1, m.ve).join(" ");
    html += '<div class="card" data-j="' + m.code + "-" + m.ch + "-" + m.vs + '" data-ve="' + m.ve + '"><div class="hd"><button class="ref">' + esc(refLabel(m.code, m.ch, m.vs, m.ve)) + "</button>"
      + '<button class="del" data-x="' + m.id + '">删除</button></div><div class="txt clip">' + esc(body) + "</div></div>";
  });
  box.innerHTML = html;
  wireJump(box);
  box.querySelectorAll("[data-x]").forEach(b => b.onclick = () => {
    marks = marks.filter(m => String(m.id) !== b.dataset.x); ls.set("marks", marks); renderMarks(); paintMarks(); toast("已删除书签");
  });
}
function wireJump(box) {
  box.querySelectorAll(".card[data-j]").forEach(card => card.onclick = (e) => {
    if (e.target.closest("[data-x]")) return;
    const [code, ch, v] = card.dataset.j.split("-");
    goto(code, +ch, { jump: +v, jumpVe: +(card.dataset.ve || v) });
    if (isMobile()) setDrawer(false);
  });
}

function renderProgress() {
  const box = $("tbody");
  const done = Object.values(readMap).reduce((a, x) => a + x.length, 0);
  let html = '<div class="card"><div class="txt" style="font-size:16px"><b>' + done + "</b> / " + FLAT.length + " 章</div>"
    + '<div class="bar" style="margin-top:8px"><i style="width:' + (100 * done / FLAT.length).toFixed(2) + '%"></i></div>'
    + '<div class="note" style="margin-top:8px">滚动到章末并停留 3 秒后自动计入。</div></div>'
    + '<div class="acts"><button class="btn" id="resetRead">清空阅读记录</button></div>';
  html += '<div class="sec">各卷进度</div><div class="grid">';
  BOOKS.forEach((b) => { html += bookBtn(b); });
  box.innerHTML = html + "</div>";
  $("resetRead").onclick = () => { if (confirm("清空全部阅读记录？")) { readMap = {}; ls.set("read", readMap); renderDrawer(); syncNav(); } };
}

function renderSettings() {
  const box = $("tbody");
  const themes = [["paper", "纸白"], ["sepia", "深棕"], ["night", "夜色"]];
  const fams = [["serif", "宋体"], ["kai", "楷体"], ["fangsong", "仿宋"], ["sans", "黑体"]];
  const modes = [["flow", "连续段落"], ["lines", "逐节换行"]];
  const chips = (k, list) => '<div class="chips">' + list.map(([v, n]) =>
    '<button class="chip" data-k="' + k + '" data-v="' + v + '" aria-pressed="' + (P[k] === v) + '">' + n + "</button>").join("") + "</div>";
  const m = DATA && DATA.meta;
  let html = '<div class="ctl"><label>主题</label>' + chips("theme", themes) + "</div>"
    + '<div class="ctl"><label>字体</label>' + chips("family", fams) + "</div>"
    + '<div class="ctl"><label>展示</label>' + chips("mode", modes) + "</div>"
    + '<div class="ctl"><label>字号 <span class="val">' + (+P.size.toFixed(4)) + 'rem</span></label>'
    + '<input type="range" id="sizeR" min="' + SIZE_MIN + '" max="' + SIZE_MAX + '" step="' + SIZE_STEP + '" value="' + P.size + '"></div>'
    + '<div class="ctl"><label>行距 <span class="val">' + (+P.lh.toFixed(1)) + '</span></label>'
    + '<input type="range" id="lhR" min="1.5" max="2.5" step="0.1" value="' + P.lh + '"></div>'
    + '<div class="acts"><button class="btn" id="resetAll">清空本机记录</button><button class="btn" id="defaultBtn">恢复默认外观</button></div>'
    + '<div class="sec">快捷键</div><div class="note">← → 翻章 · T 目录 · S 搜索 · B 书签 · M 展示模式 · D 面板</div>'
    + '<div class="sec">数据来源</div><div class="note">' + esc(m ? m.baseText : "") + " · " + esc(m ? m.license : "CC BY 4.0") + "</div>"
    + '<div class="sec">开发者</div><div class="note">脚本极客 · scriptgeeker</div>';
  box.innerHTML = html;
  box.querySelectorAll(".chip").forEach(c => c.onclick = () => {
    P[c.dataset.k] = c.dataset.v; savePrefs(); renderDrawer();
  });
  const bind = (id, key, fmt) => {
    const el = $(id);
    el.oninput = () => {
      P[key] = +el.value;
      applyPrefs();
      el.closest(".ctl").querySelector(".val").textContent = fmt(P[key]);
    };
    el.onchange = savePrefs;
  };
  bind("sizeR", "size", (v) => (+v.toFixed(4)) + "rem");
  bind("lhR", "lh", (v) => String(+v.toFixed(1)));
  $("defaultBtn").onclick = () => {
    P = Object.assign({}, P, { theme: PREF_DEF.theme, family: PREF_DEF.family, size: PREF_DEF.size, lh: PREF_DEF.lh, mode: PREF_DEF.mode });
    savePrefs(); renderDrawer();
  };
  $("resetAll").onclick = () => {
    if (!confirm("将删除书签与阅读记录，不可恢复。继续？")) return;
    ["read", "last", "marks", "notes"].forEach(ls.del);
    readMap = {}; marks = []; lastPos = null; renderDrawer(); renderChapter(); toast("已清空");
  };
}
