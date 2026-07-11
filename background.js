const MENU_ID = "search-selected-text";
const DEFAULT_SITES = [
  { name: "Google", url: "https://www.google.com/search?q={query}" },
];

// 创建右键菜单。策划可直接修改 title 调整菜单显示文案。
async function createContextMenu() {
  await chrome.contextMenus.removeAll();
  chrome.contextMenus.create({
    id: MENU_ID,
    title: "搜索“%s”",
    contexts: ["selection"],
  });
}

chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  if (reason === "install") {
    const { sites } = await chrome.storage.sync.get("sites");
    if (!Array.isArray(sites) || sites.length === 0) {
      await chrome.storage.sync.set({ sites: DEFAULT_SITES });
    }
    const { previewMode } = await chrome.storage.sync.get("previewMode");
    if (!previewMode) await chrome.storage.sync.set({ previewMode: "iframe" });
    const { previewEnabled } = await chrome.storage.sync.get("previewEnabled");
    if (typeof previewEnabled !== "boolean") {
      await chrome.storage.sync.set({ previewEnabled: false });
    }
  }
  await createContextMenu();
});

chrome.runtime.onStartup.addListener(createContextMenu);

// 把选中的文字放入 {query}；没有占位符时，自动追加到网址末尾。
function makeSearchUrl(template, selectedText) {
  const query = encodeURIComponent(selectedText.trim());
  if (template.includes("{query}")) {
    return template.replaceAll("{query}", query);
  }
  if (template.endsWith("/")) return `${template}${query}/`;
  if (template.endsWith("=")) return `${template}${query}`;
  if (template.includes("?")) return `${template}&q=${query}`;
  return `${template}/${query}`;
}

async function waitForTab(tabId, timeout = 12000) {
  // 监听器注册前页面可能已经加载完成，先读取一次当前状态。
  const currentTab = await chrome.tabs.get(tabId).catch(() => null);
  if (currentTab?.status === "complete") return;
  return new Promise((resolve) => {
    const timer = setTimeout(finish, timeout);
    function finish() {
      clearTimeout(timer);
      chrome.tabs.onUpdated.removeListener(onUpdated);
      resolve();
    }
    function onUpdated(updatedId, changeInfo) {
      if (updatedId === tabId && changeInfo.status === "complete") finish();
    }
    chrome.tabs.onUpdated.addListener(onUpdated);
  });
}

// iframe 常被网站安全策略禁止，因此使用临时窗口截取真实搜索结果。
async function capturePreviews(urls) {
  if (!urls.length) return [];
  let captureWindow;
  let previousWindow;
  try {
    previousWindow = await chrome.windows.getLastFocused().catch(() => null);
    const left = Number.isFinite(previousWindow?.left) && Number.isFinite(previousWindow?.width)
      ? previousWindow.left + Math.max(20, previousWindow.width - 920)
      : undefined;
    const top = Number.isFinite(previousWindow?.top) && Number.isFinite(previousWindow?.height)
      ? previousWindow.top + Math.max(20, previousWindow.height - 660)
      : undefined;
    captureWindow = await chrome.windows.create({
      url: urls[0],
      type: "popup",
      // 截图前保持激活，避免部分网站在后台暂停渲染并等待用户点击。
      focused: true,
      width: 900,
      height: 640,
      left,
      top,
    });
    const tabId = captureWindow.tabs[0].id;
    const results = [];
    for (let index = 0; index < urls.length; index += 1) {
      if (index > 0) await chrome.tabs.update(tabId, { url: urls[index] });
      await waitForTab(tabId);
      // 扩大页面的有效视野，并隐藏目标页面自身的滚动条，改善缩略图布局。
      await chrome.tabs.setZoom(tabId, 0.8).catch(() => {});
      await chrome.scripting.insertCSS({
        target: { tabId },
        css: "html { scrollbar-width: none !important; } html::-webkit-scrollbar, body::-webkit-scrollbar { display: none !important; }",
      }).catch(() => {});
      await new Promise((resolve) => setTimeout(resolve, 700));
      try {
        const image = await chrome.tabs.captureVisibleTab(captureWindow.id, {
          format: "jpeg",
          quality: 50,
        });
        results.push({ image });
      } catch (error) {
        results.push({ error: error.message });
      }
    }
    return results;
  } finally {
    if (captureWindow?.id) await chrome.windows.remove(captureWindow.id).catch(() => {});
    if (previousWindow?.id) {
      await chrome.windows.update(previousWindow.id, { focused: true }).catch(() => {});
    }
  }
}

