const AGENT_OUTPUT_PERIODS = { today: '今天', week: '本周', month: '本月' };
const AGENT_OUTPUT_COLUMNS = {
 agent: 'Agent', person: '代谁发起', total: '全部任务', completed: '完成',
 failed: '失败 / 中止', running: '进行中', rating: '平均负责人打分'
};
const AGENT_OUTPUT_TASK_FILTERS = ['total', 'completed', 'failed', 'running'];
const AGENT_OUTPUT_STATUSES = {
 done: ['done', '已完成'], running: ['run', '进行中'],
 failed: ['hold', '失败'], aborted: ['todo', '已中止']
};
// Demo tasks use day offsets from today so the time controls remain reproducible on any day.
const AGENT_OUTPUT_DEMO = [
 ['otis', 'Shlomi', '天猫库存异常核对', 0, 'done', 0, 4],
 ['otis', 'Shlomi', '整理各渠道缺货记录', 0, 'running'],
 ['otis', 'Shlomi', '京东库存与销量对账', -2, 'done', -1, 5],
 ['otis', 'Shlomi', '抖音店铺日常巡检', -3, 'done', -2, 3],
 ['otis', 'Sophie', '汇总月报库存数据', -2, 'done', 0, 5],
 ['otis', 'Sophie', '补录活动期间缺货商品', -1, 'aborted', 0],
 ['otis', 'Sophie', '整理仓库补货周报', -12, 'done', -8, 4],
 ['vera', 'Sophie', '整理客户反馈高频问题', 0, 'done', 0, 5],
 ['vera', 'Sophie', '更新精华产品常见问题', -1, 'done', 0, 4],
 ['vera', 'Sophie', '整理竞品活动信息', -2, 'done', -1, 5],
 ['vera', 'Sophie', '筛选小红书种草候选达人', -2, 'running'],
 ['vera', 'Sophie', '同步达人近期发布记录', -3, 'failed', -2],
 ['vera', '', '归纳店铺咨询趋势', 0, 'running'],
 ['vera', '', '汇总近期售后问题', -9, 'done', -7, 4],
 ['kai', 'Nova', '核对视频成片字幕', 0, 'running'],
 ['kai', 'Nova', '汇总天猫活动投放数据', -1, 'failed', 0],
 ['kai', 'Nova', '生成精华商品卖点摘要', -5, 'done', -3, 4],
 ['kai', 'Nova', '整理投放素材复盘', -20, 'done', -19, 3]
];

function agentOutputDateKey(date) {
 return date.toISOString().slice(0, 10);
}

function agentOutputDay(base, offset) {
 const date = new Date(base);
 date.setUTCDate(date.getUTCDate() + offset);
 return agentOutputDateKey(date);
}

function agentOutputState() {
 return S.agentOutput ??= {
  today: new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()),
  period: 'week', custom: null, sort: 'total', direction: 'desc'
 };
}

function agentOutputRange(selection, today = agentOutputState().today) {
 if (selection.period === 'custom' && selection.custom) return selection.custom;
 const day = new Date(today);
 const start = selection.period === 'month' ? today.slice(0, 8) + '01'
  : selection.period === 'week' ? agentOutputDay(day, -((day.getUTCDay() + 6) % 7)) : today;
 return { start, end: today };
}

function agentOutputTasks({ start, end }, today = agentOutputState().today) {
 if (!agentWorkCanViewDemo()) return [];
 const inside = date => date >= start && date <= end;
 return AGENT_OUTPUT_DEMO.map(([agent, person, title, opened, status, closed, score]) => {
  const openedAt = agentOutputDay(today, opened);
  const closedAt = closed === undefined ? '' : agentOutputDay(today, closed);
  return { agent, person, title, status, score, openedAt, closedAt, created: inside(openedAt), finished: !!closedAt && inside(closedAt) };
 }).filter(task => task.created || task.finished);
}

