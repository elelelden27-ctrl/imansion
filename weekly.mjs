// Kirim klasemen mingguan iMANSION ke Discord (dijalankan GitHub Actions)
import {readFileSync} from 'node:fs';
const hook=process.env.DISCORD_WEBHOOK||'';
const dry=process.env.DRY==='1';
if(!dry&&!/^https:\/\/(discord|discordapp)\.com\/api\/webhooks\/\d+\/[\w-]+$/.test(hook)){console.error('Secret DISCORD_WEBHOOK belum diisi / tidak valid');process.exit(1)}
const html=readFileSync('index.html','utf8');
const m=html.match(/<script[^>]*id="st"[^>]*>([\s\S]*?)<\/script>/);
if(!m){console.error('Data tidak ditemukan di index.html');process.exit(1)}
const S=JSON.parse(m[1]);
const num=(v,d)=>Number.isFinite(Number(v))?Number(v):d;
const cfg={tg:Math.max(1,num(S.cfg?.tg,100)),ev:Math.min(-1,num(S.cfg?.ev,-30)),st:{h:num(S.cfg?.st?.h,0),s:num(S.cfg?.st?.s,0)}};
const people=(S.people||[]).filter(p=>p&&p.n).map(p=>({id:String(p.id||'').replace(/[^\w-]/g,''),n:String(p.n),r:p.r=='h'?'h':'s',ph:num(p.ph,0),log:(p.log||[]).map(x=>[x[0],num(x[1],0),num(x[2],0)])}));
const RN={h:'Head Staff',s:'Staff'};
const tot=p=>(cfg.st[p.r]||0)+p.log.reduce((a,x)=>a+x[1],0);
const sg=v=>(v>0?'+':'')+v;
const stt=p=>{const t=tot(p);return t<=cfg.ev?'Evaluasi':t>=cfg.tg?'Target tercapai':t<0?'Peringatan':'Aman'};
const stI={'Evaluasi':'🔴','Target tercapai':'🏆','Peringatan':'🟡','Aman':'🟢'};
const repo=process.env.GITHUB_REPOSITORY||'',br=process.env.GITHUB_REF_NAME||'main';
const phUrl=p=>p.ph&&p.id?`https://raw.githubusercontent.com/${repo}/${br}/photos/${p.id}-${p.ph}.jpg`:'';
const pbar=t=>{const k=Math.max(0,Math.min(10,Math.round(t/cfg.tg*10)));return '▰'.repeat(k)+'▱'.repeat(10-k)+'  '+t+' / '+cfg.tg};
const now=Date.now(),c=now-6048e5;
const wk=p=>p.log.filter(x=>x[2]>c).reduce((a,x)=>a+x[1],0);
const fmt=t=>new Date(t).toLocaleDateString('id-ID',{day:'numeric',month:'short',timeZone:'Asia/Jakarta'});
const L=[...people].sort((a,b)=>tot(b)-tot(a));
if(!L.length){console.log('Belum ada orang, tidak ada yang dikirim');process.exit(0)}
const col=[0xFFD700,0xC0C0C0,0xCD7F32],nm=['JUARA 1','JUARA 2','JUARA 3'],em=['🥇','🥈','🥉'];
const E=[{title:'🏆 Klasemen Mingguan iMANSION',description:`Periode **${fmt(c)} – ${fmt(now)}**\nTarget **${cfg.tg}** poin`,color:0x2B2D31}];
L.slice(0,3).forEach((p,k)=>{const u=phUrl(p),t=tot(p);E.push({author:{name:`${em[k]} ${nm[k]}`},title:p.n,description:`**${t} poin** · ${RN[p.r]}\n${pbar(t)}\n📈 ${sg(wk(p))} minggu ini`,color:col[k],...(u?(k==0?{image:{url:u}}:{thumbnail:{url:u}}):{})})});
const rest=L.slice(3,18).map((p,i)=>`${i+4}. **${p.n}** — ${tot(p)} ${stI[stt(p)]} (${sg(wk(p))})`).join('\n');
const ev=L.filter(p=>stt(p)=='Evaluasi').map(p=>p.n).join(', '),tg=L.filter(p=>stt(p)=='Target tercapai').map(p=>p.n).join(', '),f=[];
if(tg)f.push({name:'🏆 Target tercapai',value:tg.slice(0,1000)});
if(ev)f.push({name:'🔴 Perlu evaluasi',value:ev.slice(0,1000)});
if(rest||f.length)E.push({description:rest||undefined,color:0x2B2D31,fields:f});
E[E.length-1].footer={text:'iMANSION · Sistem Poin · otomatis tiap Minggu'};
E[E.length-1].timestamp=new Date().toISOString();
const body={username:'iMANSION Poin',embeds:E};
if(dry){console.log(JSON.stringify(body,null,1));process.exit(0)}
const r=await fetch(hook,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
if(!r.ok){console.error('Discord menolak:',r.status,await r.text());process.exit(1)}
console.log('Terkirim ke Discord');
