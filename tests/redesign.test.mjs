import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
const js=await readFile(new URL('../app.js',import.meta.url),'utf8');
test('JavaScript parses and public API paths remain the same',()=>{new vm.Script(js);assert(js.includes("fetch('/api/football?endpoint=fixtures&date='"));assert(js.includes("https://www.thesportsdb.com/api/v1/json/123/"))});
test('only verified articles are rendered',()=>{
 assert.match(js,/news\.filter\(n=>n\.verified&&/);
 assert.match(js,/const published=news\.filter\(n=>n\.verified\)/);
});
test('navigation targets exist and local resources resolve',async()=>{for(const id of ['berita','skor','perlawanan','kedudukan','statistik','tentang'])assert(html.includes(`id="${id}"`));for(const file of ['styles.css','app.js','news-data.js']){assert(html.includes(file));await readFile(new URL('../'+file,import.meta.url))}});
test('styles provide reduced motion, safe areas and square editorial artwork',async()=>{const css=await readFile(new URL('../styles.css',import.meta.url),'utf8');assert(css.includes('prefers-reduced-motion:reduce'));assert(css.includes('safe-area-inset-top'));assert(css.includes('aspect-ratio:1/1'));assert(css.includes('object-fit:contain'))});
test('licensed archive photos are local WebP with alt text, licence, source and srcset',async()=>{
 const credits=JSON.parse(await readFile(new URL('../images/photo-credits.json',import.meta.url),'utf8'));
 const news=vm.runInNewContext(await readFile(new URL('../news-data.js',import.meta.url),'utf8')+';news');
 assert(credits.length>0);
 for(const credit of credits){const n=news.find(n=>n.id===credit.articleId);assert(n,'article '+credit.articleId);
  assert(n.image.startsWith('images/')&&n.image.endsWith('.webp'));
  assert(n.photo.alt.length>20);
  assert(n.photo.sourceUrl.startsWith('https://commons.wikimedia.org/wiki/File:'));
  assert(n.photo.licenseUrl.startsWith('https://creativecommons.org/licenses/'));
  assert(n.photo.author&&n.photo.srcset);assert.equal(credit.localPath,n.image);
  for(const path of [credit.localPath,credit.responsivePath]){const bytes=await readFile(new URL('../'+path,import.meta.url));assert.equal(bytes.subarray(0,4).toString(),'RIFF');assert.equal(bytes.subarray(8,12).toString(),'WEBP')}
 }
});
test('share previews use an absolute 1200x630 image that exists locally',async()=>{
 const m=html.match(/property="og:image" content="https:\/\/plusfootball\.pages\.dev\/([^"]+)"/);assert(m,'og:image');
 const b=await readFile(new URL('../'+m[1],import.meta.url));assert.equal(b.readUInt32BE(16),1200);assert.equal(b.readUInt32BE(20),630);
 for(const p of ['og:title','og:description','og:url'])assert(html.includes(`property="${p}"`),p);
 assert(html.includes('name="twitter:card" content="summary_large_image"'));
});
test('featured story is drawn from the newest articles, not an old photo story',()=>{
 assert.match(js,/const featured=published\.slice\(0,5\)\.find\(n=>n\.image\)\|\|latest/);
});
test('articles have shareable links, share buttons and related stories',()=>{
 assert(js.includes("history.pushState({article:id"));assert(js.includes("'#berita-'+id"));
 assert(js.includes("https://wa.me/?text="));assert(js.includes('navigator.share'));
 for(const id of ['shareArticle','whatsappArticle','modalRelated','relatedList','loadMore'])assert(html.includes(`id="${id}"`),id);
});
test('fresh badge date parser understands Malay month names',()=>{
 const src=js.slice(js.indexOf('const MONTHS='),js.indexOf('function isFresh'));
 const newsDay=vm.runInNewContext(src+';newsDay');
 assert.equal(newsDay('21 Dis 2026'),Date.UTC(2026,11,21));assert.equal(newsDay('5 Ogo 2026'),Date.UTC(2026,7,5));
 assert.equal(newsDay('Artikel contoh'),null);
});
