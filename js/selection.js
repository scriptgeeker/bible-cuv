"use strict";
/* ================= 选节 / 操作条 ================= */
function selectedVerses() {
  if (!S.sel) return [];
  const list = versesOf(S.code, S.ch);
  const out = [];
  for (let v = S.sel.vs; v <= S.sel.ve; v++) if (list[v - 1] != null) out.push({ v, text: list[v - 1] });
  return out;
}
function selectRange(vs, ve) {
  S.sel = { vs: Math.min(vs, ve), ve: Math.max(vs, ve) };
  $("passage").querySelectorAll(".v").forEach(el => {
    const v = +el.dataset.v;
    el.classList.toggle("sel", v >= S.sel.vs && v <= S.sel.ve);
  });
  updateVbar();
}
function clearSel() { S.sel = null; S.anchor = null; $("passage").querySelectorAll(".v.sel").forEach(e => e.classList.remove("sel")); updateVbar(); }
function isMarked(code, ch, vs, ve) { return marks.some(m => m.code === code && m.ch === ch && m.vs === vs && m.ve === ve); }
function updateVbar() {
  const on = !!S.sel;
  $("vbar").classList.toggle("on", on);
  if (!on) return;
  const n = S.sel.vs === S.sel.ve ? S.sel.ve : S.sel.vs + "-" + S.sel.ve;
  $("vbarCnt").textContent = S.ch + ":" + n;
  $("markBtn").innerHTML = isMarked(S.code, S.ch, S.sel.vs, S.sel.ve) ? IC.check + "<span>已存</span>" : IC.bookmark + "<span>书签</span>";
  placeVbar();
}
function placeVbar() {
  if (!S.sel) return;
  const els = [...$("passage").querySelectorAll(".v.sel")];
  if (!els.length) return;
  const bar = $("vbar");
  const a = els[0].getBoundingClientRect(), z = els[els.length - 1].getBoundingClientRect();
  const bw = bar.offsetWidth || 240, bh = bar.offsetHeight || 42;
  const gap = 10;
  const topEl = document.querySelector(".top");
  const bnav = $("bnav");
  const topLimit = (topEl ? topEl.getBoundingClientRect().bottom : 0) + gap;
  const bottomEdge = (bnav && bnav.offsetHeight ? bnav.getBoundingClientRect().top : innerHeight) - gap;
  const maxY = Math.max(topLimit, bottomEdge - bh);

  let x = (a.left + z.right) / 2;
  x = Math.min(Math.max(x, bw / 2 + 8), Math.max(bw / 2 + 8, innerWidth - bw / 2 - 8));

  let y;
  if (z.bottom <= topLimit) {
    y = topLimit;
  } else if (a.top > bottomEdge) {
    y = maxY;
  } else {
    const above = a.top - bh - gap;
    const below = z.bottom + gap;
    if (above >= topLimit) y = Math.min(above, maxY);
    else if (below <= maxY) y = below;
    else y = topLimit;
  }
  bar.style.left = x + "px";
  bar.style.top = y + "px";
}

// 鼠标按住拖动选多节；触屏长按后拖动选多节；Shift+点击扩展区间
let press = null;
$("passage").addEventListener("pointerdown", (e) => {
  const t = e.target.closest("[data-v]");
  if (!t) { clearSel(); return; }
  const v = +t.dataset.v;
  if (e.pointerType === "touch" || e.pointerType === "pen") {
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, v, active: false, timer: 0 };
    press.timer = setTimeout(() => {
      if (!press) return;
      press.active = true; S.anchor = press.v; selectRange(press.v, press.v);
    }, 420);
    return;
  }
  if (e.button !== 0) return;
  e.preventDefault();
  if (e.shiftKey && S.anchor) selectRange(S.anchor, v);
  else { S.anchor = v; selectRange(v, v); }
  press = { id: e.pointerId, active: true };
});
document.addEventListener("pointermove", (e) => {
  if (!press || press.id !== e.pointerId) return;
  if (!press.active) {
    if (Math.abs(e.clientX - press.x) + Math.abs(e.clientY - press.y) > 12) { clearTimeout(press.timer); press = null; }
    return;
  }
  // 触屏的 pointermove 目标恒为按下时的元素，必须按坐标重新命中
  const touch = e.pointerType === "touch" || e.pointerType === "pen";
  let t = null;
  if (touch) {
    const el = document.elementFromPoint(e.clientX, e.clientY);
    t = el && el.closest ? el.closest("#passage [data-v]") : null;
  } else {
    t = e.target && e.target.closest ? e.target.closest("#passage [data-v]") : null;
  }
  if (t && S.anchor) selectRange(S.anchor, +t.dataset.v);
});
function endPress(e) {
  if (!press || press.id !== e.pointerId) return;
  clearTimeout(press.timer); press = null;
}
document.addEventListener("pointerup", endPress);
document.addEventListener("pointercancel", endPress);
document.addEventListener("touchmove", (e) => { if (press && press.active) e.preventDefault(); }, { passive: false });

let rafId = 0;
$("main").addEventListener("scroll", () => {
  scheduleRead();
  if (!S.sel) return;
  cancelAnimationFrame(rafId); rafId = requestAnimationFrame(placeVbar);
});
addEventListener("resize", () => { if (S.sel) placeVbar(); });

function explainSelectedVerse() {
  const sel = selectedVerses(); if (!sel.length) return;
  const ref = refLabel(S.code, S.ch, S.sel.vs, S.sel.ve);
  let body = sel.map(x => x.text).join("");
  if (body.length > 200) body = body.slice(0, 200) + "……";
  const q = "简要解释这段经文：「" + body + "」" + ref;
  const url = "https://so.qq.com/iaimode/search?query=" + encodeURIComponent(q);
  const win = window.open(url, "_blank", "noopener,noreferrer");
  if (!win) toast("浏览器阻止了新窗口，请允许弹窗");
}

$("copyBtn").onclick = async () => {
  const sel = selectedVerses(); if (!sel.length) return;
  const head = nameOf(S.code) + " " + S.ch + ":" + sel[0].v + (sel.length > 1 ? "-" + sel[sel.length - 1].v : "");
  const body = sel.map(x => x.text).join("");
  const ok = await copyText("“" + body + "”\n—— " + head);
  toast(ok ? "已复制 " + head : "复制失败，请手动选择");
};
$("markBtn").onclick = () => {
  if (!S.sel) return;
  const i = marks.findIndex(m => m.code === S.code && m.ch === S.ch && m.vs === S.sel.vs && m.ve === S.sel.ve);
  if (i >= 0) { marks.splice(i, 1); toast("已移除书签"); }
  else { marks.unshift({ id: Date.now(), code: S.code, ch: S.ch, vs: S.sel.vs, ve: S.sel.ve, ts: Date.now() }); toast("已加书签 " + refLabel(S.code, S.ch, S.sel.vs, S.sel.ve)); }
  ls.set("marks", marks); updateVbar(); paintMarks(); if (S.tab === "marks") renderDrawer();
};
$("explainBtn").onclick = explainSelectedVerse;
$("clearSelBtn").innerHTML = IC.x;
$("clearSelBtn").onclick = clearSel;