function readMeta(html, property) {
  const escaped = property.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patterns = [
    new RegExp(`<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']*)["']`, "i"),
    new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+(?:property|name)=["']${escaped}["']`, "i"),
  ];
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match) return match[1].trim();
  }
  return "";
}

function cleanText(value) {
  return value
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

// 默认预览只读取公开页面信息，不创建标签页或窗口。
async function fetchMetadata(target) {
  try {
    const response = await fetch(target, {
      credentials: "omit",
      redirect: "follow",
      signal: AbortSignal.timeout(10000),
    });
    const html = (await response.text()).slice(0, 750000);
    const finalUrl = response.url || target;
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const title = cleanText(readMeta(html, "og:title") || titleMatch?.[1] || "");
    const description = cleanText(
      readMeta(html, "og:description") || readMeta(html, "description") || "",
    );
    const rawImage = readMeta(html, "og:image") || readMeta(html, "twitter:image");
    let image = "";
    if (rawImage) {
      try { image = new URL(rawImage, finalUrl).href; } catch {}
    }
    return { title, description, image, finalUrl, ok: response.ok };
  } catch (error) {
    return { error: error.message, finalUrl: target };
  }
}

async function getCachedScreenshot(url) {
  const { screenshotCache = {} } = await chrome.storage.session.get("screenshotCache");
  const cached = screenshotCache[url];
  if (cached && Date.now() - cached.savedAt < 30 * 60 * 1000) return cached.image;
  return "";
}

async function cacheScreenshot(url, image) {
  const { screenshotCache = {} } = await chrome.storage.session.get("screenshotCache");
  const freshEntries = Object.entries(screenshotCache)
    .filter(([, value]) => Date.now() - value.savedAt < 30 * 60 * 1000)
    .slice(-11);
  const nextCache = Object.fromEntries(freshEntries);
  nextCache[url] = { image, savedAt: Date.now() };
  await chrome.storage.session.set({ screenshotCache: nextCache });
}

// 多个网站同时请求截图时依次处理，避免多个临时窗口争抢焦点。
let captureQueue = Promise.resolve();

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "fetch-metadata") {
    Promise.all(message.urls.map(fetchMetadata)).then(sendResponse);
    return true;
  }
  if (message?.type === "capture-preview") {
    captureQueue = captureQueue.catch(() => {}).then(async () => {
      const cached = await getCachedScreenshot(message.url);
      if (cached) return { image: cached, cached: true };
      const [result] = await capturePreviews([message.url]);
      if (result?.image) await cacheScreenshot(message.url, result.image);
      return result;
    });
    captureQueue.then(sendResponse).catch((error) => sendResponse({ error: error.message }));
    return true;
  }
  return false;
});

chrome.contextMenus.onClicked.addListener(async (info) => {
  if (info.menuItemId !== MENU_ID || !info.selectionText?.trim()) return;

  const { sites = DEFAULT_SITES } = await chrome.storage.sync.get("sites");
  const validSites = sites.filter((site) => site?.name && site?.url);

  if (validSites.length === 0) {
    await chrome.runtime.openOptionsPage();
    return;
  }

  if (validSites.length === 1) {
    await chrome.tabs.create({
      url: makeSearchUrl(validSites[0].url, info.selectionText),
    });
    return;
  }

  const params = new URLSearchParams({ query: info.selectionText });
  await chrome.tabs.create({ url: chrome.runtime.getURL(`preview.html?${params}`) });
});
