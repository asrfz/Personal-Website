"use strict";

import { inject } from "@vercel/analytics";
inject();

/*
 * Independent prints traced against Aiden's 1543 × 1057 Figma artboard.
 * Source photos remain unmodified; all framing, crops and angles are CSS.
 * Selecting a print raises THAT SAME element without changing its crop.
 */
const W=1543,H=1057;
const exhibits=[
  {
    id:"portugal",label:"Portugal — travels",title:"Sintra, Portugal",order:8,
    text:"I love to travel and have visited 20 countries.\nI speak four languages fluently: English, Persian, French, and Spanish.",
    file:"portugal.webp",rect:[220,178,285,429],angle:-3.4,position:"50% 50%",rim:5,bottom:5
  },
  {
    id:"waterloo",label:"University of Waterloo — Biomedical Engineering",title:"Waterloo, ON",order:2,
    text:"I study Biomedical Engineering at the University of Waterloo (88% average, 3.9 GPA).\nI received the Co-op Student of the Year Award and Dr. Stanley F. Leavine Scholarship.",
    file:"waterloo.webp",rect:[451,259,340,337],angle:1.65,position:"50% 0%",rim:0,bottom:0
  },
  {
    id:"shopify",label:"Shopify — Machine Learning Engineering",title:"Montreal, QC",order:3,
    text:"In fall 2026, I interned as a Machine Learning Engineer\non Shopify’s Recommendations team.",
    file:"shopify.webp",rect:[739,177,510,309],angle:1.8,position:"50% 65%",rim:1,bottom:1
  },
  {
    id:"publications",label:"Milwaukee conference — Publications",title:"Milwaukee, Wisconsin",order:4,
    text:"I have contributed to two published papers.\nOne covers AI clinical decision support in primary care;\nthe other, 5G rail networks in Canada.",
    file:"milwaukee.webp",rect:[266,587,324,264],angle:1.8,position:"50% 26%",rim:5,bottom:5
  },
  {
    id:"basketball",label:"Basketball — Sports",title:"Markham, ON",order:6,
    text:"I play basketball, tennis, and table tennis.",
    file:"basketball.webp",rect:[597,501,420,333],angle:3.1,position:"50% 0%",rim:10,bottom:43,cropScale:1.17,cropOrigin:"left top"
  },
  {
    id:"ligara",label:"FaceTime — Ligara",title:"Ligara · FaceTime with cofounder",order:5,
    text:"I co-founded Ligara, a computational platform for predicting PROTAC candidates.\nWe were referred to a16z’s alpha fellowship and ranked a top 10% applicant to YC W27.",
    file:"ligara.webp",rect:[428,749,165,222],angle:3.1,position:"50% 0%",rim:9,bottom:11,cropScale:1.14,cropOrigin:"46% top"
  },
  {
    id:"internships",label:"SickKids — Previous Internships",title:"Toronto, ON",order:7,
    text:"I previously interned at SickKids, Women’s College Hospital, and WSP.",
    file:"internships.webp",rect:[847,443,184,239],angle:-2.8,position:"50% 50%",rim:1,bottom:1,cropScale:1.105,cropAngle:3.25
  }
];

const gallery=document.getElementById("exhibits");
const story=document.getElementById("story");
const storyContent=document.getElementById("story-content");
const title=document.getElementById("story-title");
const body=document.getElementById("story-body");
const locationLabel=document.getElementById("story-location");
const home=document.getElementById("home");
const buttons=new Map();
let current=null;
const defaultTitle=title.textContent,defaultBody=body.textContent;

function setRect(el,[x,y,w,h]){
  el.style.left=(x/W*100)+"%";
  el.style.top=(y/H*100)+"%";
  el.style.width=(w/W*100)+"%";
  el.style.height=(h/H*100)+"%";
}

function updateStory(id,{scroll=false}={}){
  const selected=exhibits.find(exhibit=>exhibit.id===id);
  current=selected?.id??null;
  gallery.classList.toggle("has-selection",Boolean(selected));
  story.classList.toggle("has-story",Boolean(selected));
  buttons.forEach((button,key)=>{
    const active=key===current;
    button.classList.toggle("is-selected",active);
    button.setAttribute("aria-pressed",String(active));
  });
  title.textContent=selected?.title??defaultTitle;
  body.textContent=selected?.text??defaultBody;
  locationLabel.hidden=!selected || selected.id==="ligara";
  storyContent.classList.remove("enter");
  void storyContent.offsetWidth;
  storyContent.classList.add("enter");
  if(scroll&&selected&&matchMedia("(max-width:850px)").matches){
    if(story.getBoundingClientRect().bottom>innerHeight){
      story.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth",block:"nearest"});
    }
  }
}

