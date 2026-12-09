"use strict";
/* ================= 章节渲染 / 导航 / 阅读记录 ================= */
const S = { code: "GEN", ch: 1, sel: null, anchor: null, tab: "toc", tocBook: null, query: "", scope: "", results: [], jump: null };

function markRead(code, ch) {
  const arr = readMap[code] || (readMap[code] = []);
  if (!arr.includes(ch)) { arr.push(ch); ls.set("read", readMap); }
}
const isRead = (code, ch) => (readMap[code] || []).includes(ch);
let readTimer = 0;
function atBottom() {
  const m = $("main");
  return m.scrollHeight - m.scrollTop - m.clientHeight <= 12;
}
function scheduleRead() {
  clearTimeout(readTimer);
  if (!atBottom()) return;
  readTimer = setTimeout(() => {
    if (!atBottom() || isRead(S.code, S.ch)) return;
    markRead(S.code, S.ch);
  }, 3000);
}

function renderChapter() {
  const b = BOOKS[BY[S.code]];
  const list = b.text[S.ch - 1];
  const bmRanges = marks.filter(m => m.code === S.code && m.ch === S.ch).map(m => [m.vs, m.ve]);
  const hasMark = (v) => bmRanges.some(([a, c]) => v >= a && v <= c);
  const selHas = (v) => S.sel && v >= S.sel.vs && v <= S.sel.ve;

  const p = document.createElement("p");
  list.forEach((t, i) => {
    const v = i + 1;
    const wrap = document.createElement("span");
    wrap.className = "verse";
    const num = document.createElement("sup");
    num.className = "vn";
    num.textContent = v;
    num.title = "选节 " + v;
    num.dataset.v = v;
    const span = document.createElement("span");
    span.className = "v" + (hasMark(v) ? " marked" : "") + (S.jump && v >= S.jump.vs && v <= S.jump.ve ? " jump" : "") + (selHas(v) ? " sel" : "");
    span.dataset.v = v;
    span.appendChild(document.createTextNode(t + (i === list.length - 1 ? "" : " ")));
    wrap.appendChild(num); wrap.appendChild(span);
    p.appendChild(wrap);
  });
  const box = $("passage"); box.replaceChildren(p);
  box.setAttribute("data-ch", S.ch);

  $("chTitle").innerHTML = "<span>" + esc(b.name) + "</span> <small>第 " + S.ch + " 章</small>";
  $("chInfo").textContent = b.en + " · 共 " + list.length + " 节";
  $("curRef").textContent = b.name + " " + S.ch;
  $("curFull").textContent = b.name;
  $("curMeta").textContent = testamentOf(S.code) + " " + (BY[S.code] + 1) + "/66";
  $("tocJump").textContent = b.name + " " + S.ch + "/" + b.text.length;
  $("main").scrollTop = 0;
  syncNav();
  clearTimeout(readTimer);
  requestAnimationFrame(scheduleRead);
}
function paintMarks() {
  const bmRanges = marks.filter(m => m.code === S.code && m.ch === S.ch).map(m => [m.vs, m.ve]);
  $("passage").querySelectorAll(".v[data-v]").forEach(el => {
    const v = +el.dataset.v;
    el.classList.toggle("marked", bmRanges.some(([a, c]) => v >= a && v <= c));
  });
}

function syncNav() {
  const gi = ordinal(S.code, S.ch);
  const prev = FLAT[gi - 1], next = FLAT[gi + 1];
  const pb = $("prevBtn"), nb = $("nextBtn");
  pb.disabled = !prev; nb.disabled = !next;
  if (prev) { const [bi, ci] = prev.split("-").map(Number); $("prevLbl").textContent = BOOKS[bi].abbr + " " + (ci + 1); }
  else $("prevLbl").textContent = "上一章";
  if (next) { const [bi, ci] = next.split("-").map(Number); $("nextLbl").textContent = BOOKS[bi].abbr + " " + (ci + 1); }
  else $("nextLbl").textContent = "下一章";
  $("barFill").style.width = (100 * (gi + 1) / FLAT.length).toFixed(2) + "%";
}

function setHash(h) {
  if (location.hash === h) return;
  try { history.replaceState(null, "", h); } catch (e) { location.hash = h; }
}
function goto(code, ch, opts) {
  opts = opts || {};
  if (!BOOKS.length) return;
  const b = BOOKS[BY[code]]; if (!b) return;
  ch = Math.min(Math.max(1, ch), b.text.length);
  S.code = code; S.ch = ch; S.sel = null; S.anchor = null;
  S.jump = opts.jump ? { vs: opts.jump | 0, ve: Math.max(opts.jump | 0, opts.jumpVe | 0) } : null;
  updateVbar();
  lastPos = { code, ch }; ls.set("last", lastPos);
  setHash("#" + code + "-" + ch);
  renderChapter();
  if (S.jump) {
    const el = $("passage").querySelector('.v[data-v="' + S.jump.vs + '"]');
    if (el) el.scrollIntoView({ block: "center", behavior: "smooth" });
  }
  if (S.tab === "toc") renderDrawer();
}
function step(d) {
  const gi = ordinal(S.code, S.ch) + d;
  if (gi < 0 || gi >= FLAT.length) return;
  const [bi, ci] = FLAT[gi].split("-").map(Number);
  goto(BOOKS[bi].code, ci + 1);
}
$("prevBtn").onclick = () => step(-1);
$("nextBtn").onclick = () => step(1);
