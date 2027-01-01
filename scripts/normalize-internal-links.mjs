import fs from "node:fs";
import path from "node:path";
const hosts={"pipheroes/pipheroes-id":["id.pipheroes.com","idd.pipheroes.com"],"pipheroes/pipheroes-en":["en.pipheroes.com","enn.pipheroes.com"],"pipheroes/pipheroes-my":["my.pipheroes.com","myy.pipheroes.com"]};
const allowedHosts=hosts[process.env.GITHUB_REPOSITORY??""];
if(!allowedHosts)throw new Error("Unsupported repository");
function normalize(html){return html.replace(/<a\b[^>]*>/gi,tag=>tag.replace(/\bhref=(["'])(https?:\/\/[^"']+)\1/i,(attr,q,value)=>{let url;try{url=new URL(value)}catch{return attr}if(!allowedHosts.includes(url.hostname.toLowerCase()))return attr;return `href=${q}${url.pathname||"/"}${url.search}${url.hash}${q}`}))}
let changed=0;
function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory()){if(![".git","node_modules"].includes(e.name))walk(p)}else if(e.isFile()&&e.name.endsWith(".html")){const old=fs.readFileSync(p,"utf8"),next=normalize(old);if(old!==next){fs.writeFileSync(p,next);changed++}}}}
walk(".");
console.log(`Normalized internal anchor URLs in ${changed} HTML files.`);
