"use strict";
/* ================= 数据层 ================= */
let BOOKS = [], BY = {}, FLAT = [], DATA = null;
const DATA_FILE = "data/cuv/hans.js" + (window.CUV_DATA_V ? "?v=" + window.CUV_DATA_V : "");
const DATA_KEY = "zh-Hans";

function loadScript(src) {
  return new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = src; s.onload = res; s.onerror = () => rej(new Error(src));
    document.head.appendChild(s);
  });
}
function indexData(d) {
  DATA = d; BOOKS = d.books;
  BY = {}; FLAT = [];
  BOOKS.forEach((b, bi) => { BY[b.code] = bi; for (let ci = 0; ci < b.text.length; ci++) FLAT.push(bi + "-" + ci); });
}
async function ensureData() {
  if (window.CUV_DATA && window.CUV_DATA[DATA_KEY]) return window.CUV_DATA[DATA_KEY];
  try { await loadScript(DATA_FILE); } catch (e) { /* 交由启动失败面板处理 */ }
  return window.CUV_DATA && window.CUV_DATA[DATA_KEY];
}
function nameOf(code) { const b = BOOKS[BY[code]]; return b ? b.name : code; }
function testamentOf(code) { const b = BOOKS[BY[code]]; return b && b.testament === "OT" ? "旧约" : "新约"; }
function versesOf(code, ch) { const b = BOOKS[BY[code]]; return b && b.text[ch - 1] ? b.text[ch - 1] : null; }
const refLabel = (code, ch, vs, ve) =>
  nameOf(code) + " " + ch + ":" + vs + (ve && ve !== vs ? "-" + ve : "");
const ordinal = (code, ch) => { const bi = BY[code]; if (bi == null) return -1; let n = 0; for (let i = 0; i < bi; i++) n += BOOKS[i].text.length; return n + ch - 1; };
