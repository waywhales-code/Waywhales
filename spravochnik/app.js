"use strict";

const all = (selector, root = document) => [...root.querySelectorAll(selector)];
const home = q("#home-view");
const page = q("#page-view");
const stage = q("#stage");
const picture = q(".field-figure");
const tip = q("#map-tip");
const panel = q("#map-info");
const list = q("#story-list");
const wordmark = q(".wordmark");
let selected = null;
let volume = null;
let slide = 0;
let zoom = 1;
let lastPage = "#home";
let previousFocus = null;
let pageKey = "";
let drag = null;
let suppressClick = false;
const touchPoints = new Map();
let pinch = null;
const markers = all(".field-marker", picture).map((el, i) => {
  const match = el.getAttribute("transform").match(/translate\(([\d.]+)[ ,]+([\d.]+)\)/);
  return {el, x:Number(match[1]), y:Number(match[2]), depth: Math.sin(i*2.39)*103};
});
const stageNodes = all("[data-band], [data-topic]", picture);
const collectionNames = {home:"Об ауре",field:"Что есть в поле",cases:"Кейсы",articles:"Статьи",techniques:"Техники",zones:"Зоны расширения"};
const symbol = (i) => '<svg class="story-icon" style="color:'+topics[i][4]+'" aria-hidden="true" viewBox="0 0 24 24"><use href="#field-glyph-'+i+'" width="24" height="24"/></svg>';
const num = i => String(i+1).padStart(2,"0");
const card = (title, meta, desc, href, image = "") => '<a class="article-card'+(image ? " tech-card" : "")+'" href="'+href+'">'+(image ? '<img class="lesson-thumb" src="./assets/'+image+'" alt="">' : "")+'<span class="meta">'+meta+'</span><h3>'+title+'</h3><p>'+desc+'</p><span class="detail-link">Открыть</span></a>';
const pageHead = (heading, desc) => '<div class="page-top"><a class="crumb" href="#home">WAYWHALES</a><h1>'+heading+'</h1><p class="page-intro">'+desc+'</p></div>';

function topicRow(t, i, homeList) {
  const id = "topic/"+(i+1);
  return '<div class="story-row" data-row="'+i+'"'+(homeList ? ' title="Выделить знак на карте"' : '')+'>'+symbol(i)+'<div><div class="story-title"><h3>'+t[0]+'</h3><a class="detail-link" aria-label="Подробнее о теме «'+t[0]+'»" href="#'+id+'">Подробнее</a></div><p>'+t[2]+'</p></div></div>';
}
list.innerHTML = topics.map((t,i) => topicRow(t,i,true)).join("");
q("#layer-options").innerHTML = fieldLayers.map((b,i) => '<button data-choice="'+i+'">'+num(i)+' · '+b[0]+'</button>').join("");
q("#home-articles").innerHTML = collections.articles.items.map((a,i)=>card(a[0],a[1],a[2].split(". ")[0]+".","#articles/"+(i+1))).join("");

