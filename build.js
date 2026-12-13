"use strict";
/* 零依赖发布构建：资源内容版本号 + 生成 Cloudflare Pages 单文件入口 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const SOURCE_ROOT = __dirname;
const DEPLOY_ROOT = path.join(__dirname, "pages");
const CSS_FILES = ["css/app.css"];
const DATA_FILE = "data/cuv/hans.js";
const JS_FILES = [
  "js/core.js",
  "js/data.js",
  "js/theme.js",
  "js/reader.js",
  "js/selection.js",
  "js/pinyin.js",
  "js/drawer.js",
  "js/app.js",
];
const DEPLOY_FILE = "index.html";

const read = (file) => fs.readFileSync(path.join(SOURCE_ROOT, file), "utf8");
const readBin = (file) => fs.readFileSync(path.join(SOURCE_ROOT, file));
const hash = (buf) => crypto.createHash("sha256").update(buf).digest("hex").slice(0, 10);
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function inlineScript(file, extra) {
  const body = read(file).replace(/\s+$/, "");
  return (extra ? "<script>\n" + extra + "\n</script>\n" : "") + "<script>\n" + body + "\n</script>";
}

try {
  fs.mkdirSync(DEPLOY_ROOT, { recursive: true });

  const css = {};
  for (const file of CSS_FILES) {
    const source = read(file);
    css[file] = { hash: hash(Buffer.from(source, "utf8")), source };
  }

  const jsHash = {};
  for (const file of JS_FILES) jsHash[file] = hash(readBin(file));
  const dataHash = hash(readBin(DATA_FILE));

  let html = read("index.html");
  for (const file of CSS_FILES) {
    const re = new RegExp('<link\\s+rel="stylesheet"\\s+href="' + escRe(file) + '(?:\\?v=[^"]*)?">');
    if (!re.test(html)) throw new Error("index.html 中找不到样式引用：" + file);
    html = html.replace(re, '<link rel="stylesheet" href="' + file + '?v=' + css[file].hash + '">');
  }

  for (const file of JS_FILES) {
    const re = new RegExp('<script src="' + escRe(file) + '(?:\\?v=[^"]*)?"><\\/script>');
    if (!re.test(html)) throw new Error("index.html 中找不到脚本引用：" + file);
    html = html.replace(re, '<script src="' + file + '?v=' + jsHash[file] + '"></script>');
  }

  const verTag = /window\.CUV_DATA_V\s*=\s*"[^"]*";/;
  if (!verTag.test(html)) throw new Error("index.html 中找不到 CUV_DATA_V 占位");
  html = html.replace(verTag, 'window.CUV_DATA_V = "' + dataHash + '";');
  fs.writeFileSync(path.join(SOURCE_ROOT, "index.html"), html);

  let single = html;
  for (const file of CSS_FILES) {
    const re = new RegExp('<link\\s+rel="stylesheet"\\s+href="' + escRe(file) + '(?:\\?v=[^"]*)?">');
    if (!re.test(single)) throw new Error("单文件版找不到样式引用：" + file);
    single = single.replace(re, "<style>\n" + css[file].source + "\n</style>");
  }
  for (const file of JS_FILES) {
    const re = new RegExp('<script src="' + escRe(file) + '(?:\\?v=[^"]*)?"><\\/script>');
    if (!re.test(single)) throw new Error("单文件版找不到脚本引用：" + file);
    const extra = file === "js/data.js" ? read(DATA_FILE).replace(/\s+$/, "") : "";
    single = single.replace(re, inlineScript(file, extra));
  }
  const buildId = hash(Buffer.from(CSS_FILES.map(f => css[f].hash).join("") + dataHash + Object.values(jsHash).join(""), "utf8"));
  single = single.replace("<!DOCTYPE html>", "<!DOCTYPE html>\n<!-- 单文件版 · build " + buildId + " -->");
  fs.writeFileSync(path.join(DEPLOY_ROOT, DEPLOY_FILE), single);
  fs.cpSync(path.join(SOURCE_ROOT, "assets"), path.join(DEPLOY_ROOT, "assets"), { recursive: true });

  const kb = (n) => (n / 1024).toFixed(1) + " KB";
  console.log("构建完成 · " + buildId);
  for (const file of CSS_FILES) console.log("  " + file.padEnd(20) + css[file].hash + "  " + kb(Buffer.byteLength(css[file].source, "utf8")));
  for (const file of JS_FILES) console.log("  " + file.padEnd(20) + jsHash[file] + "  " + kb(Buffer.byteLength(read(file), "utf8")));
  console.log("  " + DATA_FILE.padEnd(20) + dataHash + "  " + kb(Buffer.byteLength(read(DATA_FILE), "utf8")));
  console.log("  pages/" + DEPLOY_FILE + "  " + (Buffer.byteLength(single, "utf8") / 1048576).toFixed(2) + " MB");
} catch (err) {
  console.error("构建失败：" + err.message);
  process.exit(1);
}
