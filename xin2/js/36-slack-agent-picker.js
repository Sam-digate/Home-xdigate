const SLACK_AGENT_DEMO = [
 { id: 'slack-kai', name: 'Kai', zh: '电商执行（店铺日常运营）', en: 'E-commerce Execution (Daily Store Operations)', avatar: 'assets/slack-agents/kai.png' },
 { id: 'slack-otis', name: 'Otis', zh: '电商 Lead，看数据找机会、出提案、给其他 Agent 派任务', en: 'E-commerce Lead. Uses data to spot opportunities, drafts proposals, and assigns tasks to other Agents.', avatar: 'assets/slack-agents/otis.png' },
 { id: 'slack-neil', name: 'Neil', zh: 'X-Digate 的 AI 产品 Agent，负责功能登记、测试、用户体验与质量评审。', en: "X-Digate's AI product agent: feature registry, testing, UX and quality reviews.", avatar: 'assets/slack-agents/neil.png' },
 { id: 'slack-pia', name: 'Pia', zh: '英国大学线上招生的获客', en: 'Lead generation for online recruitment at UK universities', avatar: 'assets/slack-agents/pia.png' },
 { id: 'slack-vera', name: 'Vera', zh: '内容与策略负责人（AI）', en: 'Content & Strategy Lead(AI)', avatar: 'assets/slack-agents/vera.png' }
];

function slackPickerText(zh, en) {
 return typeof LANG !== 'undefined' && LANG === 'en' ? en : zh;
}

function availableSlackTaskAgents(task) {
 if (!task || !permissionHasPage('work')) return [];
 const project = String(task.projectId || task.project || task.brand || document.querySelector('#top .proj .v')?.textContent || 'a80').trim().toLowerCase();
 const projectId = ['a8oparis', 'a80paris', 'a80'].includes(project) ? 'a80' : project.replace(/\s+/g, '-');
 const member = permissionCurrentMember();
 const projects = member?.role === 'member' ? member.projects || [] : permissionCurrentTenantAdmin()?.projects;
 if (projects && !projects.includes(projectId)) return [];
 return projectId === 'a80' || projectId === 'evo-us' ? SLACK_AGENT_DEMO : [];
}

function slackTaskAgentAvatar(agent) {
 return `<span class="manual-slack-avatar" aria-hidden="true">${esc(agent.name[0])}${agent.avatar ? `<img src="${esc(agent.avatar)}" alt="" onerror="this.remove()">` : ''}</span>`;
}

function slackTaskAgentDescription(agent) {
 return slackPickerText(agent.zh, agent.en);
}

function slackTaskAgentOption(agent, selected, action) {
 return `<button type="button" class="manual-agent-row ${selected ? 'on' : ''}" aria-pressed="${selected}" onclick="${action}">
  ${slackTaskAgentAvatar(agent)}
  <span class="manual-agent-main"><span class="manual-agent-name">${esc(agent.name)}</span>
   <span class="manual-agent-desc">${esc(slackTaskAgentDescription(agent))}</span>
  </span><span class="manual-agent-check" aria-hidden="true">${selected ? '✓' : ''}</span>
 </button>`;
}

function slackTaskAgentSelection(agent) {
 return slackPickerText(`已选择 Slack Agent · ${agent.name}`, `Slack Agent selected · ${agent.name}`);
}
