'use strict';
(() => {
const $ = id => document.getElementById(id);
const reader=$('reader'), volume=$('volume'), tools=$('tools'), meter=$('meter');
const prev=$('prev'), next=$('next'), full=$('full'), status=$('status');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const ratio=148.5/210;
const art=['art/morning.webp','art/evening.webp','art/mini.webp'];
let width, height, single, stops=[], pos=0, ready=false, turning=false, pending=false, resizeFrame=0;
let activeTimers=[];
const node=(tag,cls,parent)=>{
  const e=document.createElement(tag);
  if(cls)e.className=cls;
  if(parent)parent.append(e);
  return e;
};
const place=(e,x,y)=>Object.assign(e.style,{left:x+'%',top:y+'%'});
const prop=(e,key,value)=>e.style.setProperty('--'+key,value);
const svg=body=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+body+'</svg>';
const hand=svg('<path d="M9 12V5.5a1.65 1.65 0 0 1 3.3 0v5.2-1a1.65 1.65 0 0 1 3.3 0V11a1.6 1.6 0 0 1 3.2.1v1a1.55 1.55 0 0 1 3.1.1v3.6c0 3-1.7 4.5-2.8 5.7H10l-5.4-6a1.9 1.9 0 0 1 2.5-2.8L9 14.2V12ZM5.3 8a5.7 5.7 0 0 1 10.4-4.6"/>');
const check=svg('<path d="M4 12l5 5L20 6"/>');
const twig='<path d="M4 15Q38 6 65 15M14 12l-9-2m16 1-10-5m15 5L17 3m14 8-6-8m11 8-5-9m11 10-4-9m11 10-5-8m11 9-4-7M20 12l-9 5m16-6-10 8m17-8-11 10m18-9-10 9m17-8-9 8m15-7-8 7" fill="none" stroke="#45756a" stroke-width="1.8" stroke-linecap="round"/><g fill="#c44734"><circle cx="60" cy="9" r="3.1"/><circle cx="66" cy="12" r="3.4"/><circle cx="60" cy="16.5" r="3"/></g>';
const sprig='<svg class="sprig" viewBox="0 0 168 24" aria-hidden="true">'+twig+'<g transform="translate(168 0) scale(-1 1)">'+twig+'</g><path fill="#de9c3a" d="M84 0l3.1 8.4 9 .3-7.1 5.5 2.6 8.6-7.6-5-7.6 5 2.6-8.6-7.1-5.5 9-.3Z"/></svg>';
function after(ms,fn){
  activeTimers.push(setTimeout(fn,ms));
}
function stopEffects(){
  activeTimers.forEach(clearTimeout);
  activeTimers=[];
  volume.getAnimations?.({subtree:true}).forEach(a=>a.pause());
  for(const a of volume.querySelectorAll('audio')){a.pause();a.currentTime=0}
}
function snow(e,s){
  const layer=node('div','snow',e);
  for(let i=0;i<(s===3?52:31);i++){
    const f=node('i','',layer);
    f.style.left=(i*41.53%100)+'%';
    f.style.width=(.34+(i*37%10)*.095)+'%';
    prop(f,'time',(s===3?1.75+i%7*.2:6+i%9*.57)+'s');
    if(s===3)prop(f,'ay',height*(i*37.6%148)/100+'px');
    prop(f,'delay',-i*.673+'s');
  }
}
function halo(e,x,y){
  const h=node('div','shine',e);place(h,x,y);
}
function lights(e,coords){
  const wrap=node('div','lights',e);
  coords.forEach(([x,y],i)=>{
    const light=node('i','bulb',wrap);place(light,x,y);prop(light,'delay',i*.115+'s');
  });
}
function glints(e,coords){
  coords.forEach(([x,y],i)=>{
    const a=node('i','flare',e);place(a,x,y);prop(a,'delay',(-i*.73)+'s');
  });
}
function burst(e,x,y,flakes=false,count=16){
  if(reduce.matches)return;
  const wrap=node('div','scatter',e);
  for(let i=0;i<count;i++){
    const a=node('i','',wrap);
    place(a,x+(flakes?(Math.random()-.5)*33:0),y);
    const angle=Math.PI*2*i/count;
    const length=width*(.08+Math.random()*.2);
    const dx=flakes?(Math.random()-.5)*width*.25:Math.cos(angle)*length;
    const dy=flakes?height*(.25+Math.random()*.29):Math.sin(angle)*length;
    a.style.width=(.8+Math.random()*1.3)+'%';
    if(!flakes){a.style.background=['#ffe998','#fffceb','#ffc142'][i%3];a.style.borderRadius='1px'}
    a.animate([{opacity:1,transform:'translate(0,0) rotate(0turn)'},{opacity:.96,offset:.55},
      {opacity:0,transform:'translate('+dx+'px,'+dy+'px) rotate(1turn) scale(.38)'}],
      {duration:flakes?1580:910,easing:flakes?'ease-in':'ease-out',delay:Math.random()*(flakes?500:130)});
  }
  after(2200,()=>wrap.remove());
}
function decorate(e,i,x,y){
  const apple='<path d="M12 7Q11 3 15 1" fill="none" stroke="#744018" stroke-width="2"/><path fill="#749034" d="M13 5Q16 0 22 3Q18 7 13 5"/><path fill="#cc291c" stroke="#922d14" d="M12 7C0 0-2 23 12 21C25 24 25 1 12 7"/><path d="M5 12Q6 8 9 9" fill="none" stroke="#ffca93" stroke-width="2" stroke-linecap="round"/>';
  const cone='<ellipse cx="12" cy="12" rx="8.5" ry="11.5" fill="#773916"/>'+Array.from({length:4},(_,j)=>'<path d="M6 '+(5+j*4)+'q1 5 6 0q4 5 6 0" fill="none" stroke="#f7b545" stroke-width="2.6" stroke-linecap="round"/>').join('');
  const beads=Array.from({length:9},(_,j)=>'<circle cx="'+(2+2.5*j)+'" cy="'+(8+Math.sin(j*Math.PI/8)*6)+'" r="1.55" fill="#d63318" stroke="#73260c" stroke-width=".24"/><circle cx="'+(1.7+2.5*j)+'" cy="'+(7.5+Math.sin(j*Math.PI/8)*6)+'" r=".48" fill="#ffcf91"/>').join('');
  const item=node('div','gift',e);
  item.innerHTML=svg([apple,cone,beads][i]);
  const [tx,ty,size]=[[89,44,8.8],[81.6,59,7.1],[87,51,23]][i];
  place(item,tx,ty);item.style.width=size+'%';
  if(!reduce.matches){
    item.animate([{left:x+'%',top:y+'%',transform:'translate(-50%,-50%) scale(.5) rotate(-15deg)'},
      {left:(x+tx)/2+'%',top:Math.min(ty,y)-17+'%',transform:'translate(-50%,-50%) scale(1.07) rotate(9deg)'},
      {left:tx+'%',top:ty+'%',transform:'translate(-50%,-50%)'}],
      {duration:850,easing:'ease-in-out'});
  }
  after(830,()=>burst(e,tx,ty,false,10));
}
function exercise(e,s){
  const data=story[s-1],count=data.targets.length;
  const tip=node('div','tip'+(data.top?' top':''),e);
  const used=new Set();
  function update(){
    const done=used.size===count;
    tip.classList.toggle('done',done);
    tip.innerHTML=done?check+data.success:hand+data.task+(count>1?'<span class="count">'+used.size+' / '+count+'</span>':'');
    if(used.size)status.textContent=tip.textContent;
  }
  update();
  data.targets.forEach(([x,y,size,label],i)=>{
    const b=node('button','hit',e);
    b.type='button';b.setAttribute('aria-label',label);
    place(b,x,y);b.style.width=size+'%';
    b.onclick=()=>{
      if(turning || used.has(i))return;
      used.add(i);b.disabled=true;b.classList.remove('hint');
      if(s===2||s===3||s===7)b.classList.add('marked');
      if(s===1)burst(e,x,16,true,70);
      if(s===2||s===3)burst(e,x,y);
      if(s===4){
        node('div','paint nose twitch',e);
        burst(e,x,y,false,10);
      }
      if(s===5)decorate(e,i,x,y);
      if(s===6){
        halo(e,x,y);burst(e,x,y);
        lights(e,[[67,29],[62,35],[74,36],[58,41],[68,43],[78,46],[52,49],[62,52],[72,52],[84,54],[51,59],[64,60],[79,61],[89,64],[58,67],[72,69],[83,70]]);
      }
      if(s===7){
        burst(e,x,y);after(300,()=>burst(e,56,10,false,33));
        after(700,()=>burst(e,76,35));after(1100,()=>burst(e,28,30));
        halo(e,x,y);
      }
      if(s===5&&used.size===count){tip.querySelector('.count').textContent='3 / 3';after(820,update)}else update();
    };
    if(![2,3,7].includes(s))after(s===5?3600:2000,()=>{if(!used.has(i))b.classList.add('hint')});
  });
}

// Состав сборника. Нумерация вычисляется после загрузки шрифтов.
const chapters=[
 {portrait:1,by:'Ирина Веснина',vk:'https://vk.ru/kubikikirov',title:'Ёжик Тимка и пропавший день недели',cover:'tim/cover.webp',hue:'#235779'},
 {portrait:3,by:'Наталья Сабаева',vk:'https://vk.ru/yalogopedsab',title:'Умные приключения кролика Чика',subtitle:'Чик и пропавшие волшебные звуки',cover:'chik/cover-full.webp',hue:'#486632'},
 {portrait:2,by:'Ирина Тишко',vk:'https://vk.ru/logoir229437749',title:'Секрет зимнего леса',subtitle:'Знакомство детей дошкольного возраста с зимующими птицами',cover:'les/cover.webp',hue:'#3d5186'},
 {portrait:4,by:'Александра Мирнова',vk:'https://vk.ru/alekslogoped',title:'Как ёжик ёлку украшал',cover:'art/morning.webp',hue:'#9e3627'}
];
const books=[
 sources.tim.map((s,i)=>({name:s.title,p:s.paragraphs,img:s.img.replace('images/','tim/'),qs:sources.qs[i]})),
 sources.chik.map(s=>({name:s.title,p:s.paras,img:'chik/'+s.img,task:s.task,choices:s.choices})),
 sources.les.map((s,i)=>({name:i===0?'Секрет зимнего леса':'',p:s.text.split(/\n\s*\n/),img:'les/'+s.img+'.webp'})),
 story.map(s=>({name:'',p:s.text}))
];
const indexButton=$('contents'), forest=$('forest');
forest.volume=.13;
let listing=[],tocAt,ambience=false;
const master=$('master'), music=$('music'), paperTurn=$('paperTurn');
let muted=false, started=false;
try{muted=localStorage.getItem('sbornik.mute')==='1'}catch{}
function playMusic(){
 if(muted||document.hidden||!started||!music.paused)return;
 music.play().catch(()=>{ /* Следующее действие читателя повторит запуск. */ });
}
function pageSound(){
 started=true;
 if(muted||document.hidden)return;
 paperTurn.currentTime=0;
 paperTurn.play().catch(()=>{});
 playMusic();
}
function stopTracks(){
 music.pause();
 paperTurn.pause();
 paperTurn.currentTime=0;
 forest.pause();
}
function syncMaster(){
 master.classList.toggle('muted',muted);
 master.title=muted?'Включить звук':'Выключить звук';
 master.setAttribute('aria-label',master.title);
 for(const a of [music,paperTurn,forest])a.muted=muted;
 updateSound();
}
master.onclick=()=>{
 muted=!muted;
 try{localStorage.setItem('sbornik.mute',muted?'1':'0')}catch{}
 if(muted){stopTracks();pauseForest()}
 syncMaster();
 if(!muted){started=true;playMusic()}
};
function resumeTracks(){
 if(document.hidden||muted)return;
 playMusic();
 if(ambience&&forest.paused)forest.play().catch(()=>{ambience=false;updateSound()});
}
document.addEventListener('visibilitychange',()=>document.hidden?stopTracks():resumeTracks());
window.addEventListener('pagehide',stopTracks);
window.addEventListener('pageshow',resumeTracks);
syncMaster();
function button(parent,cls,name,action){
 const b=node('button',cls,parent);b.type='button';b.textContent=name;
 b.onclick=ev=>{if(!turning)action(ev,b)};
 return b;
}
function picture(parent,src,alt,cls=''){
 const a=node('img',cls,parent);a.alt=alt;a.draggable=false;a.src=src;return a;
}
function heading(e,label){node('h2','heading',e).textContent=label}
function flourish(e){e.insertAdjacentHTML('beforeend',sprig)}
function flag(e,label){node('div','flag',e).textContent=label}
function artPanel(el,c){
 if(c!==3)picture(el,chapters[c].cover,chapters[c].title);
 else{
  const a=node('div','smallCover',el);
  a.setAttribute('role','img');a.setAttribute('aria-label',chapters[c].title);
 }
}
function people(e){
 flourish(e);heading(e,'Авторы книги');
 // Порядок на общей иллюстрации отличается от порядка сказок.
 const groupOrder=[...chapters].sort((a,b)=>a.portrait-b.portrait);
 const names=node('div','names',e);
 for(const ch of groupOrder){
  const n=node('a','authorLink',names);
  n.href=ch.vk;
  n.target='_blank';
  n.rel='noopener noreferrer';
  n.title=ch.by+' во ВКонтакте (откроется в новой вкладке)';
  n.setAttribute('aria-label',n.title);
  const [a,b]=ch.by.split(' ');
  node('span','',n).textContent=a;
  node('strong','',n).textContent=b;
 }
 node('div','starline',e).textContent='✦';
 picture(e,'art/authors-fir.webp',groupOrder.map(ch=>ch.by).join(', '),'group');
}
function contents(e){
 flourish(e);heading(e,'Оглавление');
 const list=node('div','listing',e);
 chapters.forEach((ch,c)=>{
  const b=button(list,'chapterLink','',()=>jump(listing[c].pos));
  const cover=node('div','thumb',b);artPanel(cover,c);cover.setAttribute('aria-hidden','true');
  const label=node('span','tocLabel',b);
  node('strong','',label).textContent=ch.title;
  node('span','',label).textContent=ch.by;
  const fol=node('span','goto',b);fol.textContent=listing[c].page;
  b.setAttribute('aria-label',ch.title+'. '+ch.by+'. Страница '+fol.textContent);
 });
}
function sectionTitle(e,c){
 const ch=chapters[c];
 flag(e,['Сказка первая','Сказка вторая','Сказка третья','Сказка четвёртая'][c]);
 const garland=node('div','firHeader',e);
 garland.setAttribute('aria-hidden','true');
 for(const side of ['leftStar','rightStar']){
  const pendant=node('i','pendant '+side,garland);
  node('i','giltStar',pendant);
 }
 const ball=node('div','bauble',e);
 const cap=node('div','giltCap',ball);
 cap.setAttribute('aria-hidden','true');
 picture(ball,'art/author'+ch.portrait+'.webp',ch.by,'avatar');
 node('div','by',e).textContent=ch.by;
 const lettering=node('h2','heading',e);
 node('span','sr',lettering).textContent=ch.title;
 const art=node('span','titleInk',lettering);
 art.setAttribute('aria-hidden','true');
 if(ch.subtitle)node('div','subtitle',e).textContent=ch.subtitle;
 button(e,'read','Читать сказку  →',()=>move(1));
}
function outro(e){
 flourish(e);
 heading(e,'С Новым годом!');
 const words=node('div','wishes',e);
 ['Пусть в твоей неделе всегда найдётся день для встречи с друзьями и вечер для любимой сказки.',
 'А если однажды под ёлкой ты увидишь красное яблочко, присмотрись. Может быть, из-под ветки выглядывает чей-то любопытный носик?',
 'До новых встреч!'].forEach(s=>node('p','',words).textContent=s);
 button(e,'read','К оглавлению',()=>jump(tocAt));
}
function mini(e,i){
 const a=node('div','mini',e);
 const [y,y2]=[[18,367],[18,367],[384,743],[384,743],[754,1110],[753,1110],[1125,1529]][i];
 prop(a,'aspect',512/(y2-y));
 a.style.aspectRatio='512 / '+(y2-y);
 a.style.backgroundPosition=(i%2*100)+'% '+(y/(1536-y2+y)*100)+'%';
}
function pageBase(d){
 const e=node('section','page '+d.kind+' '+((!single&&d.side==='right')?'right':'left')+' ch'+d.c);
 prop(e,'hue',chapters[d.c]?.hue||'#184962');
 e.dataset.page=d.n??'';e.dataset.kind=d.kind;
 return e;
}
function storyPage(d,probe=false){
 const e=pageBase(d),s=books[d.c][d.i];
 const flow=node('div','flow',e);
 if(!d.offset && s.name)node('h2','sceneHead',flow).textContent=s.name;
 else if(d.c===3&&!d.offset)flourish(flow);
 const copy=node('div','copy',flow);
 for(const str of d.text)node('p','',copy).textContent=str;
 if(!probe){
  const spare=node('div','spare',flow);
  if(d.c===3)mini(spare,d.i);
  else if(!s.qs && d.c!==1)flourish(spare);
  else if(s.qs)node('div','ice',spare).textContent='❄';
  else node('div','starglyph',spare).textContent='✦';
  if(s.qs || s.task){
   const b=button(e,'ask',s.qs?'Вопросы после чтения':'Задание Чика',()=>question(e,s,b));
   b.setAttribute('aria-expanded','false');
  }
 }
 return e;
}
function question(e,s,opener){
 const old=e.querySelector('.questions');
 if(old){old.remove();opener.setAttribute('aria-expanded','false');opener.focus({preventScroll:true});return}
 const panel=node('div','questions',e);
 opener.setAttribute('aria-expanded','true');
 panel.setAttribute('role','region');
 const close=button(panel,'dismiss','×',()=>question(e,s,opener));
 close.setAttribute('aria-label','Закрыть вопросы');
 const box=node('div','qbox',panel);
 heading(box,s.qs?'Вопросы после чтения':'Задание Чика');
 if(s.qs){
  const ol=node('ol','',box);
  s.qs.forEach(q=>node('li','',ol).textContent=q);
 }else{
  node('p','',box).textContent=s.task;
  if(s.choices){
   const row=node('div','choices',box);
   for(const [word] of s.choices){
    button(row,'pick',word,(_,b)=>{
     b.classList.add('found');b.disabled=true;
     if(!row.querySelector('button:enabled'))node('b','',box).textContent='Все слова найдены!';
    });
   }
  }
 }
 close.focus({preventScroll:true});
}
function splitScene(c,i){
 const s=books[c][i],chunks=[];
 let offset=0,pars=[],probe,copy,flow;
 function init(){
  probe=storyPage({c,i,offset,kind:'reading',text:[],side:c===3?'left':'right'},true);
  meter.replaceChildren(probe);copy=probe.querySelector('.copy');flow=probe.querySelector('.flow');
 }
 init();
 const fits=arr=>{
  copy.replaceChildren();
  for(const p of arr)node('p','',copy).textContent=p;
  return copy.getBoundingClientRect().bottom<=flow.getBoundingClientRect().bottom-2;
 };
 function push(){
  if(!pars.length)return;
  chunks.push({text:pars,offset});
  offset+=pars.join(' ').length+1;
  pars=[];init();
 }
 for(let part of s.p){
  if(fits([...pars,part])){pars.push(part);continue}
  if(pars.length){push();if(fits([part])){pars.push(part);continue}}
  while(part){
   if(fits([part])){pars.push(part);break}
   let at=0;
   for(const re of [/[.!?…]\s+/gu,/\s+/gu]){
    for(const m of part.matchAll(re)){
     const end=m.index+m[0].trimEnd().length;
     if(!fits([part.slice(0,end)]))break;
     at=end;
    }
    if(at)break;
   }
   if(!at)at=part.indexOf(' ')>0?part.indexOf(' '):part.length;
   pars.push(part.slice(0,at));part=part.slice(at).trimStart();push();
  }
 }
 push();meter.replaceChildren();return chunks;
}
function layout(){
 if(!ready)return;
 if(turning){pending=true;return}
 const old=stops[pos]?.find(v=>v.kind==='reading')||stops[pos]?.[0];
 stopEffects();
 const st=getComputedStyle(reader);
 const ax=reader.clientWidth-parseFloat(st.paddingLeft)-parseFloat(st.paddingRight);
 const ay=reader.clientHeight-parseFloat(st.paddingTop)-parseFloat(st.paddingBottom)-tools.offsetHeight-parseFloat(st.rowGap);
 single=ax<730 || ax/ay<1.02 || (matchMedia('(pointer:coarse)').matches && innerHeight<540&&innerWidth<1100);
 width=Math.max(100,Math.floor(Math.min((ax-6)/(single?1:2),ay*ratio*.951,810)));
 height=width/ratio;
 const type=Math.max(width*(15.5*25.4/72)/148.5,Math.min(17.5,Math.max(14.5,width*.0555)));
 volume.classList.toggle('single',single);
 for(const [k,v] of Object.entries({w:width,h:height,u:width/100,type,'book-width':width*(single?1:2)}))
   prop(document.documentElement,k,v+'px');
 let n=0;
 stops=[[{kind:'front',side:'right'}]];
 function spread(a,b){
  a.n=++n;a.side='left';b.n=++n;b.side='right';
  if(single)stops.push([a],[b]);else stops.push([a,b]);
 }
 spread({kind:'people'},{kind:'contents'});
 tocAt=single?2:1;listing=[];
 books.forEach((arr,c)=>{
  listing.push({pos:stops.length,page:n+1});
  spread({kind:'original',c},{kind:'titlepage',c});
  arr.forEach((s,i)=>{
   const fragments=splitScene(c,i);
   for(const frag of fragments){
    const t={kind:'reading',c,i,...frag},a={kind:'visual',c,i,offset:frag.offset};
    if(single&&fragments.length>1){
     if(c!==3&&frag.offset===0){a.n=++n;a.side='left';stops.push([a])}
     t.n=++n;t.side=c===3?'left':'right';stops.push([t]);
     if(c===3&&frag===fragments.at(-1)){a.n=++n;a.side='right';a.offset=0;stops.push([a])}
    }else if(c===3)spread(t,a);else spread(a,t);
   }
  });
  if(c===0)spread({kind:'gameintro',c},{kind:'game',c});
 });
 spread({kind:'goodbye'},{kind:'ending'});
 stops.push([{kind:'rear',side:'left'}]);
 pos=0;
 if(old){
  let match=[];
  stops.forEach((row,p)=>row.forEach(d=>{
   if(d.kind===old.kind && d.c===old.c && d.i===old.i && (d.offset||0)<=(old.offset||0))match.push(p);
  }));
  pos=match.at(-1)??0;
 }
 render();
}
let week;
function resetGame(){
 const bank=[0,1,2,3,4,5,6];
 for(let i=6;i>0;i--){const j=Math.floor(Math.random()*(i+1));[bank[i],bank[j]]=[bank[j],bank[i]]}
 if(bank.every((v,i)=>v===i))bank.reverse();
 week={bank,placed:new Set(),picked:null,msg:'Расставь дни недели по порядку!'};
}
resetGame();
function gameIntro(e){
 heading(e,'Помоги Тимке собрать неделю!');
 picture(e,'tim/scene-12.webp','Тимка с дневником');
 node('p','',e).textContent='В дневнике Тимки перепутались страницы. Помоги ему расставить семь дней недели по порядку — от понедельника до воскресенья.';
 node('b','',e).textContent='На следующей странице тебя ждёт задание!';
}
function board(e){
 e.replaceChildren();
 if(week.placed.size===7){
  picture(e,'tim/week-win.webp','Тимка и друзья радуются, что неделя собрана','win');
  button(e,'read','Сыграть ещё раз',()=>{resetGame();board(e)});return;
 }
 heading(e,'Дневничок Тимки');
 node('p','instruction',e).textContent='Перетащи карточки на места от 1 до 7. Можно также нажать на карточку, а затем на нужное место.';
 const grid=node('div','board',e);
 function place(k,i){
  if(week.placed.has(i)&&k===null){week.placed.delete(i);week.msg='Карточка возвращена. Попробуй ещё раз.'}
  else if(k===null){week.msg='Сначала выбери карточку.'}
  else if(k===i){week.placed.add(i);week.msg='Правильно! Так держать!'}
  else week.msg='Попробуй ещё раз! Эта карточка вернулась на место.';
  week.picked=null;board(e);
 }
 week.bank.forEach((k,i)=>{
  const [label,col]=sources.days[k];
  if(!week.placed.has(k)){
   const b=button(grid,'day '+col+(week.picked===k?' selected':''),label,()=>{
    week.picked=k;week.msg='Теперь выбери место для этого дня.';board(e);
   });
   b.draggable=true;b.dataset.day=k;
   b.ondragstart=ev=>{ev.dataTransfer.setData('text/plain',String(k));ev.dataTransfer.effectAllowed='move'};
  }else node('span','empty',grid);
  const filled=week.placed.has(i);
  const slot=button(grid,'slot'+(filled?' filled '+sources.days[i][1]:''),(i+1)+'   '+(filled?sources.days[i][0]:'·  ·  ·'),()=>place(week.picked,i));
  slot.dataset.slot=i;slot.setAttribute('aria-label',filled?'Убрать '+sources.days[i][0]:'Место '+(i+1));
  slot.ondragover=ev=>ev.preventDefault();
  slot.ondrop=ev=>{ev.preventDefault();const k=ev.dataTransfer.getData('text/plain');if(/^[0-6]$/.test(k))place(Number(k),i)};
 });
 const msg=node('div','message',e);msg.setAttribute('role','status');msg.textContent=week.msg;
 button(e,'again','Начать заново',()=>{resetGame();board(e)});
}
function updateSound(){
 for(const b of volume.querySelectorAll('.sound')){
  b.disabled=muted;
  b.setAttribute('aria-pressed',String(ambience&&!muted));
  b.textContent='Звуки леса'+(ambience&&!muted?' · вкл.':' · выкл.');
  b.title=muted?'Сначала включите звук на панели под книгой':'Звуки леса';
 }
}
function soundButton(e){
 const b=button(e,'sound','Звуки леса',async()=>{
  if(muted)return;
  if(!forest.paused){forest.pause();ambience=false}
  else try{await forest.play();ambience=!forest.paused&&!muted}
  catch(err){if(err.name!=='AbortError')status.textContent='Не удалось воспроизвести запись'}
  updateSound();
 });
 b.dataset.track='birds';
}
function pauseForest(){
 forest.pause();if(forest.readyState)forest.currentTime=0;ambience=false;
}
function artPage(e,d){
 const {c,i}=d, s=books[c][i];
 if(c===3){
  const id=i+1;
  e.classList.add('art');if(id===3)e.classList.add('wind');
  prop(e,'src','url("'+art[Math.floor(id/4)]+'")');
  prop(e,'bx',id%2?'99.63%':'.37%');prop(e,'by',id%4>1?'99.63%':'.37%');
  const panel=node('div','paint',e);panel.setAttribute('role','img');panel.setAttribute('aria-label',story[i].alt);
  return;
 }
 if(c===2){picture(e,s.img,'Секрет зимнего леса, рисунок '+(i+1),'fullArt');return}
 const frame=node('div','mat',e);
 picture(frame,s.img,s.name);
 if(c===0){
  const meta=sources.weekday[i];
  if(meta.all){
   const labels=node('div','weeklist',e);
   for(const [day,col] of sources.days)node('span',col,labels).textContent=day;
  }else node('div','tag '+meta.cls,e).textContent=meta.label;
 }else{
  if(s.task){
   const q=node('div','task',e);
   node('strong','',q).textContent='Задание Чика';
   node('span','',q).textContent=s.task;
  }else flourish(e);
 }
}
function draw(d){
 const e=d.kind==='reading'?storyPage(d):pageBase(d);
 switch(d.kind){
  case 'front':case 'rear':{
   const front=d.kind==='front';
   e.classList.add('cover');
   picture(e,front?'art/front.webp':'art/back.webp',front?'Четыре сказки под ёлкой':'Задняя обложка','fullArt');
   e.setAttribute('role','button');e.tabIndex=0;
   e.setAttribute('aria-label',front?'Четыре сказки под ёлкой. Открыть книгу':'Вернуться к последнему развороту');
   e.onclick=()=>move(front?1:-1);
   e.onkeydown=ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();e.click()}};break;
  }
  case 'people':people(e);break;
  case 'contents':contents(e);break;
  case 'titlepage':sectionTitle(e,d.c);break;
  case 'original':
   artPanel(e,d.c);
   node('div','openingNo',e).textContent=d.n;
   e.setAttribute('role','button');e.tabIndex=0;
   e.setAttribute('aria-label',chapters[d.c].title+'. Страница '+d.n+'. Открыть');
   e.onclick=()=>move(1);
   e.onkeydown=ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();move(1)}};break;
  case 'gameintro':gameIntro(e);break;
  case 'game':board(e);break;
  case 'visual':artPage(e,d);break;
  case 'goodbye':outro(e);break;
  case 'ending':picture(e,'art/finale.webp','Тимка, Чик, Лёва, Аня и Ёжик прощаются у нарядной ёлки','fullArt');break;
 }
 if(['reading','visual'].includes(d.kind)){
  const f=node('span','folioNo',e);
  f.textContent=d.n;f.setAttribute('aria-hidden','true');
  if(d.c===1&&d.kind==='visual')soundButton(e);
 }
 return e;
}
function activate(){
 const current=stops[pos];
 current.forEach((d,k)=>{
  const e=volume.children[k];e.classList.add('active');
  if(d.kind==='front'){
    glints(e,[[48.9,2.4],[39.4,26],[61.5,63.7],[61.8,57.2],[47.2,40.5]]);
    halo(e,50,79);
    lights(e,[[40.5,1.8],[80,1.2],[89,3.7],[96,7],[3,18],[9.7,25.5],[6,32],[4,36]]);
  }
  if(d.kind==='ending'){
   snow(e,1);halo(e,50,5.5);lights(e,[[45,13],[56,15],[48,20],[37,23],[62,26],[43,29],[58,35],[48,39],[54,45]]);
  }
  if(d.kind==='rear'){
   snow(e,1);halo(e,80,18);glints(e,[[37.5,12],[62,17],[49,4]]);
  }
  if(d.kind!=='visual')return;
  if(d.c===0||(d.c===2&&d.i===4))snow(e,1);
  if(d.c===1){
    glints(e,[[15,27],[42,42],[70,34],[83,55],[14,57],[56,61],[67,21]]);
    if(d.i===13){
     const layer=node('div','flower-magic-sparks',e.querySelector('.mat'));
     for(let j=0;j<28;j++)node('i','',layer);
    }
  }
  if(d.c===3){
   const s=d.i+1;snow(e,s);
   if(s===1)halo(e,55,32);
   if(s===6)glints(e,[[58,14],[72,13],[76,20]]);
   if(s===7){
    halo(e,54,6);lights(e,[[51,14],[61,17],[44,20],[68,21],[48,25],[57,27],[38,28],[68,31],[47,34],[54,38],[62,39]]);
   }
   exercise(e,s);
  }
 });
 prev.disabled=pos===0;next.disabled=pos===stops.length-1;
 indexButton.disabled=pos===tocAt;
 status.textContent=pos===0?'Четыре сказки под ёлкой':pos===stops.length-1?'Задняя обложка':
  (chapters[current[0].c]?.title||'Четыре сказки под ёлкой')+'. Страница '+current[0].n;
 updateSound();
 const urls=[];
 for(const row of [stops[pos-1],stops[pos+1]]){
  for(const d of row||[]){
   const url=d.kind==='visual'?books[d.c][d.i].img:d.kind==='original'?chapters[d.c].cover:null;
   if(url){const img=new Image();img.src=url;urls.push(img)}
  }
 }
 preload=urls;
}
let preload=[];
function offset(index){return single?0:index===0?-width/2:index===stops.length-1?width/2:0}
function render(){
 volume.replaceChildren(...stops[pos].map(draw));prop(volume,'offset',offset(pos)+'px');activate();
}
function move(dir){jump(pos+dir)}
function jump(dest){
 if(!ready||turning||!stops[dest]||pos===dest)return;
 const current=stops[pos][0],target=stops[dest][0];
 const dir=dest>pos?1:-1;
 if(target.c!==1)pauseForest();
 pageSound();
  turning=true;stopEffects();
  volume.classList.add('turning');
  volume.inert=true;
  const forward=dir>0, start=offset(pos),end=offset(dest);
  const old=Array.from(volume.children);
  const incoming=stops[dest].map(draw);
  const front=single||!forward?old[0]:old.at(-1);
  const back=single||forward?incoming[0]:incoming.at(-1);
  const sheet=node('div','leaf '+(forward?'forward':'backward'));
  const faceA=node('div','face',sheet),faceB=node('div','face back',sheet);
  for(const [page,face] of [[front,faceA],[back,faceB]]){
    page.style.removeProperty('left');page.style.removeProperty('top');
    face.append(page);
  }
  // Неподвижная страница остаётся видимой, пока её не накроет лист.
  for(const page of incoming)if(page!==back)volume.append(page);
  volume.append(sheet);
  const duration=reduce.matches?0:single?515:780;
  let t0;
  function paint(u){
    const q=(1-Math.cos(Math.PI*u))/2;
    prop(volume,'offset',(start+(end-start)*q)+'px');
    sheet.style.transform='rotateY('+(-dir*q*180)+'deg)';
    prop(sheet,'dim',.4*Math.sin(Math.PI*q));
  }
  function finish(){
    pos=dest;
    // Возвращаем те же элементы страниц в их конечные позиции без промежуточной отрисовки.
    volume.replaceChildren(...incoming);
    volume.inert=false;
    volume.classList.remove('turning');
    turning=false;
    if(pending){pending=false;layout()}else activate();
  }
  function frame(t){
    t0??=t;
    const u=duration?Math.min(1,(t-t0)/duration):1;
    paint(u);
    requestAnimationFrame(u<1?frame:finish);
  }
  paint(0);
  requestAnimationFrame(frame);
}
prev.onclick=()=>move(-1);next.onclick=()=>move(1);
$('home').onclick=()=>{
  if(!ready||turning)return;
  stopEffects();started=false;stopTracks();music.currentTime=0;pauseForest();resetGame();pos=0;render();
};
window.addEventListener('keydown',ev=>{
  if(ev.altKey||ev.metaKey||ev.ctrlKey||!['ArrowRight','ArrowLeft'].includes(ev.key))return;
  ev.preventDefault();if(!ev.repeat)move(ev.key==='ArrowRight'?1:-1);
});
let touch;
volume.addEventListener('touchstart',ev=>{
  touch=ev.touches.length===1&&!turning?ev.touches[0]:null;
},{passive:true});
volume.addEventListener('touchend',ev=>{
  if(!touch||turning||ev.target.closest('.board'))return;
  const dx=ev.changedTouches[0].clientX-touch.clientX;
  const dy=ev.changedTouches[0].clientY-touch.clientY;
  if(Math.abs(dx)>Math.max(42,.13*width)&&Math.abs(dx)>1.5*Math.abs(dy)){
    if(ev.cancelable)ev.preventDefault();
    move(dx<0?1:-1);
  }
  touch=null;
},{passive:false});
const root=document.documentElement;
const isFull=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
const enter=root.requestFullscreen||root.webkitRequestFullscreen;
const leave=document.exitFullscreen||document.webkitExitFullscreen;
function screenChanged(){
  full.querySelector('span').textContent=isFull()?'Свернуть':'Во весь экран';
  full.setAttribute('aria-pressed',String(isFull()));
  full.title=full.querySelector('span').textContent;
  full.setAttribute('aria-label',full.title);
  full.querySelector('path').setAttribute('d',isFull()?'M9 4v5H4m16 0h-5V4M4 15h5v5m6 0v-5h5':'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5');
  reflow();
}
if(!enter||!leave||document.fullscreenEnabled===false){
  full.disabled=true;full.title='Полноэкранный режим недоступен в этом браузере';
}
full.onclick=async()=>{
  if(turning)return;
  try{if(isFull())await leave.call(document);else await enter.call(root)}
  catch{full.title='Браузер не разрешил полноэкранный режим';status.textContent=full.title}
};
function reflow(){
  cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(layout);
}
window.addEventListener('resize',reflow);
document.addEventListener('fullscreenchange',screenChanged);
document.addEventListener('webkitfullscreenchange',screenChanged);
indexButton.onclick=()=>jump(tocAt);
window.addEventListener('keydown',ev=>{
 if(ev.key==='Escape'&&!turning)volume.querySelector('.dismiss')?.click();
});
const fonts=document.fonts;
const typeset=fonts?Promise.all(['400 20px Nunito','700 16px Nunito','700 24px Lora','italic 20px Lora'].map(f=>fonts.load(f,'Ёжик'))).catch(()=>{}).then(()=>fonts.ready):Promise.resolve();
const startImages=['art/front.webp','art/authors-fir.webp','art/morning.webp'];
const cached=startImages.map(src=>{const image=new Image();image.src=src;return image});
Promise.all([typeset,...cached.map(img=>img.decode?img.decode():Promise.resolve())]).then(()=>{
 ready=true;layout();$('loading').remove();
}).catch(err=>{
 console.error(err);$('loading')?.remove();volume.textContent='Не удалось загрузить книгу. Распакуйте все папки из архива и откройте index.html ещё раз.';
});
})();
