import {mkdir,copyFile,cp,rm} from 'node:fs/promises';
await rm('dist',{recursive:true,force:true});
await mkdir('dist',{recursive:true});
for(const file of ['index.html','pilot-submit.js','caribbean-beverage-co-packer.html','payment-success.html','privacy.html','robots.txt','sitemap.xml'])await copyFile(file,`dist/${file}`);
await cp('assets','dist/assets',{recursive:true});
