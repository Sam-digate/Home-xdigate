const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),nodes=new Map();
function node(id){if(!nodes.has(id)){const classes=new Set();nodes.set(id,{innerHTML:'',classList:{add:(...xs)=>xs.forEach(x=>classes.add(x)),remove:(...xs)=>xs.forEach(x=>classes.delete(x)),contains:x=>classes.has(x),toggle:(x,on)=>on?classes.add(x):classes.delete(x)},querySelector:()=>null,querySelectorAll:()=>[],style:{setProperty(){}},setAttribute(){},focus(){}});}return nodes.get(id);}
const context=vm.createContext({console,location:{hash:''},window:{addEventListener(){}},
 document:{getElementById:node,querySelectorAll:()=>[],querySelector:()=>null,addEventListener(){},createElement:()=>node('new')},
 setTimeout(){},clearTimeout(){},setInterval(){},clearInterval(){},requestAnimationFrame(){},URL,Intl});
const run=code=>vm.runInContext(code,context);
for(const file of ['01-helpers-data.js','02-core-nav-today-comments.js','03-agents-recipes-proposals.js','04-campaigns-analytics-i18n.js','05-knowledge-work.js','06-thread-artifacts-drawer.js','07-listing-promotion-pdp-drawers.js','10-permissions.js','12-task-attachments.js','13-conversation-attachments.js','16-task-deletion.js']){
 vm.runInContext(fs.readFileSync(path.join(root,'js',file),'utf8'),context,{filename:file});
}
// Keep real drawer and note renderers, omitting only shell initialization and timers.
run(fs.readFileSync(path.join(root,'js/08-subthreads-newthread-init.js'),'utf8').split("document.addEventListener('keydown'")[0]);
run("S.tid='t-douyin-creators';openDw('a-douyin-creators')");
assert.equal(node('dw').classList.contains('on'),true);
assert.equal(node('scrim').classList.contains('on'),true);
assert.match(node('dw').innerHTML,/今日新发现 · 抖音达人 10 人/);
assert.match(node('dw').innerHTML,/全部/);
assert.match(node('dw').innerHTML,/已入选/);
assert.match(node('dw').innerHTML,/备注|评论/);
assert.doesNotMatch(node('dw').innerHTML,/class="douyin-contract-form"/);
run("openRosterComments('a-douyin-creators')");
assert.equal(node('dw').classList.contains('on'),true);
assert.doesNotMatch(node('dw').innerHTML,/class="douyin-contract-form"/);
console.log('PASS opening the full Douyin roster renders its drawer and overall comments');
run("render=()=>{};toast=()=>{};const roster=findArt('a-douyin-creators')[1];const creator=roster.rows[0];creator.s='已确认';creator.sampleShippingDraft={};creator.douyinContractDraft={}");
run("S.pc=false;kolSet(0,'样品寄送')");
assert.equal(run('creator.s'),'样品寄送');
assert.equal(run('Number.isInteger(S.or)'),false);
assert.match(run('creator.sub.at(-1).tx'),/已建联 → 样品寄送/);
assert.match(node('dw').innerHTML,/aria-label="[^"]+的合作状态"[^>]*>.*value="样品寄送" selected/);
assert.doesNotMatch(node('dw').innerHTML,/class="(?:sample-shipping|douyin-contract)-form"/);
run('openCreator(0);openCreatorTab(4)');
assert.match(node('dw').innerHTML,/合作状态.*待建联.*已建联.*商务洽谈.*样品寄送.*合同确认.*已上播.*已取消/is);
assert.match(node('dw').innerHTML,/配合度.*高.*中.*低.*负责人.*待分配/is);
for(const status of ['合同确认','已上播','已取消']){
 context.nextStatus=status;
 run('kolSet(0,nextStatus)');
 assert.equal(run('creator.s'),status);
 assert.equal(run('S.crtab'),4);
 assert.match(node('dw').innerHTML,new RegExp('selected[^>]*>'+status+'</option>'));
 assert.doesNotMatch(node('dw').innerHTML,/class="(?:sample-shipping|douyin-contract)-form"/);
 node('si').value='跟进备注';
 run("subSend('note',roster.id,0)");
 assert.equal(run('creator.sub.at(-1).tx'),'跟进备注');
 assert.equal(run('creator.s'),status);
}
assert.equal(run('Boolean(creator.shippingOrders||creator.contractRecords)'),false);
run("setCreatorField(roster.id,0,'coop','高','配合度');setCreatorField(roster.id,0,'commOwner','Sophie','负责人');backCreator()");
assert.equal(run('creator.coop'),'高');
assert.equal(run('creator.commOwner'),'Sophie');
run("S.kgroup='selected';drawDw()");
assert.equal(node('dw').classList.contains('on'),true);
console.log('PASS status changes directly, and creator notes and collaboration fields work independently');
