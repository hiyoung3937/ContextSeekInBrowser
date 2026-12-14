import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, '..');
const outputDir = path.join(root, 'store-assets', 'generated');
const backgroundPath = path.join(outputDir, 'contextseek-promo-background.png');
const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

await mkdir(outputDir, { recursive: true });

const mimeTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
};

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url, 'http://127.0.0.1');
    const relativePath = decodeURIComponent(url.pathname).replace(/^\/+/, '') || 'popup.html';
    const target = path.resolve(root, relativePath);
    if (!target.startsWith(root + path.sep)) throw new Error('Invalid path');
    const body = await readFile(target);
    response.writeHead(200, { 'Content-Type': mimeTypes[path.extname(target)] || 'application/octet-stream' });
    response.end(body);
  } catch {
    response.writeHead(404);
    response.end('Not found');
  }
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const baseUrl = `http://127.0.0.1:${port}`;

const browser = await chromium.launch({ executablePath: chromePath, headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });

await page.addInitScript(() => {
  const state = {
    sites: [
      { name: 'Google', url: 'https://www.google.com/search?q={query}' },
      { name: 'Bing', url: 'https://www.bing.com/search?q={query}' },
      { name: 'MDN Web Docs', url: 'https://developer.mozilla.org/search?q={query}' },
    ],
    previewEnabled: true,
    previewMode: 'iframe',
  };
  window.chrome = {
    storage: {
      sync: {
        get: async (keys) => {
          if (typeof keys === 'string') return { [keys]: state[keys] };
          if (Array.isArray(keys)) return Object.fromEntries(keys.map((key) => [key, state[key]]));
          return { ...state };
        },
        set: async (next) => Object.assign(state, next),
      },
    },
    runtime: { id: 'contextseek-store-preview' },
    tabs: { create: async () => ({}) },
  };
});

function dataUrl(buffer, mime = 'image/png') {
  return `data:${mime};base64,${buffer.toString('base64')}`;
}

const iconData = dataUrl(await readFile(path.join(root, 'icons', 'icon128.png')));
const backgroundData = dataUrl(await readFile(backgroundPath));

async function captureAppPage(url, modify) {
  await page.goto(url, { waitUntil: 'networkidle' });
  if (modify) await modify(page);
  return page.screenshot({ type: 'png' });
}

const optionsShot = await captureAppPage(`${baseUrl}/options.html`);
const previewShot = await captureAppPage(`${baseUrl}/preview.html?query=Chrome%20Extension`, async (targetPage) => {
  await targetPage.evaluate((fallbackIcon) => {
    document.querySelectorAll('.site-identity img').forEach((image) => { image.src = fallbackIcon; });
    document.querySelectorAll('.site-preview').forEach((preview, index) => {
      preview.innerHTML = `<div style="height:100%;display:grid;place-items:center;background:linear-gradient(145deg,#eef3ff,#f7f7f5);color:#3559aa;font:650 ${16 + index}px system-ui">搜索结果预览</div>`;
    });
  }, iconData);
});

async function renderPromo(fileName, width, height) {
  await page.setViewportSize({ width, height });
  await page.setContent(`
    <style>*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden}body{background:#07165a}img{width:100%;height:100%;object-fit:cover;display:block}</style>
    <img src="${backgroundData}" alt="">
  `, { waitUntil: 'load' });
  await page.screenshot({ path: path.join(outputDir, fileName), type: 'png' });
}

async function renderStoreShot(fileName, title, subtitle, appShot, options = {}) {
  await page.setViewportSize({ width: 1280, height: 800 });
  const appData = dataUrl(appShot);
  const accent = options.accent || '#2f63d8';
  const objectPosition = options.objectPosition || 'center';
  await page.setContent(`
    <!doctype html><html lang="zh-CN"><meta charset="UTF-8"><style>
      *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden}
      body{font-family:Inter,"Microsoft YaHei",system-ui,sans-serif;background:linear-gradient(135deg,#07165a 0%,#1535ad 58%,#315fff 100%);color:white}
      .glow{position:absolute;width:620px;height:620px;right:-180px;top:-240px;border-radius:50%;background:#ff7a7a55;filter:blur(30px)}
      .copy{position:absolute;left:72px;top:72px;width:430px;z-index:2}.brand{display:flex;align-items:center;gap:13px;font-size:20px;font-weight:750;letter-spacing:.01em}.brand img{width:48px;height:48px;border-radius:13px}
      h1{margin:54px 0 15px;font-size:45px;line-height:1.16;letter-spacing:-.035em}p{margin:0;color:#dce5ff;font-size:20px;line-height:1.55}
      .browser{position:absolute;left:520px;top:68px;width:700px;height:665px;overflow:hidden;border:1px solid #ffffff55;border-radius:22px;background:#f5f5f3;box-shadow:0 34px 80px #02072f88;transform:rotate(-1deg)}
      .bar{height:46px;display:flex;align-items:center;gap:9px;padding:0 17px;background:#ffffff;border-bottom:1px solid #dededb}.dot{width:11px;height:11px;border-radius:50%;background:#d5d5d2}.address{height:23px;flex:1;margin-left:10px;border-radius:12px;background:#f0f0ee}
      .screen{width:100%;height:calc(100% - 46px);object-fit:cover;object-position:${objectPosition};display:block}
      .tag{position:absolute;right:58px;bottom:42px;padding:10px 16px;border-radius:999px;background:${accent};box-shadow:0 10px 28px #00114b66;font-size:14px;font-weight:700}
    </style><body><div class="glow"></div><section class="copy"><div class="brand"><img src="${iconData}">ContextSeek</div><h1>${title}</h1><p>${subtitle}</p></section><div class="browser"><div class="bar"><i class="dot"></i><i class="dot"></i><i class="dot"></i><span class="address"></span></div><img class="screen" src="${appData}"></div><div class="tag">轻量 · 自定义 · 高效</div></body></html>
  `, { waitUntil: 'load' });
  await page.screenshot({ path: path.join(outputDir, fileName), type: 'png' });
}

