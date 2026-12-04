import {readFileSync} from "node:fs";
import {gzipSync} from "node:zlib";
const before=JSON.parse(readFileSync("/tmp/aw-map-lock-before.json","utf8")),after=JSON.parse(readFileSync("package-lock.json","utf8"));
const changed=Object.fromEntries(Object.entries(after.packages).filter(([k,v])=>JSON.stringify(before.packages[k])!==JSON.stringify(v)));
const removed=Object.keys(before.packages).filter(k=>!(k in after.packages));
const packed=gzipSync(JSON.stringify({changed,removed})).toString("base64");
let i=0; for(let at=0;at<packed.length;at+=280) console.log("AW_LOCK_"+String(i++).padStart(3,"0")+" "+packed.slice(at,at+280));
