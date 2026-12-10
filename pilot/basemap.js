'use strict';
// Keep Leaflet markers, sheet, viewport and filters independent of the renderer.
const BASEMAPS={liberty:'Liberty',positron:'Positron',street:'Original'};
let basemapLayer=null, fallbackLayer=null, mapGeneration=0, mapTimer=null, vectorPromise=null;
let activeBasemap='', requestedBasemap='', basemapMessage='';
const mapCdn='https://unpkg.com/maplibre-gl@5.24.1/dist/';
const bridgeCdn='https://unpkg.com/@maplibre/maplibre-gl-leaflet@0.1.4/leaflet-maplibre-gl.js';
const attribution=' <a href="https://openfreemap.org/">OpenFreeMap</a> · © <a href="https://www.openmaptiles.org/">OpenMapTiles</a> · © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
function preferredBasemap(){
  return 'liberty';
}
function basemapControls(){
  const section=el('div','basemap-tools');
  const status=el('p','basemap-status');status.id='basemap-status';status.setAttribute('role','status');
  section.append(status);return section;
}
function renderBasemapStatus(){
  const s=$('basemap-status');if(s)s.textContent=basemapMessage;
}
function resource(url,kind,integrity){
  return new Promise((resolve,reject)=>{
    const node=document.createElement(kind==='script'?'script':'link');
    let done=false;
    const finish=(ok)=>{
      if(done)return;done=true;clearTimeout(timer);
      node.onload=null;node.onerror=null;
      if(ok)resolve();else{node.remove();reject(Error('Resource unavailable: '+url))}
    };
    if(kind==='script')node.src=url;else{node.rel='stylesheet';node.href=url}
    node.crossOrigin='anonymous';if(integrity)node.integrity=integrity;
    const timer=setTimeout(()=>finish(false),10000);
    node.onload=()=>finish(true);node.onerror=()=>finish(false);
    document.head.append(node);
  });
}
const scriptResource=(url,integrity)=>resource(url,'script',integrity);
const styleResource=(url,integrity)=>resource(url,'style',integrity);
let leafletPromise=null;
function loadLeaflet(){
  if(window.TASTE_BUNDLED_LEAFLET&&window.L)return Promise.resolve();
  if(!leafletPromise)leafletPromise=Promise.all([
    styleResource('./vendor/leaflet/leaflet.css','sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY='),
    window.L?Promise.resolve():scriptResource('./vendor/leaflet/leaflet.js','sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=')
  ]).then(()=>{if(!window.L)throw Error('Leaflet unavailable')}).catch(e=>{leafletPromise=null;throw e});
  return leafletPromise;
}
function webglAvailable(){
  try{
    const c=document.createElement('canvas'),gl=c.getContext('webgl2',{failIfMajorPerformanceCaveat:false});
    if(!gl)return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  }catch(e){return false}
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
  if(!layer||!liveMap||!liveMap.hasLayer(layer))return;
  try{liveMap.removeLayer(layer)}catch(e){
    // A partially initialised bridge may throw in onRemove. Do not block the raster fallback.
    try{layer.getContainer?.()?.remove();layer._container?.remove()}catch(ignore){}
    console.warn('Basemap layer cleanup failed',e);
  }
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
  if(!liveMap)return;
  // Reusing the raster layer does not retry its failed tiles. Keep that known
  // failure visible when a later vector error sends us back to this layer.
  if(!fallbackLayer){
    tileFailed=false;
    try{fallbackLayer=streetLayer().addTo(liveMap)}
    catch(e){tileFailed=true;basemapMessage='Street map unavailable · use list and directions';$('map-rows')?.parentElement?.setAttribute('open','')}
  }
  removeLayer(basemapLayer);basemapLayer=null;
  activeBasemap='street';
  if(fallbackLayer)basemapMessage=reason||'Original street map';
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
      return {...l,paint:{...l.paint,'fill-opacity':0.25}};
    }
    if(choice==='liberty'&&l.type==='line'&&l['source-layer']==='building')return {...l,paint:{...l.paint,'line-opacity':0.20}};
    if(choice==='liberty'&&l.type==='symbol'&&/minor|service|path|track/.test(String(l.id).toLowerCase())&&/road|street|transportation/.test(String(l.id).toLowerCase()+' '+String(l['source-layer'])))return {...l,minzoom:Math.max(l.minzoom||0,16)};
    return l;
  });
  return {...style,layers:cleaned};
}
async function changeBasemap(choice){
  if(!liveMap||!Object.hasOwn(BASEMAPS,choice))return;
  const ticket=++mapGeneration;
  clearTimeout(mapTimer);requestedBasemap=choice;
  removeLayer(basemapLayer);basemapLayer=null;
  // A requested basemap change (including Retry map) is a fresh attempt.
  // Reload visible raster tiles as well, even if vector loading fails again.
  tileFailed=false;
  if(fallbackLayer){try{fallbackLayer.redraw()}catch(e){tileFailed=true}}
  if(choice==='street'){fallback();return}
  if(!webglAvailable()){fallback('Street map · OpenStreetMap');return}
  // Put a usable street map on screen while the richer style loads.
  // Only visible tiles are requested; no prefetch or offline download.
  if(!fallbackLayer){
    try{fallbackLayer=streetLayer().addTo(liveMap)}catch(e){tileFailed=true}
  }
  basemapMessage='Loading the detailed map…';renderBasemapStatus();
  // The old raster layer, if present, stays visible until the vector style is ready.
  // Use it as automatic fallback if script, style, WebGL or tiles fail.
  mapTimer=setTimeout(()=>{if(ticket===mapGeneration){mapGeneration++;fallback('Street map · OpenStreetMap')}},12000);
  try{
    const url='https://tiles.openfreemap.org/styles/'+choice;
    const [response]=await Promise.all([fetch(url),loadVector()]);
    if(ticket!==mapGeneration||!liveMap)return;
    if(!response.ok)throw Error('Style unavailable');
    const style=simplifyStyle(await response.json(),choice);
    if(ticket!==mapGeneration||!liveMap)return;
    if(!Array.isArray(style.layers)||!style.layers.length)throw Error('Invalid style');
    const layer=L.maplibreGL({style,attribution,interactive:false,attributionControl:{customAttribution:attribution}});
    basemapLayer=layer;layer.addTo(liveMap);
    const gl=layer.getMaplibreMap();
    let loaded=false;
    const ready=()=>{
      if(ticket!==mapGeneration||basemapLayer!==layer)return;
      loaded=true;clearTimeout(mapTimer);removeLayer(fallbackLayer);fallbackLayer=null;
      activeBasemap=choice;basemapMessage='Map: OpenFreeMap';tileFailed=false;
      updateMapStatus();
    };
    gl.once('load',ready);
    gl.on('error',()=>{
      if(ticket!==mapGeneration||basemapLayer!==layer)return;
      if(!loaded){mapGeneration++;fallback('Street map · OpenStreetMap')}
      else{mapGeneration++;fallback('Street map · OpenStreetMap')}
    });
    if(gl.loaded())ready();
  }catch(e){
    if(ticket===mapGeneration&&liveMap){mapGeneration++;fallback('Street map · OpenStreetMap')}
  }
}
