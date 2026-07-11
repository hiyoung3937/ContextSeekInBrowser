import { normalizeSite } from './shared.js';

const list = document.querySelector('#site-list');
const template = document.querySelector('#site-row-template');
const status = document.querySelector('#status');

function addRow(site = { name: '', url: '' }) {
  const row = template.content.firstElementChild.cloneNode(true);
  row.querySelector('.site-name').value = site.name;
  row.querySelector('.site-url').value = site.url;
  row.querySelector('.remove-site').addEventListener('click', () => {
    row.remove();
    if (!list.children.length) addRow();
  });
  list.append(row);
}

function replaceRows(sites) {
  list.replaceChildren();
  sites.forEach(addRow);
}

function showStatus(message, type = 'success') {
  status.textContent = message;
  status.className = type;
}

function readSitesFromRows() {
  const rows = [...list.querySelectorAll('.site-row')];
  const rawSites = rows.map((row) => ({
    name: row.querySelector('.site-name').value,
    url: row.querySelector('.site-url').value,
  })).filter((site) => site.url.trim());
  if (!rawSites.length) throw new Error('请至少填写一个网址');
  return rawSites.map(normalizeSite);
}

async function load() {
  const { sites = [], previewEnabled = false, previewMode = 'iframe' } = await chrome.storage.sync.get(['sites', 'previewEnabled', 'previewMode']);
  (sites.length ? sites : [{ name: '', url: '' }]).forEach(addRow);
  document.querySelector('#preview-enabled').checked = previewEnabled;
  document.querySelector('#preview-mode').value = previewMode;
  document.querySelector('#preview-mode').disabled = !previewEnabled;
}

document.querySelector('#add-site').addEventListener('click', () => addRow());
document.querySelector('#save').addEventListener('click', async () => {
  status.className = '';
  try {
    const sites = readSitesFromRows();
    const previewEnabled = document.querySelector('#preview-enabled').checked;
    const previewMode = document.querySelector('#preview-mode').value;
    await chrome.storage.sync.set({ sites, previewEnabled, previewMode });
    showStatus('已保存');
  } catch (error) {
    showStatus(error.message, 'error');
  }
});

document.querySelector('#export-archive').addEventListener('click', () => {
  try {
    const sites = readSitesFromRows();
    const archive = {
      format: 'selected-text-search-archive',
      version: 1,
      exportedAt: new Date().toISOString(),
      sites,
      previewEnabled: document.querySelector('#preview-enabled').checked,
      previewMode: document.querySelector('#preview-mode').value,
    };
    const blob = new Blob([JSON.stringify(archive, null, 2)], { type: 'application/json' });
    const downloadUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = `搜索网站设置-${new Date().toLocaleDateString('sv-SE')}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
    showStatus('存档已导出');
  } catch (error) {
    showStatus(error.message, 'error');
  }
});

const archiveFile = document.querySelector('#archive-file');
document.querySelector('#import-archive').addEventListener('click', () => archiveFile.click());
archiveFile.addEventListener('change', async () => {
  const [file] = archiveFile.files;
  if (!file) return;
  try {
    const archive = JSON.parse(await file.text());
    if (archive?.format !== 'selected-text-search-archive' || archive?.version !== 1) {
      throw new Error('这不是有效的搜索设置存档');
    }
    if (!Array.isArray(archive.sites) || archive.sites.length === 0) {
      throw new Error('存档中没有搜索网站');
    }
    const sites = archive.sites.map(normalizeSite);
    const previewEnabled = archive.previewEnabled === true;
    const previewMode = ['iframe', 'screenshot'].includes(archive.previewMode) ? archive.previewMode : 'iframe';
    await chrome.storage.sync.set({ sites, previewEnabled, previewMode });
    replaceRows(sites);
    document.querySelector('#preview-enabled').checked = previewEnabled;
    document.querySelector('#preview-mode').value = previewMode;
    document.querySelector('#preview-mode').disabled = !previewEnabled;
    showStatus(`已恢复 ${sites.length} 个搜索网站`);
  } catch (error) {
    showStatus(`导入失败：${error.message}`, 'error');
  } finally {
    archiveFile.value = '';
  }
});

document.querySelector('#preview-enabled').addEventListener('change', (event) => {
  document.querySelector('#preview-mode').disabled = !event.target.checked;
});

load();