function agentOutputTaskGroups({ created, finished, status }) {
 const groups = ['total'];
 if (created && status === 'running') groups.push('running');
 if (finished && status === 'done') groups.push('completed');
 if (finished && (status === 'failed' || status === 'aborted')) groups.push('failed');
 return groups;
}

function agentOutputRows(tasks) {
 const groups = new Map();
 for (const task of tasks) {
  const { agent, person, finished, score } = task;
  const key = JSON.stringify([agent, person]);
  if (!groups.has(key)) groups.set(key, { agent, person, total: 0, completed: 0, failed: 0, running: 0, scoreTotal: 0, scoreCount: 0 });
  const row = groups.get(key);
  for (const group of agentOutputTaskGroups(task)) row[group]++;
  if (finished && Number.isFinite(score)) { row.scoreTotal += score; row.scoreCount++; }
 }
 return [...groups.values()];
}

function agentOutputRating(row) {
 return row.scoreCount ? row.scoreTotal / row.scoreCount : null;
}

function agentOutputName(agent) {
 return AGENT_WORK_AGENTS[`agent:${agent}`];
}

function agentOutputValue(row, key) {
 if (key === 'agent') return agentOutputName(row.agent);
 if (key === 'rating') return agentOutputRating(row);
 return row[key];
}

function agentOutputCompare(a, b, { sort, direction }) {
 const av = agentOutputValue(a, sort), bv = agentOutputValue(b, sort);
 if (av == null || bv == null) return Number(av == null) - Number(bv == null);
 const order = typeof av === 'string' ? av.localeCompare(bv, 'zh-CN') : av - bv;
 return order * (direction === 'asc' ? 1 : -1) || a.agent.localeCompare(b.agent) || a.person.localeCompare(b.person);
}

function agentOutputPeriodControl(selection) {
 const { start, end } = agentOutputRange(selection);
 return `<details class="ana-range-control agent-output-period" ontoggle="toggleAgentOutputCalendar(this)" onkeydown="if(event.key==='Escape'&&this.open){event.preventDefault();event.stopPropagation();this.open=false;this.querySelector('summary').focus()}">
  <summary id="agent-output-dates" class="ana-range-trigger" aria-label="统计时间范围，${start} 至 ${end}">
   <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M16 3v4M8 3v4M3 11h18"/></svg>
   <span>${start} ~ ${end}</span>
  </summary>
  <div class="ana-range-panel agent-output-range-panel" role="group" aria-label="选择日期范围">
   <div class="agent-output-presets" role="group" aria-label="快捷日期">
    ${Object.entries(AGENT_OUTPUT_PERIODS).map(([key, label]) => `<button type="button" aria-pressed="${selection.period === key}" onclick="setAgentOutputPeriod('${key}')">${label}</button>`).join('')}
   </div>
   <div class="agent-output-calendar"></div>
  </div>
 </details>`;
}

function toggleAgentOutputCalendar(picker) {
 if (!picker.open) return;
 const range = agentOutputRange(agentOutputState());
 const [year, month] = range.start.split('-').map(Number);
 picker.calendarDraft = { year, month: month - 1, start: range.start, end: range.end, pending: false };
 drawAgentOutputCalendar(picker);
}

function drawAgentOutputCalendar(picker) {
 picker.querySelector('.agent-output-calendar').innerHTML = dateRangeCalendarHTML(picker.calendarDraft, 'moveAgentOutputMonth', 'selectAgentOutputDate');
}

function moveAgentOutputMonth(offset, button) {
 const picker = button.closest('.agent-output-period'), draft = picker.calendarDraft;
 const date = new Date(draft.year, draft.month + offset, 1);
 draft.year = date.getFullYear();
 draft.month = date.getMonth();
 drawAgentOutputCalendar(picker);
 picker.querySelector(`[data-month="${offset < 0 ? 'prev' : 'next'}"]`)?.focus();
}

function selectAgentOutputDate(day, button) {
 const picker = button.closest('.agent-output-period'), draft = picker.calendarDraft;
 if (!draft.pending) {
  draft.start = draft.end = day;
  draft.pending = true;
  drawAgentOutputCalendar(picker);
  picker.querySelector(`[data-date="${day}"]`)?.focus();
  return;
 }
 const [start, end] = [draft.start, day].sort();
 setAgentOutputPeriod('custom', { start, end });
}

