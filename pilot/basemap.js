'use strict';
// Keep Leaflet markers, sheet, viewport and filters independent of the renderer.
const BASEMAPS={liberty:'Liberty',positron:'Positron',street:'Original'};
let basemapLayer=null, fallbackLayer=null, mapGeneration=0, mapTimer=null, vectorPromise=null;
let activeBasemap='', requestedBasemap='', basemapMessage='';
const mapCdn='https://unpkg.com/maplibre-gl@5.24.1/dist/';
const bridgeCdn='https://unpkg.com/@maplibre/maplibre-gl-leaflet@0.1.4/leaflet-maplibre-gl.js';
const attribution=' <a href="https://openfreemap.org/">OpenFreeMap</a> · © <a href="https://www.openmaptiles.org/">OpenMapTiles</a> · © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
// Venue coordinates come from OpenStreetMap contributors, independently of whichever
// tile provider is drawing the basemap. Shared by the main map and the dish map.
function venueCoordinateCredit(){
  const credit=el('p','venue-coordinate-credit','Some venue locations: ');
  credit.append(link('© OpenStreetMap contributors','https://www.openstreetmap.org/copyright','venue-data-link'),document.createTextNode(' · '),link('ODbL 1.0','https://opendatacommons.org/licenses/odbl/1-0/','venue-data-link'));
  return credit;
}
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
// Calm, guide-coherent colours for the OpenFreeMap Liberty style. One palette
// object keeps a future dark variant a data change, not a rewrite.
const MAP_PALETTE={
  land:'#f4f1e8',water:'#cfe0df',waterLine:'#bad2d2',waterLabel:'#587f82',
  park:'#e0e8d4',wood:'#dbe5cd',grass:'#e5ecd8',sand:'#efe4c6',building:'#e9e4d6',buildingLine:'#ded8c6',
  roadMajor:'#f3dca0',roadMajorCasing:'#d6c28c',roadMid:'#ffffff',roadMidCasing:'#d8d2bf',
  roadMinor:'#fcfbf6',roadMinorCasing:'#e6e1d3',roadPath:'#e0d9c7',
  label:'#243c35',labelMuted:'#5c6b64',roadLabel:'#55605a',halo:'#f8f6ef'
};
// Vietnamese first: OpenFreeMap defaults to name_en, which hides local street and place names.
const VIETNAMESE_NAME=['coalesce',['get','name:vi'],['get','name']];
// Orientation landmarks worth keeping; everything else commercial stays hidden.
const LANDMARK_CLASSES=['attraction','museum','stadium','place_of_worship','castle','harbor','ferry_terminal','airport','zoo'];
const DROP_LAYERS=/^(natural_earth|building-3d|road_area_pattern|landcover_(ice|wetland)|landuse_(pitch|track|cemetery|hospital|school)|boundary_|(road|bridge|tunnel)_(major|transit)_rail|road_one_way_arrow|highway-shield|road_shield|label_country|label_state)/;
function refineLiberty(layers,original){
  const P=MAP_PALETTE,out=[];
  const poiTemplate=(original||layers).find(l=>l.id==='poi_r7');
  const setPaint=(l,props)=>({...l,paint:{...(l.paint||{}),...props}});
  const roadStyle=l=>{
    const m=/^(road|bridge|tunnel)_(.+)$/.exec(l.id);
    if(!m||l.type!=='line')return null;
    const casing=/_casing$/.test(m[2]),kind=m[2].replace(/_casing$/,''),fade=m[1]==='tunnel'?{'line-opacity':.55}:{};
    if(/^(motorway|trunk_primary|motorway_link|link)$/.test(kind))return setPaint(l,{'line-color':casing?P.roadMajorCasing:P.roadMajor,...fade});
    if(kind==='secondary_tertiary')return setPaint(l,{'line-color':casing?P.roadMidCasing:P.roadMid,...fade});
    if(/^(minor|street)$/.test(kind))return setPaint(l,{'line-color':casing?P.roadMinorCasing:P.roadMinor,...fade});
    if(kind==='service_track')return {...setPaint(l,{'line-color':casing?P.roadMinorCasing:P.roadMinor,...fade}),minzoom:Math.max(l.minzoom||0,15)};
    if(/^path_pedestrian/.test(kind))return {...setPaint(l,{'line-color':P.roadPath,...fade}),minzoom:Math.max(l.minzoom||0,16)};
    return null;
  };
  for(const l of layers){
    if(DROP_LAYERS.test(l.id))continue;
    let n=l;
    if(l.id==='background')n=setPaint(l,{'background-color':P.land});
    else if(l.id==='water')n=setPaint(l,{'fill-color':P.water});
    else if(l.type==='line'&&/^waterway_/.test(l.id))n=setPaint(l,{'line-color':P.waterLine});
    else if(l.id==='park')n=setPaint(l,{'fill-color':P.park,'fill-opacity':.85,'fill-outline-color':P.park});
    else if(l.id==='park_outline')n=setPaint(l,{'line-color':P.wood,'line-opacity':.6});
    else if(l.id==='landcover_wood')n=setPaint(l,{'fill-color':P.wood,'fill-opacity':.7});
    else if(l.id==='landcover_grass')n=setPaint(l,{'fill-color':P.grass,'fill-opacity':.7});
    else if(l.id==='landcover_sand')n=setPaint(l,{'fill-color':P.sand});
    else if(l.id==='landuse_residential')n=setPaint(l,{'fill-color':P.land,'fill-opacity':.5});
    else if(/^aeroway_/.test(l.id))n=l.type==='fill'?setPaint(l,{'fill-color':'#ebe7dc'}):setPaint(l,{'line-color':'#e2ddcd'});
    else if(l.id==='building')n={...setPaint(l,{'fill-color':P.building,'fill-opacity':.7,'fill-outline-color':P.buildingLine}),minzoom:14,maxzoom:24};
    else if(l.type==='line'&&/^(road|bridge|tunnel)_/.test(l.id))n=roadStyle(l)||l;
    else if(l.type==='symbol'){
      n={...l,layout:{...(l.layout||{})},paint:{...(l.paint||{})}};
      if(n.layout['text-field'])n.layout['text-field']=VIETNAMESE_NAME;
      delete n.layout['icon-image'];
      n.paint['text-color']=P.label;n.paint['text-halo-color']=P.halo;n.paint['text-halo-width']=1.6;n.paint['text-halo-blur']=0.4;
      if(/^water_name|^waterway_line_label/.test(l.id)){n.paint['text-color']=P.waterLabel;n.paint['text-halo-color']='rgba(244,241,232,.75)';}
      else if(/^highway-name/.test(l.id)){
        n.paint['text-color']=P.roadLabel;
        n.layout['text-size']=l.id==='highway-name-major'?['interpolate',['linear'],['zoom'],13,11,16,13]:11;
        if(l.id==='highway-name-minor')n.minzoom=Math.max(l.minzoom||0,16);
        if(l.id==='highway-name-path')n.minzoom=Math.max(l.minzoom||0,17);
      }else if(l.id==='label_other'){
        // Neighbourhoods: quiet, spaced capitals that orient without competing with pins.
        n.layout['text-font']=['Noto Sans Regular'];n.layout['text-letter-spacing']=0.12;n.layout['text-transform']='uppercase';
        n.layout['text-size']=['interpolate',['linear'],['zoom'],10,10,14,12,16,13];
        n.paint['text-color']=P.labelMuted;n.minzoom=10;
      }else if(l.id==='label_city'||l.id==='label_city_capital'){
        n.layout['text-font']=['Noto Sans Bold'];n.layout['text-size']=['interpolate',['linear'],['zoom'],8,13,11,19,14,22];
      }else if(l.id==='label_town'){n.layout['text-font']=['Noto Sans Bold'];}
      else if(l.id==='label_village'){n.paint['text-color']=P.labelMuted;}
    }
    out.push(n);
  }
  if(poiTemplate){
    out.push({id:'landmarks',type:'symbol',source:poiTemplate.source,'source-layer':'poi',minzoom:14,
      filter:['all',['match',['geometry-type'],['MultiPoint','Point'],true,false],
        ['any',['in',['get','class'],['literal',LANDMARK_CLASSES]],['==',['get','subclass'],'marketplace']]],
      layout:{'text-field':VIETNAMESE_NAME,'text-font':['Noto Sans Italic'],'text-size':['interpolate',['linear'],['zoom'],14,10.5,17,12],'text-max-width':8,'text-anchor':'center','text-optional':true},
      paint:{'text-color':P.labelMuted,'text-halo-color':P.halo,'text-halo-width':1.6,'text-halo-blur':0.4}});
  }
  return out;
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
  // Liberty only: the guide's calm palette, Vietnamese-first labels and a landmark allowlist.
  if(choice==='liberty')return {...style,layers:refineLiberty(cleaned,style.layers||[])};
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
