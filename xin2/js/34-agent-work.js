const AGENT_WORK_TAB = 5;
const AGENT_WORK_PAGE_SIZE = 10;
const AGENT_WORK_AGENTS = { 'agent:kai': 'Kai', 'agent:otis': 'Otis', 'agent:vera': 'Vera' };
const AGENT_WORK_DEMO = [
 { id: 'a01', taskId: 't10', agentId: 'agent:otis', assignedBy: 'Brooks', assignedAt: '2026-11-30 09:30', dueAt: '2026-12-01 10:00', stage: 'run', overdue: true,
  description: '检查店铺库存、价格、广告和销售数据，汇总异常项。' },
 { id: 'a02', taskId: 't2', agentId: 'agent:kai', assignedBy: 'Nova', assignedAt: '2026-12-01 09:00', dueAt: '2026-12-01 17:00', stage: 'run', overdue: true, stepTitle: '补齐成片字幕',
  description: '为 30 秒竖版视频补齐字幕，核对字幕内容和时间轴。' },
 { id: 'a03', taskId: 't21', agentId: 'agent:otis', assignedBy: 'Nova', assignedAt: '2026-12-01 09:00', dueAt: '2026-12-02 17:00', stage: 'run', stepTitle: '核对库存及缺货记录',
  description: '对照各店铺的库存和缺货数据，整理可纳入月报的记录。' },
 { id: 'a04', taskId: 't3', agentId: 'agent:kai', assignedBy: 'Brooks', assignedAt: '2026-12-02 10:15', createdAt: '2026-12-01 15:00', dueAt: '2026-12-03 12:00', stage: 'todo',
  description: '按双十一会场要求梳理精华卖点，调整天猫详情页的内容顺序。' },
 { id: 'a05', taskId: 't3', agentId: 'agent:vera', assignedBy: 'Brooks', assignedAt: '2026-12-02 10:15', createdAt: '2026-12-01 15:00', dueAt: '2026-12-03 12:00', stage: 'todo',
  description: '核对详情页的产品信息、功效表述和配图需求，整理待确认项。' },
 { id: 'a06', taskId: 't5', agentId: 'agent:vera', assignedBy: 'Sophie', assignedAt: '2026-12-01 14:30', dueAt: '2026-12-04 16:00', stage: 'run',
  description: '为双十一蓄水期筛选 30 位符合品牌调性的小红书达人，总预算控制在 8 万元以内。' },
 { id: 'a07', taskId: 't19', agentId: 'agent:kai', assignedBy: 'Nova', assignedAt: '2026-12-02 09:30', dueAt: null, stage: 'todo',
  description: '从数据接口取数，对比各指标与基准的差异，并记录结论和统计口径。' },
 { id: 'a08', taskId: 't8', agentId: 'agent:vera', assignedBy: 'Sophie', assignedAt: '2026-11-27 10:00', dueAt: '2026-11-30 18:00', stage: 'done',
  description: '结合新品卖点和竞品定位，复核品牌在同类产品中的差异点。' },
 { id: 'a09', taskId: 't12', agentId: 'agent:kai', assignedBy: 'Sophie', assignedAt: '2026-11-24 10:30', dueAt: '2026-11-27 17:00', stage: 'done',
  description: '回顾竞品 8 月的内容主题、发布节奏和互动表现，整理可借鉴的做法。' },
 { id: 'a10', taskId: 't6', agentId: 'agent:kai', assignedBy: 'Brooks', assignedAt: '2026-12-02 10:45', dueAt: '2026-12-04 15:00', stage: 'todo',
  description: '梳理天猫会场蓄水期的投放人群、素材和预算安排。' },
 { id: 'a11', taskId: 't7', agentId: 'agent:vera', assignedBy: 'Brooks', assignedAt: '2026-12-02 11:00', dueAt: '2026-12-05 12:00', stage: 'todo',
  description: '将精华的主推卖点同步到抖音详情页，按平台要求调整文案和图片。' },
 { id: 'a12', taskId: 't14', agentId: 'agent:otis', assignedBy: 'Brooks', assignedAt: '2026-12-02 09:45', dueAt: '2026-12-03 15:00', stage: 'run',
  description: '核对新品 SKU 的规格、库存和上架资料，整理需补齐的信息。' },
 { id: 'a13', taskId: 't1-label-copy', agentId: 'agent:vera', assignedBy: 'Nova', assignedAt: '2026-12-02 10:30', dueAt: '2026-12-04 17:00', stage: 'run',
  description: '结合双十一活动和品牌调性，撰写小红书种草文章。' }
];

function agentWorkState() {
 return S.agentWork ??= { agentId: '', assignedBy: '', status: 'open', page: 1, phase: 'idle', rows: [] };
}

