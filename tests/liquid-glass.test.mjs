import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const root=new URL('../',import.meta.url);
const read=p=>readFileSync(new URL(p,root),'utf8');
test('Glass is progressive, reduced motion aware and safe-area aware without JS scroll work',()=>{
 const css=read('liquid-glass.css');
 assert.match(css,/@supports.*backdrop-filter/);
 assert.match(css,/-webkit-backdrop-filter/);
 assert.match(css,/@media \(prefers-reduced-motion: reduce\)/);
 assert.match(css,/@media \(prefers-contrast: more\)/);
 assert.match(css,/safe-area-inset-bottom/);
 assert.doesNotMatch(css,/will-change|background-attachment:\s*fixed|@import/);
 const html=read('index.html');
 assert.equal((html.match(/class="nav-icon" aria-hidden="true"/g)||[]).length,4);
 assert.equal((html.match(/data-view=/g)||[]).length,4);
 assert(html.indexOf('styles.css')<html.indexOf('liquid-glass.css'),'glass layer loads after base styles');
});