for(const exhibit of exhibits){
  const button=document.createElement("button");
  button.type="button";
  button.className="photo";
  button.dataset.exhibit=exhibit.id;
  button.setAttribute("aria-label",exhibit.label);
  button.setAttribute("aria-pressed","false");
  button.setAttribute("aria-controls","story");
  button.style.setProperty("--order",exhibit.order);
  button.style.setProperty("--angle",exhibit.angle+"deg");
  button.style.setProperty("--rim",(exhibit.rim/W*100)+"cqw");
  button.style.setProperty("--bottom",(exhibit.bottom/W*100)+"cqw");
  setRect(button,exhibit.rect);
  const windowPane=document.createElement("span");
  windowPane.className="print-window";
  const img=document.createElement("img");
  img.src="/archive/assets/photos/"+exhibit.file;
  img.alt="";
  img.decoding="sync";
  img.draggable=false;
  img.style.objectPosition=exhibit.position;
  img.style.setProperty("--crop-scale",exhibit.cropScale||1);
  img.style.setProperty("--crop-angle",(exhibit.cropAngle||0)+"deg");
  img.style.transformOrigin=exhibit.cropOrigin||"center";
  windowPane.append(img);
  button.append(windowPane);
  button.addEventListener("click",ev=>updateStory(current===exhibit.id?null:exhibit.id,{scroll:ev.detail>0}));
  button.addEventListener("keydown",ev=>{
    if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(ev.key))return;
    ev.preventDefault();
    const i=exhibits.indexOf(exhibit);
    const direction=["ArrowLeft","ArrowUp"].includes(ev.key)?-1:1;
    buttons.get(exhibits[(i+direction+exhibits.length)%exhibits.length].id)?.focus();
  });
  buttons.set(exhibit.id,button);
  gallery.appendChild(button);
}
home.addEventListener("click",()=>updateStory(null));
gallery.addEventListener("click",event=>{if(event.target===gallery&&current)updateStory(null);});
document.addEventListener("keydown",ev=>{
  if(ev.key==="Escape"&&current){const previous=current;updateStory(null);buttons.get(previous)?.focus({preventScroll:true});}
});

/* A restrained monochrome, silver-grain wall texture. Point and broad
   variation imitate an unlit photographic paper surface, not a red glow. */
