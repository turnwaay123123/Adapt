'use strict';
const fs=require('node:fs');
const path=require('node:path');
// Explicit allowlist: server source, .env, and private files never become assets.
const output=path.join(__dirname,'public');
fs.mkdirSync(output,{recursive:true});
const assets=['index.html','app.js','styles.css','storage.js','daily.js'];
// Fail instead of publishing an unexpected file left in the output directory.
for(const name of fs.readdirSync(output))if(!assets.includes(name))throw Error('Unexpected build output; review public/ before publishing.');
for(const name of assets)fs.copyFileSync(path.join(__dirname,name),path.join(output,name));
console.log('Built 5 public assets. Server code and credentials are excluded.');
