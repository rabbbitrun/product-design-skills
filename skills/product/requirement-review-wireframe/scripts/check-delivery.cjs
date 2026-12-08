const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL,fileURLToPath}=require('node:url');

// Inspect a local exported workspace. No business actions or external requests.
async function checkDelivery(file,browser,requirements){
  file=path.resolve(file);
  const html=fs.readFileSync(file,'utf8');
  const errors=[],warnings=[];
  const placeholders=[...new Set(html.match(/\{\{[^{}\r\n]+\}\}/g)||[])];
  if(placeholders.length)errors.push('未替换占位符: '+placeholders.join(', '));
  const context=await browser.newContext({serviceWorkers:'block'});
  const external=url=>{const parsed=new URL(url);warnings.push('外部资源未验证（已阻止请求）: '+parsed.origin+parsed.pathname);};
  await context.route(/^https?:\/\//,route=>{external(route.request().url());return route.abort();});
  await context.routeWebSocket(/.*/,socket=>{external(socket.url());socket.close();});
  const page=await context.newPage();
  page.on('pageerror',error=>errors.push('脚本错误: '+error.message));
  page.on('requestfailed',request=>{
    if(request.url().startsWith('file:'))errors.push('本地资源加载失败: '+request.url());
  });
  try {
    await page.goto(pathToFileURL(file).href,{waitUntil:'load',timeout:10000});
    const result=await page.evaluate(requirementIds=>{
      const errors=[],warnings=[];
      const pages=window.requirementPages;
      if(!Array.isArray(pages)||!pages.length)return {errors:['缺少非空 window.requirementPages，未验证此交付格式'],warnings};
      const unique=(values,label)=>{
        const seen=new Set();
        for(const value of values){
          if(typeof value!=='string'||!value.trim())errors.push(label+' 缺少有效 ID');
          else if(seen.has(value))errors.push(label+' 重复: '+value);
          seen.add(value);
        }
      };
      unique(pages.map(p=>p.id),'页面 ID');
      unique(pages.map(p=>p.templateId),'模板 ID');
      unique([...document.querySelectorAll('[id]')].map(el=>el.id),'DOM ID');
      const notes=pages.flatMap(p=>p.notes||[]);
      unique(notes.map(n=>n.id),'标注 ID');
      for(const config of pages){
        if(!(document.getElementById(config.templateId) instanceof HTMLTemplateElement))errors.push('缺少页面模板: '+config.templateId);
        const view=[...document.querySelectorAll('.req-page')].find(el=>el.dataset.page===config.id);
        if(!view){errors.push('页面未挂载: '+config.id);continue;}
        const localNotes=config.notes||[];
        const targets=[...view.querySelectorAll('.req-target[data-requirement]')];
        for(const target of targets){
          if(!localNotes.some(n=>n.id===target.dataset.requirement))errors.push('目标无对应标注: '+target.dataset.requirement);
          if(![...target.querySelectorAll('.req-pin')].some(pin=>pin.closest('.req-target')===target))
            errors.push('目标缺少定位按钮: '+target.dataset.requirement);
        }
        for(const pin of view.querySelectorAll('.req-pin')){
          if(!pin.closest('.req-target[data-requirement]'))errors.push('孤立的定位按钮: '+pin.textContent.trim());
        }
        for(const note of localNotes){
          if(!targets.some(el=>el.dataset.requirement===note.id)){
            if(note.surface)warnings.push('动态目标未验证: '+note.id+' / '+note.surface);
            else errors.push('标注无对应目标: '+note.id);
          }
          if(requirementIds){
            const sourceIds=String(note.source||'').match(/\bR\d*(?:-\d+)+\b/g)||[];
            if(!requirementIds.includes(note.id)&&!sourceIds.some(id=>requirementIds.includes(id)))
              errors.push('标注未关联需求正文编号: '+note.id);
          }
        }
      }
      if(!requirementIds)warnings.push('未提供需求文档，未验证 PRD 编号映射');
      const resources=[...document.querySelectorAll('script[src],img[src],link[rel="stylesheet"][href]')].map(el=>el.src||el.href);
      for(const element of document.querySelectorAll('*')){
        const background=getComputedStyle(element).backgroundImage;
        for(const match of background.matchAll(/url\(["']?([^"')]+)["']?\)/g))resources.push(new URL(match[1],document.baseURI).href);
      }
      return {errors,warnings,resources,pages:pages.length,notes:notes.length};
    },requirements||null);
    errors.push(...result.errors);warnings.push(...result.warnings);
    for(const resource of new Set(result.resources||[])){
      if(resource.startsWith('file:')&&!fs.existsSync(fileURLToPath(resource)))errors.push('本地引用资源不存在: '+resource);
      else if(/^https?:/.test(resource))external(resource);
    }
    return {pages:result.pages,notes:result.notes,errors:[...new Set(errors)],warnings:[...new Set(warnings)]};
  } finally {await context.close();}
}
function requirementIds(text){
  let fence=null;
  const ids=[];
  for(const line of text.split(/\r?\n/)){
    const marker=line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if(marker){
      if(!fence)fence=marker[1];
      else if(marker[1][0]===fence[0]&&marker[1].length>=fence.length&&!marker[2].trim())fence=null;
      continue;
    }
    const heading=!fence&&line.match(/^ {0,3}#{1,6}\s+(R\d*(?:-\d+)+)\b/);
    if(heading)ids.push(heading[1]);
  }
  return ids;
}
module.exports={checkDelivery,requirementIds};

if(require.main===module)(async()=>{
  const [file,prd,...extra]=process.argv.slice(2);
  if(!file||extra.length)throw new Error('用法: node check-delivery.cjs <本地交付.html> [requirement.md]');
  let ids;
  if(prd){
    ids=requirementIds(fs.readFileSync(prd,'utf8'));
    if(!ids.length)throw new Error('需求文档未找到 R-01 / R1-01 格式的标题编号；请人工核对映射，不把此项记为通过');
  }
  fs.accessSync(file);
  const {chromium}=require('playwright');
  const browser=await chromium.launch({headless:true});
  try {
    const report=await checkDelivery(file,browser,ids);
    console.log(JSON.stringify(report,null,2));
    console.log('仅检查本地资源、占位符、已挂载结构及编号；交互、视觉、动态目标和业务接口需另验。');
    process.exitCode=report.errors.length?1:0;
  } finally {await browser.close();}
})().catch(error=>{console.error(error.message);process.exitCode=1;});
