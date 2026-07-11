import assert from 'node:assert/strict';
import fs from 'node:fs';

// 直接载入共享逻辑，确保测试的就是插件页面实际使用的代码。
const source = fs.readFileSync(new URL('./shared.js', import.meta.url), 'utf8');
const moduleUrl = `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`;
const { makeSearchUrl, normalizeSite } = await import(moduleUrl);

assert.equal(
  makeSearchUrl('https://www.baidu.com/s?wd={query}', '加滤镜了的'),
  'https://www.baidu.com/s?wd=%E5%8A%A0%E6%BB%A4%E9%95%9C%E4%BA%86%E7%9A%84',
);
assert.equal(makeSearchUrl('https://example.com/search/', 'hello world'), 'https://example.com/search/hello%20world/');
assert.equal(makeSearchUrl('https://jable.tv/search/', '波多野结衣'), 'https://jable.tv/search/%E6%B3%A2%E5%A4%9A%E9%87%8E%E7%BB%93%E8%A1%A3/');
assert.equal(makeSearchUrl('https://example.com/?q=', 'hello'), 'https://example.com/?q=hello');
assert.equal(normalizeSite({ name: '', url: 'https://example.com/?q={query}' }, 0).name, 'example.com');
assert.throws(() => normalizeSite({ name: '错误网址', url: 'javascript:alert(1)' }, 0), /只支持/);

JSON.parse(fs.readFileSync(new URL('./manifest.json', import.meta.url), 'utf8'));
console.log('全部逻辑测试通过');
