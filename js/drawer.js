"use strict";
/* ================= 抽屉：目录 / 搜索 / 书签 / 进度 / 设置 ================= */
document.querySelectorAll("[data-tab]").forEach(btn => btn.onclick = () => { setTab(btn.dataset.tab); });
function setTab(tab, opts) {
  S.tab = tab;
  document.querySelectorAll(".tab").forEach(t => t.setAttribute("aria-selected", String(t.dataset.tab === tab)));
  setDrawer(true);
  renderDrawer();
  if (tab === "search" && !(opts && opts.noFocus)) setTimeout(() => { const el = $("q"); if (el) el.focus(); }, 40);
}
$("drawerBtn").onclick = () => setDrawer(!drawerOpen);
$("drawerClose").onclick = () => setDrawer(false);
$("scrim").onclick = () => setDrawer(false);
let tocFocus = false;
let markSort = ls.get("markSort", "time");
if (markSort !== "chapter") markSort = "time";
$("curBtn").onclick = () => { S.tocBook = null; S.tocQuery = ""; tocFocus = true; setTab("toc"); };
$("tocJump").onclick = () => { S.tocBook = S.code; setTab("toc"); };

const TABS = { toc: renderToc, search: renderSearch, marks: renderMarks, progress: renderProgress, settings: renderSettings };
function renderDrawer() { (TABS[S.tab] || renderToc)(); }

