// Durable checks for news-data.js. These describe rules every article must
// follow, so adding or editing news does not break the suite.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, access} from 'node:fs/promises';
import vm from 'node:vm';
const root=new URL('../',import.meta.url);
const source=await readFile(new URL('news-data.js',root),'utf8');
const news=vm.runInNewContext(source+';news');
const categories=['Malaysia','EPL','UCL','Antarabangsa'];

test('news-data.js parses and holds a non-empty list',()=>{
 new vm.Script(source);
 assert(Array.isArray(news)&&news.length>0);
});
test('article ids are unique integers',()=>{
 assert(news.every(n=>Number.isInteger(n.id)));
 assert.equal(new Set(news.map(n=>n.id)).size,news.length);
});
test('every article uses a category that has a filter button',async()=>{
 const app=await readFile(new URL('app.js',root),'utf8');
 const html=await readFile(new URL('index.html',root),'utf8');
 for(const c of categories){assert(app.includes(`'${c}'`),c);assert(html.includes(`data-nav="${c}"`),c)}
 for(const n of news)assert(categories.includes(n.category),`id ${n.id}: "${n.category}"`);
});
test('published articles have title, summary, body, date and source',()=>{
 for(const n of news.filter(n=>n.verified)){
  for(const key of ['title','summary','date','source'])assert(typeof n[key]==='string'&&n[key].trim(),`id ${n.id}: ${key}`);
  assert(Array.isArray(n.content)&&n.content.length>0,`id ${n.id}: content`);
 }
});
test('published articles cite at least one https source link',()=>{
 const legacy=new Set([17]); // cites Sofascore by name only
 for(const n of news.filter(n=>n.verified&&!legacy.has(n.id)))
  assert(n.content.some(p=>/https:\/\/\S+/.test(p)),`id ${n.id}: no source URL`);
});
test('local article images exist and photos carry alt text and credit',async()=>{
 for(const n of news){
  if(n.image&&!/^https:/.test(n.image))await access(new URL(n.image,root));
  if(n.photo){
   assert(n.photo.alt&&n.photo.alt.length>10,`id ${n.id}: alt`);
   assert(n.photo.author,`id ${n.id}: author`);
   for(const part of n.photo.srcset.split(',')){const file=part.trim().split(/\s+/)[0];if(!/^https:/.test(file))await access(new URL(file,root))}
  }
 }
});
test('news loads before the app script',async()=>{
 const html=await readFile(new URL('index.html',root),'utf8');
 assert(html.indexOf('src="news-data.js"')>-1);
 assert(html.indexOf('src="news-data.js"')<html.indexOf('src="app.js"'));
});
