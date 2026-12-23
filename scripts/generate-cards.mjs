import {readFile, writeFile, mkdir, rename} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {fetchCalendar, normalize, summarize, DAY} from './contributions.mjs';
import {SOCIALS, PRIMARY_SOCIALS, createSocialBadge} from './social-badges.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const config = JSON.parse(await readFile(join(root,'profile.config.json'),'utf8'));
const dataPath = join(root,'contributions.json');
const offline=process.argv.includes('--offline');
if (!/^[a-z\d][a-z\d-]{0,38}$/i.test(config.username)) throw Error('Invalid GitHub username');
if (new Set(config.projects.map(p=>p.repo)).size!==config.projects.length || config.projects.some(p=>! /^[\w.-]+$/.test(p.repo))) throw Error('Invalid project repos');
const calendar = offline
  ? await readFile(dataPath,'utf8').then(JSON.parse).then(d=>normalize(d.days,d.source,d.fetchedAt))
  : await fetchCalendar(config.username,process.env.GITHUB_GRAPHQL_TOKEN || '');
const stats = summarize(calendar);
const C = {bg:'#0D1117',card:'#161B22',line:'#3D392B',gold:'#D4AF37',light:'#F5D979',text:'#F0F6FC',muted:'#A6B0BC',soft:'#21262D'};
const palette=[C.soft,'#4C3C15','#80641F','#B48B2B',C.gold];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const rect=(x,y,w,h,fill,rx=0,stroke='none')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${stroke}"/>`;
const line=(x1,y1,x2,y2,color=C.line)=>`<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${color}" fill="none"/>`;
const txt=(x,y,str,size=16,fill=C.text,weight=400,anchor='start',mono=false)=>`<text x="${x}" y="${y}" font-family="${mono?'ui-monospace, SFMono-Regular, Consolas, monospace':'-apple-system, BlinkMacSystemFont, Segoe UI, Arial, sans-serif'}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">${esc(str)}</text>`;
const CSS = `
@keyframes enter {from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
@keyframes cellIn {from{opacity:0;transform:scale(.4)}72%{opacity:1;transform:scale(1.12)}to{opacity:1;transform:scale(1)}}
@keyframes barIn {from{transform:scaleY(0)}to{transform:scaleY(1)}}
@keyframes blink {0%,100%{opacity:1}50%{opacity:.35}}
@keyframes boot {0%,72%{opacity:1}100%{opacity:0;visibility:hidden}}
@keyframes fillBoot {from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes sweep {from{transform:translateX(-150px)}to{transform:translateX(950px)}}
.enter{animation:enter .65s cubic-bezier(.2,.75,.25,1) backwards}
.cell{transform-box:fill-box;transform-origin:center;animation:cellIn .46s ease-out backwards}
.bar{transform-box:fill-box;transform-origin:bottom;animation:barIn .8s cubic-bezier(.2,.75,.25,1) backwards}
.live{animation:blink 1.8s ease-in-out infinite}
.loader{opacity:0;animation:boot 1.65s ease forwards}
.progress{transform-box:fill-box;transform-origin:left;animation:fillBoot 1.15s cubic-bezier(.2,.8,.3,1) both}
.scan{animation:sweep 2s linear 1.4s backwards;opacity:.6}
.card-surface{transform-box:view-box;transform-origin:center;transition:transform .24s ease}
@media (hover:hover) and (prefers-reduced-motion:no-preference){
  svg:hover .card-surface{transform:scale(1.02)}
}
@media(prefers-reduced-motion:reduce){.enter,.cell,.bar,.live,.progress,.scan{animation:none!important;opacity:1;transform:none}.loader,.scan{display:none}}
`;
const enter=(body,delay=0)=>`<g class="enter" style="animation-delay:${delay.toFixed(2)}s">${body}</g>`;
const head=(x,y,str,size=34,fill=C.text,italic=false,anchor='start')=>`<text x="${x}" y="${y}" font-family="Georgia, 'Times New Roman', serif" font-style="${italic?'italic':'normal'}" font-size="${size}" fill="${fill}" text-anchor="${anchor}">${esc(str)}</text>`;
const frame=(w,h)=>rect(.5,.5,w-1,h-1,C.bg,13,C.line);
const outer=(w,h,title,body)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title><style>${CSS}</style><g class="card-surface"><g transform="translate(${w*.015} ${h*.015}) scale(.97)">${frame(w,h)}${body}</g></g></svg>\n`;
const label=(x,y,s)=>txt(x,y,s,11,C.light,600,'start',true);
const subtitle=(x,y,s)=>txt(x,y,s,14,C.muted);
const nfmt=n=>new Intl.NumberFormat('en-US').format(n);
const files = {};
const socialLinks=JSON.parse(await readFile(join(root,'social-links.json'),'utf8'));
const put=(name,svg)=>files[name+'.svg']=svg;
const W=920;

// Independent custom animation and editorial-style artwork.
let finalHeader=enter(label(34,37,'FULL STACK DEVELOPER  /  INDIA')+
  `<circle class="live" cx="748" cy="33" r="4" fill="#D4AF37"/>`+
  txt(760,37,'BUILDING & LEARNING',11,C.muted,500,'start',true),1.30);
finalHeader+=enter(head(34,94,config.name,48)+head(34,139,'Engineering ideas into reality.',31,C.gold,true),1.52);
finalHeader+=enter(subtitle(34,174,config.tagline)+line(34,195,886,195)+txt(34,218,config.focus.join('   /   '),12,C.muted,500,'start',true),1.75);
let boot=rect(1,1,918,244,C.bg,13)+label(34,38,'MANOJ / DEV PROFILE')+
  txt(460,104,'Initializing profile...',24,C.text,500,'middle',true)+
  txt(460,131,'LOADING INTERFACE',11,C.muted,400,'middle',true)+
  rect(260,155,400,5,C.soft,2.5)+`<g class="progress">${rect(260,155,400,5,C.gold,2.5)}</g>`+
  txt(460,187,'MERN  •  BACKEND  •  AI',11,C.muted,400,'middle',true);
put('header',outer(W,246,config.name+' — '+config.role,finalHeader+`<g class="loader" aria-hidden="true">${boot}</g>`));

let stack=enter(head(32,52,'What I work with',36)+subtitle(34,75,'Technologies, tools and engineering practices'),.35);
config.stack.forEach((g,i)=>{
  const y=107+i*55;
  let row=label(34,y+20,g.title.toUpperCase())+line(34,y+44,886,y+44);
  let x=200;
  for(const item of g.items){
    const width=Math.max(78,item.length*7.8+30);
    row+=rect(x,y,width,32,C.card,6,C.line)+rect(x+11,y+12,6,6,C.gold,2)+txt(x+23,y+21,item,13,C.text,500);
    x+=width+10;
  }
  stack+=enter(row,.48+i*.14);
});
put('stack',outer(W,344,'Technical stack: '+config.stack.flatMap(g=>g.items).join(', '),stack));

const startMs=Date.parse(calendar.start+'T00:00:00Z');
const offset=new Date(startMs).getUTCDay();
const cell=13,pitch=16,x0=52,y0=99;
let heat=enter(head(30,46,'Progress, one day at a time',34)+subtitle(32,69,calendar.start+'  —  '+calendar.end)+txt(888,45,nfmt(stats.total)+' contributions',16,C.gold,600,'end'),.82);
let monthPrev='';
calendar.days.forEach((d,i)=>{
  const col=Math.floor((i+offset)/7),row=(i+offset)%7,x=x0+col*pitch,y=y0+row*pitch;
  const month=d.date.slice(0,7);
  if(month!==monthPrev) {
    if(i!==0 || Number(d.date.slice(8))<=23){
      const name=new Date(d.date+'T00:00:00Z').toLocaleString('en-US',{month:'short',timeZone:'UTC'});
      heat+=enter(txt(x,88,name,11,C.muted),1.8);
    }
    monthPrev=month;
  }
  heat+=`<g class="cell" style="animation-delay:${(1+col*.028+row*.026).toFixed(2)}s"><title>${d.date}: ${nfmt(d.count)} contribution${d.count===1?'':'s'}</title>${rect(x,y,cell,cell,palette[d.level],3,C.bg)}</g>`;
});
[['Mon',1],['Wed',3],['Fri',5]].forEach(([s,r])=>{heat+=txt(42,y0+r*pitch+11,s,11,C.muted,400,'end');});
let legend=subtitle(30,237,'GitHub data  /  daily refresh')+txt(756,237,'Less',12,C.muted,400,'end');
palette.forEach((p,i)=>legend+=rect(766+i*17,226,13,13,p,3));
heat+=enter(legend+txt(860,237,'More',12,C.muted),2.2);
put('heatmap',outer(W,258,'GitHub contribution calendar, '+nfmt(stats.total)+' contributions from '+calendar.start+' to '+calendar.end,heat));

// Draw true monthly totals for every month touched by the 365-day window.
// Partial boundary months are explicitly marked and reported without extrapolation.
const months = new Map();
for(const d of calendar.days){const key=d.date.slice(0,7);months.set(key,(months.get(key)||0)+d.count);}
const monthly=[...months.entries()];
const max=Math.max(1,...monthly.map(m=>m[1]));
let activity=enter(label(34,33,'CONTRIBUTION ACTIVITY  /  365 DAYS')+head(32,87,nfmt(stats.total),53)+head(45+nfmt(stats.total).length*28,87,'contributions',35,C.gold,true)+subtitle(34,114,'Real GitHub contribution counts by calendar month'),1.5);
const xStart=36, chartW=554, base=280, gap=8,bw=(chartW-(monthly.length-1)*gap)/monthly.length;
for(const [i,[month,total]] of monthly.entries()){
  const x=xStart+i*(bw+gap),h=total/max*122;
  const edge=(i===0 || i===monthly.length-1);
  const short=new Date(month+'-01T00:00:00Z').toLocaleString('en-US',{month:'short',timeZone:'UTC'});
  activity+=`<g class="bar" style="animation-delay:${(1.75+i*.065).toFixed(2)}s"><title>${month}: ${total} contributions</title>${rect(x,base-h,bw,h,total===max?C.gold:'#756022',3)}</g>`;
  activity+=enter(txt(x+bw/2,base-h-7,String(total),10,total===max?C.light:C.muted,500,'middle',true)+txt(x+bw/2,300,short+(edge?'*':''),10,C.muted,400,'middle',true),2.45);
}
activity+=line(32,280,595,280)+line(620,26,620,316);
const metrics=[['Active days',stats.active+' / 365'],['Current streak',stats.current+' day'+(stats.current===1?'':'s')],['Longest streak',stats.longest+' day'+(stats.longest===1?'':'s')],['Busiest day',stats.busiest?stats.busiest.count+' contributions':'None']];
metrics.forEach(([name,val],i)=>{
  const y=42+i*73;
  activity+=enter(label(650,y,name.toUpperCase())+head(650,y+34,val,i===3?24:29,C.text)+ (i<3?line(650,y+49,887,y+49):''),1.8+i*.15);
});
activity+=enter(txt(34,323,'* Boundary months may be partial',11,C.muted)+txt(888,323,'Updated '+calendar.fetchedAt.slice(0,10)+' UTC',10,C.muted,400,'end'),2.6);
put('activity',outer(W,343,'Activity statistics for '+calendar.start+' through '+calendar.end,activity));

put('title-projects',outer(W,83,'Featured projects',enter(head(32,50,'Selected work',37)+txt(888,48,'PROJECTS  /  GITHUB',11,C.muted,600,'end',true)+subtitle(34,72,'Experiments, tools and applications built from scratch'),.5)));
const wrap=(text,n)=>{const lines=[];let line='';for(const word of text.split(' ')){if(line&&(line+' '+word).length>n){lines.push(line);line=word;}else line+=(line?' ':'')+word;}if(line)lines.push(line);return lines;};
for(const [i,p] of config.projects.entries()){
  const titleLines=wrap(p.title,23);
  let body=rect(14,14,270,198,C.card,8,C.line)+label(28,37,p.category)+rect(28,49,24,2,C.gold,1);
  titleLines.forEach((l,j)=>body+=head(28,78+j*23,l,23));
  const desc=wrap(p.lines.join(' '),38).slice(0,3);
  desc.forEach((l,j)=>body+=txt(28,120+j*17,l,12,C.muted));
  body+=line(28,174,270,174)+txt(28,194,'View repository',11,C.light,600)+txt(270,194,'→',16,C.gold,600,'end');
  put('project-'+p.repo,outer(298,226,p.title+' — '+p.lines.join(' '),enter(body,.65+(i%3)*.17)));
}
let engineering=enter(head(32,47,'How I build',34)+subtitle(34,72,'Engineering is a daily practice, not a destination'),.55);
const practices=[['Independent services','Design clean, maintainable APIs.'],['Security & quality','Authentication, RBAC and testing.'],['Learning by doing','Build, debug and iterate consistently.']];
practices.forEach(([a,b],i)=>{let x=32+i*290;engineering+=enter(rect(x,90,276,78,C.card,8,C.line)+head(x+13,118,a,21,C.gold)+txt(x+13,145,b,12,C.muted),.75+i*.13);});
put('engineering',outer(W,190,'Engineering approach',engineering));

let connect=enter(head(32,47,'Let’s connect',34)+subtitle(34,70,'Always interested in meaningful projects and developer conversations'),.65);
connect+=enter(rect(32,85,420,65,C.card,8,C.line)+txt(48,111,'GitHub',17,C.gold,600)+txt(48,131,'@'+config.username,12,C.muted),.86);
connect+=enter(rect(468,85,420,65,C.card,8,C.line)+txt(484,111,'LinkedIn',17,C.gold,600)+txt(484,131,config.name,12,C.muted),1.03);
put('connect',outer(W,170,'Connect on GitHub and LinkedIn',connect));
for(const [name,labelText] of [['repos','All repositories']]){
  const w=name==='repos'?190:136;
  put('badge-'+name,outer(w,36,labelText,enter(rect(1,1,w-2,34,C.card,8,C.line)+rect(1,1,3,34,C.gold,1.5)+txt(w/2,23,labelText+'  →',13,C.text,600,'middle'),.75)));
}

for(const [i,social] of [...PRIMARY_SOCIALS,...SOCIALS].entries()) put('badge-'+social.key,createSocialBadge(social,i));

// Clean, original licensed photo; no ASCII conversion or noise.
const photo=await readFile(join(root,'assets','elon-musk.jpg'));
if(photo[0]!==0xff || photo[1]!==0xd8) throw Error('Portrait must be a JPEG');
const portrait=`<defs><clipPath id="photo-clip"><rect x="560" y="25" width="310" height="365" rx="12"/></clipPath></defs>`+
  rect(554,19,322,377,C.card,16,C.gold)+
  `<image href="data:image/jpeg;base64,${photo.toString('base64')}" x="560" y="25" width="310" height="365" preserveAspectRatio="xMidYMid slice" clip-path="url(#photo-clip)"/>`+
  rect(560,25,310,365,'none',12,C.gold);
let quote=enter(label(34,40,'INSPIRATION / ELON MUSK')+head(32,94,'Think bigger.',42)+head(32,141,'Build what matters.',38,C.gold,true)+
  line(34,164,500,164)+txt(34,195,'Curiosity and persistence turn ambitious ideas into reality.',14,C.muted)+
  txt(34,217,'Keep learning, experiment, and improve with every build.',14,C.muted)+
  rect(34,246,466,72,C.card,8,C.line)+label(50,270,'MY ENGINEERING MINDSET')+
  txt(50,296,config.quote,16,C.text,600)+txt(34,353,config.name,13,C.light,600)+
  txt(34,376,'Thanks for stopping by.',13,C.muted),.45);
quote+=enter(portrait,.8);
quote+=txt(888,407,'Portrait: The Royal Society / Duncan Hull · CC BY-SA 3.0',9,C.muted,400,'end');
put('quote',outer(W,425,'Elon Musk portrait, inspiration and personal engineering motto',quote));

const url='https://github.com/'+config.username;
const image=(name,alt,width='100%')=>`<img src="./cards/${name}.svg" width="${width}" alt="${esc(alt)}" />`;
const center=(content)=>`<div align="center">\n  ${content}\n</div>`;
const link=(href,content)=>`<a href="${esc(href)}">${content}</a>`;
const socialOrder=['x','facebook','leetcode','portfolio','codepen'];
const socialRow=socialOrder.map(key=>SOCIALS.find(s=>s.key===key)).map(s=>{
  const badge=image('badge-'+s.key,s.label,s.key==='codepen'?'110':'110');
  const href=socialLinks[s.key];
  if(!href) return badge;
  const parsed=new URL(href);
  if(parsed.protocol!=='https:') throw Error('Social URLs must use https: '+s.key);
  return link(parsed.href,badge);
}).join(' ');
const projectRows=[];
for(let i=0;i<config.projects.length;i+=3){
  projectRows.push(config.projects.slice(i,i+3).map(p=>link(url+'/'+p.repo,image('project-'+p.repo,p.title,'32.5%'))).join(' '));
}
const readme=[
  '<!-- Generated from profile.config.json. Edit the config and regenerate. -->',
  center(image('header',config.name+' — '+config.role)),
  center(link(url,image('badge-github','GitHub','136'))+' '+link(config.linkedin,image('badge-linkedin','LinkedIn','136'))),
  '---',center(image('stack','Technical stack')),
  '---','## GitHub activity',center(image('heatmap','Actual GitHub contribution heatmap')+'<br>\n  '+image('activity','Contribution statistics and streaks')),
  '---',center(image('title-projects','Featured projects')+'<br>\n  '+projectRows.join('<br>\n  ')+'<br>\n  '+link(url+'?tab=repositories',image('badge-repos','All repositories','190'))),
  '---',center(image('engineering','Software engineering approach')),
  '---',center(image('connect','Connect on GitHub and LinkedIn')+'<br>\n  '+link(url,image('badge-github','GitHub','136'))+' '+link(config.linkedin,image('badge-linkedin','LinkedIn','136'))+' '+socialRow),
  '---',center(link('https://commons.wikimedia.org/wiki/File:Elon_Musk_Royal_Society_(cropped).jpg',image('quote','Elon Musk portrait and engineering mindset'))), '[Portrait attribution and license](./assets/ATTRIBUTION.md)'
].join('\n\n')+'\n';

// The real hover interaction is on the HTML image element. GitHub README
// sanitizes custom CSS and does not forward pointer events into SVG images.
const previewBody=readme.replace(/<!--[^]*?-->/g,'')
 .replace(/^---$/gm,'<hr>')
 .replace(/^## (.*)$/gm,'<h2>$1</h2>')
 .replace(' [Portrait attribution and license](./assets/ATTRIBUTION.md)','')
 .replace('[Portrait attribution and license](./assets/ATTRIBUTION.md)','<p class="credit">Portrait credit: The Royal Society / Duncan Hull · CC BY-SA 3.0</p>');
const preview=`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(config.name)} — Gold Profile</title>
<style>
:root{color-scheme:dark}*{box-sizing:border-box}body{margin:0;background:#0D1117;color:#F0F6FC;font-family:Arial,sans-serif}
main{width:min(940px,96vw);margin:0 auto;padding:20px 10px 40px}
img{max-width:100%;height:auto;vertical-align:middle;margin:4px 0;position:relative;transition:transform .24s cubic-bezier(.2,.75,.25,1),filter .24s ease;transform-origin:center}
a{display:inline;text-decoration:none}hr{border:0;border-top:1px solid #3D392B;margin:16px 0}h2{font-size:19px;margin-left:12px}
button{display:block;margin:0 auto 12px;background:#D4AF37;color:#0D1117;border:0;border-radius:8px;padding:10px 18px;font-weight:bold;cursor:pointer}
.credit{text-align:center;color:#A6B0BC;font-size:12px}a:focus-visible{outline:2px solid #D4AF37;outline-offset:3px}
@media(hover:hover) and (prefers-reduced-motion:no-preference){img:hover{transform:scale(1.035);filter:drop-shadow(0 6px 18px #D4AF3744);z-index:3}}
@media(prefers-reduced-motion:reduce){img{transition:none}}
</style></head><body><main><button onclick="location.reload()">Replay profile animation</button>${previewBody}</main></body></html>\n`;
// Fetch and render everything before touching previous generated output.
await mkdir(join(root,'cards'),{recursive:true});
const atomic=async(path,value)=>{await writeFile(path+'.tmp',value,'utf8');await rename(path+'.tmp',path);};
for(const [name,contents] of Object.entries(files)) await atomic(join(root,'cards',name),contents);
await atomic(join(root,'README.md'),readme);
await atomic(join(root,'PREVIEW.html'),preview);
await atomic(dataPath,JSON.stringify(calendar,null,2)+'\n');
console.log('Generated '+Object.keys(files).length+' SVG cards, README and calendar.');
console.log(calendar.start+' to '+calendar.end+': '+stats.total+' contributions. Source: '+calendar.source);
