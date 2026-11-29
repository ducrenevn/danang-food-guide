'use strict';
// Keep Leaflet markers, sheet, viewport and filters independent of the renderer.
const BASEMAPS={liberty:'Liberty',positron:'Positron',street:'Original'};
let basemapLayer=null, fallbackLayer=null, mapGeneration=0, mapTimer=null, vectorPromise=null;
let activeBasemap='', requestedBasemap='', basemapMessage='';
const mapCdn='https://unpkg.com/maplibre-gl@5.24.1/dist/';
const bridgeCdn='https://unpkg.com/@maplibre/maplibre-gl-leaflet@0.1.4/leaflet-maplibre-gl.js';
const attribution=' <a href="https://openfreemap.org/">OpenFreeMap</a> · © <a href="https://www.openmaptiles.org/">OpenMapTiles</a> · © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
function preferredBasemap(){
  const saved=store('taste-basemap');
  return Object.hasOwn(BASEMAPS,saved)?saved:'liberty';
}
function basemapControls(){
  const section=el('div','basemap-tools'), label=el('label','','Map style'), select=el('select');
  select.id='basemap-select';label.htmlFor=select.id;
  Object.entries(BASEMAPS).forEach(([value,name])=>select.add(new Option(name,value)));
  select.value=preferredBasemap();
  select.addEventListener('change',()=>changeBasemap(select.value));
  const status=el('p','basemap-status');status.id='basemap-status';status.setAttribute('role','status');
  section.append(label,select,status);return section;
}
function renderBasemapStatus(){
  const s=$('basemap-status');if(s)s.textContent=basemapMessage;
}
function scriptResource(src){
  return new Promise((resolve,reject)=>{
    const s=document.createElement('script');
    s.src=src;s.crossOrigin='anonymous';s.onload=resolve;s.onerror=()=>reject(Error('Script unavailable'));document.head.append(s);
  });
}
function styleResource(url){
  return new Promise((resolve,reject)=>{
    const l=document.createElement('link');
    l.rel='stylesheet';l.href=url;l.crossOrigin='anonymous';l.onload=resolve;l.onerror=()=>reject(Error('CSS unavailable'));document.head.append(l);
  });
}
function loadVector(){
  if(!vectorPromise)vectorPromise=(async()=>{
    await Promise.all([styleResource(mapCdn+'maplibre-gl.css'),scriptResource(mapCdn+'maplibre-gl.js')]);
    await scriptResource(bridgeCdn);
    if(!window.maplibregl||!L.maplibreGL)throw Error('Vector renderer unavailable');
  })().catch(e=>{vectorPromise=null;throw e});
  return vectorPromise;
}
function removeLayer(layer){
  if(layer&&liveMap&&liveMap.hasLayer(layer))liveMap.removeLayer(layer);
}
function disposeBasemap(){
  mapGeneration++;clearTimeout(mapTimer);
  removeLayer(basemapLayer);removeLayer(fallbackLayer);
  basemapLayer=null;fallbackLayer=null;activeBasemap='';requestedBasemap='';basemapMessage='';
}
function streetLayer(){
  const layer=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
    maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  });
  layer.on('tileerror',()=>{if(liveMap&&liveMap.hasLayer(layer)){tileFailed=true;updateMapStatus();$('map-rows')?.parentElement?.setAttribute('open','')}});
  layer.on('load',()=>{if(liveMap&&liveMap.hasLayer(layer))updateMapStatus()});
  return layer;
}
function fallback(reason){
  clearTimeout(mapTimer);
  removeLayer(basemapLayer);basemapLayer=null;
  if(!fallbackLayer)fallbackLayer=streetLayer().addTo(liveMap);
  activeBasemap='street';tileFailed=false;
  basemapMessage=reason||'Original street map';
  const select=$('basemap-select');if(select)select.value='street';
  updateMapStatus();
}
function simplifyStyle(style,choice){
  // POI and house-number symbols are competing with our own curated markers.
  // Retain street names, transport lines, neighbourhoods and geographic labels.
  const layers=style.layers||[];
  const cleaned=layers.filter(l=>{
    const src=String(l['source-layer']||'').toLowerCase();
    const id=String(l.id||'').toLowerCase();
    return !(l.type==='symbol'&&(
      /^(poi|housenumber|aerodrome_label)$/.test(src)||
      /(^|[-_ ])(poi|housenumber|house_number|shop|restaurant|hotel)([-_ ]|$)/.test(id)
    ));
  }).map(l=>{
    if(choice==='liberty'&&l.type==='fill'&&l['source-layer']==='building'){
      return {...l,paint:{...l.paint,'fill-opacity':0.42}};
    }
    return l;
  });
  return {...style,layers:cleaned};
}
async function changeBasemap(choice){
  if(!liveMap||!Object.hasOwn(BASEMAPS,choice))return;
  const ticket=++mapGeneration;
  clearTimeout(mapTimer);requestedBasemap=choice;store('taste-basemap',choice);
  removeLayer(basemapLayer);basemapLayer=null;
  if(choice==='street'){fallback();return}
  tileFailed=false;
  basemapMessage='Loading '+BASEMAPS[choice]+'…';renderBasemapStatus();
  // The old raster layer, if present, stays visible until the vector style is ready.
  // Use it as automatic fallback if script, style, WebGL or tiles fail.
  mapTimer=setTimeout(()=>{if(ticket===mapGeneration){mapGeneration++;fallback('Vector map unavailable · using original map.')}},12000);
  try{
    const url='https://tiles.openfreemap.org/styles/'+choice;
    const [response]=await Promise.all([fetch(url),loadVector()]);
    if(ticket!==mapGeneration||!liveMap)return;
    if(!response.ok)throw Error('Style unavailable');
    const style=simplifyStyle(await response.json(),choice);
    if(ticket!==mapGeneration||!liveMap)return;
    if(!Array.isArray(style.layers)||!style.layers.length)throw Error('Invalid style');
    const layer=L.maplibreGL({style,attribution,interactive:false});
    basemapLayer=layer;layer.addTo(liveMap);
    const gl=layer.getMaplibreMap();
    let loaded=false;
    const ready=()=>{
      if(ticket!==mapGeneration||basemapLayer!==layer)return;
      loaded=true;clearTimeout(mapTimer);removeLayer(fallbackLayer);fallbackLayer=null;
      activeBasemap=choice;basemapMessage=BASEMAPS[choice]+' · simplified labels';tileFailed=false;
      updateMapStatus();
    };
    gl.once('load',ready);
    gl.on('error',()=>{
      if(ticket!==mapGeneration||basemapLayer!==layer)return;
      if(!loaded){mapGeneration++;fallback('Vector map unavailable · using original map.')}
      else{basemapMessage='Some vector tiles unavailable · original map available';renderBasemapStatus()}
    });
    if(gl.loaded())ready();
  }catch(e){
    if(ticket===mapGeneration&&liveMap){mapGeneration++;fallback('Vector map unavailable · using original map.')}
  }
}
