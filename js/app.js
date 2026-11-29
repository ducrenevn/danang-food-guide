'use strict';
const views=['dishes','places','experiences'];
const state={view:'dishes',data:{},links:[]};
const $=id=>document.getElementById(id);
const norm=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
function render(){
 const rows=state.data[state.view]||[], query=norm($('search').value), category=$('category').value;
 const filtered=rows.filter(r=>(!category||r.category===category)&&norm([r.name,r.englishName,r.description].join(' ')).includes(query));
 $('results').replaceChildren();
 $('status').textContent=filtered.length?filtered.length+' sample entries':'No entries yet or no matching results.';
 for(const r of filtered){const article=document.createElement('article');article.className='card';const h=document.createElement('h3');h.textContent=r.name;article.append(h);for(const value of [r.englishName,r.description,r.category,r.status]){if(value){const p=document.createElement('p');p.textContent=value;article.append(p)}}$('results').append(article)}
}
function switchView(view){state.view=view;$('browse').textContent='Explore '+view;$('search').value='';$('category').replaceChildren(new Option('All categories',''));for(const c of [...new Set((state.data[view]||[]).map(r=>r.category))].sort())$('category').add(new Option(c,c));document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));render()}
async function init(){try{const data=await Promise.all(views.map(async v=>{const r=await fetch('./data/'+v+'.json');if(!r.ok)throw Error(v);return r.json()}));views.forEach((v,i)=>state.data[v]=data[i]);document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>switchView(b.dataset.view)));$('search').addEventListener('input',render);$('category').addEventListener('change',render);switchView('dishes')}catch(e){$('status').textContent='Could not load guide data. Open through a local HTTP server or GitHub Pages.'}}
init();