export function normalizeSite(raw, index) {
  const url = raw.url.trim();
  let parsed;
  try {
    // 校验时临时替换占位符，保存时仍保留 {query}。
    parsed = new URL(url.replaceAll("{query}", "test"));
  } catch {
    throw new Error(`第 ${index + 1} 行的网址格式不正确`);
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error(`第 ${index + 1} 行只支持 http 或 https 网址`);
  }
  return {
    name: raw.name.trim() || parsed.hostname.replace(/^www\./, ""),
    url,
  };
}

export function makeSearchUrl(template, selectedText) {
  const query = encodeURIComponent(selectedText.trim());
  if (template.includes("{query}")) return template.replaceAll("{query}", query);
  // 路径式搜索通常要求 /search/关键词/，例如 jable.tv。
  if (template.endsWith("/")) return `${template}${query}/`;
  // 输入 https://example.com/?q= 这类网址时，直接补在等号后面。
  if (template.endsWith("=")) return `${template}${query}`;
  if (template.includes("?")) return `${template}&q=${query}`;
  return `${template}/${query}`;
}
