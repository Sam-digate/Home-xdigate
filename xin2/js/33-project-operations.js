const OPS_FIXED_FIELDS = [
 { id: 'owners', name: '负责人名单', value: '' },
 { id: 'funding', name: '品牌方是否出资', value: [] },
 { id: 'testOrders', name: '已确认测试单', value: [] }
];
const OPS_TYPES = { text: '文本', person: '人员', choice: '单选', number: '数字', date: '日期', url: '链接' };
const OPS_TEST_ORDER_COLUMNS = [
 ['orderNo', '订单号'], ['shop', '店铺（平台）'], ['date', '下单日期'], ['amount', '金额'], ['note', '备注']
];
const OPS_CARDS = new Map();
let opsNextId = 1;

function opsProjects() {
 const member = permissionCurrentMember();
 const allowed = member?.role === 'member' ? member.projects : permissionCurrentTenantAdmin()?.projects;
 return PERMISSION_PROJECTS.filter(project => !allowed || allowed.includes(project.id));
}
function opsActiveProject() {
 const name = document.querySelector('#top .proj .v')?.textContent.trim().toUpperCase() || 'A8OPARIS';
 return opsProjects().find(project => project.name.toUpperCase() === name || (project.id === 'a80' && name === 'A8OPARIS'));
}
function opsMembers(projectId) {
 return PERMISSION_MEMBERS.filter(member => member.status === 'active' && (member.role === 'admin' || member.projects?.includes(projectId)));
}
function opsPersonName(id) {
 return U[id]?.n || PERMISSION_MEMBERS.find(member => member.id === id)?.name || id;
}
function opsCard(projectId) {
 if (!OPS_CARDS.has(projectId)) {
  const fields = OPS_FIXED_FIELDS.map(field => ({ ...field, fixed: true }));
  if (projectId === 'a80') {
   fields[0].value = [
    '项目统筹',
    '项目负责人：Jay（全店铺、机制、优惠券、库存调拨）',
    '部门负责人：Downey',
    '',
    '渠道与推广',
    '天猫国际运营、天猫站内推广（万相台）：Jay',
    '京东运营、京东广告：Jay',
    '小红书、站外广告：nami',
    '抖音自播、千川：simo',
    '达播 BD：Eason、yuki、Jack',
    '小红书 / 抖音达人、报关 / 仓库：PETER、grape',
    '',
    '运营支持',
    '有赞 / SCRM：Ariel、Abby',
    '客服：fanny、scarlett',
    '数据（Digate 报表）：Jason、sophie',
    '品牌对接：Julia',
    '',
    '审批',
    '广告预算和优惠券改动：Jay 审批，报 Downey。'
   ].join('\n');
   fields[1].value = [{ start: '2026-12-01', end: '2026-12-31', status: 'yes', amount: 20000 }];
   fields[2].value = [
    { orderNo: '', shop: '天猫', date: '2026-11-19', amount: 147, note: '3 单测试单合计', source: 'manual', orderCount: 3 },
    { orderNo: 'SIM-20261201-001', shop: '天猫 · 官方旗舰店', date: '2026-12-01', amount: 299, note: '测试下单，用于核对优惠券。', source: 'synced', readBy: 'Otis', readFrom: 'Slack' }
   ];
   fields.forEach(field => Object.assign(field, { updatedAt: '2026/12/01', updatedBy: 'Nova' }));
   [fields[0], fields[2]].forEach(field => Object.assign(field, { updatedAt: '2026/12/02', updatedBy: 'Sam' }));
   fields[0].usage = { reads: 18, agents: ['general', 'csa', 'plan'] };
   fields[1].usage = { reads: 12, agents: ['csa', 'adplan'] };
   fields[2].usage = { reads: 9, agents: ['csa'] };
  }
  OPS_CARDS.set(projectId, fields);
 }
 return OPS_CARDS.get(projectId);
}
function projectOperationsData(projectId) {
 if (!permissionHasPage('know.src') || !opsProjects().some(project => project.id === projectId)) return null;
 const fields = opsCard(projectId).map(({ id, name, fixed, type, value }) => {
  if (id === 'owners') value = opsOwnerText(value);
  if (id === 'testOrders') value = value.map(row => ({ orderCount: 1, ...opsTestOrder(row) }));
  return { id, name, type: fixed ? id : type, value: structuredClone(value) };
 });
 return { projectId, fields };
}
function opsIcon(name) {
 return `<i data-lucide="${name}" aria-hidden="true"></i>`;
}
function opsLink(url, label) {
 return url && kpValidStoreUrl(url) ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>` : '';
}
function opsOwnerText(value) {
 if (!Array.isArray(value)) return value || '';
 return value.map(({ area, people, person }) => {
  const names = (people || (person ? [{ id: person }] : [])).map(owner => owner.id ? opsPersonName(owner.id) : owner.name);
  return `${area}：${names.join('、')}`;
 }).join('\n');
}
function opsFundingRecords(value) {
 return Array.isArray(value) ? value : value?.status ? [value] : [];
}
function opsUpdateMeta(field) {
 const updates = field.updatedAt ? `更新于 ${esc(field.updatedAt)} · ${esc(field.updatedBy)} · ` : '';
 return `${updates}被读 ${esc(field.usage?.reads ?? '—')} 次 · ${field.usage?.agents?.length ?? '—'} 个 Agent 在用`;
}
function opsValueHTML(field, detail = false) {
 const value = field.value;
 const empty = '<span class="ops-empty">待填写</span>';
 if (field.id === 'owners') return esc(opsOwnerText(value)) || empty;
 if (field.id === 'testOrders') {
  if (!value.length) return '<span class="ops-empty">暂无已确认测试单</span>';
  return esc(value.map(row => {
   const order = opsTestOrder(row);
   const count = order.orderCount ?? 1;
   const orderLabel = order.orderNo || (count > 1 ? `${count} 单汇总` : '—');
   const amount = order.amount == null || order.amount === '' ? '' : Number(order.amount).toLocaleString('zh-CN');
   const note = order.note?.trim().replace(/\s+/g, ' ');
   return [orderLabel, order.shop, order.date, amount, note].filter(Boolean).join(' ');
  }).join('；'));
 }
 if (field.id === 'funding') {
  const records = opsFundingRecords(value);
  if (!records.length) return empty;
  return esc(records.map(record => {
   const period = record.start && record.end ? `${record.start} 至 ${record.end}` : '待补充有效期';
   const funding = record.status === 'yes' ? `是${record.amount != null && record.amount !== '' ? ` · ${Number(record.amount).toLocaleString('zh-CN')}` : ''}` : '否';
   const note = record.note ? `${detail ? '\n' : ' · '}备注：${record.note}` : '';
   return `${funding} · ${period}${note}`;
  }).join(detail ? '\n\n' : '；'));
 }
 if (value === '') return empty;
 if (field.type === 'person') return esc(opsPersonName(value));
 return esc(value);
}
function kProjectOperations() {
 const project = opsActiveProject();
 if (!project) return '<div class="allclear">暂无可访问的项目运营信息。</div>';
 const cards = opsCard(project.id).map(field => `<button type="button" class="row ops-property-card" onclick="openOpsProperty('${field.id}')" title="查看${esc(field.name)}">
  <b class="ops-property-name">${esc(field.name)}</b><span class="ops-property-value">${opsValueHTML(field)}</span><span class="ops-property-meta">${opsUpdateMeta(field)}</span></button>`).join('');
 return `<section class="ops-properties" aria-label="运营信息卡片">
  <header><button type="button" class="btn sm" onclick="openOpsProperty()">${opsIcon('plus')}添加卡片</button></header>
  ${cards}</section>`;
}
function opsPersonOptions(projectId, selected = '') {
 return `<option value="">请选择人员</option>${opsMembers(projectId).map(member => `<option value="${esc(member.id)}" ${member.id === selected ? 'selected' : ''}>${esc(opsPersonName(member.id))}</option>`).join('')}`;
}
const OPS_FUNDING_CALENDARS = new WeakMap();
document.addEventListener('click', event => {
 const picker = document.querySelector('.ops-period-picker[open]');
 if (picker && !picker.contains(event.target) && !event.target.closest('#ops-drawer-footer button[type="submit"]')) picker.open = false;
}, true);
function opsPeriodLabel(start, end) {
 return start && end ? `${start} 至 ${end}` : '请选择起止日期';
}
function opsFundingPeriod(start, end) {
 return `<div class="ops-period-field"><span>周期</span><details class="ops-period-picker" name="ops-funding-period" ontoggle="opsToggleFundingCalendar(this)" onkeydown="if(event.key==='Escape'&&this.open){event.stopPropagation();this.open=false;this.querySelector('summary').focus()}"><summary>${opsIcon('calendar-days')}<span>${esc(opsPeriodLabel(start, end))}</span></summary>
  <input type="hidden" name="start" value="${esc(start)}"><input type="hidden" name="end" value="${esc(end)}"><div class="ops-period-calendar" role="group" aria-label="选择出资周期"></div></details></div>`;
}
function opsDrawFundingCalendar(picker) {
 const draft = OPS_FUNDING_CALENDARS.get(picker);
 const start = draft.start || picker.querySelector('[name="start"]').value;
 const end = draft.start || picker.querySelector('[name="end"]').value;
 const panel = picker.querySelector('.ops-period-calendar');
 panel.innerHTML = dateRangeCalendarHTML({ ...draft, start, end, pending: !!draft.start }, 'opsMoveFundingMonth', 'opsSelectFundingDate');
 return panel;
}
function opsToggleFundingCalendar(picker) {
 if (!picker.open) {OPS_FUNDING_CALENDARS.delete(picker);return;}
 const start = picker.querySelector('[name="start"]').value;
 const anchor = start || analyticsDateKey(new Date());
 const [year, month] = anchor.split('-').map(Number);
 OPS_FUNDING_CALENDARS.set(picker, { year, month: month - 1, start: '' });
 const panel = opsDrawFundingCalendar(picker);
 panel.style.maxHeight = '';
 const bounds = picker.closest('.dw-b').getBoundingClientRect(), trigger = picker.getBoundingClientRect();
 const above = trigger.top - bounds.top - 8, below = bounds.bottom - trigger.bottom - 8;
 const opensAbove = below < panel.offsetHeight && above > below;
 panel.classList.toggle('opens-above', opensAbove);
 panel.style.maxHeight = `${Math.max(96, opensAbove ? above : below)}px`;
 panel.querySelector(`[data-date="${anchor}"]`)?.focus({preventScroll:true});
}
function opsMoveFundingMonth(offset, button) {
 const picker = button.closest('.ops-period-picker'), draft = OPS_FUNDING_CALENDARS.get(picker);
 const date = new Date(draft.year, draft.month + offset, 1);
 draft.year = date.getFullYear();draft.month = date.getMonth();
 opsDrawFundingCalendar(picker).querySelector(`[data-month="${offset < 0 ? 'prev' : 'next'}"]`)?.focus();
}
function opsSelectFundingDate(date, button) {
 const picker = button.closest('.ops-period-picker'), draft = OPS_FUNDING_CALENDARS.get(picker);
 if (!draft.start) {
  draft.start = date;
  opsDrawFundingCalendar(picker).querySelector(`[data-date="${date}"]`)?.focus();
  return;
 }
 const [start, end] = [draft.start, date].sort();
 picker.querySelector('[name="start"]').value = start;
 picker.querySelector('[name="end"]').value = end;
 picker.querySelector('summary span').textContent = opsPeriodLabel(start, end);
 picker.open = false;picker.querySelector('summary').focus();
}
function opsRemoveRowButton() {
 return `<button type="button" class="kp-icon danger" title="移除这行" aria-label="移除这行" onclick="this.closest('[data-ops-row],[data-ops-synced-index]').remove()">${opsIcon('trash-2')}</button>`;
}
function opsListRow(kind, row = {}) {
 if (kind === 'testOrders') return opsTestOrderRow(row, true);
 const { start = '', end = '', status = '', amount = '', note = '' } = row;
 return `<div class="ops-list-row" data-ops-row><div class="ops-funding-fields"><label>是否出资<select name="status" required onchange="opsToggleBudget(this)"><option value="">请选择</option><option value="yes" ${status === 'yes' ? 'selected' : ''}>是</option><option value="no" ${status === 'no' ? 'selected' : ''}>否</option></select></label>
   <div class="ops-budget-fields" ${status === 'yes' ? '' : 'hidden'}><label><span>预算金额 <small class="ops-optional">选填</small></span><input name="amount" type="number" min="0" step="0.01" value="${esc(amount)}" ${status === 'yes' ? '' : 'disabled'}></label></div>${opsFundingPeriod(start, end)}
   <label class="ops-funding-note">备注<textarea name="note" rows="2" placeholder="选填">${esc(note)}</textarea></label></div>${opsRemoveRowButton()}</div>`;
}
function opsTestOrder(row) {
 if (!Object.hasOwn(row, 'title')) return row;
 const note = [row.title, row.date ? `原确认日期：${row.date}` : '', row.url].filter(Boolean).join('\n');
 return { orderNo: '', shop: '', date: '', amount: '', note, source: 'manual' };
}
function opsTestOrderSource({ source, readBy, readFrom }) {
 return source === 'synced' ? [readBy, readFrom ? `从 ${readFrom} 读取` : '已读取'].filter(Boolean).join(' · ') : '手动添加';
}
function opsTestOrderRow(order, editing = false, index) {
 const record = opsTestOrder(order);
 const { orderNo = '', shop = '', date = '', amount = '', note = '', source = 'manual', orderCount = 1 } = record;
 if (editing && source !== 'synced') return `<tr data-ops-row data-ops-order-count="${esc(orderCount)}"><td><input name="orderNo" aria-label="订单号" placeholder="选填" value="${esc(orderNo)}"></td>
  <td><input name="shop" required aria-label="店铺（平台）" placeholder="例如：天猫旗舰店" value="${esc(shop)}"></td><td><input name="date" type="date" required aria-label="下单日期" value="${esc(date)}"></td>
  <td><input name="amount" type="number" min="0" step="0.01" required aria-label="金额" value="${esc(amount)}"></td><td><textarea name="note" rows="1" aria-label="备注" placeholder="选填">${esc(note)}</textarea></td><td>${opsRemoveRowButton()}</td></tr>`;
 const provenance = opsTestOrderSource(record);
 const orderLabel = orderNo || (orderCount > 1 ? `${orderCount} 单汇总` : '—');
 return `<tr${editing ? ` data-ops-synced-index="${index}"` : ''}><td><span>${esc(orderLabel)}</span><small class="ops-test-order-source">${esc(provenance)}</small></td><td>${esc(shop || '—')}</td><td>${esc(date || '—')}</td><td>${amount == null || amount === '' ? '—' : esc(Number(amount).toLocaleString('zh-CN'))}</td><td class="ops-test-order-note">${esc(note || '—')}</td>${editing ? `<td>${opsRemoveRowButton()}</td>` : ''}</tr>`;
}
function opsTestOrdersTable(orders, editing = false) {
 if (!editing && !orders.length) return '<div class="ctx ops-empty">暂无已确认测试单</div>';
 return `<div class="kp-scroll ops-test-orders-table" tabindex="0" aria-label="已确认测试单明细"><table class="kp-table"><colgroup><col style="width:150px"><col style="width:138px"><col style="width:136px"><col style="width:106px"><col>${editing ? '<col style="width:46px">' : ''}</colgroup>
  <thead><tr>${OPS_TEST_ORDER_COLUMNS.map(([, label]) => `<th scope="col">${label}</th>`).join('')}${editing ? '<th scope="col" aria-label="操作"></th>' : ''}</tr></thead>
  <tbody data-ops-list-rows>${orders.map((order, index) => opsTestOrderRow(order, editing, index)).join('')}</tbody></table></div>`;
}
async function opsDownloadTestOrderTemplate() {
 try {
  const xlsx = await kpSpreadsheet(), book = xlsx.utils.book_new();
  const sheet = xlsx.utils.aoa_to_sheet([OPS_TEST_ORDER_COLUMNS.map(([, label]) => label)]);
  sheet['!cols'] = [{ wch: 22 }, { wch: 24 }, { wch: 16 }, { wch: 12 }, { wch: 30 }];
  xlsx.utils.book_append_sheet(book, sheet, '测试单');
  xlsx.writeFile(book, '测试单导入模板.xlsx');
 } catch {
  toast('模板下载失败，请稍后重试');
 }
}
function opsTestOrderImportDate(value, parseSerial) {
 const match = typeof value === 'number' ? null : /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(String(value ?? '').trim());
 const parts = typeof value === 'number' ? parseSerial(value) : match && { y: Number(match[1]), m: Number(match[2]), d: Number(match[3]) };
 if (!parts || parts.y < 1000 || parts.y > 9999) return '';
 const { y, m, d } = parts, date = new Date(Date.UTC(y, m - 1, d));
 if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return '';
 return date.toISOString().slice(0, 10);
}
function opsParseTestOrderSheet(sheetRows, parseSerial) {
 const headers = (sheetRows[0] || []).map(kpNormHeader);
 const columns = OPS_TEST_ORDER_COLUMNS.map(([key, label]) => [key, headers.indexOf(kpNormHeader(label))]);
 if (columns.some(([, index]) => index < 0)) return { error: '表头不符合测试单模板，请下载模板后重试' };
 const orders = [];
 for (const [index, cells] of sheetRows.slice(1).entries()) {
  if (!cells.some(cell => String(cell ?? '').trim())) continue;
  const row = Object.fromEntries(columns.map(([key, column]) => [key, cells[column] ?? '']));
  const shop = String(row.shop).trim(), date = opsTestOrderImportDate(row.date, parseSerial);
  const rawAmount = String(row.amount).trim(), amount = Number(rawAmount.replace(/,/g, ''));
  const rowNumber = index + 2;
  if (!shop) return { error: `第 ${rowNumber} 行缺少店铺（平台）` };
  if (!date) return { error: `第 ${rowNumber} 行的下单日期无效，请使用 YYYY-MM-DD` };
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(rawAmount) || !Number.isFinite(amount)) return { error: `第 ${rowNumber} 行的金额无效，请填写非负金额，最多两位小数` };
  orders.push({ orderNo: String(row.orderNo).trim(), shop, date, amount, note: String(row.note).trim(), source: 'manual' });
 }
 return orders.length ? { orders } : { error: '模板里还没有可导入的测试单' };
}
async function opsImportTestOrders(input) {
 const file = input.files?.[0];
 if (!file) return;
 const form = input.form, button = form.querySelector('[data-ops-import]');
 input.value = '';button.disabled = true;
 try {
  const xlsx = await kpSpreadsheet();
  const csv = /\.csv$/i.test(file.name);
  const book = xlsx.read(csv ? await file.text() : await file.arrayBuffer(), { type: csv ? 'string' : 'array', raw: true });
  if ($('ops-editor') !== form || !$('dw').classList.contains('on')) return;
  const sheet = book.Sheets[book.SheetNames[0]];
  if (!sheet) {toast('模板里还没有可导入的测试单');return;}
  const rows = xlsx.utils.sheet_to_json(sheet, { header: 1, raw: true, defval: '', blankrows: true });
  const result = opsParseTestOrderSheet(rows, value => xlsx.SSF.parse_date_code(value, { date1904: !!book.Workbook?.WBProps?.date1904 }));
  if (result.error) {toast(result.error);return;}
  const list = form.querySelector('[data-ops-list-rows]');
  list.insertAdjacentHTML('afterbegin', result.orders.map(order => opsTestOrderRow(order, true)).join(''));
  list.closest('.kp-scroll').scrollTop = 0;
  kpIcons();toast(`已添加 ${result.orders.length} 条测试单，保存后生效`);
 } catch {
  if ($('ops-editor') === form && $('dw').classList.contains('on')) toast('文件读取失败，请检查格式后重试');
 } finally {
  button.disabled = false;
 }
}
function opsChoiceOptions(options, selected) {
 return '<option value="">请选择</option>' + options.map(option => `<option ${option === selected ? 'selected' : ''}>${esc(option)}</option>`).join('');
}
function opsChoices(value) {
 return [...new Set(value.split(/\r?\n/).map(option => option.trim()).filter(Boolean))];
}
function opsCustomControl(projectId, type, value, options = []) {
 const safe = esc(value ?? '');
 if (type === 'text') return `<label>内容<textarea name="value" rows="3" placeholder="例如：活动期间每天 16:00 核对库存，异常交由项目负责人跟进。">${safe}</textarea></label>`;
 if (type === 'person') return `<label>人员<select name="value">${opsPersonOptions(projectId, value)}</select></label>`;
 if (type === 'choice') return `<label>选项（每行一个）<textarea name="options" rows="3" required oninput="opsUpdateChoiceOptions(this)">${esc(options.join('\n'))}</textarea></label><label>值<select name="value">${opsChoiceOptions(options, value)}</select></label>`;
 return `<label>${OPS_TYPES[type]}<input type="${type}" ${type === 'number' ? 'step="any"' : ''} name="value" value="${safe}">${type === 'url' ? opsLink(value, '打开链接 ↗') : ''}</label>`;
}
function opsUpdateChoiceOptions(input) {
 const select = input.form.elements.value, value = select.value;
 select.innerHTML = opsChoiceOptions(opsChoices(input.value), value);
}
function opsOwnerTextarea(value, readOnly = false) {
 return `<textarea class="kb-content-editor" name="owners" aria-label="负责人名单" ${readOnly ? 'readonly placeholder="待填写"' : 'placeholder="例如：天猫店：Nova、Sophie&#10;投放：asher"'}>${esc(opsOwnerText(value))}</textarea>`;
}
function opsReadOnlyHTML(field) {
 if (field.id === 'owners') return opsOwnerTextarea(field.value, true);
 if (field.id === 'testOrders') return opsTestOrdersTable(field.value);
 const value = field.type === 'url' && field.value ? opsLink(field.value, field.value) : opsValueHTML(field, true);
 return `<div class="ctx ops-read-content">${value}</div>`;
}
function opsEditorHTML(projectId, field) {
 if (field?.id === 'owners') return opsOwnerTextarea(field.value);
 if (field?.id === 'testOrders') return `<div class="ops-list-editor ops-list-testOrders"><div class="ops-test-order-tools"><button type="button" class="btn ghost sm" onclick="opsDownloadTestOrderTemplate()">下载模板</button><button type="button" class="btn ghost sm" data-ops-import onclick="$('ops-test-order-import').click()">批量导入</button><button type="button" class="btn ghost sm" data-ops-add-row>＋ 手动添加测试单</button></div><input type="file" id="ops-test-order-import" accept=".xlsx,.xls,.csv" onchange="opsImportTestOrders(this)" hidden>${opsTestOrdersTable(field.value, true)}</div>`;
 if (field?.id === 'funding') {
  const rows = opsFundingRecords(field.value).map(row => opsListRow('funding', row)).join('');
  return `<div class="ops-list-editor ops-list-funding"><button type="button" class="btn ghost sm" data-ops-add-row>＋ 添加出资记录</button><div class="ops-list-rows" data-ops-list-rows>${rows}</div></div>`;
 }
 return `${field ? '' : '<p class="ops-editor-hint">填写希望 Agent 在周报、月报中参考的项目背景和安排。</p>'}<label>标题<input name="propertyName" required maxlength="40" placeholder="例如：活动期间库存安排" value="${esc(field?.name || '')}"></label>
  <div class="ops-custom-value">${opsCustomControl(projectId, field?.type || 'text', field?.value, field?.options)}</div>`;
}
function opsToggleBudget(select) {
 const amount = select.closest('[data-ops-row]').querySelector('[name="amount"]'), enabled = select.value === 'yes';
 amount.closest('.ops-budget-fields').hidden = !enabled;
 amount.disabled = !enabled;
}
function opsRequireText(input) {
 if (input.value.trim()) return true;
 input.focus();toast('请填写完整信息');return false;
}
function opsCheckUrl(input) {
 if (!input.value || kpValidStoreUrl(input.value.trim())) return true;
 input.focus();toast('请输入有效的 http 或 https 链接');return false;
}
function opsReadFixedRows(form, kind) {
 const result = [];
 for (const row of form.querySelectorAll('[data-ops-row]')) {
  const input = name => row.querySelector(`[name="${name}"]`);
  const value = name => input(name).value.trim();
  if (kind === 'funding') {
   const start = value('start'), end = value('end'), status = value('status');
   const picker = row.querySelector('.ops-period-picker');
   if (!start || !end || end < start || (picker.open && OPS_FUNDING_CALENDARS.get(picker)?.start)) {
    picker.open = true;toast('请选择周期的起止日期');return null;
   }
   const amount = status === 'yes' ? value('amount') : '';
   result.push({ start, end, status, amount: amount === '' ? '' : Number(amount), note: value('note') });
  } else {
   if (!opsRequireText(input('shop'))) return null;
   const orderCount = Number(row.dataset.opsOrderCount);
   result.push({
    orderNo: value('orderNo'), shop: value('shop'), date: value('date'),
    amount: Number(value('amount')), note: value('note'), source: 'manual',
    ...(orderCount > 1 ? { orderCount } : {})
   });
  }
 }
 return result;
}
function opsSaveProperty(form, projectId, field) {
 if (!projectOperationsData(projectId) || !form.reportValidity()) return;
 const fields = opsCard(projectId), input = form.elements;
 let next;
 if (field?.id === 'owners') {
  next = { value: input.owners.value.trim() };
 } else if (field?.fixed) {
  const value = opsReadFixedRows(form, field.id);
  if (!value) return;
  if (field.id === 'testOrders') {
   const retained = new Set(Array.from(form.querySelectorAll('[data-ops-synced-index]'), row => Number(row.dataset.opsSyncedIndex)));
   value.push(...field.value.filter((order, index) => order.source === 'synced' && retained.has(index)));
  }
  next = { value };
 } else {
  if (!opsRequireText(input.propertyName)) return;
  const name = input.propertyName.value.trim(), type = field?.type || 'text';
  if (fields.some(item => item !== field && item.name.toLowerCase() === name.toLowerCase())) { input.propertyName.focus();toast('该标题已存在');return; }
  if (type === 'url' && !opsCheckUrl(input.value)) return;
  const options = type === 'choice' ? opsChoices(input.options.value) : [];
  if (type === 'choice' && !options.length) { input.options.focus();toast('请至少填写一个选项');return; }
  const value = input.value.value.trim();
  next = { name, type, options, value: type === 'number' && value !== '' ? Number(value) : value };
 }
 Object.assign(next, { updatedBy: opsPersonName(currentUser()), updatedAt: new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date()) });
 if (field) Object.assign(field, next);
 else fields.push({ id: `custom-${opsNextId++}`, ...next });
 render();
 if (field) openOpsProperty(field.id);
 else closeDw();
}
function opsDrawerTabs(field) {
 const usage = field.usage;
 const agents = usage?.agents?.map(id => AG[id]?.n || id).join(' · ');
 const rows = [['被读次数', usage?.reads ?? '待接入统计'], ['在用的 Agent', usage ? agents || '—' : '待接入统计'], ['最后更新', field.updatedAt || '—'], ['更新人', field.updatedBy || '—']];
 if (usage) rows.push(['统计来源', '演示数据']);
 return {
  tabs: `<div class="dw-tabs" role="tablist" aria-label="运营信息详情" onkeydown="opsDrawerTabKey(event)">
   <button type="button" class="on" id="ops-tab-content" role="tab" aria-controls="ops-panel-content" aria-selected="true" onclick="opsSwitchDrawerTab('content')">内容</button>
   <button type="button" id="ops-tab-usage" role="tab" aria-controls="ops-panel-usage" aria-selected="false" tabindex="-1" onclick="opsSwitchDrawerTab('usage')">使用情况</button></div>`,
  usage: `<div id="ops-panel-usage" role="tabpanel" aria-labelledby="ops-tab-usage" tabindex="0" hidden><div class="ctx">${rows.map(([label, value]) => `<div class="ctxr"><span class="k">${label}</span><span class="v">${esc(value)}</span></div>`).join('')}</div></div>`
 };
}
function opsSwitchDrawerTab(active) {
 for (const key of ['content', 'usage']) {
  const button = $(`ops-tab-${key}`), selected = key === active;
  button.classList.toggle('on', selected);
  button.setAttribute('aria-selected', String(selected));
  button.tabIndex = selected ? 0 : -1;
  $(`ops-panel-${key}`).hidden = !selected;
 }
 $('ops-drawer-footer').hidden = active === 'usage';
}
function opsDrawerTabKey(event) {
 if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
 event.preventDefault();
 const target = event.key === 'Home' ? 'content' : event.key === 'End' ? 'usage' : event.target.id === 'ops-tab-content' ? 'usage' : 'content';
 opsSwitchDrawerTab(target);$(`ops-tab-${target}`).focus();
}
function opsFitOwnerText(input) {
 const scrollTop = input.scrollTop;
 input.style.height = 'auto';
 const limit = Math.max(150, Math.min(420, Math.floor(window.innerHeight * .55)));
 const contentHeight = input.scrollHeight + input.offsetHeight - input.clientHeight;
 input.style.height = `${Math.min(limit, contentHeight)}px`;
 input.scrollTop = scrollTop;
 return input.style.height;
}
function openOpsProperty(id, editing = !id) {
 const projectId = opsActiveProject()?.id;
 if (!projectOperationsData(projectId)) return;
 const field = opsCard(projectId).find(item => item.id === id);
 if (id && !field) return;
 const body = editing ? `<form class="ops-editor" id="ops-editor">${opsEditorHTML(projectId, field)}</form>` : opsReadOnlyHTML(field);
 const sections = field ? opsDrawerTabs(field) : null;
 const drawer = $('dw'), title = field ? `${editing ? '编辑' : ''}${field.name}` : '添加卡片';
 const removeAction = !editing && field && !field.fixed ? '<button type="button" class="btn ghost danger ops-delete" id="ops-delete-property">删除</button>' : '';
 const cancel = field ? `openOpsProperty('${field.id}')` : 'closeDw()';
 const footer = editing ? `<button type="submit" class="btn" form="ops-editor">保存</button><button type="button" class="btn ghost" onclick="${cancel}">取消</button>` : `<button type="button" class="btn" onclick="openOpsProperty('${field.id}',true)">编辑</button><button type="button" class="btn ghost" onclick="closeDw()">关闭</button>${removeAction}`;
 if (!drawer.classList.contains('on')) drawer.classList.remove('focus','expanded');
 drawer.innerHTML = `<div class="dw-h"><button type="button" class="ib" onclick="closeDw()" title="关闭" aria-label="关闭">${opsIcon('x')}</button><div style="flex:1;min-width:0"><div class="ty">知识库 · 运营信息卡片</div><h3>${esc(title)}</h3></div></div>
  ${sections?.tabs || ''}<div class="dw-b">${sections ? `<div id="ops-panel-content" role="tabpanel" aria-labelledby="ops-tab-content">${body}</div>${sections.usage}` : body}</div><div class="dw-f ops-drawer-footer" id="ops-drawer-footer">${footer}</div>`;
 drawer.classList.add('on');$('scrim').classList.add('on');syncDrawerExpandControl();kpIcons();
 const ownerText = drawer.querySelector('textarea[name="owners"]');
 if (ownerText) {
  let automaticHeight = opsFitOwnerText(ownerText);
  ownerText.addEventListener('input', () => {
   if (ownerText.style.height === automaticHeight) automaticHeight = opsFitOwnerText(ownerText);
  });
 }
 if (!editing) {
  const remove = $('ops-delete-property');
  if (remove) remove.onclick = () => {
   kpDialog('删除卡片', `确定删除「${esc(field.name)}」？`, '<button type="button" class="btn ghost" onclick="closeMod()">取消</button><button type="button" class="btn danger" id="ops-confirm-delete">删除</button>');
   $('ops-confirm-delete').onclick = () => {
    if (!projectOperationsData(projectId)) return;
    OPS_CARDS.set(projectId, opsCard(projectId).filter(item => item !== field));closeMod();closeDw();render();
   };
  };
  return;
 }
 const form = $('ops-editor');
 form.onsubmit = event => { event.preventDefault();opsSaveProperty(form, projectId, field); };
 const addRow = form.querySelector('[data-ops-add-row]');
 if (addRow) addRow.onclick = () => {
  const rows = form.querySelector('[data-ops-list-rows]');
  rows.insertAdjacentHTML('afterbegin', opsListRow(field.id));
  const added = rows.firstElementChild;
  kpIcons();added.querySelector('input:not([type="hidden"]),select')?.focus();
 };
 form.querySelector('input:not([hidden]),select,textarea')?.focus({preventScroll:true});
}