function objectInfo(type, i) {
  if(type === "band") return {label:"Слой "+num(i)+" из 09", name:fieldLayers[i][0], info:fieldLayers[i][2], href:"#layer/"+(i+1)};
  return {label:"Знак поля",name:topics[i][0],info:topics[i][2],href:"#topic/"+(i+1)};
}
function identify(el) {
  return el.hasAttribute("data-band") ? {type:"band", i:Number(el.dataset.band)} : {type:"topic", i:Number(el.dataset.topic)};
}
function paint(item) {
  volume?.setSelection(item?.type||null,item?.i);
  stageNodes.forEach(el => {
    const data=identify(el);
    el.classList.toggle("is-lit",Boolean(item && data.type===item.type && data.i===item.i));
  });
  all("[data-row]",list).forEach(el => el.classList.toggle("current",Boolean(item && item.type==="topic" && Number(el.dataset.row)===item.i)));
}
function clearSelection() {
  selected=null; panel.hidden=true; tip.hidden=true; paint(null);
}
function pick(type, i, pointer, syncList = false) {
  selected={type,i}; tip.hidden=true; paint(selected);
  const data = objectInfo(type,i);
  q("#selection-label").textContent=data.label;
  q("#selection-name").textContent=data.name;
  q("#selection-text").textContent=data.info;
  q("#selection-link").href=data.href;
  panel.hidden=false;
  const r=stage.getBoundingClientRect();
  const relativeY=pointer ? pointer.clientY-r.top : Math.max(50, -r.top+28);
  const top=Math.max(42,Math.min(r.height-panel.offsetHeight-12,relativeY-44));
  panel.style.top=top+"px";
  panel.style.left=pointer && pointer.clientX-r.left < r.width*.47 ? "auto" : "8px";
  panel.style.right=panel.style.left==="auto" ? "8px" : "auto";
  if(syncList && type==="topic") {
    const row=q('[data-row="'+i+'"]',list);
    const offset=row.getBoundingClientRect().top-list.getBoundingClientRect().top;
    if(offset<0 || offset+row.offsetHeight>list.clientHeight) list.scrollTop+=offset-6;
  }
}
function hoverAt(el, e) {
  if(!el || drag || selected || e.pointerType==="touch"){tip.hidden=true;return;}
  const data=identify(el);
  paint(data);
  const info=objectInfo(data.type,data.i);
  const r=stage.getBoundingClientRect();
  tip.textContent=(data.type==="band" ? num(data.i)+" · " : "")+info.name;
  tip.hidden=false;
  const half=tip.offsetWidth/2+5;
  tip.style.left=Math.max(half,Math.min(r.width-half,e.clientX-r.left))+"px";
  tip.style.top=Math.max(tip.offsetHeight+16,e.clientY-r.top)+"px";
}
function mapView() {
  volume?.setScale(zoom);
  q("#field-art").style.transform="scale("+zoom+")";
  const angle=slide*Math.PI/180;
  markers.forEach(({el,x,y,depth}) => {
    const nx=320+(x-320)*Math.cos(angle)+depth*Math.sin(angle);
    el.setAttribute("transform","translate("+nx.toFixed(2)+" "+y+")");
  });
  q('[data-map="in"]').disabled=zoom>=1.8;
  q('[data-map="out"]').disabled=zoom<=.8;
}
function scaleMap(value){zoom=Math.min(1.8,Math.max(.8,Math.round(value*100)/100));mapView();}
q(".map-tools").addEventListener("click", e=>{
  const action=e.target.closest("[data-map]")?.dataset.map;
  if(action==="turn"){if(volume)volume.turn(Math.PI/5);else {slide+=36;mapView();}}
  else if(action==="reset"){slide=0;zoom=1;volume?.reset();clearSelection();mapView();}
  else if(action) scaleMap(zoom+(action==="in"?.2:-.2));
});
q(".small-close").addEventListener("click",clearSelection);
q("#layer-options").addEventListener("click", e=>{
  const b=e.target.closest("[data-choice]"); if(b){stage.scrollIntoView({block:"start"});pick("band",Number(b.dataset.choice));}
});
list.addEventListener("click",e=>{
  if(e.target.closest("a")) return;
  const row=e.target.closest("[data-row]");
  if(row){if(matchMedia("(max-width:630px)").matches)stage.scrollIntoView({block:"start"});pick("topic",Number(row.dataset.row));}
});
list.addEventListener("pointerover",e=>{const row=e.target.closest("[data-row]");if(!selected && row)paint({type:"topic",i:Number(row.dataset.row)});});
list.addEventListener("pointerleave",()=>paint(selected));
picture.addEventListener("pointermove",e=>{
  if(drag && drag.id===e.pointerId){
    const dx=e.clientX-drag.x;
    if(Math.abs(dx)>5) {suppressClick=true;stage.classList.add("dragging");}
    if(suppressClick){slide=drag.start+dx*.38;mapView();tip.hidden=true;}
  } else hoverAt(e.target.closest(".field-band,.field-marker"),e);
});
picture.addEventListener("pointerleave",()=>{tip.hidden=true;paint(selected);});
picture.addEventListener("pointerdown",e=>{
  if(!e.isPrimary || e.button!==0)return;
  drag={id:e.pointerId,x:e.clientX,start:slide};suppressClick=false;
});
const stopDrag=()=>{drag=null;stage.classList.remove("dragging");};
window.addEventListener("pointerup",stopDrag);window.addEventListener("pointercancel",stopDrag);
picture.addEventListener("click",e=>{
  if(suppressClick){suppressClick=false;return;}
  const el=e.target.closest(".field-band,.field-marker");
  if(el){const data=identify(el);pick(data.type,data.i,e,true);}else clearSelection();
});
function touchGap() {
  const [a,b]=[...touchPoints.values()];
  return Math.hypot(a.x-b.x,a.y-b.y);
}
picture.addEventListener("touchstart",e=>{
  for(const finger of e.changedTouches)touchPoints.set(finger.identifier,{x:finger.clientX,y:finger.clientY});
  if(touchPoints.size===2){
    e.preventDefault();stopDrag();suppressClick=true;
    pinch={from:touchGap(),zoom};
  }
},{passive:false});
picture.addEventListener("touchmove",e=>{
  for(const finger of e.changedTouches)touchPoints.set(finger.identifier,{x:finger.clientX,y:finger.clientY});
  if(pinch && touchPoints.size===2){e.preventDefault();scaleMap(pinch.zoom*touchGap()/Math.max(1,pinch.from));}
},{passive:false});
function endTouch(e){
  for(const finger of e.changedTouches)touchPoints.delete(finger.identifier);
  if(touchPoints.size<2)pinch=null;
}
picture.addEventListener("touchend",endTouch);
picture.addEventListener("touchcancel",endTouch);
stage.addEventListener("wheel",e=>{if(!volume && (e.ctrlKey||e.metaKey)){e.preventDefault();scaleMap(zoom+(e.deltaY<0?.1:-.1));}},{passive:false});
stage.addEventListener("keydown",e=>{if(e.key==="Escape")clearSelection();});
try {
  const canvas=q("#aura-volume");
  volume=window.createAura3D?.(canvas,{
    onScale(value){
      zoom=value;
      q('[data-map="in"]').disabled=value>=1.8;
      q('[data-map="out"]').disabled=value<=.8;
    },
    onPick(type,i,event){if(type && Number.isInteger(i))pick(type,i,event,true);else clearSelection();},
    onHover(type,i,event){
      if(selected || !type || !Number.isInteger(i) || !event || event.pointerType==="touch"){tip.hidden=true;return;}
      const item=objectInfo(type,i),r=stage.getBoundingClientRect();
      tip.textContent=(type==="band" ? num(i)+" · " : "")+item.name;tip.hidden=false;
      const half=tip.offsetWidth/2+5;
      tip.style.left=Math.max(half,Math.min(r.width-half,event.clientX-r.left))+"px";
      tip.style.top=Math.max(tip.offsetHeight+16,event.clientY-r.top)+"px";
      paint({type,i});
    },
    onLeave(){tip.hidden=true;paint(selected);}
  });
  if(volume)stage.classList.add("volume-ready");else canvas.hidden=true;
} catch {q("#aura-volume").hidden=true;}
mapView();