function renderToc() {
  const box = $("tbody");
  if (!S.tocBook) {
    box.innerHTML = '<div class="field tocq"><input id="tq" type="search" placeholder="搜索书卷或首字母" autocomplete="off" autocapitalize="off" spellcheck="false" value="' + esc(S.tocQuery) + '"></div><div id="tocList"></div>';
    const q = $("tq");
    const run = () => { S.tocQuery = q.value.trim(); renderTocList(); };
    q.addEventListener("input", (e) => { if (e.isComposing) return; run(); });
    q.addEventListener("compositionend", run);
    renderTocList();
    if (tocFocus) {
      tocFocus = false;
      const el = box.querySelector(".bk.on");
      if (el) requestAnimationFrame(() => el.scrollIntoView({ block: "center" }));
    }
  } else {
    const b = BOOKS[BY[S.tocBook]];
    let html = '<div class="back"><button id="tocBack"><span class="ar">‹</span>返回全部书卷</button></div><h1 class="ch" style="font-size:1.1em">' + esc(b.name) + '</h1>'
      + '<div class="count">' + (b.abbr ? esc(b.abbr) + " · " : "") + b.text.length + " 章</div><div class=\"grid cgrid\">";
    b.text.forEach((_, i) => {
      const on = b.code === S.code && i + 1 === S.ch;
      html += '<button class="' + (on ? "on" : "") + '" data-c="' + (i + 1) + '">' + (i + 1) + "</button>";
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
  const total = b.text.length;
  const cls = "bk" + (b.code === S.code ? " on" : "");
  const no = String(BY[b.code] + 1).padStart(2, "0");
  const seal = Array.from(b.abbr || "").map(c => "<span>" + esc(c) + "</span>").join("");
  return '<button class="' + cls + '" data-code="' + b.code + '"><span class="seal">' + seal + '</span>'
    + '<span class="bd"><span class="nm">' + esc(b.name) + '</span>'
    + '<span class="mt"><span class="no">' + no + '</span><span class="sp"></span><span class="ch">共 ' + total + ' 章</span>'
    + '</span></span></button>';
}
function progressRow(b) {
  const done = (readMap[b.code] || []).length;
  const total = b.text.length;
  const pct = total ? Math.round(100 * done / total) : 0;
  const cls = "pr" + (done ? " has" : "") + (done === total ? " done" : "");
  return '<button class="' + cls + '" data-code="' + b.code + '">'
    + '<span class="pr-top"><span class="pr-name">' + esc(b.name) + '</span><span class="pr-pct">' + pct + '%</span></span>'
    + '<span class="pr-meta">' + done + ' / ' + total + ' 章</span>'
    + '<span class="pr-bar"><i style="width:' + pct + '%"></i></span></button>';
}
const normCn = (s) => s.replace(/纪/g, "记");
function bookHit(b, raw) {
  const q = raw.trim().toLowerCase();
  if (!q) return true;
  const cn = normCn(q);
  if (normCn(b.name).includes(cn) || normCn(b.abbr || "").includes(cn)) return true;
  const s = q.replace(/\s+/g, "");
  if (!/^[a-z]+$/.test(s)) return false;
  const py = BOOK_PY[b.code];
  if (!py) return false;
  if (py[0].startsWith(s) || py[1].startsWith(s)) return true;
  return s.length >= 2 && (py[0].includes(s) || py[1].includes(s));
}
function renderTocList() {
  const box = $("tocList"); if (!box) return;
  if (!S.tocQuery) {
    let html = '<div class="sec">旧约 · 39</div><div class="grid">';
    BOOKS.forEach((b) => { if (b.testament === "OT") html += bookBtn(b); });
    html += '</div><div class="sec">新约 · 27</div><div class="grid">';
    BOOKS.forEach((b) => { if (b.testament === "NT") html += bookBtn(b); });
    box.innerHTML = html + "</div>";
    return;
  }
  const hits = BOOKS.filter((b) => bookHit(b, S.tocQuery));
  if (!hits.length) {
    box.innerHTML = '<div class="empty">未找到「' + esc(S.tocQuery) + '」<br>试试书名或拼音首字母，例如 csj。</div>';
    return;
  }
  let html = '<div class="count">找到 ' + hits.length + ' 卷</div><div class="grid">';
  hits.forEach((b) => { html += bookBtn(b); });
  box.innerHTML = html + "</div>";
}
$("tbody").addEventListener("click", (e) => {
  const bk = e.target.closest(".bk[data-code], .pr[data-code]");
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
  const label = S.scope && BOOKS[BY[S.scope]] ? BOOKS[BY[S.scope]].name : "全部书卷";
  box.innerHTML = '<div class="field"><input id="q" type="search" placeholder="输入经文关键词" value="' + esc(S.query) + '">'
    + '<div class="scopeWrap" id="scopeWrap"><button class="scopeBtn' + (S.scope ? " has" : "") + '" id="scopeBtn" type="button" aria-haspopup="listbox" aria-expanded="false"><span id="scopeLbl">' + esc(label) + "</span>"
    + '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>'
    + '<div class="scopeMenu hide" id="scopeMenu" role="listbox" aria-label="搜索范围"></div></div></div><div id="sres"></div>';
  const q = $("q"), btn = $("scopeBtn"), menu = $("scopeMenu"), lbl = $("scopeLbl");
  const runNow = () => { S.query = q.value.trim(); S.results = runSearch(); renderResults(); };
  const run = () => { clearTimeout(searchTimer); searchTimer = setTimeout(runNow, 120); };
  q.addEventListener("input", (e) => { if (e.isComposing) return; run(); });
  q.addEventListener("compositionend", run);
  q.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { clearTimeout(searchTimer); runNow(); } });
  btn.onclick = () => {
    const open = menu.classList.contains("hide");
    if (open) {
      menu.innerHTML = scopeMenuHtml();
      menu.classList.remove("hide");
      btn.classList.add("open");
      btn.setAttribute("aria-expanded", "true");
      const on = menu.querySelector(".on");
      if (on) requestAnimationFrame(() => on.scrollIntoView({ block: "nearest" }));
    } else closeScopeMenu();
  };
  $("scopeWrap").addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    e.stopPropagation();
    closeScopeMenu();
    btn.focus();
  });
  menu.addEventListener("click", (e) => {
    const it = e.target.closest(".scopeOpt, .scopeAll");
    if (!it) return;
    S.scope = it.dataset.code || "";
    lbl.textContent = S.scope ? BOOKS[BY[S.scope]].name : "全部书卷";
    btn.classList.toggle("has", !!S.scope);
    closeScopeMenu();
    clearTimeout(searchTimer);
    S.query = q.value.trim();
    S.results = runSearch();
    renderResults();
  });
  renderResults();
}
function scopeMenuHtml() {
  const opt = (b) => '<button class="scopeOpt' + (S.scope === b.code ? " on" : "") + '" data-code="' + b.code + '" type="button" role="option" aria-selected="' + (S.scope === b.code) + '">' + esc(b.name) + "</button>";
  const group = (name, t) => {
    let out = '<div class="scopeGrp"><div class="scopeHd">' + name + '</div><div class="scopeGrid">';
    BOOKS.forEach(b => { if (b.testament === t) out += opt(b); });
    return out + "</div></div>";
  };
  return '<button class="scopeAll' + (S.scope ? "" : " on") + '" data-code="" type="button" role="option" aria-selected="' + (!S.scope) + '">全部书卷</button>'
    + group("旧约", "OT") + group("新约", "NT");
}
function closeScopeMenu() {
  const menu = $("scopeMenu"), btn = $("scopeBtn");
  if (!menu || menu.classList.contains("hide")) return;
  menu.classList.add("hide");
  if (btn) { btn.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); }
}
document.addEventListener("pointerdown", (e) => {
  const wrap = $("scopeWrap");
  if (!wrap || !wrap.contains(e.target)) closeScopeMenu();
});
function renderResults() {
  const box = $("sres"); if (!box) return;
  let html;
  if (!S.query) html = '<div class="empty searchHint">支持整句与词组，例如「耶和华是我的牧者」。<br>结果上限 200 条，点击进入。</div>';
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
  const sorted = marks.slice().sort(markSort === "chapter"
    ? (a, b) => BY[a.code] - BY[b.code] || a.ch - b.ch || a.vs - b.vs
    : (a, b) => (b.ts || 0) - (a.ts || 0));
  let html = '<div class="markbar"><div class="count">' + marks.length + ' 条</div><div class="seg">'
    + '<button class="segBtn" data-ms="time" aria-pressed="' + (markSort === "time") + '">按时间</button>'
    + '<button class="segBtn" data-ms="chapter" aria-pressed="' + (markSort === "chapter") + '">按章节</button>'
    + "</div></div>";
  sorted.forEach(m => {
    const list = versesOf(m.code, m.ch) || [];
    const body = list.slice(m.vs - 1, m.ve).join(" ");
    html += '<div class="card" data-j="' + m.code + "-" + m.ch + "-" + m.vs + '" data-ve="' + m.ve + '"><div class="hd"><button class="ref">' + esc(refLabel(m.code, m.ch, m.vs, m.ve)) + "</button>"
      + '<button class="del" data-x="' + m.id + '">删除</button></div><div class="txt clip">' + esc(body) + "</div></div>";
  });
  box.innerHTML = html;
  wireJump(box);
  box.querySelectorAll("[data-ms]").forEach(b => b.onclick = () => {
    markSort = b.dataset.ms; ls.set("markSort", markSort); renderMarks();
  });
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
  const total = FLAT.length;
  const done = Object.values(readMap).reduce((a, x) => a + x.length, 0);
  const pct = total ? 100 * done / total : 0;
  const pctText = !done ? "0%" : done === total ? "100%" : pct.toFixed(1) + "%";
  const fmt = (n) => n.toLocaleString("zh-CN");
  let html = '<section class="phero">'
    + '<div class="phero-hd"><span>全书进度</span><b>' + pctText + '</b></div>'
    + '<div class="phero-num"><span>已读</span><b>' + fmt(done) + '</b><span>/ ' + fmt(total) + ' 章</span></div>'
    + '<div class="pbar"><i style="width:' + pct.toFixed(2) + '%"></i></div>'
    + '<div class="phero-ft">' + (done === total ? "全书已读完" : done ? "还剩 " + fmt(total - done) + " 章" : "还没有已读章节") + '</div>'
    + '</section>'
    + '<div class="pnote note">滚动到章末并停留 3 秒后自动计入。</div>';
  const group = (name, t) => {
    let out = '<div class="sec">' + name + '</div><div class="pgrid">';
    BOOKS.forEach((b) => { if (b.testament === t) out += progressRow(b); });
    return out + "</div>";
  };
  html += group("旧约", "OT") + group("新约", "NT");
  box.innerHTML = html;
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
    + '<input type="range" id="lhR" min="' + LH_MIN + '" max="' + LH_MAX + '" step="0.1" value="' + P.lh + '"></div>'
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
    const dlg = $("resetDlg");
    if (dlg && typeof dlg.showModal === "function") {
      dlg.showModal();
      $("resetCancel").focus();
      return;
    }
    if (confirm("清空书签、阅读记录和上次阅读位置？此操作不可恢复。")) clearLocalRecords();
  };
}
function clearLocalRecords() {
  clearTimeout(readTimer);
  ["read", "last", "marks", "notes"].forEach(ls.del);
  readMap = {}; marks = []; lastPos = null;
  renderDrawer(); paintMarks(); syncNav(); toast("已清空");
}
$("resetCancel").onclick = () => $("resetDlg").close();
$("resetConfirm").onclick = () => {
  $("resetDlg").close();
  clearLocalRecords();
};
$("resetDlg").addEventListener("click", (e) => {
  if (e.target === $("resetDlg")) $("resetDlg").close();
});