function agentWorkCompare(a, b) {
 return Number(!!b.overdue) - Number(!!a.overdue)
  || (a.dueAt ?? '\uffff').localeCompare(b.dueAt ?? '\uffff')
  || (b.createdAt ?? b.assignedAt).localeCompare(a.createdAt ?? a.assignedAt)
  || a.id.localeCompare(b.id);
}

async function loadAgentWorkDemo() {
 const state = agentWorkState();
 state.phase = 'loading';
 try {
  await new Promise(resolve => setTimeout(resolve, 160));
  state.rows = [...AGENT_WORK_DEMO].sort(agentWorkCompare);
  state.phase = 'ready';
 } catch {
  state.phase = 'error';
 }
 if (S.view === 'agent' && S.atab === AGENT_WORK_TAB) render();
}

function setAgentWorkFilter(field, value) {
 const state = agentWorkState();
 state[field] = value;
 state.page = 1;
 render();
 document.getElementById(`agent-work-${field}`)?.focus();
}

function setAgentWorkPage(page) {
 agentWorkState().page = page;
 render();
}

function agentWorkAssignerFilter(names, selected) {
 const options = ['', ...names].map(name => `<button type="button" data-assigned-by="${esc(name)}" aria-pressed="${name === selected}" onclick="setAgentWorkFilter('assignedBy',this.dataset.assignedBy)">${esc(name || '全部派发人')}</button>`).join('');
 return `<details class="agent-work-assigner" ontoggle="agentWorkAssignerToggle(this)" onkeydown="if(event.key==='Escape'&&this.open&&!event.isComposing){event.preventDefault();this.open=false;this.querySelector('summary').focus()}">
  <summary id="agent-work-assignedBy" aria-label="${esc(selected ? `派发人：${selected}` : '全部派发人')}"><span>${esc(selected || '全部派发人')}</span><i data-lucide="chevron-down" aria-hidden="true"></i></summary>
  <div class="agent-work-assigner-menu">
   <input type="search" placeholder="搜索派发人姓名" aria-label="搜索派发人姓名" autocomplete="off" oninput="searchAgentWorkAssigners(this)">
   <div class="agent-work-assigner-options">${options}<span data-assigner-empty role="status" hidden>没有找到派发人</span></div>
  </div>
 </details>`;
}

function agentWorkAssignerToggle(details) {
 if (!details.open) return;
 const search = details.querySelector('input');
 search.value = '';
 searchAgentWorkAssigners(search);
 search.focus();
}

function searchAgentWorkAssigners(input) {
 const menu = input.closest('.agent-work-assigner-menu');
 const query = input.value.trim().normalize('NFKC').toLocaleLowerCase();
 let found = false;
 for (const option of menu.querySelectorAll('[data-assigned-by]')) {
  const name = option.dataset.assignedBy.normalize('NFKC').toLocaleLowerCase();
  option.hidden = !!name && !name.includes(query);
  if (name && !option.hidden) found = true;
 }
 menu.querySelector('[data-assigner-empty]').hidden = found || !query;
}

document.addEventListener('pointerdown', event => {
 const picker = document.querySelector('.agent-work-assigner[open]');
 if (picker && !picker.contains(event.target)) picker.open = false;
});

function agentWorkCard(row) {
 const status = row.stage === 'done' ? ['done', '已完成'] : row.stepTitle ? ['review', '等待交付'] : row.stage === 'todo' ? ['todo', '待开始'] : ['run', '进行中'];
 return `<button type="button" class="row agent-work-card" onclick="go('thread','${esc(row.taskId)}')">
  <span class="agent-work-card-head">
   <strong>${esc(row.task.t)}</strong>
   <span class="chip dom">${esc(AGENT_WORK_AGENTS[row.agentId])}</span>
   <span class="st ${status[0]}">${status[1]}</span>${row.overdue ? '<span class="st hold">已逾期</span>' : ''}
  </span>
  <span class="agent-work-card-description">${row.stepTitle ? `步骤 · ${esc(row.stepTitle)}。 ` : ''}${esc(row.description)}</span>
  <span class="agent-work-card-meta">
   <span>派发人 ${esc(row.assignedBy)}</span>
   <span aria-hidden="true">·</span>
   <span>派发于 <time datetime="${esc(row.assignedAt.replace(' ', 'T'))}">${esc(row.assignedAt)}</time></span>
   <span aria-hidden="true">·</span>
   ${row.dueAt ? `<span class="${row.overdue ? 'is-overdue' : ''}">截止于 <time datetime="${esc(row.dueAt.replace(' ', 'T'))}">${esc(row.dueAt)}</time></span>` : '<span>无截止</span>'}
  </span>
 </button>`;
}

