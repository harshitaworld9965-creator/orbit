import {readFileSync, readdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const manifest=JSON.parse(readFileSync('dist/manifest.webmanifest','utf8'));
assert.equal(manifest.display,'standalone');assert.equal(manifest.start_url,'/');
assert.ok(manifest.icons.some(i=>i.purpose==='maskable'));
const sw=readFileSync('dist/sw.js','utf8');for(const name of readdirSync('dist/assets').filter(x=>/\.(js|css)$/.test(x)))assert.ok(sw.includes(name),`Missing offline shell asset: ${name}`);
assert.ok(sw.includes('index.html'));assert.ok(!sw.includes('supabase.co'),'Do not cache authenticated Supabase responses in service worker');
console.log('Manifest, maskable icon and full application-shell precache verified. Authenticated cloud requests remain network-only.');
