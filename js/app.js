"use strict";
/* ================= 键盘 ================= */
document.addEventListener("keydown", (e) => {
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

/* ================= 启动 ================= */
window.addEventListener("hashchange", () => {
  const m = /^#([A-Z0-9]{2,3})-(\d+)$/.exec(location.hash);
  if (m && BY[m[1]] != null) goto(m[1], +m[2]);
});
const mq = window.matchMedia && window.matchMedia("(min-width:1024px)");
if (mq && mq.addEventListener) {
  mq.addEventListener("change", (e) => { drawerOpen = e.matches ? P.drawer : false; applyPrefs(); });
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
  const m = /^#([A-Z0-9]{2,3})-(\d+)$/.exec(location.hash);
  if (m && BY[m[1]] != null) { S.code = m[1]; S.ch = +m[2]; }
  $("boot").classList.add("hide");
  renderChapter(); renderDrawer();
  setHash("#" + S.code + "-" + S.ch);
}
function showBootFail() { $("bootMsg").classList.add("hide"); $("bootFail").classList.remove("hide"); }

(async function init() {
  try { await ensureData(); } catch (e) {}
  if (!window.CUV_DATA) { showBootFail(); return; }
  start();
})();