document.addEventListener('pointerdown', event => {
 for (const picker of document.querySelectorAll('.agent-output-period[open]')) {
  if (!picker.contains(event.target)) picker.open = false;
 }
});

function setAgentOutputPeriod(period, custom) {
 const state = agentOutputState();
 state.period = period;
 if (custom) state.custom = custom;
 render();
 $('agent-output-dates')?.focus();
}

function sortAgentOutput(key) {
 const state = agentOutputState();
 state.direction = state.sort === key ? (state.direction === 'asc' ? 'desc' : 'asc') : (key === 'agent' || key === 'person' ? 'asc' : 'desc');
 state.sort = key;
 render();
 $(`agent-output-sort-${key}`)?.focus();
}

function agentOutputStatsView(tabs) {
 const state = agentOutputState();
 const rows = agentOutputRows(agentOutputTasks(agentOutputRange(state))).sort((a, b) => agentOutputCompare(a, b, state));
 return `<section class="agent-output" aria-label="产出统计">
  <div class="bar agent-work-subnav">${tabs}${agentOutputPeriodControl(state)}</div>
  ${rows.length ? `<div class="kp-scroll agent-output-table" tabindex="0" role="region" aria-label="Agent 产出统计表">
   <table class="kp-table"><thead><tr>${Object.entries(AGENT_OUTPUT_COLUMNS).map(([key, label]) => {
    const sorted = state.sort === key;
    return `<th scope="col"${sorted ? ` aria-sort="${state.direction === 'asc' ? 'ascending' : 'descending'}"` : ''}><button type="button" id="agent-output-sort-${key}" onclick="sortAgentOutput('${key}')">${label}<span aria-hidden="true">${sorted ? (state.direction === 'asc' ? '↑' : '↓') : '↕'}</span></button></th>`;
   }).join('')}</tr></thead><tbody>${rows.map(row => `<tr>
    <td><button type="button" class="agent-output-name" data-person="${esc(row.person)}" aria-label="${esc(`${agentOutputName(row.agent)} · ${agentOutputPersonLabel(row.person)}`)}" onclick="openAgentOutputStats('${row.agent}',this.dataset.person)">${esc(agentOutputName(row.agent))}</button></td>
    <td>${row.person ? `代 ${esc(row.person)}` : '未代发起'}</td>
    ${AGENT_OUTPUT_TASK_FILTERS.map(key => `<td><button type="button" class="agent-output-count" data-person="${esc(row.person)}" aria-label="${esc(`${agentOutputName(row.agent)} · ${agentOutputPersonLabel(row.person)} · ${AGENT_OUTPUT_COLUMNS[key]} ${row[key]} 条`)}" onclick="openAgentOutputStats('${row.agent}',this.dataset.person,'${key}')">${row[key]}</button></td>`).join('')}
    <td>${row.scoreCount ? `${agentOutputRating(row).toFixed(1)} / 5` : '—'}</td>
   </tr>`).join('')}</tbody></table></div>` : `<div class="allclear">${agentWorkCanViewDemo() ? '所选时间段暂无任务。' : '还没有机器人通过 MCP 建过任务。'}</div>`}
 </section>`;
}

function agentOutputPersonLabel(person) {
 return person ? `代 ${person} 发起` : '未代发起';
}

