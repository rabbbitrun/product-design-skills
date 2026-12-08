const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {checkDelivery,requirementIds}=require('./check-delivery.cjs');
const assets=path.resolve(__dirname,'../assets');

(async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'prototype delivery '));
  const browser=await chromium.launch({headless:true});
  let failed=0;
  const base=fs.readFileSync(path.join(assets,'wireframe-template.html'),'utf8')
    .replace(/\{\{[^}]+\}\}/g,'服务配置');
  for(const file of ['requirement-review.css','requirement-review.js','requirement-workspace.js'])
    fs.copyFileSync(path.join(assets,file),path.join(dir,file));
  async function test(name,html,verify,requirements){
    const file=path.join(dir,'review.html');fs.writeFileSync(file,html);
    try {const report=await checkDelivery(file,browser,requirements);verify(report);console.log('PASS',name);}
    catch(error){failed++;console.error('FAIL',name,error.message);}
  }
  try {
    try {
      assert.deepEqual(requirementIds('~~~md\n### R9-01 示例\n~~~\n````md\n```\n### R9-02 示例\n```\n````\n  ### R-01 真实需求'),['R-01']);
      console.log('PASS PRD parsing excludes fenced examples and accepts indented headings');
    } catch(error){failed++;console.error('FAIL PRD heading parsing',error.message);}
    await test('valid local delivery with stable mapping',base,r=>assert.deepEqual(r.errors,[]));
    await test('nested targets cannot borrow their child pin',base.replace('<div class="sample-control','<div class="req-target" data-requirement="R1-02"><div class="sample-control').replace('</button></div>\n  </section>','</button></div></div>\n  </section>').replace("notes:[{id:'R1-01',","notes:[{id:'R1-02',title:'外层',body:'外层'}, {id:'R1-01',"),r=>assert.ok(r.errors.some(x=>x.includes('R1-02'))));
    await test('missing local assets fail delivery',base.replace('requirement-review.css','missing.css'),r=>assert.ok(r.errors.some(x=>x.includes('missing.css'))));
    await test('hidden lazy images and background assets are checked',base.replace('<h2>','<div hidden><img loading="lazy" src="lazy-missing.png"><div style="background-image:url(background-missing.png)">隐藏内容</div></div><h2>'),r=>{
      assert.ok(r.errors.some(x=>x.includes('lazy-missing.png')));assert.ok(r.errors.some(x=>x.includes('background-missing.png')));
    });
    await test('unreplaced template placeholders fail delivery',base.replace('<title>','<title>{{需求名称}}'),r=>assert.ok(r.errors.some(x=>x.includes('占位符'))));
    await test('duplicate business DOM ids fail delivery',base.replace('<h2>','<i id="duplicate"></i><i id="duplicate"></i><h2>'),r=>assert.ok(r.errors.some(x=>x.includes('duplicate'))));
    await test('unknown target and missing note target are both reported',base.replace('data-requirement="R1-01"','data-requirement="R9-99"'),r=>{
      assert.ok(r.errors.some(x=>x.includes('R9-99')));assert.ok(r.errors.some(x=>x.includes('R1-01')));
    });
    await test('duplicate note IDs fail delivery',base.replace("notes:[{id:'R1-01',","notes:[{id:'R1-01',title:'重复',body:'重复'}, {id:'R1-01',"),r=>assert.ok(r.errors.some(x=>x.includes('R1-01'))));
    await test('dynamic surface target is unverified, not a false pass',base.replace('class="sample-control req-target" data-requirement="R1-01"','class="sample-control"').replace('class="req-pin"','class="business-button"').replace("id:'R1-01',type:","id:'R1-01',surface:'drawer',type:"),r=>{
      assert.deepEqual(r.errors,[]);assert.ok(r.warnings.some(x=>x.includes('drawer')));
    });
    await test('PRD mapping accepts source ID and rejects unknown mapping',base,r=>assert.ok(r.errors.some(x=>x.includes('R1-01'))),['R-01']);
    await test('source can map a page annotation to a different PRD ID',base.replace("id:'R1-01',type:","id:'R1-01',source:'需求 R-01',type:"),r=>assert.deepEqual(r.errors,[]),['R-01']);
    await test('external requests are blocked and reported as unverified',base.replace('</head>','<link rel="stylesheet" href="https://example.invalid/test.css"></head>'),r=>{
      assert.deepEqual(r.errors,[]);assert.ok(r.warnings.some(x=>x.includes('example.invalid')));
    });
  } finally {await browser.close();fs.rmSync(dir,{recursive:true,force:true});}
  process.exitCode=failed?1:0;
})().catch(error=>{console.error(error);process.exitCode=1;});
