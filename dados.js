/* MesArcana · carta de dados única
   Hub (index.html), Arena (arena.html) e fichas (fichas.html) usam este arquivo.
   Seleção de dados, atributo, modificador e registro ficam num só lugar por conta
   neste aparelho; o que muda numa página aparece nas outras abertas. */
(function () {
  'use strict';
  const LADOS = [4, 6, 8, 10, 12, 20, 100];
  const ATRIBUTOS = [['str', 'FOR'], ['dex', 'DES'], ['con', 'CON'], ['int', 'INT'], ['wis', 'SAB'], ['cha', 'CAR']];
  const MAX_REGISTRO = 40, MAX_DADOS = 100;

  /* ===== desenho do dado e skins ===== */
function desenhar(cv,p,sides,raw,staticPreview=false){const start=performance.now();let ctx=cv.getContext('2d');const crystalLayer=document.createElement('canvas');crystalLayer.width=cv.width;crystalLayer.height=cv.height;const crystalCtx=crystalLayer.getContext('2d');let textureImg=null,angles=[0,0,0],auto=false,models=[],rolling={raw,start,spins:[0,1,2].map(()=>Math.PI*2*(2+Math.floor(Math.random()*3)))};if(p.texture){const im=new Image();im.onload=()=>textureImg=im;im.src=p.texture;}
const phi=(1+Math.sqrt(5))/2;
          const norm=v=>{const n=Math.hypot(...v);return v.map(x=>x/n)};
          const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0), sub=(a,b)=>a.map((x,i)=>x-b[i]), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
          function mesh(n){let v=[];if(n===4)v=[[1,1,1],[-1,-1,1],[-1,1,-1],[1,-1,-1]];
            else if(n===6||n===12){for(const a of [-1,1])for(const b of [-1,1])for(const c of [-1,1])v.push([a,b,c]);if(n===12)for(const a of [-1,1])for(const b of [-1,1])v.push([0,a/phi,b*phi],[a/phi,b*phi,0],[a*phi,0,b/phi]);}
            else if(n===8)v=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
            else if(n===20){for(const a of [-1,1])for(const b of [-1,1])v.push([0,a,b*phi],[a,b*phi,0],[a*phi,0,b]);}
            else {for(let i=0;i<10;i++){const a=i*Math.PI/5;v.push([Math.cos(a),Math.sin(a),i%2?-.105572809:.105572809]);}v.push([0,0,.105572809*(1+Math.cos(Math.PI/5))/(1-Math.cos(Math.PI/5))],[0,0,-.105572809*(1+Math.cos(Math.PI/5))/(1-Math.cos(Math.PI/5))]);}
            if(n!==10)v=v.map(norm);const faces=[],seen=new Set();for(let i=0;i<v.length;i++)for(let j=i+1;j<v.length;j++)for(let k=j+1;k<v.length;k++){let normal=cross(sub(v[j],v[i]),sub(v[k],v[i]));if(Math.hypot(...normal)<1e-6)continue;normal=norm(normal);let d=dot(normal,v[i]);if(d<0){normal=normal.map(x=>-x);d=-d;}if(v.some(p=>dot(normal,p)>d+1e-5))continue;const ids=v.map((p,l)=>Math.abs(dot(normal,p)-d)<1e-5?l:-1).filter(l=>l>=0);const key=ids.join(',');if(seen.has(key))continue;seen.add(key);const center=ids.reduce((a,l)=>a.map((x,m)=>x+v[l][m]/ids.length),[0,0,0]);const u=norm(sub(v[ids[0]],center)),w=cross(normal,u);ids.sort((a,b)=>Math.atan2(dot(sub(v[a],center),w),dot(sub(v[a],center),u))-Math.atan2(dot(sub(v[b],center),w),dot(sub(v[b],center),u)));faces.push({ids,normal,center});}return {v,faces};}
          const rot=(p,a,b,c)=>{let [x,y,z]=p;[y,z]=[y*Math.cos(a)-z*Math.sin(a),y*Math.sin(a)+z*Math.cos(a)];[x,z]=[x*Math.cos(b)+z*Math.sin(b),-x*Math.sin(b)+z*Math.cos(b)];return [x*Math.cos(c)-y*Math.sin(c),x*Math.sin(c)+y*Math.cos(c),z];};

const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));const color=(h,f,add=0)=>`rgb(${rgb(h).map(v=>Math.round(Math.max(0,Math.min(255,v*f+add)))).join(',')})`;const mixHex=(a,b,t)=>'#'+rgb(a).map((v,i)=>Math.round(v+(rgb(b)[i]-v)*t).toString(16).padStart(2,'0')).join('');
function setup(raw=1){let n=sides;models=(n===100?[Math.floor(raw%100/10)*10,raw%10]:[raw]).map((value,i)=>{let m=mesh(n===100?10:n);m.faces.forEach((f,j)=>f.value=n===100?((j+1)%10)*(i?1:10):j+1);let f=m.faces.find(f=>f.value===value)||m.faces[0],w=norm(sub(m.v[f.ids[0]],f.center));return {...m,basis:[cross(w,f.normal),w,f.normal]}});}
function paint(mode,a,b,x,y,r){if(mode==='none')return a;let g=mode==='radial'?ctx.createRadialGradient(x+r*.4,y-r*.4,0,x+r*.4,y-r*.4,r*2):ctx.createLinearGradient(x-r,y+r,x+r,y-r);g.addColorStop(0,mode==='radial'?b:a);g.addColorStop(1,mode==='radial'?a:b);return g;}
function drawEffect(p,cx,cy,scale,now,alpha){
 if(p.effect==='none'||!p.effectStrength||alpha<=0)return;
 const time=now/1000, power=p.effectStrength/100; if(p.effectGradient==='none')p={...p,effectColor2:p.effectColor};
 const rgba=(h,a)=>`rgba(${rgb(h).join(',')},${Math.max(0,Math.min(1,a))})`;
 ctx.save();ctx.globalAlpha=alpha*power;
 if(p.effect==='magic'){
   const r=Math.min(scale*1.55,cy-12,cv.height-cy-12,cx-12,cv.width-cx-12), a=time*.23;
   ctx.translate(cx,cy);const glow=ctx.createRadialGradient(0,0,r*.55,0,0,r*1.04);glow.addColorStop(0,rgba(p.effectColor,0));glow.addColorStop(.8,rgba(p.effectColor2,.23));glow.addColorStop(1,rgba(p.effectColor,0));ctx.fillStyle=glow;ctx.fillRect(-r*1.04,-r*1.04,r*2.08,r*2.08);
   const ink=paint(p.effectGradient,p.effectColor,p.effectColor2,0,0,r);ctx.strokeStyle=ink;ctx.fillStyle=ink;ctx.shadowColor=p.effectColor2;ctx.shadowBlur=10*power;
   ctx.rotate(a);for(const f of [1,.96,.82,.78,.61]){ctx.lineWidth=f===1?2.8:1.3;ctx.beginPath();ctx.arc(0,0,r*f,0,Math.PI*2);ctx.stroke();}
   for(let j=0;j<24;j++){ctx.save();ctx.rotate(j*Math.PI/12);ctx.translate(0,-r*.89);ctx.beginPath();ctx.moveTo(-r*.025,r*.035);ctx.lineTo(0,-r*.035);ctx.lineTo(r*.025,r*.035);ctx.moveTo(-r*.03,0);ctx.lineTo(r*.03,0);ctx.stroke();ctx.restore();}
   ctx.rotate(-a*2);for(let k=0;k<2;k++){ctx.beginPath();for(let j=0;j<3;j++){let q=j*Math.PI*2/3+k*Math.PI/3;let x=Math.cos(q)*r*.78,y=Math.sin(q)*r*.78;j?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.closePath();ctx.stroke();}
   for(let j=0;j<8;j++){let q=j*Math.PI/4;ctx.beginPath();ctx.arc(Math.cos(q)*r*.96,Math.sin(q)*r*.96,r*.035,0,Math.PI*2);ctx.stroke();}
   for(let j=0;j<20;j++){let q=j*2.39996+time*.4, d=r*(.85+.13*Math.sin(time+j));ctx.globalAlpha=alpha*power*(.35+.65*(.5+.5*Math.sin(time*3+j)));ctx.beginPath();ctx.arc(Math.cos(q)*d,Math.sin(q)*d,1.5+j%3,0,Math.PI*2);ctx.fill();}ctx.restore();return;
 }

 if(p.effect==='ice'){
   const radius=scale*1.18;
   for(let j=0;j<10;j++){
     const a=j*2.39996+time*.12,x=cx+Math.cos(a)*scale*.78,y=cy+Math.sin(a)*scale*.78,r=scale*.38;
     const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,rgba(j%2?p.effectColor:p.effectColor2,.18));g.addColorStop(1,rgba(p.effectColor,0));ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
   }
   for(let j=0;j<86;j++){
     const seed=(j*.61803398875)%1,phase=(j*.38196601125+time*(.10+.025*(j%5)))%1;
     const x=cx+(seed-.5)*radius*2+Math.sin(time*1.3+j)*scale*.065,y=cy+(phase-.5)*radius*2;
     const dist=Math.hypot(x-cx,y-cy)/radius,fade=Math.max(0,Math.min(1,(1-dist)*5,phase*8,(1-phase)*8));
     const edge=Math.max(0,Math.min(1,x/22,(cv.width-x)/22,y/22,(cv.height-y)/22));
     const r=scale*(.009+.004*(j%4));ctx.globalAlpha=alpha*power*fade*edge;ctx.fillStyle=ctx.strokeStyle=paint(p.effectGradient,p.effectColor,p.effectColor2,x,y,r*2);
     if(j%4===0){ctx.lineWidth=Math.max(.8,r*.32);ctx.beginPath();for(let k=0;k<3;k++){const a=k*Math.PI/3;ctx.moveTo(x-Math.cos(a)*r*1.7,y-Math.sin(a)*r*1.7);ctx.lineTo(x+Math.cos(a)*r*1.7,y+Math.sin(a)*r*1.7);}ctx.stroke();}else{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
   }
   ctx.restore();return;
 }
 if(p.effect==='fire'){
   // One connected flame silhouette, with nested luminous core.
   const R=Math.min(scale*1.12,(cy-9)/1.15,(cv.height-cy-9)/.9),w=R*.95;
   const wave=(k)=>Math.sin(time*3.8+k)*R*.065*power;
   function flame(f){ctx.beginPath();ctx.moveTo(cx,cy+R*.88*f);
     ctx.bezierCurveTo(cx-w*f,cy+R*.85*f,cx-w*1.18*f,cy+R*.18*f,cx-w*.83*f,cy-R*.27*f);
     ctx.quadraticCurveTo(cx-w*.65*f,cy-R*.54*f,cx-w*.68*f+wave(1),cy-R*.85*f);
     ctx.quadraticCurveTo(cx-w*.27*f,cy-R*.72*f,cx-w*.32*f,cy-R*.39*f);
     ctx.quadraticCurveTo(cx-w*.08*f,cy-R*.75*f,cx+wave(2),cy-R*1.15*f);
     ctx.quadraticCurveTo(cx+w*.48*f,cy-R*.79*f,cx+w*.29*f,cy-R*.42*f);
     ctx.quadraticCurveTo(cx+w*.63*f,cy-R*.52*f,cx+w*.70*f+wave(4),cy-R*.83*f);
     ctx.bezierCurveTo(cx+w*1.2*f,cy-R*.17*f,cx+w*1.2*f,cy+R*.77*f,cx,cy+R*.88*f);ctx.closePath();}
   const g=p.effectGradient==='radial'?ctx.createRadialGradient(cx,cy-R*.3,0,cx,cy-R*.3,R*1.4):ctx.createLinearGradient(cx,cy+R*.88,cx,cy-R*1.15);g.addColorStop(0,rgba(p.effectColor,.08));g.addColorStop(.24,rgba(p.effectColor,.95));g.addColorStop(.7,rgba(p.effectColor2,.88));g.addColorStop(1,rgba(p.effectColor2,.55));ctx.fillStyle=g;ctx.shadowColor=p.effectColor;ctx.shadowBlur=14*power;flame(1);ctx.fill();ctx.shadowBlur=0;ctx.fillStyle=rgba(p.effectColor2,.6);flame(.82);ctx.fill();
 }
 ctx.restore();
}

const materialCache=new Map();
function materialTile(p){const key=[p.material,p.materialAccent,p.materialGradient,p.materialEnd].join('|');if(materialCache.has(key))return materialCache.get(key);const c=document.createElement('canvas');c.width=c.height=192;const g=c.getContext('2d');let seed=19283;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;let accent=p.materialAccent;if(p.materialGradient!=='none'){accent=p.materialGradient==='radial'?g.createRadialGradient(150,35,0,150,35,200):g.createLinearGradient(0,192,192,0);accent.addColorStop(0,p.materialGradient==='radial'?p.materialEnd:p.materialAccent);accent.addColorStop(1,p.materialGradient==='radial'?p.materialAccent:p.materialEnd);}
const mat=p.material;g.lineCap='round';
if(['wood','marble','lava','ice','bone'].includes(mat)){for(let i=0;i<(mat==='wood'?45:mat==='bone'?25:14);i++){let x=rand()*192,y=rand()*192;g.beginPath();g.moveTo(x,y);for(let j=0;j<10;j++){x+=(mat==='wood'?19:rand()*34-10);y+=(mat==='wood'?Math.sin(j+i)*5:rand()*30-15);g.lineTo(x,y);}g.strokeStyle=mat==='wood'||mat==='bone'?'#120b08':accent;g.globalAlpha=mat==='lava'?.9:mat==='ice'?.55:.3;g.lineWidth=mat==='lava'?5:mat==='marble'?2+rand()*4:1+rand()*2;g.stroke();if(mat==='lava'){g.strokeStyle='#fff4c8';g.lineWidth=1;g.stroke();}}}
if(mat==='cosmic'){for(let i=0;i<12;i++){let x=rand()*192,y=rand()*192,r=15+rand()*65;let n=g.createRadialGradient(x,y,0,x,y,r);n.addColorStop(0,p.materialAccent+'55');n.addColorStop(1,p.materialEnd+'00');g.fillStyle=n;g.globalAlpha=.8;g.fillRect(x-r,y-r,2*r,2*r);}for(let i=0;i<100;i++){g.fillStyle=i%4? '#ffffff':accent;g.globalAlpha=.3+rand()*.7;g.beginPath();g.arc(rand()*192,rand()*192,.3+rand()*1.3,0,Math.PI*2);g.fill();}}
if(['stone','bone','metal','gold','obsidian','resin','crystal','pearl','ice','lava','wood','marble'].includes(mat)){let count=['stone','bone','lava'].includes(mat)?2400:mat==='metal'||mat==='gold'?550:250;for(let i=0;i<count;i++){g.globalAlpha=rand()*.25;g.fillStyle=rand()<.5?'#ffffff':'#000000';g.fillRect(rand()*192,rand()*192,mat==='metal'||mat==='gold'?3+rand()*10:1+rand()*2,1+rand()*2);}}
if(materialCache.size>20)materialCache.clear();materialCache.set(key,c);return c;}
function materialFinish(p,n,cx,cy,scale){let rough=p.roughness/100,reflect=p.shine/100;const l=norm([.65,.8,1]),h=norm([l[0],l[1],l[2]+1]);let spec=Math.pow(Math.max(0,dot(n,h)),4+65*(1-rough));let metallic=['metal','gold','obsidian'].includes(p.material),glass=['crystal','ice','resin','pearl'].includes(p.material);let g=ctx.createRadialGradient(cx+scale*.52,cy-scale*.55,0,cx+scale*.52,cy-scale*.55,scale*(.7+rough));let power=Math.min(.85,reflect*(spec*.7+(metallic?.22:glass?.15:.03))*(1-rough*.65));g.addColorStop(0,`rgba(255,250,230,${power})`);g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(cx-scale*2,cy-scale*2,scale*4,scale*4);if(p.material==='pearl'){ctx.globalAlpha=.22*reflect;ctx.fillStyle=paint('linear',p.materialAccent,p.materialEnd,cx,cy,scale);ctx.fillRect(cx-scale*2,cy-scale*2,scale*4,scale*4);ctx.globalAlpha=1;}}

function draw(now){if(!cv.isConnected || now-start>4800)return;if(auto&&!rolling)angles[1]+=0.012;const anchored=cv.dataset.medal17==="true";let t=rolling?Math.min(1,(now-rolling.start)/(anchored?720:1750)):1,e=1-(1-t)**3;ctx.clearRect(0,0,cv.width,cv.height);models.forEach((m,i)=>{let scale=p.effect==='magic'?(models.length===2?94:132):(models.length===2?115:180),cx=models.length===2?165+i*310:cv.width/2,cy=anchored?cv.height/2:220-(rolling?Math.abs(Math.sin(t*4*Math.PI))*55*(1-t):0);let a=rolling?rolling.spins.map(x=>x*(1-e)):angles;let tr=v=>rot(m.basis.map(b=>dot(b,v)),...a),proj=v=>[cx+v[0]*scale,cy-v[1]*scale],vv=m.v.map(tr);ctx.save();ctx.translate(cx,400);ctx.scale(1,.2);let sh=ctx.createRadialGradient(0,0,0,0,0,scale);sh.addColorStop(0,'#000c');sh.addColorStop(1,'#0000');ctx.fillStyle=sh;ctx.fillRect(-scale,-scale,scale*2,scale*2);ctx.restore();ctx.save();ctx.beginPath();ctx.rect(0,0,cv.width,cv.height);const outline=vv.map(proj).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const turn=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);const half=points=>{let h=[];for(const q of points){while(h.length>=2&&turn(h[h.length-2],h[h.length-1],q)<=0)h.pop();h.push(q);}return h;};const hull=half(outline).slice(0,-1).concat(half([...outline].reverse()).slice(0,-1));hull.forEach((q,j)=>j?ctx.lineTo(...q):ctx.moveTo(...q));ctx.closePath();ctx.clip('evenodd');drawEffect(p,cx,cy,scale,now,rolling?Math.min(1,(1-t)*5):.8);ctx.restore();m.faces.map(f=>({f,n:tr(f.normal),c:tr(f.center)})).filter(o=>o.n[2]>.001).sort((a,b)=>a.c[2]-b.c[2]).forEach(({f,n,c})=>{let pts=f.ids.map(j=>proj(vv[j])),[x,y]=proj(c),l=Math.max(0,dot(n,norm([.65,.8,1]))),strength=.35+p.light/100*l,shine=p.shine/100*(['metal','gold','obsidian'].includes(p.material)?1:['crystal','ice','pearl','resin'].includes(p.material)?.85:.4);const mainCtx=ctx, crystal=p.material==='crystal'&&p.crystalTips>0;if(crystal){ctx=crystalCtx;ctx.clearRect(0,0,cv.width,cv.height);}ctx.save();ctx.beginPath();pts.forEach((q,j)=>j?ctx.lineTo(...q):ctx.moveTo(...q));ctx.closePath();let g;const lx=cx+scale*.707,ly=cy-scale*.707,dx=cx-scale*.707,dy=cy+scale*.707;
const shade=(h,position)=>color(h,.48+.42*l+p.light/100*(.12+.22*position),shine*65*position**3);
if(p.gradientMode==='radial'){g=ctx.createRadialGradient(lx,ly,0,lx,ly,scale*2);g.addColorStop(0,shade(mixHex(p.body,p.gradientColor,p.gradientStrength/100),1));g.addColorStop(1-p.gradientStop/100,shade(mixHex(p.body,p.gradientMiddle,p.gradientStrength/100),.5));g.addColorStop(1,shade(p.body,0));}else{g=ctx.createLinearGradient(dx,dy,lx,ly);g.addColorStop(0,shade(p.body,0));if(p.gradientMode==='linear')g.addColorStop(p.gradientStop/100,shade(mixHex(p.body,p.gradientMiddle,p.gradientStrength/100),.5));g.addColorStop(1,shade(p.gradientMode==='linear'?mixHex(p.body,p.gradientColor,p.gradientStrength/100):p.body,1));}ctx.globalAlpha=p.opacity/100;ctx.fillStyle=g;ctx.fill();ctx.globalAlpha=1;ctx.strokeStyle=paint(p.edgeGradient,p.edge,p.edgeEnd,cx,cy,scale);ctx.lineWidth=2;ctx.stroke();ctx.clip();ctx.save();let tu=norm(sub(m.v[f.ids[0]],f.center)),tv=cross(tu,f.normal),ru=tr(tv),uu=tr(tu);ctx.transform(ru[0],-ru[1],-uu[0],uu[1],x,y);ctx.globalAlpha=p.textureStrength/100*p.opacity/100;ctx.drawImage(textureImg||materialTile(p),-scale,-scale,scale*2,scale*2);ctx.restore();ctx.save();ctx.globalAlpha=p.opacity/100;materialFinish(p,n,cx,cy,scale);ctx.restore();pts.forEach((q,j)=>{let z=pts[(j+1)%pts.length],b=p.bevel/100;ctx.beginPath();ctx.moveTo(...q);ctx.lineTo(...z);ctx.lineTo(z[0]+(x-z[0])*b,z[1]+(y-z[1])*b);ctx.lineTo(q[0]+(x-q[0])*b,q[1]+(y-q[1])*b);ctx.closePath();ctx.fillStyle=( (q[0]+z[0])/2-x )-((q[1]+z[1])/2-y)>0?'#ffffff30':'#0009';ctx.fill();});if(crystal){ctx.restore();ctx.save();ctx.globalCompositeOperation='destination-out';for(const q of pts){const radius=Math.max(1,Math.hypot(q[0]-x,q[1]-y)*.75);const fade=ctx.createRadialGradient(q[0],q[1],0,q[0],q[1],radius);fade.addColorStop(0,`rgba(0,0,0,${p.crystalTips/100})`);fade.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=fade;ctx.fillRect(q[0]-radius,q[1]-radius,radius*2,radius*2);}ctx.restore();ctx=mainCtx;ctx.drawImage(crystalLayer,0,0);ctx.save();}let up=norm(sub(m.v[f.ids[0]],f.center)),r=tr(cross(up,f.normal)),u=tr(up);ctx.transform(r[0],-r[1],-u[0],u[1],x,y);let radius=Math.min(...f.ids.map(j=>Math.hypot(...sub(m.v[j],f.center))));ctx.font=`bold ${scale*radius*(String(f.value).length>1?.72:.95)}px Georgia`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.strokeStyle='#080609';ctx.lineWidth=3;ctx.strokeText(f.value,0,1.5);ctx.fillStyle=paint(p.inkGradient,p.ink,p.inkEnd,0,0,scale*radius*.5);ctx.fillText(f.value,0,0);ctx.restore();});});if(rolling&&t===1){rolling=null;angles=[0,0,0];}if(!staticPreview || now-start<500 || (p.texture&&!textureImg&&now-start<4500))requestAnimationFrame(draw);}