try {
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=512;
  const context=canvas.getContext("2d");
  const data=context.createImageData(512,512);
  let seed=27401;
  function next(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
  const gridSize=16,field=Array.from({length:gridSize*gridSize},()=>next());
  function coarse(x,y){
    const gx=x/32,gy=y/32,ix=Math.floor(gx),iy=Math.floor(gy),fx=gx-ix,fy=gy-iy;
    const at=(u,v)=>field[(v%gridSize)*gridSize+(u%gridSize)];
    return (at(ix,iy)*(1-fx)+at(ix+1,iy)*fx)*(1-fy)+(at(ix,iy+1)*(1-fx)+at(ix+1,iy+1)*fx)*fy;
  }
  for(let y=0;y<512;y++)for(let x=0;x<512;x++){
    const i=(y*512+x)*4;
    const grain=(next()+next()+next()-1.5)*10.5;
    const glint=next()>.994?next()*8:0;
    const value=Math.max(4,Math.min(43,Math.round(18+grain+(coarse(x,y)-.5)*7+glint)));
    data.data[i]=data.data[i+1]=data.data[i+2]=value;
    data.data[i+3]=255;
  }
  context.putImageData(data,0,0);
  document.documentElement.style.setProperty("--wall-grain",`url("${canvas.toDataURL("image/png")}")`);
}catch{}

// Hand lettering on the basketball print.
function drawing(parent,name,w,h,draw){
  const paper=document.createElement('canvas');
  paper.className=name;
  paper.setAttribute('aria-hidden','true');
  paper.width=w*3; paper.height=h*3;
  const pen=paper.getContext('2d');
  pen.scale(3,3);
  pen.lineCap=pen.lineJoin='round';
  function line(path,color,width){
    pen.strokeStyle=color;
    pen.lineWidth=width;
    pen.stroke(new Path2D(path));
  }
  draw(pen,line);
  parent.append(paper);
}
drawing(buttons.get('basketball'),'graphite',420,43,(pen,line)=>{
  const letters={
    o:[9,'M6 2 C2 0 -2 9 3 9 C7 9 10 1 5 2 Q5 5 10 3'],
    n:[10,'M2 2 L0 9 Q8 -2 7 4 T10 8'],
    t:[7,'M6 -3 Q-2 14 7 7 M0 3 L9 2'],
    h:[10,'M1 9 Q8 -6 5 -5 Q2 -4 1 8 Q10 -2 7 5 Q5 11 10 7'],
    e:[9,'M0 6 Q8 5 6 2 Q4 0 1 5 Q-1 12 9 7'],
    c:[8,'M6 3 C5 -2 -6 14 8 7'],
    u:[10,'M2 2 Q-2 16 8 2 Q5 12 10 7'],
    r:[8,'M2 2 L0 9 Q4 0 8 3'],
    ' ':[6,'']
  };
  const inscription=[...'on the court'];
  const width=inscription.reduce((sum,ch)=>sum+letters[ch][0]*1.16,0);
  pen.translate(210,21.5);
  pen.rotate(.012);
  pen.translate(-width/2,-2.8);
  for(const [i,ch] of inscription.entries()){
    const [advance,path]=letters[ch];
    pen.save();pen.translate(0,Math.sin(i*1.7)*.7);pen.scale(1.16,1.15);
    line(path,'#302e2a',1.24);
    pen.restore();pen.translate(advance*1.16,0);
  }
});
{
  let state=7701;
  const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const ground=document.createElement('canvas');
  ground.width=2360;ground.height=1500;ground.className='underpainting';
  ground.setAttribute('aria-hidden','true');
  const ctx=ground.getContext('2d');
  ctx.scale(2,2);
  // Broken pigment, with the denser part tucked behind a print.
  function pigment(x,y,angle,length,width){
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);
    for(let i=0;i<width*4;i++){
      const t=random(),v=width*t;
      const falloff=Math.sin(t*Math.PI);
      const start=random()*36;
      const end=length*(.28+.42*falloff+.22*random()+.075*Math.sin(32*t));
      const fade=ctx.createLinearGradient(0,0,end,0);
      const ink=.027+.08*random();
      fade.addColorStop(0,'rgba(199,197,183,'+ink+')');
      fade.addColorStop(.55,'rgba(199,197,183,'+ink*.67+')');
      fade.addColorStop(1,'rgba(199,197,183,0)');
      ctx.strokeStyle=fade;ctx.lineWidth=.4+random()*1.6;
      ctx.beginPath();
      for(let u=start;u<end;u+=4){
        const h=v+Math.sin(u*.018+t)*4+random()*.9;
        if(random()<.18)ctx.moveTo(u,h);else ctx.lineTo(u,h);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
  pigment(225,330,2.68,217,122);
  pigment(263,282,2.74,252,34);
  pigment(825,449,-.35,343,128);
  pigment(807,492,-.32,337,30);
  pigment(410,202,-1.86,112,134);
  gallery.prepend(ground);

  // Translucent torn paper strips; the tape travels with its photograph.
  for(const id of ['shopify','publications']){
    const strip=document.createElement('canvas');
    strip.className='tape';strip.setAttribute('aria-hidden','true');
    strip.width=500;strip.height=86;
    const c=strip.getContext('2d');
    c.beginPath();c.moveTo(8,3);
    for(let x=10;x<490;x+=3)c.lineTo(x,3+random()*2);
    for(let y=4;y<83;y+=2)c.lineTo(489+random()*10,y);
    for(let x=490;x>9;x-=3)c.lineTo(x,82+random()*2);
    for(let y=83;y>2;y-=2)c.lineTo(random()*12,y);
    c.closePath();c.clip();c.fillStyle='#d8cfaf';c.fillRect(0,0,500,86);
    for(let j=0;j<3400;j++){
      c.fillStyle=random()>.5?'#fffce433':'#5f50391a';
      c.fillRect(random()*500,random()*86,random()*30,.3+random());
    }
    buttons.get(id).append(strip);
  }
}
