"use strict";

/* ================= 键盘 ================= */
document.addEventListener("selectstart", (e) => {
  const t = e.target;
  if (t && t.closest && t.closest("input,textarea,[contenteditable]")) return;
  e.preventDefault();
});
document.addEventListener("keydown", (e) => {
  if (document.querySelector("dialog[open]")) return;
  const tag = (e.target.tagName || "").toLowerCase();
  if (tag === "input" || tag === "textarea" || tag === "select") { if (e.key === "Escape") e.target.blur(); return; }
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  switch (e.key) {
    case "ArrowLeft": step(-1); break;
    case "ArrowRight": step(1); break;
    case "s": case "S": case "/": setTab("search"); e.preventDefault(); break;
    case "b": case "B": setTab("marks"); break;
    case "t": case "T": setTab("toc"); break;
    case "m": case "M": $("modeBtn").click(); break;
    case "d": case "D": $("drawerBtn").click(); break;
    case "Escape": if (drawerOpen && isMobile()) setDrawer(false); else clearSel(); break;
  }
});

/* ================= 按钮按压态复位 ================= */
function settleHover(el) {
  el.classList.add("settled");
  if (el._settled) return;
  el._settled = true;
  el.addEventListener("pointerleave", () => el.classList.remove("settled"));
  el.addEventListener("pointerenter", (ev) => { if (ev.pointerType === "mouse") el.classList.remove("settled"); });
}
document.addEventListener("click", (e) => {
  if (e.detail === 0) return;
  const t = e.target;
  if (!t.closest) return;
  const btn = t.closest("button");
  if (btn) settleHover(btn);
  const card = t.closest(".card[data-j]");
  if (card) settleHover(card);
});
document.addEventListener("pointerup", (e) => {
  if (e.pointerType === "mouse") return;
  const btn = e.target.closest && e.target.closest("button");
  if (btn) setTimeout(() => btn.blur(), 0);
});

/* ================= 启动 ================= */
const mq = window.matchMedia && window.matchMedia("(min-width:1024px)");
if (mq && mq.addEventListener) {
  mq.addEventListener("change", (e) => {
    drawerOpen = e.matches ? P.drawer : false;
    applyPrefs();
    if (drawerOpen && S.tab === "settings") renderDrawer();
  });
}
$("pickFile").addEventListener("change", async (e) => {
  for (const f of e.target.files) {
    const txt = await f.text();
    try {
      const obj = txt.trim().charAt(0) === "{" ? JSON.parse(txt) : null;
      if (obj && obj.books) { window.CUV_DATA = window.CUV_DATA || {}; window.CUV_DATA[DATA_KEY] = obj; }
      else if (/window\.CUV_DATA/.test(txt)) { (0, eval)(txt); }
    } catch (err) {}
  }
  start();
});

function start() {
  const d = window.CUV_DATA && window.CUV_DATA[DATA_KEY];
  if (!d) return showBootFail();
  indexData(d);
  drawerOpen = P.drawer && !isMobile();
  applyPrefs();
  if (lastPos && BY[lastPos.code] != null) {
    S.code = lastPos.code;
    S.ch = Math.min(Math.max(1, lastPos.ch | 0), BOOKS[BY[lastPos.code]].text.length);
  }
  if (location.hash) {
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { location.hash = ""; }
  }
  $("boot").classList.add("hide");
  renderChapter(); renderDrawer();
}
function showBootFail() { $("bootMsg").classList.add("hide"); $("bootFail").classList.remove("hide"); }

(async function init() {
  try { await ensureData(); } catch (e) {}
  if (!window.CUV_DATA) { showBootFail(); return; }
  start();
})();

if ("serviceWorker" in navigator) {
  addEventListener("load", () => {
    navigator.serviceWorker.register("service-worker.js").catch(() => {});
  });
}
