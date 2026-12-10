const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname,'..');
test('generated static and offline outputs exclude unrelated draft records, terms and image assets', t=>{
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'taste-public-'));
  t.after(()=>fs.rmSync(tmp,{recursive:true,force:true}));
  for(const file of ['index.html','pilot','images','data','scripts'])
    fs.cpSync(path.join(root,file),path.join(tmp,file),{recursive:true});
  const json=file=>JSON.parse(fs.readFileSync(path.join(tmp,file),'utf8'));
  const edit=(file,fn)=>{const data=json(file);fn(data);fs.writeFileSync(path.join(tmp,file),JSON.stringify(data));};
  const secret='SYNTHETIC-UNPUBLISHED-MARKER';
  edit('data/dishes.json',d=>d.push({id:'test-draft',status:'draft',name:secret}));
  edit('data/places.json',p=>p.push({id:'test-draft-place',status:'draft',name:secret}));
  edit('data/dish-guides.json',g=>{
    g.dishes['test-draft']={discoveryNote:secret,menu:{vocabulary:['test-only-term']}};
    g.terms['test-only-term']={vi:secret,en:secret};
  });
  fs.writeFileSync(path.join(tmp,'images/food/test-draft.webp'),secret);
  edit('pilot/photos.json',p=>p['test-draft']={src960:'../images/food/test-draft.webp',url:'../images/food/test-draft.webp'});
  for(const script of ['scripts/build.mjs','scripts/build-review.mjs']){
    const r=spawnSync(process.execPath,[script],{cwd:tmp,encoding:'utf8',timeout:20000});
    assert.equal(r.status,0,r.error?.message||r.stderr||r.stdout);
  }
  for(const file of ['data/dishes.json','data/places.json','data/dish-places.json','data/dish-guides.json','pilot/photos.json'])
    assert.ok(!fs.readFileSync(path.join(tmp,'dist',file),'utf8').includes(secret));
  assert.ok(!json('dist/data/dishes.json').some(d=>d.id==='test-draft'));
  assert.ok(!json('dist/data/places.json').some(p=>p.id==='test-draft-place'));
  assert.ok(!json('dist/data/dish-guides.json').terms['test-only-term']);
  assert.ok(!json('dist/pilot/photos.json')['test-draft']);
  assert.ok(!fs.existsSync(path.join(tmp,'dist/images/food/test-draft.webp')));
  assert.equal(json('dist/data/dishes.json').length,json('data/dishes.json').filter(d=>d.status==='verified'||d.id==='bo-ne'&&d.status==='draft').length);
  const html=fs.readFileSync(path.join(tmp,'review-output/Taste_Da_Nang_Review.html'),'utf8');
  assert.ok(!html.includes(secret));
  assert.ok(!html.includes('test-draft.webp'));
});