function detail(title, crumb, parent, lead, heading, body, question, related) {
  return '<article class="read-page"><a class="crumb" href="#'+parent+'">'+crumb+'</a><h1>'+title+'</h1><p>'+lead+'</p><h2>'+heading+'</h2><p>'+body+'</p>'+(question?'<p class="read-question">'+question+'</p>':'')+(related||'')+'<a class="text-link" href="#start">Вернуться к карте</a></article>';
}
const artLabels = {
  presence:"Два полупрозрачных стеклянных профиля в лиловом свете",
  emotion:"Розовые и янтарные складки ткани",
  memory:"Слои прозрачного янтаря с золотыми включениями",
  bonds:"Два переплетённых стеклянных кольца"
};
let activeGroup="Все темы";
function catalogCards(group){
  return fieldStories.map((story,i)=>{
    if(group!=="Все темы" && group!==story.group)return "";
    return '<a class="topic-tile" href="#topic/'+(i+1)+'" style="--topic-color:'+topics[i][4]+'"><div class="tile-visual">'+symbol(i)+'</div><div><h2>'+ (story.title||topics[i][0]) +'</h2><p>'+story.subtitle+'</p></div></a>';
  }).join("");
}
function topicCatalog(){
  const groups=["Все темы","Чувства и опыт","Отношения","Символы и поверья"];
  return pageHead("Что есть в нашем поле","Пятнадцать знаков карты. У каждого — своё значение, история и практика для самостоятельного наблюдения.")+
    '<div class="catalog-filters" role="group" aria-label="Группа тем">'+groups.map(group=>'<button type="button" data-filter="'+group+'" aria-pressed="'+(activeGroup===group)+'">'+group+'</button>').join("")+'</div><div class="topic-tiles">'+catalogCards(activeGroup)+'</div>';
}
function storyPage(i){
  const story=fieldStories[i], topic=topics[i], title=story.title||topic[0];
  const art='<img src="./assets/'+story.art+'.webp" width="887" height="444" alt="'+artLabels[story.art]+'">';
  const related=story.related.map(j=>'<a href="#topic/'+(j+1)+'">'+symbol(j)+'<span>'+(fieldStories[j].title||topics[j][0])+'</span></a>').join("");
  return '<article class="field-story" style="--topic-color:'+topic[4]+'">'+
    '<a class="back-to-field" href="#field">Все темы поля</a>'+
    '<header class="essay-head"><div class="essay-intro"><div class="essay-category">'+symbol(i)+'<span>'+story.group+'</span></div><h1>'+title+'</h1><p>'+story.lead+'</p></div><figure class="essay-art">'+art+'</figure></header>'+
    '<nav class="essay-jumps" aria-label="В этой истории"><button data-jump="meaning">Значение</button><button data-jump="experience">В жизни</button><button data-jump="practice">Практика</button><button data-jump="example">Разбор</button></nav>'+
    '<div class="essay-body"><section data-part="meaning"><h2>Смысл образа</h2><p>'+story.meaning+'</p></section>'+
    '<section data-part="experience"><h2>Что можно заметить</h2><ul>'+story.cues.map(line=>'<li>'+line+'</li>').join("")+'</ul></section>'+
    '<section class="essay-practice" data-part="practice"><h2>Попробуйте сами</h2><p>'+story.practice+'</p></section>'+
    '<section data-part="example"><div class="example-label">Учебный пример</div><h2>'+story.exampleTitle+'</h2><p>'+story.example+'</p><p>'+story.takeaway+'</p></section>'+
    (story.note?'<aside class="essay-note"><strong>О здоровье</strong><p>'+story.note+'</p><a href="https://www.nhs.uk/mental-health/feelings-symptoms-behaviours/feelings-and-symptoms/hallucinations-hearing-voices/" target="_blank" rel="noopener">Пояснение NHS</a></aside>':'')+
    '<section class="essay-end"><h2>Связанные темы</h2><div class="related-topics">'+related+'</div><a class="button gold" href="#mark/'+(i+1)+'">Показать знак на 3D-карте</a></section></div></article>';
}
page.addEventListener("click",e=>{
  const filter=e.target.closest("[data-filter]");
  if(filter){
    activeGroup=filter.dataset.filter;
    all("[data-filter]",page).forEach(b=>b.setAttribute("aria-pressed",String(b===filter)));
    q(".topic-tiles",page).innerHTML=catalogCards(activeGroup);
  }
  const jump=e.target.closest("[data-jump]");
  if(jump){
    const target=q('[data-part="'+jump.dataset.jump+'"]',page);
    target?.scrollIntoView({block:"start",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
    if(target){const h=q("h2",target);h.setAttribute("tabindex","-1");h.focus({preventScroll:true});}
  }
});

function renderPage(section, id) {
  if(section==="field")return topicCatalog();
  if(section==="topic")return fieldStories[id]?storyPage(id):null;
  if(section==="layer"){
    const l=fieldLayers[id]; if(!l)return null;
    return detail(l[0],"Карта слоёв","home","Слой "+num(id)+" из 09. "+l[1]+".","Как читать этот слой",l[2],"",'<a class="text-link" href="#band/'+(id+1)+'">Показать слой на карте</a>');
  }
  if(section==="techniques"){
    return pageHead("Техники","Три письменные практики по теме ауры. Для каждой понадобятся несколько минут, лист бумаги или блокнот на этой странице.")+'<div class="catalog-grid">'+lessons.map((l,i)=>card(l.title,"Практика "+num(i),l.prompt,"#lesson-"+(i+1),l.image)).join("")+'</div>';
  }
  const c=collections[section];if(!c)return null;
  if(id===null)return pageHead(c.title,c.description)+'<div class="catalog-grid">'+c.items.map((a,i)=>card(a[0],a[1],a[2].split(". ")[0]+".","#"+section+"/"+(i+1))).join("")+'</div>';
  const a=c.items[id];if(!a)return null;
  return detail(a[0],c.title,section,a[2],a[1],a[3],a[4],'<a class="text-link" href="#'+section+'">'+c.title+'</a>');
}
const menu=q(".menu");
function toggleMenu(open) {q("#navigation").classList.toggle("open",open);menu.setAttribute("aria-expanded",String(open));menu.setAttribute("aria-label",open?"Закрыть меню":"Открыть меню");menu.textContent=open?"×":"☰";}
menu.addEventListener("click",()=>toggleMenu(menu.getAttribute("aria-expanded")!=="true"));
document.addEventListener("keydown",e=>{if(e.key==="Escape" && menu.getAttribute("aria-expanded")==="true"){toggleMenu(false);menu.focus();}});
function closeReader(){
  if(!dialog.open)return;
  dialog.close();document.body.classList.remove("has-dialog");
  if(previousFocus?.isConnected && previousFocus!==document.body) previousFocus.focus({preventScroll:true});
}
function exitReader(){history.replaceState(null,"",location.pathname+location.search+(lastPage==="#home"?"":lastPage));closeReader();route(false);}
q(".dialog-close").addEventListener("click",exitReader);
dialog.addEventListener("cancel",e=>{e.preventDefault();exitReader();});
dialog.addEventListener("click",e=>{
  if(e.target!==dialog)return;
  const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)exitReader();
});
function route(scroll = true){
  toggleMenu(false);
  const hash=decodeSafe(location.hash.slice(1))||"home";
  const lesson=/^lesson-([1-3])$/.exec(hash);
  if(lesson || hash==="notebook"){
    if(!dialog.open){previousFocus=document.activeElement;dialog.showModal();document.body.classList.add("has-dialog");}
    if(lesson)showLesson(Number(lesson[1])-1);else showNotebook();
    dialog.scrollTop=0;q("#dialog-title").focus({preventScroll:true});
    return;
  }
  closeReader();
  let [section, raw]=hash.split("/");
  if(section==="lessons")section="techniques";
  const idx=raw && /^\d+$/.test(raw)?Number(raw)-1:null;
  const isHome=["home","top","main","author","atlas","start","band","mark"].includes(section);
  let inner=isHome?null:renderPage(section,idx);
  const displayHome=isHome||inner===null;
  home.hidden=!displayHome;page.hidden=displayHome;
  if(displayHome && volume)requestAnimationFrame(()=>volume.render());
  if(!displayHome && pageKey!==hash)page.innerHTML=inner;
  pageKey=hash;lastPage="#"+hash;
  const activeSection=displayHome?"home":section==="topic"?"field":section==="layer"?"home":section;
  all(".primary a").forEach(a=>{if(a.hash==="#"+activeSection)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");});
  document.title=(displayHome?"Аура и подсознание":q("h1",page)?.textContent||"Аура и подсознание")+" — WAYWHALES";
  if(!scroll)return;
  if(displayHome && ["start","atlas","band","mark"].includes(section)){
    q("#map").scrollIntoView({block:"start"});
    if(section==="mark" && topics[idx])pick("topic",idx,null,true);
    else if(section==="band" && fieldLayers[idx])pick("band",idx);
    else if(section==="start")pick("band",0);else clearSelection();
  } else if(section==="author"){q("#author").scrollIntoView();}
  else {clearSelection();window.scrollTo(0,0);}
}
function decodeSafe(s){try{return decodeURIComponent(s);}catch{return "";}}
document.addEventListener("click",e=>{
  const a=e.target.closest("a");
  if(a && a.origin===location.origin && a.pathname===location.pathname && a.hash && a.hash===location.hash){e.preventDefault();route();}
  if(!a){const row=e.target.closest("#page-view [data-row]");if(row)location.hash="topic/"+(Number(row.dataset.row)+1);}
});
window.addEventListener("hashchange",()=>route());
route();
