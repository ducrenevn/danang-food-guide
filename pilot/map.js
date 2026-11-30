'use strict';
// Approximate neighbourhood test positions, not restaurant coordinates.
// Kept out of the canonical venue dataset. Never used for directions.
const DEMO_PINS=Object.freeze({
  'co-sau':[16.0625,108.2295],
  'mi-quang-1a':[16.0745,108.2190],
  'ba-duong':[16.0595,108.2155],
  'ba-hoa':[16.0655,108.2210],
  'ba-be':[16.0640,108.2170],
  'pho-thin':[16.0510,108.2420]
});
const MAP_DEFAULT=[16.0645,108.2295];
let liveMap=null, markerGroup=null, markerRefs=new Map(), mapBuilt=false, tileFailed=false;
function mapList(){
  return S.places.filter(p=>eligiblePlace(p)&&(!S.mapArea||p.area===S.mapArea));
}
function mapPosition(p){
  const c=p.coordinates;
  if(c&&Number.isFinite(c.lat)&&Number.isFinite(c.lng)&&c.lat>=15.5&&c.lat<=16.4&&c.lng>=107.7&&c.lng<=109)
    return {latlng:[c.lat,c.lng],approx:false};
  return DEMO_PINS[p.id]?{latlng:DEMO_PINS[p.id],approx:true}:null;
}
function resetMap(){
  disposeBasemap();
  if(liveMap){try{liveMap.remove()}catch(e){console.warn('Map cleanup failed',e)}liveMap=null}
  hotelMarker=null;markerGroup=null;markerRefs.clear();mapBuilt=false;tileFailed=false;
  closeCompact();$('map').replaceChildren();
}
function showMap(){
  if(!mapBuilt)buildMap();
  if(liveMap)requestAnimationFrame(()=>liveMap?.invalidateSize({pan:false}));
  else initStreetMap();
}
function buildMap(){
  const v=$('map');
  v.replaceChildren(heading('Explore the map.','Tap a pin to discover a place.'));
  v.append(el('p','notice','Design preview · Dashed pins are approximate test locations. Use Google Maps for directions.'));
  const hotelBox=el('section','hotel-controls');hotelBox.id='hotel-controls';hotelBox.setAttribute('aria-label','My hotel');v.append(hotelBox);renderHotelControls();
  const filter=el('div');filter.id='map-filter';v.append(filter);
  const wrap=el('div','map-layout'),frame=el('div','map-frame'),canvas=el('div','map-canvas');
  canvas.id='street-map';canvas.setAttribute('aria-label','Interactive street map of Da Nang');
  const tools=el('div','map-tools'),status=el('p','map-status','Loading street map…');
  status.id='map-status';status.setAttribute('role','status');
  tools.append(status,button('Reset / retry','secondary',()=>liveMap?fitPins():initStreetMap()));frame.append(canvas,tools,basemapControls());
  const list=el('details','map-list');list.open=window.innerWidth>=950;
  const summary=el('summary','','Places in this area');summary.id='map-list-summary';
  const rows=el('div');rows.id='map-rows';list.append(summary,rows);wrap.append(frame,list);v.append(wrap);
  mapBuilt=true;refreshFilter();refreshPlaces();
}
async function initStreetMap(){
  const canvas=$('street-map'),list=$('map-rows')?.parentElement;
  if(!canvas||!list||liveMap||canvas.dataset.loading==='true')return;
  canvas.dataset.loading='true';
  canvas.replaceChildren(el('div','map-loading','Loading street map…'));
  $('map-status').textContent='Loading street map…';
  try{
    await loadLeaflet();
    // A data reload can replace the old canvas; never initialise a stale instance.
    if($('street-map')!==canvas||S.view!=='map')return;
    canvas.replaceChildren();
    const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    liveMap=L.map(canvas,{zoomControl:true,attributionControl:true,scrollWheelZoom:false,minZoom:10,maxZoom:19,zoomAnimation:!reduce,fadeAnimation:!reduce,markerZoomAnimation:!reduce}).setView(MAP_DEFAULT,14);
    markerGroup=L.layerGroup().addTo(liveMap);syncHotelMarker();
    refreshPlaces();fitPins();if(S.selected)requestAnimationFrame(()=>keepPinVisible(S.selected));changeBasemap(preferredBasemap());
  }catch(e){
    if($('street-map')!==canvas)return;
    if(liveMap){try{liveMap.remove()}catch(ignore){}}
    liveMap=null;markerGroup=null;markerRefs.clear();
    canvas.replaceChildren(empty('Street map unavailable. Use the place list and Google Maps directions.'));
    list.open=true;refreshPlaces();
  }finally{canvas.dataset.loading='false'}
}
function refreshFilter(){
  const target=$('map-filter');if(!target)return;
  target.replaceChildren(chips([['','All areas'],...Object.entries(labels)],S.mapArea,k=>{
    if(k===S.mapArea)return;
    S.mapArea=k;if(currentRoute?.pin)navigate({view:'map'},true,0);else closeCompact();refreshFilter();refreshPlaces();fitPins();
  }));
}
function updateMapStatus(){
  if(!$('map-status'))return;
  const n=mapList().filter(mapPosition).length;
  $('map-status').textContent=!liveMap?'Street map unavailable · '+mapList().length+' places':
    tileFailed?'Some tiles unavailable · list and directions still work':n+' map pins · '+mapList().length+' places';
  renderBasemapStatus();
}
function refreshPlaces(){
  const rows=$('map-rows');if(!rows)return;
  rows.replaceChildren();markerGroup?.clearLayers();markerRefs.clear();
  const items=mapList();
  items.forEach((p,i)=>{
    const pos=mapPosition(p);
    const row=placeRow(p,()=>selectPin(p.id,row.querySelector('button')));
    row.dataset.place=p.id;
    if(pos?.approx)row.querySelector('button').append(el('span','note','Approximate test pin'));
    if(!pos)row.querySelector('button').append(el('span','note','Pin pending'));
    rows.append(row);
    if(!pos||!markerGroup)return;
    const glyph=p.kind==='experience'
      ? '<path d="M12 3v6m0 6v6M3 12h6m6 0h6M5.6 5.6l3.1 3.1m6.6 6.6 3.1 3.1m0-12.8-3.1 3.1m-6.6 6.6-3.1 3.1"/>'
      : '<path d="M5 3v6a3 3 0 0 0 6 0V3M8 3v18M18 3c-3 2-4 5-4 9h4m0-9v18"/>';
    const icon=L.divIcon({
      className:'guide-marker',
      html:'<span class="marker-shape"><svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+glyph+'</svg></span>',
      iconSize:[44,48],iconAnchor:[22,45]
    });
    const m=L.marker(pos.latlng,{icon,keyboard:true,title:p.name+(pos.approx?' — approximate test pin':''),riseOnHover:true});
    m.addTo(markerGroup);markerRefs.set(p.id,m);
    const node=m.getElement();
    if(node){
      node.dataset.pin=p.id;node.dataset.approx=String(pos.approx);
      node.setAttribute('role','button');
      node.setAttribute('aria-label',p.name+(pos.approx?' — approximate test pin':''));
      node.setAttribute('aria-pressed','false');
      node.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();e.stopPropagation();selectPin(p.id,node)}});
    }
    m.on('click',()=>selectPin(p.id,m.getElement()));
  });
  if(!items.length)rows.append(empty('No places in this area yet.'));
  $('map-list-summary').textContent='Places in this area ('+items.length+')';
  updateMapStatus();highlight();
}
function fitPins(){
  if(!liveMap)return;
  const points=mapList().map(mapPosition).filter(Boolean).map(p=>p.latlng);if(hotel)points.push([hotel.lat,hotel.lng]);
  liveMap.invalidateSize({pan:false});
  if(points.length)liveMap.fitBounds(L.latLngBounds(points),{padding:[40,40],maxZoom:15,animate:false});
  else liveMap.setView(MAP_DEFAULT,14,{animate:false});
}
function highlight(){
  markerRefs.forEach((m,id)=>{
    const node=m.getElement();if(!node)return;
    const selected=id===S.selected;
    node.classList.toggle('selected',selected);node.setAttribute('aria-pressed',String(selected));
    m.setZIndexOffset(selected?500:0);
  });
  document.querySelectorAll('#map-rows [data-place]').forEach(row=>row.classList.toggle('selected',row.dataset.place===S.selected));
}
function selectPin(id,focus){
  if(pendingPop)return;
  const already=!!currentRoute?.pin;
  navigate({view:'map',pin:id},already,already?(history.state?.depth||0):1);
  if(focus?.isConnected)S.returnFocus=focus;
}
function renderPin(id,focus){
  const p=place(id);if(!p)return;
  S.selected=id;S.returnFocus=focus;highlight();
  const c=$('compact');c.replaceChildren(el('div','grip'));
  const head=el('div','compact-head'),d=dish(S.joins.find(j=>j.placeId===id)?.dishId);
  if(d){const thumb=photo(d);thumb.classList.add('compact-thumb');thumb.setAttribute('aria-label','Illustrative dish photo');thumb.append(el('span','dish-photo-tag','Dish photo'));head.append(thumb)}
  const b=button('','compact-text',()=>openDetail('place',id,true));
  b.append(el('h3','',p.name),el('p','muted',(labels[p.area]||p.area)+' · '+p.description));
  const x=button('×','icon-button',()=>closePreview());x.setAttribute('aria-label','Close place preview');
  head.append(b,x);
  const actions=el('div','actions');
  actions.append(link('↗ Google Maps',directions(p),'primary'),button('↑ Full details','secondary',()=>openDetail('place',id,true)));
  c.append(head);
  if(mapPosition(p)?.approx)c.append(el('p','preview-caption','Approximate pin · Directions use restaurant name and address.'));
  c.append(actions);c.hidden=false;requestAnimationFrame(()=>keepPinVisible(id));
}
function closeCompact(restore=false){
  $('compact').hidden=true;S.selected=null;highlight();
  if(restore&&S.returnFocus?.isConnected)S.returnFocus.focus({preventScroll:true});
}

function keepPinVisible(id){
  if(!liveMap||S.selected!==id)return;
  const node=markerRefs.get(id)?.getElement(),sheet=$('compact');
  if(!node||sheet.hidden)return;
  const a=node.getBoundingClientRect(),b=sheet.getBoundingClientRect(),c=$('street-map').getBoundingClientRect();
  if(a.right>b.left&&a.left<b.right&&a.bottom>b.top&&a.top<b.bottom){
    const dy=Math.min(a.bottom-b.top+16,Math.max(0,a.top-c.top-12));
    if(dy>0)liveMap.panBy([0,dy],{animate:false});
  }
}
