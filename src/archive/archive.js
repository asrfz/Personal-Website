"use strict";

import { inject } from "@vercel/analytics";
inject();

/*
 * Independent prints traced against Aiden's 1543 × 1057 Figma artboard.
 * Source photos remain unmodified; all framing, crops and angles are CSS.
 * Selecting a print raises THAT SAME element without changing its crop.
 */
const W=1543,H=1057,MW=400,MH=620;
const exhibits=[
  {
    id:"portugal",label:"Portugal — travels",title:"Sintra, Portugal",order:8,
    text:"I love to travel and have visited 20 countries.\nI speak four languages fluently: English, Persian, French, and Spanish.",
    file:"portugal.webp",rect:[211,177,285,429],mobileRect:[9,36,130,196],angle:-3.4,position:"50% 50%",rim:5,bottom:5
  },
  {
    id:"waterloo",label:"University of Waterloo — Biomedical Engineering",title:"Waterloo, ON",order:2,
    text:"I study Biomedical Engineering at the University of Waterloo (88% average, 3.9 GPA).\nI received the Co-op Student of the Year Award and Dr. Stanley F. Leavine Scholarship.",
    links:[{phrase:"Co-op Student of the Year Award",href:"https://uwaterloo.ca/biomedical-engineering/news/bme-student-named-engineerings-2025-co-op-student-year",preview:"/archive/assets/clippings/waterloo-award.webp",previewPhoto:"/archive/assets/clippings/waterloo-award-photo.jpg"}],
    file:"waterloo.webp",rect:[443,229,340,362],mobileRect:[112,20,176,187],angle:1.65,position:"50% 0%",rim:0,bottom:0
  },
  {
    id:"shopify",label:"Shopify — Machine Learning Engineering",title:"Montréal, QC",order:3,
    text:"In fall 2026, I interned as a Machine Learning Engineer\non Shopify’s Recommendations team.",
    file:"shopify.webp",rect:[733,182,510,309],mobileRect:[116,179,269,163],angle:1.8,position:"50% 65%",rim:1,bottom:1
  },
  {
    id:"publications",label:"Milwaukee conference — Publications",title:"Milwaukee, Wisconsin",order:4,
    text:"I have contributed to two research papers.\nOne covers AI clinical decision support in primary care (preprint).\nThe other covers 5G rail networks in Canada.",
    links:[
      {phrase:"AI clinical decision support in primary care (preprint)",href:"https://preprints.jmir.org/preprint/119801"},
      {phrase:"5G rail networks in Canada",href:"https://doi.org/10.1115/ICEF2025-164660"}
    ],
    file:"milwaukee.webp",rect:[253,581,344,276],mobileRect:[10,248,174,140],angle:1.8,position:"50% 26%",rim:5,bottom:5
  },
  {
    id:"basketball",label:"Basketball — Sports",title:"Markham, ON",order:6,
    text:"I play basketball, tennis, and table tennis.",
    file:"basketball.webp",rect:[582,503,420,333],mobileRect:[99,361,277,220],angle:3.1,position:"50% 0%",rim:10,bottom:43,cropScale:1.17,cropOrigin:"left top"
  },
  {
    id:"ligara",label:"FaceTime — Ligara",title:"Ligara · FaceTime with cofounder",order:5,
    text:"I co-founded Ligara, a computational platform for predicting PROTAC candidates.\nWe were referred to a16z’s alpha fellowship and ranked a top 10% applicant to YC W27.",
    links:[{phrase:"PROTAC",animation:true}],
    file:"ligara.webp",rect:[409,739,165,222],mobileRect:[20,468,102,137],angle:3.1,position:"50% 0%",rim:9,bottom:11,cropScale:1.14,cropOrigin:"46% top"
  },
  {
    id:"internships",label:"SickKids — Previous Internships",title:"Toronto, ON",order:7,
    text:"I previously interned at SickKids, Women’s College Hospital, and WSP.",
    file:"internships.webp",rect:[847,443,184,239],mobileRect:[268,308,113,147],angle:-2.8,position:"50% 50%",rim:1,bottom:1,cropScale:1.105,cropAngle:3.25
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

function setRect(el,exhibit){
  const [x,y,w,h]=exhibit.rect;
  const [mx,my,mw,mh]=exhibit.mobileRect;
  // Desktop coordinates are identical to the original artboard. Phone
  // coordinates use an independent portrait composition, not a zoom.
  for(const [name,value] of Object.entries({
    "--photo-x":x/W*100+"%",
    "--photo-y":y/H*100+"%",
    "--photo-width":w/W*100+"%",
    "--photo-height":h/H*100+"%",
    "--mobile-x":mx/MW*100+"%",
    "--mobile-y":my/MH*100+"%",
    "--mobile-width":mw/MW*100+"%",
    "--mobile-height":mh/MH*100+"%",
    "--mobile-rim":exhibit.rim/w*mw/MW*100+"cqw",
    "--mobile-bottom":exhibit.bottom/w*mw/MW*100+"cqw",
    "--mobile-print-scale":mw/MW/(w/W)
  }))el.style.setProperty(name,value);
}

// Build only the defined inline references as real keyboard-accessible
// anchors, preserving the story's original spacing and plain text.
function renderStoryText(selected){
  const text=selected?.text??defaultBody;
  const refs=(selected?.links??[])
    .map(link=>({...link,index:text.indexOf(link.phrase)}))
    .filter(link=>link.index>=0)
    .sort((a,b)=>a.index-b.index);
  body.querySelectorAll("video").forEach(video=>video.pause());
  body.replaceChildren();
  let offset=0;
  for(const link of refs){
    if(link.index<offset)continue;
    body.append(document.createTextNode(text.slice(offset,link.index)));
    if(link.animation){
      if(matchMedia("(min-width:851px) and (hover:hover) and (pointer:fine)").matches){
        const trigger=document.createElement("span");
        trigger.className="story-reference protac-reference";
        trigger.tabIndex=0;
        trigger.textContent=link.phrase;
        trigger.setAttribute("aria-describedby","protac-caption");
        const preview=document.createElement("span");
        preview.className="protac-preview";
        preview.setAttribute("role","tooltip");
        const video=document.createElement("video");
        video.src="/archive/assets/clippings/mz1-rotation.webm";
        video.poster="/archive/assets/clippings/mz1-poster.webp";
        video.muted=true;
        video.loop=true;
        video.playsInline=true;
        video.preload="none";
        video.setAttribute("aria-hidden","true");
        const caption=document.createElement("span");
        caption.id="protac-caption";
        caption.className="protac-caption";
        caption.textContent="MZ1 — PROTAC · PDB 5T35";
        preview.append(video,caption);
        trigger.append(preview);
        const play=()=>{if(!matchMedia("(prefers-reduced-motion:reduce)").matches)video.play().catch(()=>{});};
        const pause=()=>{if(!trigger.matches(":hover, :focus-visible"))video.pause();};
        trigger.addEventListener("pointerenter",play);
        trigger.addEventListener("pointerleave",pause);
        trigger.addEventListener("focus",play);
        trigger.addEventListener("blur",pause);
        body.append(trigger);
      }else body.append(document.createTextNode(link.phrase));
      offset=link.index+link.phrase.length;
      continue;
    }
    const anchor=document.createElement("a");
    anchor.className="story-reference";
    anchor.textContent=link.phrase;
    anchor.href=link.href;
    anchor.target="_blank";
    anchor.rel="noopener noreferrer";
    anchor.setAttribute("aria-label",link.phrase+" (opens in a new tab)");
    if(link.preview){
      anchor.classList.add("story-reference--clipping");
      const clipping=document.createElement("span");
      clipping.className="award-clipping";
      clipping.setAttribute("aria-hidden","true");
      const image=document.createElement("img");
      image.src=link.preview;
      image.alt="";
      image.width=862;
      image.height=269;
      image.draggable=false;
      image.className="award-headline";
      clipping.append(image);
      if(link.previewPhoto){
        const photo=document.createElement("img");
        photo.className="award-photo";
        photo.src=link.previewPhoto;
        photo.alt="";
        photo.width=322;
        photo.height=480;
        photo.draggable=false;
        clipping.append(photo);
      }
      anchor.append(clipping);
    }
    body.append(anchor);
    offset=link.index+link.phrase.length;
  }
  body.append(document.createTextNode(text.slice(offset)));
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
  renderStoryText(selected);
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
  setRect(button,exhibit);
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

/* A flat black paper stock with microscopic, high-frequency tooth. No
   cloudy lighting, gradients, or mottled low-frequency fields. */
try {
  const canvas=document.createElement("canvas");
  const size=384;
  canvas.width=canvas.height=size;
  const context=canvas.getContext("2d");
  const data=context.createImageData(size,size);
  let seed=27401;
  function next(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
  for(let i=0;i<data.data.length;i+=4){
    const grain=(next()+next()+next()-1.5)*7;
    const value=Math.max(7,Math.min(30,Math.round(16+grain)));
    data.data[i]=data.data[i+1]=data.data[i+2]=value;
    data.data[i+3]=255;
  }
  context.putImageData(data,0,0);
  document.documentElement.style.setProperty("--wall-grain",`url("${canvas.toDataURL("image/png")}")`);
  // Separate silver-grain layer for the photographs, never resampled
  // or permanently composited into the original asset.
  const film=document.createElement("canvas");
  film.width=film.height=192;
  const fctx=film.getContext("2d");
  const filmData=fctx.createImageData(192,192);
  for(let i=0;i<filmData.data.length;i+=4){
    const value=next()<.48?0:255;
    filmData.data[i]=filmData.data[i+1]=filmData.data[i+2]=value;
    filmData.data[i+3]=Math.round(18+next()*80);
  }
  fctx.putImageData(filmData,0,0);
  document.documentElement.style.setProperty("--print-grain",`url("${film.toDataURL("image/png")}")`);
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
  // Translucent torn paper strips; the tape travels with its photograph.
  for(const id of ['shopify']){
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
