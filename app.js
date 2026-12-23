
'use strict';
const $=id=>document.getElementById(id), flags=JSON.parse($('flags').textContent),base=JSON.parse($('seed').textContent), defaults={"brand": "Atlas", "pageSize": 10, "title": "世界国家和地区代码表", "subtitle": "国家与地区 · 中英双语对照", "theme": "#245fe9", "columns": ["二字母", "三字母", "数字", "中文名称", "英文名称（ISO）"]},regions=['亚洲','欧洲','非洲','美洲','大洋洲','南极洲'];let names=defaults.columns.slice();
const paths={pin:'M8 3h8l-1 7 4 4v1H5v-1l4-4-1-7M6 3h12M12 15v7',upload:'M12 16V3m-5 5 5-5 5 5M3 15v5h18v-5',globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20',info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6m0-10v.2',layers:'m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5',search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',download:'M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5',file:'M5 2h9l5 5v15H5zM14 2v6h5M9 12h6m-6 5h6',save:'M3 3h14l4 4v14H3zM7 3v6h9V3M7 21v-7h10v7',plus:'M12 4v16M4 12h16',undo:'M3 4v6h6M3 10a9 9 0 1 1 2 9',x:'M6 6l12 12M18 6 6 18',trash:'M3 6h18M5 6l1 15h12l1-15M9 6V3h6v3m-5 4v7m4-7v7',edit:'M12 20h9M4 15 16 3q1-1 2 0l3 3q1 1 0 2L9 20l-6 1zM14 5l5 5',up:'M12 20V4m-6 6 6-6 6 6',down:'M12 4v16m-6-6 6 6 6-6',sort:'m8 9 4-5 4 5m-8 6 4 5 4-5',left:'m15 6-6 6 6 6',right:'m9 6 6 6-6 6'};
const icon=id=>`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[id]}"/></svg>`;
document.querySelectorAll('[data-i]').forEach(el=>el.innerHTML=icon(el.dataset.i));
function node(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!=null)el.textContent=text;return el}
function button(cls,text,action,label){const b=node('button',cls,text);b.type='button';b.onclick=action;if(label){b.title=label;b.setAttribute('aria-label',label)}return b}
let data=base.slice(), list=[], area=null, page=1,col=0,dir=1,editing=null, timer;
function message(text){clearTimeout(timer);$('toast').textContent=text;timer=setTimeout(()=>$('toast').textContent='',2350)}
const photoPattern=/^data:image\/(?:png|webp|jpeg);base64,[A-Za-z0-9+/]+=*$/;
const valid=a=>Array.isArray(a)&&a.every(r=>Array.isArray(r)&&r.length>=6&&r.length<=9&&r.every(v=>typeof v==='string')&&(!r[8]||photoPattern.test(r[8])));
const pinned=r=>r[7]==='pin';
const badge=r=>r.length>=7?r[6]:r[0];
let site={...defaults},published,active=null,book=[],selected=0,db=null,stamp=0,dirty=false,saveSeq=0;
const uid=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const idbName='atlas3:'+location.pathname.replace(/index\.html$/i,'');
const localFile=!/^https?:$/.test(location.protocol);
function styleOf(src={},fallback=site){
 const str=(k)=>typeof src[k]==='string'?src[k]:fallback[k];
 return {title:str('title'),subtitle:str('subtitle'),theme:/^#[\da-f]{6}$/i.test(src.theme)?src.theme:fallback.theme,pageSize:[10,25,50].includes(+src.pageSize)?+src.pageSize:fallback.pageSize,columns:Array.isArray(src.columns)&&src.columns.length===5&&src.columns.every(x=>typeof x==='string')?src.columns.slice():fallback.columns.slice()};
}
function parseWorld(v){if(!v||typeof v.name!=='string'||!valid(v.rows))throw Error('格式无效');return {id:uid(),name:v.name,settings:styleOf(v.settings||{}),rows:v.rows}}
function serialize(w){return {format:'atlas-world-v3',name:w.name,settings:w.settings,rows:w.rows}}
function markStatus(text,bad=false){$('status').textContent=text;$('status').classList.toggle('warn',bad)}
function openStore(){return new Promise((ok,no)=>{
 const req=indexedDB.open(idbName,1);req.onupgradeneeded=()=>req.result.createObjectStore('drafts');req.onerror=req.onblocked=()=>no(Error('db'));
 req.onsuccess=()=>{const conn=req.result;conn.onversionchange=()=>{conn.close();db=null};const r=conn.transaction('drafts').objectStore('drafts').get('library');r.onerror=()=>no(Error('read'));r.onsuccess=()=>{try{const snap=r.result;if(snap){const loaded=snap.worlds.map(parseWorld);book=loaded;selected=loaded[snap.selected]?snap.selected:0;stamp=snap.stamp}db=conn;ok()}catch(e){no(e)}}};
})}
function saveBook(text){
 const seq=++saveSeq;dirty=true;if(text)message(text);
 const fail=()=>{if(seq!==saveSeq)return;$('warning').hidden=false;if(active)markStatus('未保存，请备份',true)};
 if(!db)return fail();if(active)markStatus('正在保存…');
 try{const tx=db.transaction('drafts','readwrite'),store=tx.objectStore('drafts'),check=store.get('library');
 const snapshot={selected,worlds:book.map(serialize),stamp:uid()};
 check.onsuccess=()=>{if((check.result?.stamp??0)!==stamp){$('warning').textContent='其他标签页已修改本机存档。为避免覆盖，请先备份当前世界，然后刷新并导入。';tx.abort();return}store.put(snapshot,'library')};
 tx.oncomplete=()=>{stamp=snapshot.stamp;if(seq!==saveSeq)return;dirty=false;$('warning').hidden=true;if(active)markStatus('已保存到本机')};tx.onabort=fail;
 }catch{fail()}
}
function persist(text){if(!active)return;active.rows=data;saveBook(text)}
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
function applyWorld(w,editingMode){
 active=editingMode?w:null;data=w.rows.slice();forgetUndo();reset();col=0;dir=1;menu(false);
 const ui=w.settings;names=ui.columns.slice();$('limit').value=String(ui.pageSize);$('heading').textContent=ui.title;$('worldName').textContent=w.name;$('subtitle').textContent=ui.subtitle;document.title=ui.title+' · '+site.brand;const root=document.documentElement.style;if(['#245fe9','#225ee8'].includes(ui.theme.toLowerCase()))root.removeProperty('--blue');else root.setProperty('--blue',ui.theme);
 fields.slice(0,5).forEach((f,i)=>f.parentElement.firstChild.textContent=names[i]);
 document.body.classList.toggle('public',!active);$('view').setAttribute('aria-pressed',String(!active));$('studio').setAttribute('aria-pressed',String(!!active));
 $('worlds').replaceChildren(...book.map((item,i)=>new Option((i+1)+' · '+item.name,String(i))));$('worlds').value=String(selected);
 if(!active)markStatus(localFile?'离线预览':'公开展示');else if(!db||dirty)markStatus('待保存',true);else markStatus('本机草稿');
 $('warning').hidden=!dirty&&(!active||!!db);render();document.body.classList.remove('pending');
}
function selectWorld(index,save=true,text){selected=index;applyWorld(book[index],true);if(save)saveBook(text)}
function enterStudio(){if(active)return;if(!book.length){book.push(parseWorld({...published,name:published.name+' · 草稿'}));selectWorld(0,true,'已创建本地副本')}else selectWorld(selected,false)}
async function boot(){
 const store=openStore().catch(()=>{db=null});
 async function loadJSON(path){const r=await fetch('./'+path,{cache:'no-store'});if(!r.ok)throw Error(path);return r.json()}
 let problem=[];
 if(!localFile){const [cfg,pub]=await Promise.allSettled([loadJSON('config.json'),loadJSON('published.json')]);
 try{const c=cfg.value;if(!c||typeof c!=='object'||Array.isArray(c))throw Error();site={...site,...styleOf(c,defaults),brand:typeof c.brand==='string'?c.brand:'Atlas'}}catch{problem.push('config.json 未加载，使用默认外观。')}
 try{published=parseWorld(pub.value)}catch{problem.push('published.json 未加载或格式错误。当前不是发布内容，请检查仓库文件后刷新。');published=parseWorld({name:'公开数据加载失败',rows:[]})}}
 else{published=parseWorld({name:'现实世界',rows:base});$('pubtip').textContent='离线样本 · 本地创作后导出 published.json'}
 $('brand').textContent=site.brand;if(problem.length){$('errorTop').textContent=problem.join(' ');$('errorTop').hidden=false}
 await store;applyWorld(published,false);if(location.hash==='#studio')enterStudio();
}
const areasOf=s=>[...new Set(s.split(/[、,，]/).map(x=>x.trim()).filter(Boolean))];
const rowAreas=r=>{const a=areasOf(r[5]);return a.length?a:['']};
const q=$('q');let tabButtons=[],tabNames=[];
function syncTabs(){
 const next=[null,...new Set([...regions,...data.flatMap(rowAreas)])];
 if(!next.includes(area))area=null;
 if(next.length===tabNames.length&&next.every((x,i)=>x===tabNames[i]))return;
 tabNames=next;$('areas').replaceChildren();$('tabs').replaceChildren();
 tabButtons=tabNames.map((name,i)=>{if(name)$('areas').append(new Option(name,name));const b=button('',i?(name===''?'未分区':name==='全部'?'区域：全部':name):'全部',()=>{area=name;first();b.scrollIntoView?.({block:'nearest',inline:'nearest'})});$('tabs').append(b);if(!i)b.append(node('small','',data.length));return b});
}
const headers=names.map((name,i)=>{const th=node('th'),b=button('',name,()=>{dir=col===i?-dir:1;col=i;first()});th.scope='col';th.append(b);$('headers').append(th);return th});$('headers').append(node('th','','操作'));
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,'');
function filter(){const term=norm(q.value),rank=r=>!term?0:r.slice(0,5).some(v=>norm(v)===term)?0:r.slice(0,5).some(v=>norm(v).includes(term))?1:2;const cmp=new Intl.Collator(col===3?'zh-CN':'en',{sensitivity:'base'});list=data.filter(r=>(area===null||rowAreas(r).includes(area))&&rank(r)<2).sort((a,b)=>Number(pinned(b))-Number(pinned(a))||rank(a)-rank(b)||dir*cmp.compare(a[col],b[col]))}
function first(){page=1;render()}
function reset(){area=null;q.value='';$('tabs').scrollLeft=0;page=1}
function render(target){syncTabs();filter();const size=+$('limit').value,last=Math.max(1,Math.ceil(list.length/size));if(target){if(!list.includes(target)){reset();filter()}page=1+Math.floor(list.indexOf(target)/size)}page=Math.max(1,Math.min(last,page));const start=(page-1)*size, shown=list.slice(start,start+size);
 $('total').textContent=data.length;tabButtons[0].lastChild.textContent=data.length;tabButtons.forEach((b,i)=>b.setAttribute('aria-pressed',area===tabNames[i]));
 headers.forEach((h,i)=>{if(i===col)h.setAttribute('aria-sort',dir===1?'ascending':'descending');else h.removeAttribute('aria-sort');h.firstChild.textContent=names[i];h.firstChild.insertAdjacentHTML('beforeend',icon(i!==col?'sort':dir===1?'up':'down'))});
 $('body').replaceChildren();for(const r of shown){const tr=node('tr');for(let i=0;i<3;i++){const td=node('td'),b=button(i===2?'val num':'val',r[i],()=>copyCode(r[i]),'复制'+names[i]+' '+r[i]);b.dataset.label=names[i];b.replaceChildren(node('span','',r[i]||'—'));b.disabled=!r[i];if(!i){const row=node('div','code'),img=flagNode(badge(r),r[8]);row.append(img,b);td.append(row)}else td.append(b);tr.append(td)}
 const td=node('td'),ops=node('div','ops'),cn=node('td','cn',r[3]||'—');
 const act=(cls,kind,fn,title)=>{const b=button('iconbtn '+cls,'',fn,title+' '+(r[3]||r[4]||r[0]||'未命名'));b.innerHTML=icon(kind);ops.append(b);return b};
 const pin=act('pin'+(pinned(r)?' pinOn':''),'pin',()=>togglePin(r),pinned(r)?'取消置顶':'置顶');pin.setAttribute('aria-pressed',String(pinned(r)));
 act('edit','edit',()=>openEditor(r),'编辑');act('delete','trash',()=>removeOne(r),'删除');
 if(pinned(r)){tr.classList.add('pinned');cn.append(node('span','pinLabel','置顶'))}
 const en=node('td','en',r[4]||'—'),tags=node('span','tags');rowAreas(r).filter(Boolean).forEach(a=>tags.append(node('i','',a)));en.append(tags);
 td.append(ops);tr.append(cn,en,td);$('body').append(tr)}
 $('wipe').disabled=!data.length;$('empty').querySelector('p').textContent=data.length?'没有匹配的国家或地区':'表格已清空，开始创建你的世界吧';$('clear').textContent=data.length?'清除筛选':'新增第一个国家';
 if(!active&&!data.length){$('empty').querySelector('p').textContent='暂时没有公开记录'}$('clear').hidden=!active&&!data.length;$('empty').hidden=!!list.length;$('count').textContent=list.length?`显示 ${start+1}–${start+shown.length} 条，共 ${list.length} 条`:'共 0 条';$('csv').disabled=!list.length;$('matched').textContent=`导出 CSV（${list.length} 条）`;
 const dest=$('pages');dest.replaceChildren();if(last===1)return;
 function link(n,arrow){const b=button('page',arrow?'':n,()=>{page=n;render();$('panel').scrollIntoView?.({block:'start'})},arrow?(arrow==='left'?'上一页':'下一页'):`第 ${n} 页`);if(arrow)b.innerHTML=icon(arrow);else if(n===page)b.setAttribute('aria-current','page');b.disabled=n<1||n>last;dest.append(b)}
 link(page-1,'left');let prev=0;for(let n=1;n<=last;n++){if(n!==1&&n!==last&&Math.abs(n-page)>1)continue;if(n-prev>1)dest.append(node('span','gap','…'));link(n);prev=n}link(page+1,'right')
}
q.oninput=first;$('limit').onchange=first;$('clear').onclick=()=>{if(!data.length)return openEditor(null);reset();render()};if(innerWidth>740)q.placeholder='搜索中文名称、英文名称或代码…';
async function copyCode(s){try{await navigator.clipboard.writeText(s)}catch{const t=node('textarea');t.value=s;t.style='position:fixed;left:0;top:0;opacity:0';document.body.append(t);t.select();let ok=false;try{ok=document.execCommand('copy')}catch{}t.remove();if(!ok)return window.prompt('请手动复制代码',s)}message('已复制 '+s)}
const fields=[...document.querySelectorAll('#form input:not([type=file]):not(#borrow)')];
let draftPic='',imageJob=0;
function flagNode(mark,pic){
 const source=pic||(Object.prototype.hasOwnProperty.call(flags,mark)?'data:image/webp;base64,'+flags[mark]:'');
 if(source){const img=node('img',pic?'flag uploaded':'flag');img.alt='';img.src=source;return img}
 const el=node('span',mark?'flag customBadge':'flag none',mark);el.title=mark;return el
}
function preview(){
 $('preview').replaceChildren(flagNode($('emblem').value,draftPic));$('removePic').hidden=!draftPic;
 $('pickLabel').textContent=draftPic?'更换旗帜':'上传旗帜';$('hint').textContent=draftPic?'图片已选好，点击保存生效':'PNG、JPG、WebP、GIF · 本地处理';
}
function openEditor(r){if(!active)return;imageJob++;editing=r;draftPic=r?.[8]||'';$('editTitle').textContent=r?'编辑条目':'新增条目';$('del').hidden=!r;$('error').textContent='';$('saveRow').disabled=false;fields.forEach((f,i)=>f.value=r?(i===6?badge(r):r[i]):i===5?(area??''):'');preview();syncChips();$('borrow').value='';borrowPreview();$('editor').showModal();$('editor').scrollTop=0}
function syncChips(){
 const on=areasOf($('area').value),all=[...new Set([...tabNames.filter(Boolean),...on])];
 $('chips').replaceChildren(...all.map(n=>{const b=button('chip',n,()=>{$('area').value=(on.includes(n)?on.filter(x=>x!==n):[...on,n]).join('、');syncChips();[...$('chips').children].find(c=>c.textContent===n)?.focus()});b.setAttribute('aria-pressed',String(on.includes(n)));return b}));
}
$('area').oninput=syncChips;
function findFlag(text){
 let c=text.trim().toUpperCase();if(!c)return null;if(/^\d{1,3}$/.test(c))c=c.padStart(3,'0');
 const hit=r=>r!==editing&&r.slice(0,3).some(v=>v.toUpperCase()===c)&&(r[8]||badge(r));
 return data.find(hit)||base.find(hit)||null;
}
function borrowPreview(){
 const r=findFlag($('borrow').value),box=$('borrowShow');$('borrowUse').disabled=!r;box.replaceChildren();
 if(r)box.append(flagNode(badge(r),r[8]),node('span','',r[3]||r[4]||r[0]));else if($('borrow').value.trim())box.textContent='没有找到这个代码对应的旗帜';
}
function useFlag(){
 const r=findFlag($('borrow').value);if(!r)return;imageJob++;$('saveRow').disabled=false;$('error').textContent='';
 $('emblem').value=badge(r);draftPic=r[8]||'';preview();borrowPreview();$('borrowShow').append(node('b','','已使用，保存后生效'));
}
$('borrow').oninput=borrowPreview;$('borrowUse').onclick=useFlag;
$('borrow').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();useFlag()}};
$('emblem').oninput=()=>{if(!$('saveRow').disabled)preview()};
$('removePic').onclick=()=>{imageJob++;draftPic='';$('error').textContent='';$('saveRow').disabled=false;preview()};
$('pick').onclick=()=>$('imageFile').click();
async function resizeFlag(file){
 if(file.type&&!/^image\/(png|jpeg|jpg|gif|webp|avif|bmp)$/i.test(file.type))throw Error();
 const url=URL.createObjectURL(file);
 try{
  const img=new Image();await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;img.src=url});
  const w=img.naturalWidth,h=img.naturalHeight;if(!w||!h)throw Error();
  const ratio=Math.min(1,256/w,192/h),canvas=node('canvas');canvas.width=Math.max(1,Math.round(w*ratio));canvas.height=Math.max(1,Math.round(h*ratio));
  const ctx=canvas.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(img,0,0,canvas.width,canvas.height);
  const png=canvas.toDataURL('image/png'),webp=canvas.toDataURL('image/webp',0.93);const src=png.length<=webp.length?png:webp;if(!photoPattern.test(src))throw Error();return src;
 }finally{URL.revokeObjectURL(url)}
}
$('imageFile').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;e.target.value='';const id=++imageJob;$('saveRow').disabled=true;$('hint').textContent='正在处理图片…';$('error').textContent='';
 try{const src=await resizeFlag(f);if(id===imageJob)draftPic=src}
 catch{if(id===imageJob)$('error').textContent='读取图片失败，原旗帜已保留。请尝试 PNG 或 JPG 格式。'}
 finally{if(id===imageJob){$('saveRow').disabled=false;preview()}}
};
$('add').onclick=()=>openEditor(null);$('help').onclick=()=>$('info').showModal();document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
$('form').onsubmit=e=>{e.preventDefault();if($('saveRow').disabled)return;const r=fields.map(f=>f.value);r[5]=areasOf(r[5]).join('、');r.push(editing&&pinned(editing)?'pin':'',draftPic);forgetUndo();
 if(editing)data[data.indexOf(editing)]=r;else data.push(r);$('editor').close();persist(editing?'条目已更新':'已新增条目');render(r)};
