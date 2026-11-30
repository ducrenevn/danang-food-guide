'use strict';
// Personal orientation only. No geocoding service, account, or public dataset.
let hotel=null,hotelMarker=null;
function validHotel(h){
  return h&&typeof h.name==='string'&&h.name.trim().length>0&&h.name.length<=100&&
    Number.isFinite(h.lat)&&Number.isFinite(h.lng)&&h.lat>=15.5&&h.lat<=16.4&&h.lng>=107.7&&h.lng<=109;
}
function restoreHotel(){try{const h=JSON.parse(store('taste-hotel')||'null');if(validHotel(h))hotel=h}catch(e){}}
function hotelDistance(p){
  if(!hotel)return null;
  const pos=mapPosition(p);if(!pos||pos.approx)return null;
  const rad=x=>x*Math.PI/180, a=rad(pos.latlng[0]-hotel.lat),b=rad(pos.latlng[1]-hotel.lng);
  const v=Math.sin(a/2)**2+Math.cos(rad(hotel.lat))*Math.cos(rad(pos.latlng[0]))*Math.sin(b/2)**2;
  return 6371*2*Math.asin(Math.sqrt(Math.min(1,v)));
}
function hotelDistanceLabel(p){const d=hotelDistance(p);return d===null?'':(d<1?Math.round(d*1000/50)*50+' m':d.toFixed(1)+' km')+' from hotel · straight line'}
function syncHotelMarker(){
  if(hotelMarker){hotelMarker.remove();hotelMarker=null}
  if(!liveMap||!hotel)return;
  const icon=L.divIcon({className:'hotel-marker',html:'<span class="hotel-pin"><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5v15M21 12v8M3 17h18M3 9h5v8M8 12h10a3 3 0 0 1 3 3v2"/></svg></span>',iconSize:[42,48],iconAnchor:[21,44]});
  hotelMarker=L.marker([hotel.lat,hotel.lng],{icon,title:hotel.name,keyboard:true,zIndexOffset:650}).addTo(liveMap);
  hotelMarker.bindTooltip(hotel.name,{direction:'top',offset:[0,-40]});
  hotelMarker.on('click',()=>{$('hotel-controls')?.querySelector('button')?.focus({preventScroll:true})});
}
function hotelDirections(){return 'https://www.google.com/maps/dir/?'+new URLSearchParams({api:'1',destination:hotel.lat+','+hotel.lng}).toString()}
function renderHotelControls(){
  const root=$('hotel-controls');if(!root)return;
  root.replaceChildren();
  const top=el('div','hotel-top'),label=el('div','hotel-name');
  label.append(el('strong','',hotel?hotel.name:'My hotel'),el('p','muted',hotel?'Your private orientation point':'Add your accommodation for easier orientation.'));
  top.append(label,button(hotel?'Edit':'Set hotel','secondary',()=>editHotel()));
  root.append(top);
  if(hotel){const actions=el('div','hotel-actions');actions.append(button('Centre on hotel','secondary',()=>{if(liveMap)liveMap.setView([hotel.lat,hotel.lng],16,{animate:false});else $('hotel-message').textContent='Street map is not available yet.'}),link('Directions back',hotelDirections(),'secondary'));root.append(actions)}
  const msg=el('p','note','');msg.id='hotel-message';msg.setAttribute('role','status');root.append(msg);
}
function editHotel(){
  const root=$('hotel-controls');if(!root)return;
  root.replaceChildren(el('strong','','Set my hotel'),el('p','muted','Move the map to your hotel, then use its centre, or enter coordinates. Nothing is uploaded.'));
  const form=el('form','hotel-form'),name=el('input');name.required=true;name.maxLength=100;name.value=hotel?.name||'';name.placeholder='Hotel or accommodation name';
  const nl=el('label','','Name');nl.append(name);form.append(nl);
  const coords=el('div','hotel-coords'),lat=el('input'),lng=el('input');
  for(const [input,title,val] of [[lat,'Latitude',hotel?.lat],[lng,'Longitude',hotel?.lng]]){input.type='number';input.step='any';input.required=true;input.value=val??'';const l=el('label','',title);l.append(input);coords.append(l)}
  form.append(coords);
  const center=button('Use map centre','secondary',()=>{if(!liveMap){msg.textContent='Open or retry the street map first.';return}const c=liveMap.getCenter();lat.value=c.lat.toFixed(6);lng.value=c.lng.toFixed(6);msg.textContent='Map centre copied. Check it before saving.'});
  form.append(center);
  const actions=el('div','hotel-actions'),save=el('button','primary','Save hotel');save.type='submit';actions.append(save,button('Cancel','secondary',renderHotelControls));
  if(hotel)actions.append(button('Remove hotel','secondary',()=>{hotel=null;store('taste-hotel','null');syncHotelMarker();renderHotelControls();refreshPlaces();refreshHotelDistances()}));
  const msg=el('p','note','');msg.setAttribute('role','status');form.append(actions,msg);root.append(form);
  form.addEventListener('submit',e=>{e.preventDefault();const h={name:name.value.trim(),lat:lat.valueAsNumber,lng:lng.valueAsNumber};if(!validHotel(h)){msg.textContent='Enter a hotel name and valid coordinates in the Da Nang area.';return}hotel=h;store('taste-hotel',JSON.stringify(h));syncHotelMarker();renderHotelControls();refreshPlaces();refreshHotelDistances();if(liveMap)liveMap.setView([h.lat,h.lng],16,{animate:false});let persisted=false;try{persisted=JSON.parse(store('taste-hotel')||'null')?.name===h.name}catch(e){}if(!persisted)$('hotel-message').textContent='Saved for this session only; browser storage is unavailable.'});
  name.focus();
}
function refreshHotelDistances(){if(S.view==='library')renderLibrary();if(S.view==='saved')renderSaved()}
