// Frontend demo. Keep generated images in memory and scope them to one artifact variant.
window.localImageEdit = (() => {
 const edits = new Map();
 function versions(images) {
  return images.map(image => {
   const key = JSON.stringify([S.aid, S.oi ?? 0, image.l, image.src]);
   return {...image, editKey:key, src:edits.get(key) || image.src};
  });
 }

 function mount(image, redraw) {
  const box = document.querySelector('#mod .img-detail');
  if (!box || image.generating) return;
  const side = box.querySelector('.img-side');
  const key = image.editKey;
  const changed = key ? edits.has(key) : !!image.originalLocalSrc;
  const tabs = document.createElement('div');
  tabs.className = 'le-tabs';
  tabs.innerHTML = '<button aria-pressed="true">局部修改</button><button aria-pressed="false">整图修改</button>';
  side.querySelector('.img-side-h').after(tabs);
  const [local, whole] = tabs.children;
  function commit(url) {
   const previous = image.src;
   if (key) {
    if (url) edits.set(key,url);
    else edits.delete(key);
   } else {
    if (url) image.originalLocalSrc ||= image.src;
    image.src = url || image.originalLocalSrc;
    if (!url) delete image.originalLocalSrc;
   }
   if (changed) URL.revokeObjectURL(previous);
   drawDw();
   redraw();
   toast(url ? '已采纳修改，可在局部修改中恢复原图' : '已恢复原图');
  }
  function switchMode(on) {
   whole.setAttribute('aria-pressed',!on);
   local.setAttribute('aria-pressed',on);
   box.classList.toggle('le-active',on);
   if (on && !box.querySelector('.le-stage')) editor(box,side,image.src,changed,commit);
  }
  whole.onclick = () => switchMode(false);
  local.onclick = () => switchMode(true);
  switchMode(true);
 }

 const tools = [
  ['brush','画笔','paintbrush'],['box','框选','square-dashed'],['erase','橡皮擦','eraser'],
  ['undo','撤销','undo-2'],['redo','重做','redo-2'],['clear','清空选区','trash-2']
 ];
 function editor(box,side,src,changed,commit) {
  const stage = document.createElement('div');
  stage.className = 'le-stage';
  stage.innerHTML = `
   <div class="le-top"><span>在图片上涂抹或框选修改区域</span>
    <label>缩放 <input type="range" min="100" max="300" value="100" step="10"><output>100%</output></label>
   </div>
   <div class="le-scroll"><div class="le-paper">
    <img alt="原图" draggable="false"><canvas></canvas><i></i>
    <div class="le-compare" hidden><img alt="修改预览"><b></b>
     <input aria-label="拖动对比原图与修改效果" type="range" value="50">
    </div>
   </div></div>
   <div class="le-tools">${tools.map(([id,label,icon],i) =>
    (i===3 ? '<label>大小<input aria-label="画笔大小" type="range" min="4" max="100" value="32"><output>32</output></label>' : '') +
    `<button data-tool="${id}" aria-label="${label}" title="${label}"><i data-lucide="${icon}"></i></button>`).join('')}
   </div>
   <div class="le-legend" hidden>原图　｜　拖动滑块对比　｜　修改后</div>`;
  side.before(stage);
  side.insertAdjacentHTML('beforeend',`
   <div class="img-side-b le-body">
    <div class="fld"><label for="le-prompt">修改要求</label>
     <textarea id="le-prompt" placeholder="例如，将蓝色瓶身改为白色，保留原有文字和光影"></textarea>
     <small>演示仅模拟选区改色，可输入白色、粉色、绿色等。</small>
    </div>
    <div class="img-two">
     <div class="fld"><label>图片尺寸</label><div class="le-size">保持原尺寸</div></div>
     <div class="fld"><label>生图模型</label><select aria-label="生图模型"><option>GPT Image 2</option><option>GPT Image 1</option></select></div>
    </div>
    <div class="fld"><label>参考图（选填）</label><div class="img-ref">
     <button class="add" title="上传参考图" aria-label="上传参考图">＋</button><input type="file" accept="image/*" hidden>
    </div><small>参考图仅供预览，模型选择不影响演示效果。</small></div>
    <div role="status"></div>
   </div>
   <div class="img-side-f le-foot">
    <button class="btn sm ghost" ${changed?'':'hidden'}>恢复原图</button>
    <button class="btn sm ghost" hidden>重新修改</button>
    <button class="btn sm">生成修改</button>
   </div>`);
  kpIcons();
  const get = selector => box.querySelector(selector);
  const paper = get('.le-paper'), scroll = get('.le-scroll'), original = get('.le-paper>img');
  const mask = get('canvas'), ctx = mask.getContext('2d',{willReadFrequently:true});
  const cursor = get('.le-paper>i'), zoom = get('.le-top input'), size = get('.le-tools input');
  const prompt = get('#le-prompt'), status = get('.le-body [role=status]');
  const [restore,retry,generate] = get('.le-foot').children;
  const comparison = get('.le-compare'), slider = get('.le-compare input');
  const ref = get('.le-body input[type=file]'), add = get('.le-body .add');
  add.onclick = () => {
   if (add.firstElementChild) {
    add.textContent='＋'; ref.value=''; add.title='上传参考图';
   } else ref.click();
  };
  ref.onchange = () => {
   const file = ref.files[0];
   if (!file) return;
   const reader = new FileReader();
   reader.onload = () => {
    const img = new Image();
    img.alt='移除参考图'; img.src=reader.result;
    add.replaceChildren(img); add.title='移除参考图';
   };
   reader.readAsDataURL(file);
  };

  let tool='brush', history=[], undone=[], stroke, busy=false, result;
  function fit() {
   if (!original.naturalWidth) return;
   const scale = Math.min(scroll.clientWidth/mask.width, scroll.clientHeight/mask.height)*zoom.value/100;
   paper.style.width = mask.width*scale+'px';
   paper.style.height = mask.height*scale+'px';
   zoom.nextElementSibling.value=zoom.value+'%';
  }
  zoom.oninput=fit;
  original.onload=()=>{
   mask.width=original.naturalWidth;
   mask.height=original.naturalHeight;
   fit();
  };
  original.onerror=()=>status.textContent='图片加载失败，请重新打开图片。';
  original.src=src;
  const resize = new ResizeObserver(fit);
  resize.observe(scroll);
  const cleanup = new MutationObserver(()=>{
   if (box.isConnected && $('mod').classList.contains('on')) return;
   resize.disconnect(); cleanup.disconnect();
   if (result) URL.revokeObjectURL(result);
  });
  cleanup.observe($('mod'),{childList:true,attributes:true,attributeFilter:['class']});
  function sync() {
   for (const button of stage.querySelectorAll('[data-tool]')) {
    const id = button.dataset.tool;
    if (['brush','erase','box'].includes(id)) button.setAttribute('aria-pressed',tool===id);
    button.disabled = busy || (id==='undo' || id==='clear') && !history.length || id==='redo' && !undone.length;
   }
   size.disabled = tool==='box';
   size.nextElementSibling.value=size.value;
   cursor.style.width=cursor.style.height=size.value+'px';
   cursor.hidden=tool==='box';
   generate.disabled=busy || (!result && (!history.length || !prompt.value.trim()));
  }
  prompt.oninput=size.oninput=sync;
  function paint({type,width,points}) {
   const [x,y]=points[0], [a,b]=points.at(-1);
   ctx.globalCompositeOperation=type==='erase'?'destination-out':'source-over';
   ctx.fillStyle=ctx.strokeStyle='#7938f9';
   if (type==='box') return ctx.fillRect(x,y,a-x,b-y);
   ctx.beginPath();
   ctx.lineWidth=width; ctx.lineCap=ctx.lineJoin='round';
   ctx.moveTo(x,y);
   for (const p of points) ctx.lineTo(...p);
   ctx.stroke();
  }
  function render() {
   ctx.clearRect(0,0,mask.width,mask.height);
   for (const item of history) paint(item);
   if (stroke) paint(stroke);
  }
  get('.le-tools').onclick=e=>{
   const id=e.target.closest('button')?.dataset.tool;
   if (!id || stroke) return;
   if (id==='undo') undone.push(history.pop());
   else if (id==='redo') history.push(undone.pop());
   else if (id==='clear') {history=[];undone=[];}
   else tool=id;
   render(); sync();
  };
  function point(e) {
   const rect=mask.getBoundingClientRect();
   const x=e.clientX-rect.left,y=e.clientY-rect.top;
   cursor.style.left=x+'px'; cursor.style.top=y+'px';
   return [x*mask.width/rect.width,y*mask.height/rect.height];
  }
  mask.onpointerdown=e=>{
   if (busy || stroke || e.button!==0 || !original.naturalWidth) return;
   mask.setPointerCapture(e.pointerId);
   status.textContent='';
   stroke={id:e.pointerId,type:tool,width:size.value*mask.width/mask.getBoundingClientRect().width,points:[point(e)]};
   paint(stroke);
  };
  mask.onpointermove=e=>{
   const p=point(e);
   if (stroke?.id!==e.pointerId) return;
   if (tool==='box') {stroke.points[1]=p;render();}
   else {paint({...stroke,points:[stroke.points.at(-1),p]});stroke.points.push(p);}
  };
  mask.onpointerup=e=>{
   if (stroke?.id!==e.pointerId) return;
   stroke.points.push(point(e));
   history.push(stroke); stroke=null; undone=[];render();sync();
  };
  mask.onpointercancel=()=>{stroke=null; render();};
  sync();

  slider.oninput=()=>comparison.style.setProperty('--split',slider.value+'%');
  function preview(url) {
   if (result) URL.revokeObjectURL(result);
   result=url;
   if (url) {
    get('.le-compare img').src=url;
    zoom.value=100; fit();
    slider.value=50; slider.oninput();
   }
   retry.hidden=comparison.hidden=get('.le-legend').hidden=!url;
   mask.hidden=get('.le-tools').hidden=!!url;
   get('.le-body').inert=!!url;
   generate.textContent=url?'采纳修改':'生成修改';
   status.textContent=url?'拖动图片上的分隔线查看效果，采纳后可恢复原图。':'';
   sync();
  }
  restore.onclick=()=>commit(null);
  retry.onclick=()=>preview(null);
  generate.onclick=async()=>{
   if (result) {
    const url=result;
    result=null;
    commit(url);
    return;
   }
   const selection=ctx.getImageData(0,0,mask.width,mask.height);
   if (!new Uint32Array(selection.data.buffer).some(pixel=>pixel)) {
    status.textContent='请先涂抹或框选修改区域。'; return;
   }
   busy=true; sync();
   generate.textContent='生成中…';
   status.textContent='';
   get('.le-body').inert=true;
   try {
    const [blob]=await Promise.all([recolor(src,selection,prompt.value),new Promise(resolve=>setTimeout(resolve,600))]);
    if (!box.isConnected || !$('mod').classList.contains('on')) return;
    preview(URL.createObjectURL(blob));
   } catch {
    generate.textContent='生成修改';
    get('.le-body').inert=false;
    status.textContent='无法读取原图像素，请检查图片来源是否支持跨域访问。';
   } finally {busy=false;sync();}
  };
 }

 // Preserve unselected pixels and vary the target color with the original luminance.
 async function recolor(src,selection,prompt) {
  const img=new Image();
  img.crossOrigin='anonymous';
  img.src=src;
  await img.decode();
  const out=document.createElement('canvas');
  out.width=selection.width; out.height=selection.height;
  const ctx=out.getContext('2d');
  ctx.drawImage(img,0,0,out.width,out.height);
  const pixels=ctx.getImageData(0,0,out.width,out.height), data=pixels.data;
  const colors={白:[246,245,240],黑:[36,33,44],粉:[255,147,187],红:[215,45,62],蓝:[49,113,237],绿:[55,185,125],黄:[252,211,67],紫:[149,88,244],橙:[245,134,53],金:[218,173,79]};
  const target=colors[prompt.split(/改为|改成|换成|变成/).at(-1).match(/[白黑粉红蓝绿黄紫橙金]/)?.[0]] || colors.紫;
  for(let i=0;i<data.length;i+=4) {
   const alpha=selection.data[i+3]/255;
   if (!alpha) continue;
   const light=(data[i]*.299+data[i+1]*.587+data[i+2]*.114)/255;
   for(let c=0;c<3;c++) {
    const value=target[c]*(.73+.27*light)+light*light*85;
    data[i+c]+=(Math.min(255,value)-data[i+c])*alpha;
   }
  }
  ctx.putImageData(pixels,0,0);
  return new Promise(resolve=>out.toBlob(resolve,'image/png'));
 }
 return {versions,mount};
})();