function agentWorkView() {
 const stats = S.agentWorkPanel === 'stats';
 const tabs = `<div class="seg" role="group" aria-label="Agent 工作视图">
  <button type="button" class="${stats ? '' : 'on'}" aria-pressed="${!stats}" onclick="selectAgentWorkPanel('tasks')">任务清单</button>
  <button type="button" class="${stats ? 'on' : ''}" aria-pressed="${stats}" onclick="selectAgentWorkPanel('stats')">产出统计</button>
 </div>`;
 return stats ? agentOutputStatsView(tabs) : agentWorkTasksView(tabs);
}

function selectAgentWorkPanel(panel) {
 S.agentWorkPanel = panel;
 render();
 document.querySelector('.agent-work-subnav .seg button[aria-pressed="true"]')?.focus();
}

function agentWorkCanViewDemo() {
 const member = permissionCurrentMember();
 const projects = member?.role === 'member' ? member.projects : permissionCurrentTenantAdmin()?.projects;
 return permissionHasPage('work') && (!projects || projects.includes('a80'));
}

function agentWorkTasksView(tabs) {
 const state = agentWorkState();
 if (state.phase === 'idle') loadAgentWorkDemo();
 const navigation = `<div class="bar agent-work-subnav">${tabs}</div>`;
 if (state.phase === 'loading') return `${navigation}<div class="allclear" role="status">正在加载 Agent 工作…</div>`;
 if (state.phase === 'error') return `${navigation}<div class="allclear" role="status">Agent 工作加载失败。<button type="button" class="btn ghost sm" onclick="loadAgentWorkDemo();render()">重试</button></div>`;

 const visible = (agentWorkCanViewDemo() ? state.rows : []).map(row => ({
  ...row,
  task: T.find(task => task.id === row.taskId && !task.deletedAt && !task.restoredPending)
 })).filter(row => row.task);
 const assigners = [...new Set(visible.map(row => row.assignedBy).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'zh-CN'));
 const assignedBy = assigners.includes(state.assignedBy) ? state.assignedBy : '';
 const byAssigner = assignedBy ? visible.filter(row => row.assignedBy === assignedBy) : visible;
 const scoped = byAssigner.filter(row => !state.agentId || row.agentId === state.agentId);
 const open = scoped.filter(row => row.stage !== 'done');
 const overdue = open.filter(row => row.overdue).length;
 const rows = state.status === 'open' ? open : scoped;
 const pageCount = Math.max(1, Math.ceil(rows.length / AGENT_WORK_PAGE_SIZE));
 const page = Math.min(state.page, pageCount);
 const first = (page - 1) * AGENT_WORK_PAGE_SIZE;
 const agentOptions = Object.entries(AGENT_WORK_AGENTS).map(([id, name]) => {
  const active = byAssigner.filter(row => row.agentId === id && row.stage !== 'done');
  return `<option value="${id}" ${state.agentId === id ? 'selected' : ''}>${name} · 未完成 ${active.length} · 逾期 ${active.filter(row => row.overdue).length}</option>`;
 }).join('');
 return `<section class="agent-work" aria-label="Agent 工作">
  <div class="bar agent-work-subnav">${tabs}<div class="agent-work-toolbar">
   <select id="agent-work-agentId" aria-label="执行 Agent" onchange="setAgentWorkFilter('agentId',this.value)"><option value="">全部 Agent</option>${agentOptions}</select>
   ${agentWorkAssignerFilter(assigners, assignedBy)}
   <select id="agent-work-status" aria-label="任务范围" onchange="setAgentWorkFilter('status',this.value)"><option value="open">未完成</option><option value="all" ${state.status === 'all' ? 'selected' : ''}>含近期完成</option></select>
   ${state.status === 'all' ? '<span class="agent-work-hint">含最近 30 天已完成的任务</span>' : ''}
   <span class="agent-work-count" role="status">未完成 <b class="num">${open.length}</b> · <span class="${overdue ? 'is-overdue' : ''}">逾期 <b class="num">${overdue}</b></span></span>
  </div></div>
  ${rows.length ? `<div>${rows.slice(first, first + AGENT_WORK_PAGE_SIZE).map(agentWorkCard).join('')}</div>`
   : '<div class="allclear">当前筛选下暂无任务。</div>'}
  ${rows.length ? `<footer class="agent-work-pagination"><span aria-live="polite">第 ${first + 1}–${Math.min(first + AGENT_WORK_PAGE_SIZE, rows.length)} 条 · 共 ${rows.length} 条</span>
   ${pageCount > 1 ? `<div><button type="button" class="btn ghost sm" ${page === 1 ? 'disabled' : ''} onclick="setAgentWorkPage(${page - 1})">上一页</button><span>${page} / ${pageCount}</span><button type="button" class="btn ghost sm" ${page === pageCount ? 'disabled' : ''} onclick="setAgentWorkPage(${page + 1})">下一页</button></div>` : ''}</footer>` : ''}
 </section>`;
}
