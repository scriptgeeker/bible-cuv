"use strict";
/* ================= 主题 / 排版 / 抽屉开合 ================= */
let drawerOpen = false;
function applyPrefs() {
  const before = P.family;
  normalizeFamily();
  if (before !== P.family) ls.set("prefs", P);
  const r = document.documentElement;
  r.dataset.theme = P.theme;
  const tc = document.querySelector('meta[name="theme-color"]');
  if (tc) tc.content = ({ paper: "#f7f4ed", sepia: "#e6d9c1", night: "#131519" })[P.theme] || "#f7f4ed";
  r.style.setProperty("--size", P.size + "rem");
  r.style.setProperty("--lh", String(P.lh));
  r.style.setProperty("--fam", FAM[P.family] || FAM.serif);
  r.style.setProperty("--dw", P.dw + "px");
  $("passage").dataset.mode = P.mode;
  $("themeBtn").setAttribute("aria-pressed", String(P.theme === "night"));
  $("modeBtn").setAttribute("aria-pressed", String(P.mode === "lines"));
  syncDrawerUI();
}
function savePrefs() { normalizeFamily(); ls.set("prefs", P); applyPrefs(); }
function syncDrawerUI() {
  document.body.dataset.drawer = drawerOpen ? "open" : "close";
  $("drawerBtn").setAttribute("aria-pressed", String(drawerOpen));
}
let drawerPushed = false;
function setDrawer(open, viaPop) {
  drawerOpen = open;
  syncDrawerUI();
  if (!open) closeScopeMenu();
  if (!isMobile()) {
    if (P.drawer !== open) { P.drawer = open; ls.set("prefs", P); }
    return;
  }
  if (open && !drawerPushed) {
    try { history.pushState({ drawer: 1 }, "", location.href); drawerPushed = true; } catch (e) { drawerPushed = false; }
  } else if (!open && drawerPushed && !viaPop) {
    drawerPushed = false;
    try { history.back(); } catch (e) {}
  }
}
addEventListener("popstate", () => {
  if (!drawerOpen) { drawerPushed = false; return; }
  drawerPushed = false;
  setDrawer(false, true);
});
$("themeBtn").onclick = () => {
  P.theme = P.theme === "night" ? "paper" : "night";
  savePrefs(); if (S.tab === "settings") renderDrawer();
};
$("modeBtn").onclick = () => {
  P.mode = P.mode === "lines" ? "flow" : "lines";
  savePrefs(); if (S.tab === "settings") renderDrawer();
};
let dSwipe = null;
$("drawer").addEventListener("touchstart", (e) => {
  dSwipe = null;
  if (!drawerOpen || !isMobile() || e.touches.length !== 1) return;
  const t = e.target;
  if (t.closest && t.closest("input, textarea, select, .resizer, .scopeMenu")) return;
  const body = $("tbody");
  const inBody = !!(t.closest && t.closest(".tbody"));
  if (inBody && body.scrollTop > 0) return;
  const p = e.touches[0];
  dSwipe = { x0: p.clientX, y0: p.clientY, dy: 0, inBody, active: false };
}, { passive: true });
$("drawer").addEventListener("touchmove", (e) => {
  if (!dSwipe || e.touches.length !== 1) return;
  const p = e.touches[0], dx = p.clientX - dSwipe.x0, dy = p.clientY - dSwipe.y0;
  if (!dSwipe.active) {
    if (dy <= 0) return;
    if (dSwipe.inBody && $("tbody").scrollTop > 0) { dSwipe = null; return; }
    if (Math.abs(dx) > dy * 1.2) { dSwipe = null; return; }
    if (dy < 10) return;
    dSwipe.active = true;
  }
  e.preventDefault();
  dSwipe.dy = Math.max(0, dy);
  const d = $("drawer");
  d.style.transition = "none";
  d.style.transform = "translateY(" + dSwipe.dy + "px)";
}, { passive: false });
function endDrawerSwipe() {
  if (!dSwipe) return;
  const d = $("drawer"), y = dSwipe.dy, active = dSwipe.active;
  dSwipe = null;
  if (!active) return;
  d.style.transition = "";
  if (y > Math.max(70, innerHeight * 0.1)) {
    d.style.transform = "translateY(100%)";
    setTimeout(() => { d.style.transform = ""; setDrawer(false); }, 170);
  } else d.style.transform = "";
}
$("drawer").addEventListener("touchend", endDrawerSwipe);
$("drawer").addEventListener("touchcancel", endDrawerSwipe);

$("resizer").addEventListener("pointerdown", (e) => {
  e.preventDefault();
  const x0 = e.clientX, w0 = P.dw;
  const move = (ev) => { P.dw = Math.min(DW_MAX, Math.max(DW_MIN, w0 + ev.clientX - x0)); applyPrefs(); };
  const up = () => {
    document.removeEventListener("pointermove", move);
    document.removeEventListener("pointerup", up);
    savePrefs();
  };
  document.addEventListener("pointermove", move);
  document.addEventListener("pointerup", up);
});
