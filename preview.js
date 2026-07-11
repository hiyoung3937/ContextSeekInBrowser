import { makeSearchUrl } from './shared.js';

const query = new URLSearchParams(location.search).get('query')?.trim() || '';
document.querySelector('#query').textContent = query;

const { sites = [], previewEnabled = false, previewMode = 'iframe' } = await chrome.storage.sync.get(['sites', 'previewEnabled', 'previewMode']);
const destinations = sites.map((site) => ({ ...site, target: makeSearchUrl(site.url, query) }));
const cards = document.querySelector('#cards');

function createCard(destination) {
  const url = new URL(destination.target);
  const card = document.createElement('article');
  card.className = 'search-card';
  card.innerHTML = `
    <div class="site-meta">
      <div class="site-identity"><img alt=""><div><h2></h2><p></p></div></div>
      <a class="open-mark" target="_blank">打开 ↗</a>
    </div>
    <div class="site-preview">
      <div class="preview-status"><span class="spinner"></span><b>正在加载预览</b><small></small></div>
    </div>`;
  card.querySelector('.site-identity img').src = `chrome-extension://${chrome.runtime.id}/_favicon/?pageUrl=${encodeURIComponent(url.origin)}&size=32`;
  card.querySelector('h2').textContent = destination.name;
  card.querySelector('.site-identity p').textContent = url.hostname;
  card.querySelector('.open-mark').href = destination.target;
  cards.append(card);
  if (!previewEnabled) {
    card.classList.add('preview-disabled');
    card.querySelector('.site-preview').remove();
  }
  return card;
}

function loadIframePreview(card, destination) {
  const preview = card.querySelector('.site-preview');
  const iframe = document.createElement('iframe');
  iframe.className = 'iframe-preview';
  iframe.title = `${destination.name} 搜索结果预览`;
  iframe.tabIndex = -1;
  iframe.src = destination.target;
  iframe.addEventListener('load', () => preview.classList.add('is-ready'));
  preview.querySelector('small').textContent = '部分网站可能禁止 iframe 预览';
  preview.append(iframe);
}

async function loadScreenshotPreview(card, destination) {
  const preview = card.querySelector('.site-preview');
  preview.querySelector('small').textContent = '临时窗口会自动加载，截图后立即返回';
  try {
    const result = await chrome.runtime.sendMessage({ type: 'capture-preview', url: destination.target });
    if (!result?.image) throw new Error(result?.error || '截图失败');
    const image = document.createElement('img');
    image.className = 'preview-image';
    image.alt = `${destination.name} 真实网页截图`;
    image.src = result.image;
    preview.append(image);
    preview.classList.add('is-ready');
  } catch {
    preview.classList.add('is-error');
    preview.querySelector('.preview-status').innerHTML = '<b>截图生成失败</b><small>点击右上角“打开”仍可访问</small>';
  }
}

for (const destination of destinations) {
  const card = createCard(destination);
  if (previewEnabled) {
    if (previewMode === 'screenshot') loadScreenshotPreview(card, destination);
    else loadIframePreview(card, destination);
  }
}

document.querySelector('#open-all').addEventListener('click', async () => {
  await Promise.all(destinations.map(({ target }) => chrome.tabs.create({ url: target })));
});