async function renderWorkflowShot() {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.setContent(`
    <!doctype html><html lang="zh-CN"><meta charset="UTF-8"><style>
      *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden}body{font-family:Inter,"Microsoft YaHei",system-ui,sans-serif;background:linear-gradient(135deg,#07165a,#254ed7);color:#fff}
      header{position:absolute;left:70px;top:58px}.brand{display:flex;align-items:center;gap:12px;font-weight:750;font-size:20px}.brand img{width:46px;height:46px;border-radius:12px}h1{margin:34px 0 8px;font-size:44px;letter-spacing:-.03em}p{margin:0;color:#dce5ff;font-size:19px}
      .page{position:absolute;left:70px;right:70px;top:250px;height:480px;border-radius:22px;background:#fff;color:#222;box-shadow:0 32px 80px #02072f88;overflow:hidden}.bar{height:48px;display:flex;gap:8px;align-items:center;padding:0 18px;background:#f5f5f3;border-bottom:1px solid #ddd}.dot{width:11px;height:11px;border-radius:50%;background:#d2d2cf}.address{margin-left:12px;width:640px;height:24px;border-radius:12px;background:#fff;border:1px solid #ddd}.article{padding:45px 58px;width:720px}.article h2{font-size:28px;margin:0 0 24px}.line{height:13px;border-radius:7px;background:#e5e5e2;margin:14px 0}.selected{display:inline-block;padding:3px 6px;background:#b8d0ff;color:#153f9f;border-radius:4px;font-weight:700}
      .menu{position:absolute;left:610px;top:118px;width:300px;padding:8px;border-radius:12px;background:#fff;box-shadow:0 18px 55px #0004;border:1px solid #ddd}.item{padding:11px 13px;border-radius:7px;color:#333;font-size:14px}.item.active{display:flex;align-items:center;gap:10px;background:#e9f0ff;color:#174eb7;font-weight:700}.item img{width:22px;height:22px;border-radius:6px}.sep{height:1px;background:#eee;margin:5px}.arrow{margin-left:auto}.result{position:absolute;right:58px;top:88px;width:250px;padding:22px;border-radius:18px;background:linear-gradient(145deg,#eef3ff,#fff);border:1px solid #cbd8f5}.result strong{display:block;color:#1f4eb5;font-size:17px;margin-bottom:12px}.pill{height:38px;margin:10px 0;border-radius:9px;background:#fff;border:1px solid #d7dbe6}
    </style><body><header><div class="brand"><img src="${iconData}">ContextSeek</div><h1>选中文字，右键立即搜索</h1><p>无需复制、切换标签页和重复粘贴</p></header><section class="page"><div class="bar"><i class="dot"></i><i class="dot"></i><i class="dot"></i><span class="address"></span></div><article class="article"><h2>浏览网页内容</h2><div class="line"></div><div class="line" style="width:88%"></div><p>遇到想深入了解的 <span class="selected">Chrome Extension</span>，直接选中。</p><div class="line" style="width:75%"></div></article><div class="menu"><div class="item">复制</div><div class="item">在网页中查找</div><div class="sep"></div><div class="item active"><img src="${iconData}">搜索“Chrome Extension”<span class="arrow">›</span></div></div><aside class="result"><strong>选择搜索网站</strong><div class="pill"></div><div class="pill"></div><div class="pill"></div></aside></section></body></html>
  `, { waitUntil: 'load' });
  await page.screenshot({ path: path.join(outputDir, 'screenshot-01-context-search.png'), type: 'png' });
}

try {
  await renderPromo('promo-small-440x280.png', 440, 280);
  await renderPromo('promo-marquee-1400x560.png', 1400, 560);
  await renderWorkflowShot();
  await renderStoreShot('screenshot-02-custom-sites.png', '搜索网站由你定义', '添加常用搜索入口，支持 {query} 占位符与中文关键词。', optionsShot);
  await renderStoreShot('screenshot-03-multi-site.png', '多个网站，一次选择', '配置多个入口时，ContextSeek 会展示清晰的网站选择页。', previewShot, { accent: '#7a4edb' });
  await renderStoreShot('screenshot-04-preview-modes.png', '预览方式灵活可选', '默认关闭；需要时可启用 iframe 或临时窗口截图预览。', optionsShot, { objectPosition: 'center bottom', accent: '#ef6f6f' });
  await renderStoreShot('screenshot-05-backup.png', '轻松备份与恢复', '把网站配置保存为本地 JSON 存档，迁移浏览器更轻松。', optionsShot, { objectPosition: 'center bottom', accent: '#23834d' });
} finally {
  await browser.close();
  server.close();
}

console.log(`Generated Chrome Web Store assets in ${outputDir}`);
