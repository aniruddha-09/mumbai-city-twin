// Counts how many buses run between each pair of neighbouring stops in every hour of a Wednesday.
// Usage: node scripts/bus-hops.mjs <unzipped GTFS folder> <output hops.json>
import fs from'fs';import rl from'readline';
const G=process.argv[2]+'/';
const csv=l=>{const o=[];let c='',q=false;for(const ch of l){if(ch=='"')q=!q;else if(ch==','&&!q){o.push(c);c=''}else c+=ch}o.push(c);return o};
const st=new Map();for(const l of fs.readFileSync(G+'stops.txt','utf8').split('\n').slice(1)){if(!l)continue;const a=csv(l);st.set(a[0],[a[1],+a[3],+a[2]])}
const wed=new Set();for(const l of fs.readFileSync(G+'calendar.txt','utf8').split('\n').slice(1)){const a=csv(l);if(a[3]=='1')wed.add(a[0])}
const ok=new Set();for(const l of fs.readFileSync(G+'trips.txt','utf8').split('\n').slice(1)){const a=csv(l);if(wed.has(a[1]))ok.add(a[2])}
const h=new Map();let pt='',ps='',ph=0;
for await(const l of rl.createInterface({input:fs.createReadStream(G+'stop_times.txt')})){const a=csv(l);if(a[0]=='trip_id'||!ok.has(a[0]))continue;const hr=parseInt(a[2])%24;if(a[0]==pt&&a[3]!=ps){const k=ps+'>'+a[3];let v=h.get(k);if(!v)h.set(k,v=new Uint16Array(24));v[ph]++}pt=a[0];ps=a[3];ph=hr}
fs.writeFileSync(process.argv[3],JSON.stringify({stops:[...st].filter(([,s])=>s[1]>72.74&&s[1]<73.08&&s[2]>18.87&&s[2]<19.33),hops:[...h].map(([k,v])=>[...k.split('>'),[...v]])}));
console.log(st.size,ok.size,h.size);
