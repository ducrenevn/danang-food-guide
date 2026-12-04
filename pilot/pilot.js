'use strict';
const $=id=>document.getElementById(id);
const norm=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/-/g,' ').trim();
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e};
const button=(txt,cls,fn)=>{const b=el('button',cls,txt);b.type='button';b.addEventListener('click',fn);return b};
const link=(txt,url,cls)=>{const a=el('a',cls,txt);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a};
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
const S={view:'discover',category:'All',layout:store('taste-layout')==='list'?'list':'grid',library:'dishes',query:'',meal:'',area:'',mapArea:'',selected:null,detailKind:null,returnFocus:null,scroll:{},saved:new Set(),dishes:[],places:[],joins:[],photos:{}};
try{const a=JSON.parse(store('taste-saved')||'[]');if(Array.isArray(a))S.saved=new Set(a.filter(x=>typeof x==='string'))}catch(e){}
restoreHotel();
document.documentElement.dataset.theme=store('taste-theme')==='cool'?'cool':'warm';
$('theme').addEventListener('click',()=>{const t=document.documentElement.dataset.theme==='cool'?'warm':'cool';document.documentElement.dataset.theme=t;store('taste-theme',t)});
const labels={'son-tra':'Sơn Trà','hai-chau':'City centre · Hải Châu','an-thuong':'Beach · An Thượng','my-khe':'Beach · Mỹ Khê','ngu-hanh-son':'Ngũ Hành Sơn','hoi-an':'Hội An','other':'Other areas'};
const mealLabel=d=>d.mealTimes.map(x=>x.replace(/-/g,' ')).join(' · ');
const eligiblePlace=p=>p.status==='verified';
const dish=id=>S.dishes.find(d=>d.id===id);
const place=id=>S.places.find(p=>p.id===id);
const matches=(q,r)=>{
  const fields=['name','englishName','description','tip','type','region','mealTimes','cuisine','area','address'];
  const words=norm(fields.flatMap(k=>Array.isArray(r[k])?r[k]:[r[k]??'']).join(' ')).split(/[^a-z0-9]+/).filter(Boolean);
  return norm(q).split(/[^a-z0-9]+/).filter(Boolean).every(w=>words.some(x=>x.startsWith(w)));
};
const dishPlaces=id=>S.joins.filter(j=>j.dishId===id&&eligiblePlace(place(j.placeId)||{}));
function photo(d){const box=el('div','photo missing');const f=S.photos[d.id];box.append(el('span','',f?'Reference photo':'Photo to be added'));if(f){const im=el('img');im.alt=d.name+' — dish reference photo';im.loading='lazy';im.decoding='async';im.src=f.url;im.addEventListener('error',()=>{im.remove();box.querySelector('span').textContent='Photo unavailable'},{once:true});box.append(im)}return box}
function credit(d){const f=S.photos[d.id];if(!f)return el('p','credit','Photography pending.');const p=el('p','credit','Reference photo: ');p.append(link(f.creator,f.source),document.createTextNode(' · '),link(f.license,f.licenseUrl),document.createTextNode(' · displayed cropped'));return p}
function saveButton(kind,id){const key=kind+':'+id,b=button(S.saved.has(key)?'♥':'♡','save',()=>{if(S.saved.has(key))S.saved.delete(key);else S.saved.add(key);store('taste-saved',JSON.stringify([...S.saved]));document.querySelectorAll('[data-save]').forEach(x=>{if(x.dataset.save===key){x.textContent=S.saved.has(key)?'♥':'♡';x.setAttribute('aria-pressed',String(S.saved.has(key)));x.setAttribute('aria-label',(S.saved.has(key)?'Remove from saved: ':'Save: ')+((kind==='dish'?dish(id):place(id))?.name||id))}});if(S.view==='saved'){const hadFocus=document.activeElement===b;renderSaved();if(hadFocus)($('saved').querySelector('[data-save]')||$('saved').querySelector('h1'))?.focus()}});b.dataset.save=key;b.setAttribute('aria-pressed',String(S.saved.has(key)));b.setAttribute('aria-label',(S.saved.has(key)?'Remove from saved: ':'Save: ')+((kind==='dish'?dish(id):place(id))?.name||id));return b}
function card(d,layout){const a=el('article','card');const b=button('','card-open',()=>openDetail('dish',d.id));b.setAttribute('aria-label','Explore '+d.name);b.append(photo(d));const c=el('div','card-copy'),h=el('h3','',d.name);if(d.region!=='other')h.lang='vi';c.append(h,el('p','muted',d.englishName),el('p','cue',mealLabel(d)));const count=dishPlaces(d.id).length;if(count)c.append(el('p','place-count',count+' '+(count===1?'place':'places')+' to try'));if(layout==='list')c.append(el('p','muted',d.tip));b.append(c);a.append(b,saveButton('dish',d.id));return a}
function empty(msg){return el('div','empty',msg)}
function grid(rows,layout){const g=el('div','cards '+(layout==='list'?'list':''));rows.forEach(d=>g.append(card(d,layout)));if(!rows.length)g.append(empty('Nothing matches this selection. Try another category.'));return g}
function heading(title,sub){const h=el('div','hero');h.append(el('p','eyebrow','A local food companion'),el('h1','',title),el('p','muted',sub));return h}
function chips(opts,current,fn){const div=el('div','chips');opts.forEach(([k,v])=>{const b=button(v,'chip',()=>fn(k));b.setAttribute('aria-pressed',String(k===current));div.append(b)});return div}
const categories=[['All','All'],['local','Local favourites'],['breakfast','Breakfast'],['dinner','Dinner & sharing'],['snack','Small bites'],['sweet','Sweet'],['coffee','Coffee'],['asian','Asian dining']];
function inCat(d){switch(S.category){case'local':return d.region==='central-vietnam';case'breakfast':return d.mealTimes.includes('breakfast');case'dinner':return d.mealTimes.includes('dinner');case'snack':return d.mealTimes.includes('snack')&&d.type!=='drink'&&d.type!=='dessert';case'sweet':return d.type==='dessert';case'coffee':return d.type==='drink';case'asian':return d.region==='other';default:return true}}
function renderDiscover(){const v=$('discover');v.replaceChildren(heading('Eat your way through Da Nang.','Little bites, local favourites and meals worth sharing.'),el('p','notice','Design preview · Dish descriptions are draft; place listings are researched, not personally endorsed.'),chips(categories,S.category,k=>{S.category=k;renderDiscover()}));const head=el('div','section-head');head.append(el('h2','','Discover food'));const switches=el('div','switches');['grid','list'].forEach(k=>{const b=button(k==='grid'?'▦ Grid':'☰ List','switch',()=>{S.layout=k;store('taste-layout',k);renderDiscover()});b.setAttribute('aria-pressed',String(S.layout===k));switches.append(b)});head.append(switches);v.append(head,grid(S.dishes.filter(inCat),S.layout),el('p','footer-note','Dish imagery is illustrative. Individual photo credits are available in details. Some photographs are pending.'))}
function directions(p){
  const params=new URLSearchParams({api:'1',destination:p.name+', '+p.address});
  if(p.googlePlaceId)params.set('destination_place_id',p.googlePlaceId);
  return 'https://www.google.com/maps/dir/?'+params.toString();
}
function placeRow(p,fn){const r=el('article','place-row');const b=button('','',fn);b.append(el('strong','',p.name),el('span','muted',labels[p.area]||p.area),el('p','muted',p.description));const distance=hotelDistanceLabel(p);if(distance)b.append(el('p','hotel-distance',distance));r.append(b,link('Directions',directions(p),'secondary'));return r}
function renderLibrary(){const v=$('library');v.replaceChildren(heading('Food library.','Search in English or Vietnamese.'),chips([['dishes','Dishes'],['places','Places'],['experiences','Experiences']],S.library,k=>{S.library=k;S.query='';S.meal='';S.area='';renderLibrary()}));const filters=el('div','filters'),inp=el('input');inp.type='search';inp.placeholder='Try pho, beef or breakfast';inp.value=S.query;inp.setAttribute('aria-label','Search library');inp.addEventListener('input',()=>{S.query=inp.value;libraryResults()});filters.append(inp);const row=el('div','filter-row');const select=(name,opts,val,fn)=>{const l=el('label','',name),s=el('select');opts.forEach(([k,v])=>s.add(new Option(v,k)));s.value=val;s.addEventListener('change',()=>{fn(s.value);libraryResults()});l.append(s);return l};if(S.library==='dishes')row.append(select('Meal',[['','Any time'],...['breakfast','brunch','lunch','snack','dinner'].map(x=>[x,x])],S.meal,v=>S.meal=v));else if(S.library==='places')row.append(select('Area',[['','All areas'],...Object.entries(labels)],S.area,v=>S.area=v));filters.append(row,button('Clear filters','secondary',()=>{S.query='';S.meal='';S.area='';renderLibrary()}));v.append(filters,el('div','',undefined));v.lastElementChild.id='library-results';libraryResults()}
function libraryResults(){const r=$('library-results');if(!r)return;r.replaceChildren();if(S.library==='dishes')r.append(grid(S.dishes.filter(d=>(!S.meal||d.mealTimes.includes(S.meal))&&matches(S.query,d)),'list'));else if(S.library==='places'){const ps=S.places.filter(p=>eligiblePlace(p)&&(!S.area||p.area===S.area)&&matches(S.query,p));ps.forEach(p=>r.append(placeRow(p,()=>openDetail('place',p.id))));if(!ps.length)r.append(empty('No matching places.'))}else r.append(empty('Wellness and other experiences will be curated in a later phase.'))}
function renderSaved(){const v=$('saved');v.replaceChildren(heading('Your shortlist.','Saved on this device, no account needed.'));v.querySelector('h1').tabIndex=-1;const ds=S.dishes.filter(d=>S.saved.has('dish:'+d.id));const ps=S.places.filter(p=>eligiblePlace(p)&&S.saved.has('place:'+p.id));if(!ds.length&&!ps.length){v.append(empty('Save dishes or restaurants as you explore.'));return}if(ds.length)v.append(el('h2','saved-head','Dishes'),grid(ds,'grid'));if(ps.length){v.append(el('h2','saved-head','Places'));ps.forEach(p=>v.append(placeRow(p,()=>openDetail('place',p.id))))}}
function renderDetail(kind,id,fromMap=false){const dialog=$('detail'),body=$('detail-body'),r=kind==='dish'?dish(id):place(id);if(!r)return;S.detailKind=kind;S.detailFromMap=fromMap;S.detailId=id;if(!dialog.open)S.detailFocus=document.activeElement;body.replaceChildren();$('collapse').hidden=!fromMap;
if(kind==='dish'){body.append(photo(r),credit(r));}const h=el('h2','',r.name);h.id='detail-title';if(kind==='dish'&&r.region!=='other'||kind==='place'&&r.nameLang==='vi')h.lang='vi';body.append(h,el('p','muted',kind==='dish'?r.englishName:labels[r.area]||r.area),el('p','',r.description));const actions=el('div','actions');const s=saveButton(kind,id);s.className='secondary';actions.append(s);if(kind==='place'){actions.append(link('Directions',directions(r),'primary'));if(mapPosition(r)&&!fromMap)actions.append(button('Show on map','secondary',()=>showPlaceOnMap(id)));}body.append(actions);if(kind==='place'){const distance=hotelDistanceLabel(r);if(distance)body.append(el('p','hotel-distance',distance))}
if(kind==='dish'){body.append(el('p','cue',mealLabel(r)),el('h3','','Where to try it'));const links=dishPlaces(id);links.forEach(j=>body.append(placeRow(place(j.placeId),()=>openDetail('place',j.placeId))));if(!links.length)body.append(empty('Restaurant recommendations are still being curated.'));body.append(el('h3','','How to enjoy it'),el('p','',r.tip));}
else{body.append(el('h3','','Address'),el('p','',r.address),el('h3','','What to order'));S.joins.filter(j=>j.placeId===id).forEach(j=>{const d=dish(j.dishId);if(d){const line=el('div','place-row');const b=button('','',()=>openDetail('dish',d.id,fromMap));b.append(el('strong','',d.name),el('p','muted',j.orderNote));line.append(b);body.append(line)}});body.append(el('h3','','Delivery'));if(r.delivery?.length)r.delivery.forEach(d=>body.append(link('Check '+d.platform,d.url,'secondary')));else body.append(el('p','muted','Delivery not verified.'));body.append(el('h3','','Source and verification'),el('p','muted','Researched listing · '+r.verifiedAt+' · Hours, price and exact pin not yet verified.'));r.sources.forEach(s=>body.append(link('Listing source',s.url,'secondary')))}
if(!dialog.open)dialog.showModal();dialog.scrollTop=0;$('close').focus()}
// Route history is explicit; no delayed popstate may close a newly opened dialog.
const views=['discover','map','library','saved'];
let routeReady=false, pendingPop=false, currentRoute=null;
function parseRoute(hash=location.hash){
  const a=hash.replace(/^#/,'').split('/').filter(Boolean);
  if(['dish','place'].includes(a[0])&&a[1])return {view:'discover',kind:a[0],id:a[1]};
  const r={view:views.includes(a[0])?a[0]:'discover'};
  let i=1;
  if(r.view==='map'&&a[i]==='pin'&&a[i+1]){r.pin=a[i+1];i+=2}
  if(['dish','place'].includes(a[i])&&a[i+1]){r.kind=a[i];r.id=a[i+1]}
  return r;
}
function routeHash(r){return '#'+[r.view,...(r.pin?['pin',r.pin]:[]),...(r.kind?[r.kind,r.id]:[])].join('/')}
function validRoute(r){
  const next={view:views.includes(r.view)?r.view:'discover'};
  if(next.view==='map'&&r.pin&&eligiblePlace(place(r.pin)||{}))next.pin=r.pin;
  if(r.kind==='dish'&&dish(r.id)||r.kind==='place'&&eligiblePlace(place(r.id)||{})){next.kind=r.kind;next.id=r.id}
  return next;
}
function navigate(r,replace=false,depth=0){
  if(pendingPop)return;
  r=validRoute(r);const hash=routeHash(r);
  if(hash!==location.hash||replace){
    history[replace?'replaceState':'pushState']({taste:true,depth},'',hash);
  }
  applyRoute(r);
}
function renderView(v){
  if(S.view!==v){S.scroll[S.view]=window.scrollY;S.view=v;}
  document.querySelectorAll('.view').forEach(e=>e.hidden=e.id!==v);
  document.querySelectorAll('[data-view]').forEach(b=>b.dataset.view===v?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  if(v==='saved')renderSaved();if(v==='map')showMap();if(v==='library')renderLibrary();
}
function applyRoute(r){
  r=validRoute(r);const old=currentRoute;currentRoute=r;
  const dialog=$('detail'), changedView=!old||old.view!==r.view;
  if(dialog.open&&(!r.kind||changedView)){dialog.close();if(!changedView&&!r.pin)S.detailFocus?.focus({preventScroll:true})}
  if(changedView){closeCompact();renderView(r.view);window.scrollTo(0,S.scroll[r.view]||0)}
  if(r.view==='map'){
    if(r.pin){if(S.mapArea&&place(r.pin)?.area!==S.mapArea){S.mapArea='';refreshFilter();refreshPlaces()}if(S.selected!==r.pin||$('compact').hidden)renderPin(r.pin,markerRefs.get(r.pin)?.getElement()||$('map-rows')?.querySelector('[data-place="'+r.pin+'"] button'))}
    else if(S.selected)closeCompact(true);
  }else if(S.selected)closeCompact();
  if(r.kind&&(!dialog.open||old?.kind!==r.kind||old?.id!==r.id))renderDetail(r.kind,r.id,!!r.pin);
  if(old?.kind&&!r.kind&&r.pin)$('compact').querySelector('.compact-text')?.focus({preventScroll:true});
}
function setView(v){if(currentRoute?.view===v&&!currentRoute.kind&&!currentRoute.pin)return;navigate({view:v})}
function openDetail(kind,id,fromMap=false){
  const r={view:S.view,...(fromMap&&S.selected?{pin:S.selected}:{}),kind,id};
  const already=!!currentRoute?.kind,depth=history.state?.depth||0;
  navigate(r,already,already?depth:depth+1);
}
function showPlaceOnMap(id){
  if(pendingPop)return;
  // Replace the current detail with Map, then create an ordinary preview step.
  navigate({view:'map'},true,0);selectPin(id);
}
function closeRoute(target,steps){
  if(pendingPop)return;
  const depth=history.state?.taste?history.state.depth||0:0;
  if(steps>0&&depth>=steps){pendingPop=true;history.go(-steps)}
  else navigate(target,true,0);
}
function closeDetail(collapse=false){
  if(!$('detail').open)return;
  const r=currentRoute||{view:S.view};
  const target={view:r.view,...(collapse&&r.pin?{pin:r.pin}:{})};
  closeRoute(target,r.pin&&!collapse?2:1);
}
function closePreview(){closeRoute({view:'map'},1)}
$('close').addEventListener('click',()=>closeDetail());$('collapse').addEventListener('click',()=>closeDetail(true));$('detail').addEventListener('cancel',e=>{e.preventDefault();closeDetail()});
window.addEventListener('popstate',()=>{pendingPop=false;if(routeReady)applyRoute(parseRoute())});
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.view)));
document.querySelector('.brand').addEventListener('click',e=>{e.preventDefault();setView('discover')});
async function load(){try{const urls=['../data/dishes.json','../data/places.json','../data/dish-places.json','./photos.json'];const data=await Promise.all(urls.map(async u=>{const r=await fetch(u);if(!r.ok)throw Error(u);return r.json()}));if(!data.slice(0,3).every(Array.isArray))throw Error('bad data');[S.dishes,S.places,S.joins,S.photos]=data;S.dishes=S.dishes.filter(d=>d.status!=='retired');$('load-error').hidden=true;renderDiscover();resetMap();renderLibrary();renderSaved();routeReady=true;const initial=validRoute(parseRoute());history.replaceState({taste:true,depth:0},'',routeHash(initial));currentRoute=null;applyRoute(initial)}catch(e){$('load-error').hidden=false}}
$('retry').addEventListener('click',load);load();