setup(raw);if(staticPreview){rolling=null;angles=[0,0,0];}requestAnimationFrame(draw);}
const skinPadrao={"materialAccent": "#ffd078", "materialGradient": "none", "materialEnd": "#a96eff", "material": "metal", "body": "#25202e", "gradientMode": "none", "gradientColor": "#813bc4", "gradientMiddle": "#354bb0", "gradientStop": 50.0, "gradientAngle": 45.0, "gradientStrength": 100.0, "ink": "#eac779", "inkGradient": "none", "inkEnd": "#fff5ce", "edge": "#100c15", "edgeGradient": "none", "edgeEnd": "#b18aef", "roughness": 30.0, "textureStrength": 65.0, "shine": 65.0, "light": 65.0, "opacity": 100.0, "crystalTips": 75.0, "bevel": 9.0, "effect": "none", "effectColor": "#ff5420", "effectColor2": "#ffd66b", "effectGradient": "linear", "effectStrength": 75.0, "name": "Obsidiana", "slug": "obsidiana", "rarity": "Comum", "description": "", "price": 0.0};
const skinEnums={"materialGradient": ["none", "linear", "radial"], "material": ["metal", "crystal", "stone", "wood", "resin", "gold", "obsidian", "marble", "lava", "ice", "bone", "cosmic", "pearl"], "gradientMode": ["none", "linear", "radial"], "inkGradient": ["none", "linear", "radial"], "edgeGradient": ["none", "linear", "radial"], "effect": ["none", "fire", "ice", "magic"], "effectGradient": ["linear", "radial", "none"], "rarity": ["Comum", "Rara", "Épica", "Lendária", "Mítica"]};
function limparSkin(x){if(!x||x.schema!=='mesarcana.dice-skin'||x.version!==1)throw Error('JSON MAR versão 1 necessário.');const p={schema:x.schema,version:1};for(const [k,d] of Object.entries(skinPadrao)){let v=x[k]??d;if(typeof d==='number'){v=Number(v);if(!Number.isFinite(v))throw Error('Número inválido: '+k);v=Math.max(k==='gradientStop'?5:0,Math.min(k==='price'?100000:k==='gradientAngle'?360:k==='gradientStop'?95:100,v));}else{if(typeof v!=='string')throw Error('Campo inválido: '+k);if(skinEnums[k]&&!skinEnums[k].includes(v))throw Error('Opção inválida: '+k);if(/^#[0-9a-f]{6}$/i.test(d)&&!/^#[0-9a-f]{6}$/i.test(v))throw Error('Cor inválida: '+k);v=v.slice(0,k==='description'?2000:120);}p[k]=v;}if(!/^[a-z0-9-]{1,64}$/.test(p.slug)||p.slug==='padrao'||!p.name.trim())throw Error('Nome ou identificador inválido.');p.texture=x.texture||'';if(typeof p.texture!=='string'||p.texture.length>600000||(p.texture&&!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(p.texture)))throw Error('Textura inválida ou muito grande.');return p;}

  /* ===== estado compartilhado =====
     Conta Google: localStorage (vale para todas as abas). Visitante: sessionStorage (só esta aba). */
  let conta = null, memoria = null;
  const ouvintes = new Set();
  const chave = () => 'mesarcana.dados.' + (conta || 'visitante');
  const area = () => (conta ? localStorage : sessionStorage);
  const texto1 = (v, n) => String(v ?? '').slice(0, n);

  /* Aceita uma rolagem vinda de fora (nuvem, outra página) só no formato esperado; senão, null. */
  function limpar(e) {
    if (!e || typeof e !== 'object' || !e.id || !Array.isArray(e.trace)) return null;
    const trace = e.trace.slice(0, 200).map((d) => ({ s: Number(d?.s), n: Number(d?.n) }));
    if (trace.some((d) => !Number.isInteger(d.s) || !Number.isInteger(d.n) || d.s < 1 || d.n < 1 || d.n > d.s)) return null;
    const total = trace.length ? Number(e.total) : null;
    if (trace.length && !Number.isFinite(total)) return null;
    return { id: texto1(e.id, 64), quem: texto1(e.quem, 80), titulo: texto1(e.titulo, 120), trace, total, detalhe: texto1(e.detalhe, 400), em: Number(e.em) || 0 };
  }
  const criar = (e) => limpar({ trace: [], ...e, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 10), em: Date.now() });

  function normalizar(x) {
    x = x && typeof x === 'object' ? x : {};
    const pool = {};
    for (const s of LADOS) { const n = Math.trunc(Number(x.pool?.[s])); if (n > 0) pool[s] = Math.min(n, MAX_DADOS); }
    return {
      pool,
      lados: LADOS.includes(Number(x.lados)) ? Number(x.lados) : 20,
      attr: ATRIBUTOS.some(([k]) => k === x.attr) ? x.attr : '',
      mod: texto1(x.mod ?? '0', 160),
      historico: (Array.isArray(x.historico) ? x.historico : []).map(limpar).filter(Boolean).slice(0, MAX_REGISTRO)
    };
  }
  function estado() {
    try { const cru = area().getItem(chave()); if (cru) return normalizar(JSON.parse(cru)); } catch (_) {}
    return normalizar(memoria);
  }
  const avisar = () => ouvintes.forEach((f) => { try { f(); } catch (e) { console.warn('Carta de dados', e); } });
  function mudar(parte) {
    memoria = normalizar({ ...estado(), ...parte });
    try { area().setItem(chave(), JSON.stringify(memoria)); } catch (_) { /* sem armazenamento: vale só nesta página */ }
    avisar();
  }
  function usar(uid) {
    if ((uid || null) === conta) return;
    conta = uid || null; memoria = null; avisar();
  }
  function aoMudar(f) { ouvintes.add(f); return () => ouvintes.delete(f); }
  addEventListener('storage', (e) => { if (e.key === chave() || e.key === null) avisar(); });

  /* ===== rolagem ===== */
  const sinal = (n) => (n < 0 ? '−' : '+') + ' ' + Math.abs(n);
  const lancar = (s, trace) => { const n = 1 + Math.floor(Math.random() * s); trace.push({ s, n }); return n; };

  /* "0", "+3", "1d4+3": devolve os termos ou lança um erro com a explicação. */
  function lerModificador(cru) {
    cru = String(cru).replace(/\s/g, '') || '0';
    if (cru.length > 160 || !/^[+-]?(?:\d{1,3}d\d{1,3}|\d{1,4})(?:[+-](?:\d{1,3}d\d{1,3}|\d{1,4}))*$/i.test(cru)) throw Error('Modificador inválido. Use 0, +3 ou 1d4+3.');
    const termos = cru.match(/[+-]?[^+-]+/g).map((t) => {
      const [a, b] = t.replace(/^[+-]/, '').toLowerCase().split('d').map(Number);
      if (b !== undefined && (a < 1 || a > 100 || b < 1)) throw Error('Dado extra fora do limite.');
      return { sinal: t[0] === '-' ? -1 : 1, a, b };
    });
    if (termos.reduce((n, t) => n + (t.b === undefined ? 0 : t.a), 0) > MAX_DADOS) throw Error('Limite de 100 dados extras.');
    return termos;
  }
  function registrar(e) {
    if (!e) return e;
    const h = estado().historico;
    if (!h.some((x) => x.id === e.id)) mudar({ historico: [e, ...h] });
    return e;
  }
  /* Rola o que está escolhido na carta. */
  function rolar({ quem = '', titulo = 'Rolagem livre', mods = {} } = {}) {
    const c = estado(), termos = lerModificador(c.mod), trace = [], partes = [];
    const grupos = Object.entries(c.pool).map(([s, n]) => [Number(s), n]);
    let total = 0;
    for (const [s, n] of grupos.length ? grupos : [[c.lados, 1]]) {
      let soma = 0; for (let k = 0; k < n; k++) soma += lancar(s, trace);
      total += soma; partes.push(n + 'D' + s + '=' + soma);
    }
    let detalhe = partes.join(' + ');
    if (c.attr) { const m = Number(mods[c.attr]) || 0; total += m; detalhe += ' ' + sinal(m) + ' (' + ATRIBUTOS.find(([k]) => k === c.attr)[1] + ')'; }
    let extra = 0;
    for (const t of termos) { let v = t.a; if (t.b !== undefined) { v = 0; for (let k = 0; k < t.a; k++) v += lancar(t.b, trace); } extra += t.sinal * v; }
    if (extra) detalhe += ' ' + sinal(extra);
    total += extra;
    const e = criar({ quem, titulo, trace, total, detalhe: detalhe + ' = ' + total });
    mudar({ pool: {}, historico: [e, ...c.historico] });
    return e;
  }
  /* Teste com bônus próprio (perícia, atributo): não mexe no que está escolhido na carta. */
  function teste({ quem = '', titulo, lados = 20, mod = 0 }) {
    const trace = [], n = lancar(lados, trace);
    return registrar(criar({ quem, titulo, trace, total: n + mod, detalhe: '1D' + lados + '=' + n + ' ' + sinal(mod) + ' = ' + (n + mod) }));
  }
  /* Ataque completo: D20 para acertar e dano. 20 natural dobra os dados do dano; 1 natural erra.
     Com "soDano", rola só o dano. Devolve { acerto, dano, natural } com as rolagens já registradas. */
  function ataque({ quem = '', titulo, acerto = 0, dados: grupos = [], bonus = 0, soDano = false }) {
    const r = { acerto: null, dano: null, natural: 0 };
    if (!soDano) {
      r.acerto = teste({ quem, titulo: titulo + ' · acertar', mod: acerto });
      r.natural = r.acerto.trace[0].n;
    }
    if (r.natural !== 1 && grupos.length) {
      const trace = [], vezes = r.natural === 20 ? 2 : 1;
      let soma = bonus;
      for (const { dice, sides } of grupos) for (let k = 0; k < dice * vezes; k++) soma += lancar(sides, trace);
      const total = Math.max(0, soma);
      r.dano = registrar(criar({ quem, titulo: titulo + ' · dano', trace, total,
        detalhe: grupos.map((g) => g.dice * vezes + 'D' + g.sides).join(' + ') + (bonus ? ' ' + sinal(bonus) : '') + ' = ' + total }));
    }
    return r;
  }
  const nome = (e) => [e.quem, e.titulo].filter(Boolean).join(' · ');
  const dados = (e) => e.trace.map((d) => 'D' + d.s + ': ' + d.n).join(' · ');
  const texto = (e) => nome(e) + ': ' + (e.detalhe || dados(e) + ' = ' + e.total);

  /* ===== dado na tela ===== */
  let vez = 0;
  /* placar (opcional): { titulo, itens: [[rótulo, valor], …], aviso } mostra números grandes no lugar da conta. */
  function mostrar(e, skin, placar) {
    if (!e || !e.trace.length) return;
    const minha = ++vez, parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('md-tela')?.remove();
    const tela = document.createElement('div'); tela.id = 'md-tela';
    const mesa = document.createElement('div'); mesa.className = 'md-mesa';
    const visiveis = e.trace.filter((d) => LADOS.includes(d.s)).slice(0, 6);
    const telas = visiveis.map(() => { const cv = document.createElement('canvas'); cv.width = 640; cv.height = 460; mesa.append(cv); return cv; });
    mesa.style.setProperty('--md-dados', Math.min(3, visiveis.length || 1));
    const legenda = document.createElement('div'); legenda.className = 'md-legenda'; legenda.setAttribute('role', 'status');
    tela.append(mesa, legenda); document.body.append(tela);
    visiveis.forEach((d, i) => desenhar(telas[i], skin || skinPadrao, d.s, d.n, parado));
    window.MesaSom?.dado(e.trace[0].s, e.trace[0].n, 1.4);
    setTimeout(() => {
      if (minha !== vez) return;
      const b = document.createElement('b'), p = document.createElement('span');
      if (placar) {
        b.textContent = placar.titulo; p.className = 'md-placar';
        for (const [rotulo, valor] of placar.itens) {
          const i = document.createElement('span'), v = document.createElement('strong');
          v.textContent = valor; i.append(rotulo, v); p.append(i);
        }
        legenda.append(b, p);
        if (placar.aviso) { const a = document.createElement('span'); a.textContent = placar.aviso; legenda.append(a); }
        legenda.classList.add('pronta');
        return;
      }
      b.textContent = nome(e); p.textContent = e.detalhe || dados(e) + ' = ' + e.total;
      legenda.append(b, p); legenda.classList.add('pronta');
    }, parado ? 0 : 1750);
    setTimeout(() => tela.remove(), placar ? 7000 : 4800);
  }

  /* ===== dados escolhidos =====
     Linha logo abaixo dos dados: tocar em "2d6 −" tira um D6; "Limpar" tira todos.
     Usada pela carta daqui e pela carta da Arena. */
  function escolhidos(raiz, { aoTirar, aoLimpar }) {
    raiz.classList.add('md-escolhidos'); raiz.setAttribute('role', 'group'); raiz.setAttribute('aria-label', 'Dados escolhidos');
    raiz.addEventListener('click', (ev) => {
      const b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.mdTirar) aoTirar(Number(b.dataset.mdTirar)); else aoLimpar();
    });
    let antes = null;
    return function atualizar(pool, lados, aviso) {
      aviso ??= 'Toque nos dados para somar. Sem escolher, rola 1d' + lados + '.';
      const grupos = Object.entries(pool).filter(([, n]) => n > 0), agora = JSON.stringify([grupos, aviso]);
      if (agora === antes) return;
      antes = agora;
      const foco = raiz.contains(document.activeElement) ? document.activeElement.dataset.mdTirar : null;
      raiz.replaceChildren();
      if (!grupos.length) {
        const p = document.createElement('span'); p.textContent = aviso; raiz.append(p);
        return;
      }
      for (const [s, n] of grupos) {
        const b = document.createElement('button'), menos = document.createElement('b');
        b.type = 'button'; b.dataset.mdTirar = s; b.title = 'Tirar um D' + s; b.setAttribute('aria-label', n + 'd' + s + ': tirar um D' + s);
        menos.textContent = '−'; b.append(n + 'd' + s, menos); raiz.append(b);
      }
      const l = document.createElement('button'); l.type = 'button'; l.className = 'md-limpar'; l.textContent = 'Limpar'; l.setAttribute('aria-label', 'Tirar todos os dados'); raiz.append(l);
      if (foco) (raiz.querySelector('[data-md-tirar="' + foco + '"]') || raiz.querySelector('button')).focus();
    };
  }
  /* Tira um dado da seleção; sem nenhum escolhido, a carta volta ao D20. */
  function semUm(pool, s) {
    const p = { ...pool }; if (p[s] > 1) p[s]--; else delete p[s];
    return Object.keys(p).length ? { pool: p } : { pool: p, lados: 20 };
  }

  /* Botão direito num dado tira um. No toque, segurar o dedo não tira: lá vale a linha de escolhidos. */
  function direitoTira(raiz, ladoDe, aoTirar) {
    raiz.querySelectorAll('button').forEach((b) => { if (ladoDe(b)) b.title = 'Clique: mais um D' + ladoDe(b) + '. Botão direito: menos um.'; });
    raiz.addEventListener('contextmenu', (ev) => {
      const b = ev.target.closest('button'), s = b && Number(ladoDe(b)); if (!s) return;
      ev.preventDefault();
      if (ev.pointerType !== 'touch') aoTirar(s);
    });
  }

  /* ===== a carta =====
     opcoes.ficha()    -> { nome, mods: { str: 2, ... } } ou null
     opcoes.aoRolar(e) -> recebe a rolagem já registrada
     opcoes.linhas     -> quantas rolagens aparecem no registro */
  function carta(raiz, { ficha, aoRolar, linhas = 5 }) {
    raiz.classList.add('md-carta');
    raiz.innerHTML = '<div class="md-dados" role="group" aria-label="Dados">' + LADOS.map((s) => '<button type="button" data-md-lado="' + s + '">D' + s + '</button>').join('') + '</div><div data-md-escolhidos></div>'
      + '<div class="md-attrs" role="group" aria-label="Atributo como modificador">' + ATRIBUTOS.map(([k, l]) => '<button type="button" data-md-attr="' + k + '"><b>' + l + '</b><span></span></button>').join('') + '</div>'
      + '<div class="md-linha"><label>Modificador<input data-md-mod autocomplete="off" placeholder="Ex.: +3 ou 1d4+3"></label><button type="button" data-md-rolar></button></div>'
      + '<p class="md-erro" role="alert" hidden></p><div class="md-registro" role="log" aria-label="Últimas rolagens"></div>';
    const q = (s) => raiz.querySelector(s), campo = q('[data-md-mod]'), erro = q('.md-erro');
    const tirar = (s) => { const { pool } = estado(); if (pool[s]) mudar(semUm(pool, s)); };
    direitoTira(q('.md-dados'), (b) => b.dataset.mdLado, tirar);
    const mostrarEscolhidos = escolhidos(q('[data-md-escolhidos]'), { aoTirar: tirar, aoLimpar: () => mudar({ pool: {}, lados: 20 }) });
    function atualizar() {
      const c = estado(), mods = ficha()?.mods || {}, grupos = Object.entries(c.pool);
      raiz.querySelectorAll('[data-md-lado]').forEach((b) => {
        const n = c.pool[b.dataset.mdLado] || 0;
        b.dataset.n = n > 1 ? '×' + n : ''; b.setAttribute('aria-pressed', n > 0);
      });
      mostrarEscolhidos(c.pool, c.lados);
      raiz.querySelectorAll('[data-md-attr]').forEach((b) => {
        const m = Number(mods[b.dataset.mdAttr]) || 0;
        b.querySelector('span').textContent = (m < 0 ? '' : '+') + m; b.setAttribute('aria-pressed', c.attr === b.dataset.mdAttr);
      });
      if (document.activeElement !== campo) campo.value = c.mod;
      q('[data-md-rolar]').textContent = 'Rolar ' + (grupos.length ? grupos.map(([s, n]) => n + 'd' + s).join(' + ') : 'd' + c.lados);
      const lista = q('.md-registro'); lista.replaceChildren();
      for (const e of c.historico.slice(0, linhas)) {
        const l = document.createElement('div'), t = document.createElement('span'), v = document.createElement('strong');
        t.textContent = nome(e); t.title = e.detalhe; v.textContent = e.total ?? ''; l.append(t, v);
        const d = document.createElement('small'); d.textContent = e.detalhe || dados(e); l.append(d);
        lista.append(l);
      }
    }
    raiz.addEventListener('click', (ev) => {
      const b = ev.target.closest('button'); if (!b) return;
      const c = estado();
      if (b.dataset.mdLado) mudar({ lados: Number(b.dataset.mdLado), pool: { ...c.pool, [b.dataset.mdLado]: (c.pool[b.dataset.mdLado] || 0) + 1 } });
      else if (b.dataset.mdAttr) mudar({ attr: c.attr === b.dataset.mdAttr ? '' : b.dataset.mdAttr });
      else if ('mdRolar' in b.dataset) lancarCarta();
    });
    function lancarCarta() {
      erro.hidden = true;
      const f = ficha(); let e;
      try { e = rolar({ quem: f?.nome || '', mods: f?.mods }); } catch (x) { erro.textContent = x.message; erro.hidden = false; return; }
      aoRolar(e);
    }
    campo.addEventListener('input', () => { erro.hidden = true; mudar({ mod: campo.value }); });
    campo.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); lancarCarta(); } });
    const parar = aoMudar(() => { if (raiz.isConnected) atualizar(); else parar(); });
    atualizar();
    return { atualizar };
  }

  const css = document.createElement('style');
  css.textContent = `
.md-carta{display:grid;gap:8px;font-size:12px}
.md-carta button{cursor:pointer;border:1px solid #4a3f2a;border-radius:7px;background:#1d1822;color:#e9dcc0;font:inherit;padding:5px 2px;position:relative}
.md-carta button:hover:not(:disabled){border-color:#d4af37}
.md-carta button:disabled{opacity:.35;cursor:default}
.md-carta button[aria-pressed=true]{border-color:#f3d59a;background:#3a2d4c;color:#f7e6ad}
.md-dados{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}
.md-dados button{font-weight:700;min-height:32px}
.md-dados button[data-n]::after{content:attr(data-n);position:absolute;top:0;right:4px;font-size:10px;color:#f3d59a}
.md-escolhidos{display:flex;flex-wrap:wrap;gap:5px;align-items:center;min-height:34px;font-size:12px}
.md-escolhidos span{color:#b4b4be;font-size:11px;line-height:1.3}
.md-escolhidos button{display:inline-flex;align-items:center;gap:7px;min-height:34px;padding:3px 10px;border:1px solid #d4af37;border-radius:99px;background:#3a2d4c;color:#f7e6ad;font:inherit;font-weight:700;cursor:pointer}
.md-escolhidos button b{font-size:17px;line-height:1;color:#ffb3a7}
.md-escolhidos .md-limpar{margin-left:auto;border-color:#4a3f2a;background:#1d1822;color:#e9dcc0;font-weight:400}
.md-attrs{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px}
.md-attrs button{padding:3px 0;line-height:1.25}
.md-attrs b{display:block;font-size:10px}
.md-linha{display:flex;gap:8px;align-items:end}
.md-linha label{flex:1;min-width:0;font-size:11px;color:#b4b4be}
.md-linha input{display:block;width:100%;box-sizing:border-box;margin-top:3px;padding:6px 8px;border:1px solid #4a3f2a;border-radius:7px;background:#111115;color:#f4ead2;font:13px 'JetBrains Mono',monospace;user-select:text}
.md-carta button[data-md-rolar]{flex:1;min-height:34px;background:#d4af37;border-color:#d4af37;color:#141106;font-weight:800;overflow-wrap:anywhere}
.md-erro{margin:0;color:#ff9a9a}
.md-registro{display:grid;gap:4px;max-height:190px;overflow:auto}
.md-registro:empty{display:none}
.md-registro div{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 8px;padding:5px 8px;border:1px solid #2f2935;border-radius:7px;background:#15121a}
.md-registro span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.md-registro strong{color:#d4af37}
.md-registro small{grid-column:1/-1;color:#a9a2b3;font-size:10.5px;overflow-wrap:anywhere}
#md-tela{position:fixed;inset:0;z-index:2147483000;pointer-events:none;display:grid;place-content:center;justify-items:center;background:#0005}
.md-mesa{display:grid;grid-template-columns:repeat(var(--md-dados),minmax(0,1fr));width:min(calc(var(--md-dados)*300px + 120px),94vw)}
.md-mesa canvas{width:100%}
.md-legenda{display:grid;gap:3px;max-width:min(460px,88vw);padding:10px 16px;border:1px solid #b89a48;border-radius:10px;background:#141018ee;color:#f7df9a;text-align:center;opacity:0;overflow-wrap:anywhere}
.md-legenda.pronta{opacity:1}
.md-placar{display:flex;justify-content:center;gap:26px;font-size:14px}
.md-placar span{display:grid}
.md-placar strong{font:800 40px/1.1 'JetBrains Mono',monospace;color:#fff1c4}
`;
  document.head.append(css);

  window.MesaDados = { usar, estado, mudar, aoMudar, limpar, criar, registrar, rolar, teste, ataque, texto, mostrar, carta, escolhidos, direitoTira, semUm, desenhar, skinPadrao, limparSkin };
})();
