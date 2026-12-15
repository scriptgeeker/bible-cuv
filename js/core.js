"use strict";
/* ================= 常量与存储 ================= */
const NS = "cuv.v1.";
const FAM = { serif: "var(--serif)", kai: "var(--kai)", fangsong: "var(--fangsong)", sans: "var(--hei)" };
const FAM_KEYS = Object.keys(FAM);
const isMobile = () => innerWidth < 1024;
const SIZE_MIN = 0.8, SIZE_MAX = 1.8, SIZE_STEP = 0.1;
const LH_MIN = 1.6, LH_MAX = 2.6;
const DW_MIN = 260, DW_MAX = 620;
const ls = {
  get(k, d) { try { const v = localStorage.getItem(NS + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(NS + k, JSON.stringify(v)); return true; } catch (e) { toast("本地存储不可用"); return false; } },
  del(k) { try { localStorage.removeItem(NS + k); } catch (e) {} },
};
const PREF_DEF = { theme: "paper", family: "serif", size: 1.1, lh: 1.9, mode: "flow", drawer: true, dw: 380 };
let P = Object.assign({}, PREF_DEF, ls.get("prefs", {}));
if (P.family === "system") P.family = "sans";
if (!FAM_KEYS.includes(P.family)) P.family = PREF_DEF.family;
if (P.mode !== "lines") P.mode = "flow";
if (P.size > 4) P.size = P.size / 16;                                     // 旧版以 px 存储，迁移为 rem
P.size = Math.min(SIZE_MAX, Math.max(SIZE_MIN, Math.round(P.size * 10) / 10));
P.lh = Math.min(LH_MAX, Math.max(LH_MIN, Math.round(P.lh * 10) / 10));
P.dw = Math.min(DW_MAX, Math.max(DW_MIN, Math.round(P.dw) || PREF_DEF.dw));
function normalizeFamily() {
  if (P.family === "system") P.family = "sans";
  if (!FAM_KEYS.includes(P.family)) P.family = PREF_DEF.family;
}
normalizeFamily();
let readMap = ls.get("read", {});          // code -> [chapter]
let lastPos = ls.get("last", null);        // {code,ch}
let marks = ls.get("marks", []);           // [{id,code,ch,vs,ve,ts}]

/* ================= 基础工具 ================= */
const $ = (id) => document.getElementById(id);
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const IC = {
  bookmark: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 3.8h11v16.4l-5.5-4-5.5 4z"/></svg>',
  check: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  x: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
};
let toastTimer = null;
function toast(msg) {
  const t = $("toast"); t.textContent = msg; t.classList.add("on");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("on"), 1800);
}
async function copyText(s) {
  try { await navigator.clipboard.writeText(s); return true; } catch (e) {}
  try {
    const ta = document.createElement("textarea");
    ta.value = s; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand("copy"); ta.remove(); return ok;
  } catch (e) { return false; }
}
