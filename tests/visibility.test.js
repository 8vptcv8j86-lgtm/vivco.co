import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(path,'utf8');
const root='https://www.vivco.co/';
const page='caribbean-beverage-co-packer.html';
const guide=read(page);
const home=read('index.html');

test('all public sitemap pages use self-canonicals and permit indexing',()=>{
  const urls=[...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
  assert.deepEqual(urls.sort(),[root,root+page,root+'privacy.html'].sort());
  for(const url of urls){
    const src=read(url.slice(root.length)||'index.html');
    assert.ok(src.includes('<link rel="canonical" href="'+url+'">'));
    assert.doesNotMatch(src,/noindex/i);
  }
  assert.match(read('payment-success.html'),/noindex/);
  assert.ok(read('robots.txt').includes('Sitemap: '+root+'sitemap.xml'));
});
test('buyers can find the guide and reach the existing pilot form without scripts',()=>{
  assert.ok(home.includes('href="/'+page+'"'));
  assert.match(guide,/href="\/#pilot-fit"/);
  for(const [,anchor] of guide.matchAll(/href="\/#([^"]+)"/g)) assert.ok(home.includes('id="'+anchor+'"'));
  for(const id of ['leadForm','intake']) assert.ok(home.includes('<form id="'+id+'"'));
  for(const path of ['/assets/site.js','/pilot-submit.js']) assert.ok(home.includes('src="'+path+'"'));
  for(const html of [home,guide]){
    assert.equal(html.match(/<h1\b/g).length,1);
    const entity=JSON.parse(html.match(/application\/ld\+json">([^<]+)</)[1]);
    assert.equal((entity.provider||entity).url,root);
  }
});
test('published comparison matches the illustrated order and break-even freight',()=>{
  const A=3000*3*120/100, B=2000*3*145/100+300;
  for(const number of [A,B+1200,A-B-1200,A-B])assert.ok(guide.includes('$'+number.toLocaleString('en-US')));
});
