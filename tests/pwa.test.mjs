import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';
const root=new URL('../',import.meta.url);
const manifest=JSON.parse(await readFile(new URL('manifest.webmanifest',root),'utf8'));
const html=await readFile(new URL('index.html',root),'utf8');
test('manifest has PWA identity, standalone scope and colours matching the page',()=>{
 assert.equal(manifest.name,'plus+ Football');assert.equal(manifest.short_name,'plus+');
 assert.equal(manifest.display,'standalone');assert.equal(manifest.start_url,'/');assert.equal(manifest.scope,'/');
 const theme=html.match(/name="theme-color" content="([^"]+)"/)[1].toLowerCase();
 assert.match(theme,/^#[0-9a-f]{6}$/);
 assert.equal(manifest.theme_color.toLowerCase(),theme);
 assert.equal(manifest.background_color.toLowerCase(),theme);
});
test('branded PNG icons have valid signatures and exact dimensions',async()=>{
 for(const [path,size] of [['icons/icon-192.png',192],['icons/icon-512.png',512],['icons/apple-touch-icon.png',180],['icons/plus-football-192-v2.png',192],['icons/plus-football-512-v2.png',512],['icons/apple-touch-icon-plus-football-v2.png',180]]){
  const b=await readFile(new URL(path,root));assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(b.readUInt32BE(16),size);assert.equal(b.readUInt32BE(20),size);
 }
 for(const size of [192,512])assert(manifest.icons.some(icon=>icon.sizes===size+'x'+size&&icon.type==='image/png'));
});
test('Safari and manifest reference versioned wordmark icons; old URLs stay compatible',async()=>{
 assert.equal((html.match(/rel="apple-touch-icon"/g)||[]).length,1);
 assert(html.includes('href="/icons/apple-touch-icon-plus-football-v2.png"'));
 assert.match(html,/href="manifest\.webmanifest\?v=[\w-]+"/);
 for(const [path,alias] of [['apple-touch-icon-plus-football-v2.png','apple-touch-icon.png'],['plus-football-192-v2.png','icon-192.png'],['plus-football-512-v2.png','icon-512.png']]){
  assert.deepEqual(await readFile(new URL('icons/'+path,root)),await readFile(new URL('icons/'+alias,root)));
 }
 assert.deepEqual(manifest.icons.map(icon=>icon.src),['/icons/plus-football-192-v2.png','/icons/plus-football-512-v2.png']);
 const brand=await readFile(new URL('icons/plus-football-brand.svg',root),'utf8');
 assert(brand.includes('font-style="italic"'));assert(brand.includes('>plus</text>'));assert(brand.includes('>+</text>'));assert(brand.includes('>FOOTBALL</text>'));
});
test('iOS installation metadata and safe viewport are present',()=>{
 for(const text of ['viewport-fit=cover','apple-mobile-web-app-capable','apple-mobile-web-app-status-bar-style','apple-touch-icon','180x180','Add to Home Screen','installGuide'])assert(html.includes(text),text);
});
test('API gateway keeps the key server-side and calls only API-Football',async()=>{
 const fn=await readFile(new URL('functions/api/football.js',root),'utf8');
 assert(fn.includes('env.API_FOOTBALL_KEY'));
 assert(fn.includes("'https://v3.football.api-sports.io/'"));
 const client=['app.js','news-data.js','match-data.js','match-centre.js','intelligence.js','pwa.js'];
 for(const f of client)assert(!/x-apisports-key|API_FOOTBALL_KEY/.test(await readFile(new URL(f,root),'utf8')),f);
});
test('cache revision is current, deterministic and limited to local public static files',async()=>{
 execFileSync(process.execPath,['scripts/update-pwa-cache.mjs','--check'],{cwd:root});
 const sw=await readFile(new URL('sw.js',root),'utf8');new vm.Script(sw);
 const paths=JSON.parse(sw.match(/^const ASSETS = (.*);$/m)[1]);
 assert(paths.includes('/offline.html')&&paths.includes('/app.js')&&paths.includes('/news-data.js'));
 assert(paths.every(path=>path.startsWith('/')&&!path.startsWith('//')&&!path.includes('/api/')&&!path.includes('/functions/')&&!path.includes('/workers/')));
 for(const path of paths)await readFile(new URL(path==='/'?'index.html':path.slice(1),root));
});
test('PWA controller script parses and uses explicit update activation',async()=>{
 const script=await readFile(new URL('pwa.js',root),'utf8');new vm.Script(script);
 assert(script.includes("updateViaCache: 'none'"));assert(script.includes("type: 'ACTIVATE_UPDATE'"));
});