function ask(title,question,fn){$('confirmTitle').textContent=title;$('question').textContent=question;$('yes').onclick=()=>{$('confirm').close();fn()};$('confirm').showModal()}
let previous=null;
function forgetUndo(){previous=null;$('undoBar').hidden=true}
function togglePin(r){
 const on=!pinned(r);forgetUndo();data=data.map(x=>x===r||pinned(x)?[...x.slice(0,6),badge(x),x===r&&on?'pin':'',x[8]||'']:x);
 persist(on?'已置顶 '+(r[3]||r[0]||'该条目'):'已取消置顶');first();$('panel').scrollIntoView?.({block:'start'})
}
function erase(r){
 if($('editor').open)$('editor').close();previous={data,page,area,term:q.value};
 const txt=r?'已删除 1 条记录':`已删除全部 ${data.length} 条记录`;
 data=r?data.filter(item=>item!==r):[];if(!r)reset();$('undotext').textContent=txt;$('undoBar').hidden=false;persist(txt);render();$('panel').scrollIntoView?.({block:'start'})
}
$('undoDel').onclick=()=>{if(!previous)return;data=previous.data;page=previous.page;area=previous.area;q.value=previous.term;forgetUndo();persist('已撤销删除');render()};
function removeOne(r){ask('删除这条记录？',`将删除「${[r[3],r[4],r[0]].filter(Boolean).join(' · ')||'未命名'}」及其上传的旗帜。其他同代码记录不受影响。`,()=>erase(r))}
$('del').onclick=()=>removeOne(editing);
$('wipe').onclick=()=>ask('删除全部国家和地区？',`将清空整张表的 ${data.length} 条记录，包括当前未显示的国家、自定义旗帜和置顶设置。建议先导出 JSON 备份。确认后，可在下一次修改或关闭页面前撤销。`,()=>erase(null));
$('restore').onclick=()=>ask('恢复初始数据',`仅重置当前世界的记录，载入内置的 ${base.length} 条记录，覆盖本地修改。建议先导出 JSON 备份。确定继续吗？`,()=>{forgetUndo();data=base.slice();reset();col=0;dir=1;persist('已恢复初始数据');render()});
function menu(show){$('menu').hidden=!show;$('export').setAttribute('aria-expanded',String(show))}
$('export').onclick=()=>menu($('menu').hidden);document.addEventListener('click',e=>{if(!e.target.closest('#export'))menu(false)});document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false);if(e.key==='/'&&!document.querySelector('dialog[open]')&&document.activeElement!==q&&!e.ctrlKey&&!e.metaKey){e.preventDefault();q.focus()}});
function download(content,type,ext,filename){const a=node('a'),url=URL.createObjectURL(new Blob([content],{type:type+';charset=utf-8'}));a.href=url;a.download=filename||'世界国家和地区代码表_架空版_'+new Date().toISOString().slice(0,10)+ext;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
$('csv').onclick=()=>{const quote=v=>'"'+(/^\s*[=+@\-\t\r]/.test(v)?"'":'')+v.replace(/"/g,'""')+'"';download('\ufeff'+[names,...list.map(r=>r.slice(0,5))].map(r=>r.map(quote).join(',')).join('\r\n'),'text/csv','.csv')};
function switchMode(studio){if(studio)enterStudio();else applyWorld(published,false);try{const u=new URL(location.href);u.hash=studio?'studio':'';history.replaceState(null,'',u.href)}catch{}}
$('view').onclick=()=>switchMode(false);$('studio').onclick=()=>switchMode(true);
$('worlds').onchange=()=>selectWorld(+$('worlds').value);
$('library').onclick=()=>{$('summary').textContent=`本机有 ${book.length} 个世界 · 当前：${active.name}（${data.length} 条）`;$('shelf').showModal()};
const captionInputs=defaults.columns.map((name,i)=>{const label=node('label','',`第 ${i+1} 列`),input=node('input');input.placeholder=name;label.append(input);$('captions').append(label);return input});
let designSource;
function design(source,title){$('shelf').close();designSource=source;const w=source||active,ui=w.settings;$('designTitle').textContent=title;$('projectName').value=w.name;$('siteTitle').value=ui.title;$('subTitle').value=ui.subtitle;$('size').value=ui.pageSize;$('tone').value=ui.theme;captionInputs.forEach((f,i)=>f.value=ui.columns[i]);$('design').showModal()}
$('settings').onclick=()=>design(null,'改名与外观');
$('blank').onclick=()=>design(parseWorld({name:'未命名世界',rows:[]}), '新建空白世界');
$('earth').onclick=()=>design(parseWorld({name:'现实世界',rows:base}), '新建现实世界');
$('fork').onclick=()=>design(parseWorld({...published,name:published.name+' · 副本'}),'复制公开世界');
$('clone').onclick=()=>design(parseWorld({...active,name:active.name+' · 副本'}),'复制当前世界');
$('appearance').onsubmit=e=>{e.preventDefault();const w=designSource||active;w.name=$('projectName').value.trim()||'未命名世界';w.settings={title:$('siteTitle').value.trim()||w.name,subtitle:$('subTitle').value,theme:$('tone').value,pageSize:+$('size').value,columns:captionInputs.map((f,i)=>f.value||defaults.columns[i])};$('design').close();if(designSource)book.push(w);selectWorld(book.indexOf(w),true,'世界设置已更新')};
$('drop').onclick=()=>{const index=selected;$('shelf').close();ask('删除当前世界？',`将永久删除本地世界「${active.name}」和它的 ${data.length} 条记录，不影响已发布内容。此操作不可撤销，请先导出存档。`,()=>{book.splice(index,1);if(book.length)selectWorld(Math.min(index,book.length-1),true,'世界已删除');else{selected=0;switchMode(false);saveBook('已删除最后一个本地世界')}})};
const dated=()=>new Date().toISOString().slice(0,10);
function jsonFile(value,name){download(JSON.stringify(value,null,2),'application/json','.json',name)}
function one(){const w=active||published;jsonFile(serialize(w),'Atlas-'+w.name.replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_').slice(0,45)+'-'+dated()+'.json')}
$('snapshot').onclick=$('saveOne').onclick=one;
$('saveAll').onclick=()=>jsonFile({format:'atlas-backup-v3',selected,worlds:book.map(serialize)},'Atlas-PRIVATE-'+dated()+'.json');
$('publish').onclick=()=>{if(!active)return;$('releaseText').textContent=`仅导出「${active.name}」的全部 ${data.length} 条记录、旗帜、置顶和外观，包括筛选未显示的记录。其他本地世界不会导出。`;$('pubbox').showModal()};
$('release').onclick=()=>{if(!active)return;jsonFile(serialize(active),'published.json');$('pubbox').close();message('请将 published.json 上传到仓库根目录')};
$('load').onclick=$('loadAll').onclick=()=>$('sourceFile').click();
$('sourceFile').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;e.target.value='';if($('shelf').open)$('shelf').close();
 try{const raw=(await f.text()).replace(/^\uFEFF/,'').trim();let incoming,chosen=0;
 if(raw.startsWith('<')){const block=raw.match(/<script\s+type="application\/json"\s+id="seed"[^>]*>([\s\S]*?)<\/script>/i);if(!block||raw.includes('id="worldName"'))throw Error();incoming=[parseWorld({name:f.name.replace(/\.html?$/i,''),rows:JSON.parse(block[1])})]}
 else{const v=JSON.parse(raw);if(v.format==='atlas-backup-v3'){incoming=v.worlds.map(parseWorld);if(Number.isInteger(v.selected)&&v.selected>=0&&v.selected<incoming.length)chosen=v.selected}else incoming=[parseWorld(v)]}
 if(!incoming.length)throw Error();ask('导入到本地创作',`将新增 ${incoming.length} 个世界，共 ${incoming.reduce((n,w)=>n+w.rows.length,0)} 条记录。不会替换已有世界或更改公开页。`,()=>{const start=book.length;book=book.concat(incoming);selectWorld(start+chosen,true,'已导入本地世界')});
 }catch{message('无法读取，请选择 Atlas JSON 存档或旧版另存的 HTML')}
};
boot().catch(err=>{console.error(err);$('starting').textContent='载入失败，请确认已上传所有网站文件并刷新页面。'});