function agentOutputTaskDetails(tasks, filter = 'total') {
 const activityDate = task => task.finished ? task.closedAt : task.openedAt;
 const ordered = [...tasks].sort((a, b) => activityDate(b).localeCompare(activityDate(a)));
 const hasMatches = tasks.some(task => agentOutputTaskGroups(task).includes(filter));
 return `<div class="seg agent-output-task-filters" role="group" aria-label="筛选任务明细">
  ${AGENT_OUTPUT_TASK_FILTERS.map(key => `<button type="button" data-output-filter="${key}" ${key === filter ? 'class="on"' : ''} aria-pressed="${key === filter}" onclick="filterAgentOutputDetails(this)">${AGENT_OUTPUT_COLUMNS[key]}</button>`).join('')}
 </div>
 ${ordered.map(task => {
  const [style, label] = AGENT_OUTPUT_STATUSES[task.status];
  const rating = task.finished && Number.isFinite(task.score) ? `${task.score} / 5` : '—';
  const groups = agentOutputTaskGroups(task);
  return `<button type="button" class="row agent-work-card agent-output-task-card" data-output-groups="${groups.join(' ')}"${groups.includes(filter) ? '' : ' hidden'} onclick="toast('任务详情页将在新窗口打开')">
   <span class="agent-work-card-head"><strong>${esc(task.title)}</strong><span class="st ${style}">${label}</span></span>
   <span class="agent-work-card-meta">
    <span>${esc(agentOutputPersonLabel(task.person))}</span>
    <span aria-hidden="true">·</span><span>新建于 <time datetime="${task.openedAt}">${task.openedAt}</time></span>
    ${task.closedAt ? `<span aria-hidden="true">·</span><span>${task.status === 'done' ? '完成于' : '结束于'} <time datetime="${task.closedAt}">${task.closedAt}</time></span>` : ''}
    <span aria-hidden="true">·</span><span>评分 ${rating}</span>
   </span>
  </button>`;
 }).join('')}
 <div class="allclear" data-output-empty role="status" ${hasMatches ? 'hidden' : ''}>当前筛选下暂无任务。</div>`;
}

function filterAgentOutputDetails(button) {
 const panel = button.closest('#agent-output-task-panel');
 const filter = button.dataset.outputFilter;
 for (const option of panel.querySelectorAll('[data-output-filter]')) {
  const active = option === button;
  option.classList.toggle('on', active);
  option.setAttribute('aria-pressed', String(active));
 }
 let shown = 0;
 for (const card of panel.querySelectorAll('[data-output-groups]')) {
  card.hidden = !card.dataset.outputGroups.split(' ').includes(filter);
  if (!card.hidden) shown++;
 }
 panel.querySelector('[data-output-empty]').hidden = shown > 0;
}

function openAgentOutputStats(agent, person, filter = 'total') {
 if (!agentOutputName(agent) || !agentWorkCanViewDemo()) return;
 const drawer = $('dw'), trigger = document.activeElement;
 const tasks = agentOutputTasks(agentOutputRange(agentOutputState())).filter(task => task.agent === agent && task.person === person);
 drawer.classList.remove('focus', 'expanded');
 drawer.innerHTML = `<div class="dw-h">
  <button type="button" class="ib" aria-label="关闭" onclick="closeDw()"><i data-lucide="x" aria-hidden="true"></i></button>
  <div style="flex:1;min-width:0"><div class="ty">Agents · 产出统计</div><h3>${esc(agentOutputName(agent))} · ${esc(agentOutputPersonLabel(person))}</h3></div>
 </div><div class="dw-tabs" role="tablist" aria-label="产出统计详情">
  <button type="button" class="on" id="agent-output-task-tab" role="tab" aria-selected="true" aria-controls="agent-output-task-panel">任务明细</button>
 </div><div class="dw-b" id="agent-output-task-panel" role="tabpanel" aria-labelledby="agent-output-task-tab" tabindex="0">${agentOutputTaskDetails(tasks, filter)}</div>
 <div class="dw-f"><button type="button" class="btn ghost" onclick="closeDw()">关闭</button></div>`;
 drawer.classList.add('on');
 $('scrim').classList.add('on');
 syncDrawerExpandControl();
 if (window.lucide) lucide.createIcons();
 drawer.querySelector('.dw-h .ib').focus();
 const observer = new MutationObserver(() => {
  if (drawer.classList.contains('on')) return;
  observer.disconnect();
  if (trigger?.isConnected) trigger.focus();
 });
 observer.observe(drawer, { attributes: true, attributeFilter: ['class'] });
}
