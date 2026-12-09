"use strict";
/* ================= 主题 / 排版 / 抽屉开合 ================= */
let drawerOpen = false;
function applyPrefs() {
  const r = document.documentElement;
  r.dataset.theme = P.theme;
  r.style.setProperty("--size", P.size + "rem");
  r.style.setProperty("--lh", String(P.lh));
  r.style.setProperty("--fam", FAM[P.family] || FAM.serif);
  r.style.setProperty("--dw", P.dw + "px");
  $("passage").dataset.mode = P.mode;
  $("themeBtn").setAttribute("aria-pressed", String(P.theme === "night"));
  $("modeBtn").setAttribute("aria-pressed", String(P.mode === "lines"));
  document.body.dataset.drawer = drawerOpen ? "open" : "close";
  $("drawerBtn").setAttribute("aria-pressed", String(drawerOpen));
}
function savePrefs() { ls.set("prefs", P); applyPrefs(); }
let drawerHistory = false, drawerHash = "";
function setDrawer(open, viaHistory) {
  drawerOpen = open;
  if (!isMobile()) P.drawer = open;
  if (isMobile()) {
    if (open) {
      if (!drawerHistory) {
        drawerHash = location.hash;
        try { history.pushState({ ui: "drawer" }, "", location.href); drawerHistory = true; }
        catch (e) { drawerHistory = false; }
      }
    } else if (!viaHistory && drawerHistory && location.hash === drawerHash) {
      drawerHistory = false;
      try { history.back(); } catch (e) {}
    }
  }
  ls.set("prefs", P);
  applyPrefs();
}
addEventListener("popstate", () => {
  drawerHistory = false;
  if (drawerOpen) setDrawer(false, true);
});
$("themeBtn").onclick = () => {
  P.theme = P.theme === "night" ? "paper" : "night";
  savePrefs(); if (S.tab === "settings") renderDrawer();
};
$("modeBtn").onclick = () => {
  P.mode = P.mode === "lines" ? "flow" : "lines";
  savePrefs(); if (S.tab === "settings") renderDrawer();
};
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
