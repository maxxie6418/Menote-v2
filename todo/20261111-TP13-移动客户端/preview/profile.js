(() => {
  const icon = name => window.mobileUI.icon(name);
  const esc = value => window.mobileUI.esc(value);
  const labels = {
    account:'账户', users:'用户管理', notes:'笔记', memos:'Memo', attachments:'附件', week:'本周新增',
    private:'私人空间', tags:'标签', appearance:'外观', editor:'编辑与渲染', security:'加密与恢复码',
    resources:'资源状态', backup:'备份与恢复', inventory:'备份清单预览', agent:'MCP 与 Agent', version:'版本'
  };
  const preferenceOptions = {
    fontSize: ['15','17','19'],
    leading: ['1.6','1.78','2']
  };
  const prefs = {fontSize:'15', leading:'1.78'};

  function title(view) {
    return view.startsWith('tag/') ? '#' + view.slice(4) : labels[view];
  }
  function size(bytes) {
    if (bytes >= 1000000) return +(bytes / 1000000).toFixed(1) + ' MB';
    if (bytes >= 1000) return +(bytes / 1000).toFixed(1) + ' kB';
    return bytes + ' B';
  }
  function tagsOf(item) {
    if (item.locked) return [];
    const inline = [...(item.body || '').matchAll(/(?:^|\s)#([\p{L}\p{N}_-]+)/gu)].map(match => match[1]);
    return [...new Set([...(item.tags || []), ...inline])];
  }
  function summarize(items) {
    const visible = items.filter(item => !item.privateSpace);
    const notes = visible.filter(item => item.kind === 'note');
    const memos = visible.filter(item => item.kind === 'memo');
    const attachments = visible.filter(item => !item.locked).flatMap(item =>
      (item.attachments || []).map(file => ({...file, owner:item})));
    const tags = new Map();
    for (const item of visible) for (const tag of tagsOf(item)) {
      if (!tags.has(tag)) tags.set(tag, []);
      tags.get(tag).push(item);
    }
    // The workspace and its sample clock are fixed to Wednesday 2026-12-02.
    const week = visible.filter(item => item.created >= '2026-11-30' && item.created <= '2026-12-02');
    const textBytes = new TextEncoder().encode(visible.filter(item => !item.locked && !item.pending)
      .map(item => item.body || '').join('')).length;
    const filesBytes = attachments.reduce((sum, file) => sum + file.bytes, 0);
    const cloudBytes = textBytes + attachments.reduce((sum, file) => sum + (file.owner.pending ? 0 : file.bytes), 0);
    return {notes,memos,attachments,week,tags,textBytes,filesBytes,cloudBytes};
  }
  function row(view, name, glyph, value = '') {
    return `<button class="panel-row profile-row" data-profile="${esc(view)}">${icon(glyph)}
      <span class="panel-copy">${esc(name)}</span><small>${esc(value)}</small>${icon('chevron-right')}</button>`;
  }
  function group(name, content) {
    return `<section class="profile-group"><h2>${esc(name)}</h2>${content}</section>`;
  }
  function gridCell(action, label, value) {
    return `<button ${action} class="profile-figure"><strong>${esc(value)}</strong><small>${esc(label)}</small></button>`;
  }
  function themeSwitch() {
    return `<button class="panel-row profile-row" data-act="theme" role="switch" aria-checked="${document.documentElement.dataset.theme === 'dark'}">
      ${icon('moon')}<span class="panel-copy">深色模式</span><span class="panel-switch" aria-hidden="true"></span></button>`;
  }
  function overview(data, queue) {
    return `<section class="panel-page profile-page">
      <header class="panel-profile-head"><h1 class="panel-title">我的</h1>
        <button class="profile-sync" data-act="sync">${icon('refresh')}立即同步</button></header>
      <button class="panel-account profile-account" data-profile="account">
        <span class="profile-avatar">${icon('user')}</span><span class="panel-copy"><strong>示例账户</strong><small>menote.example</small></span>${icon('chevron-right')}
      </button>
      <div class="profile-meters" role="group" aria-label="同步与备份">
        ${gridCell('data-act="queue"','待上传',queue.length + ' 项')}
        ${gridCell('data-profile="resources"','云端示例',size(data.cloudBytes))}
        ${gridCell('data-profile="backup"','备份','未配置')}
      </div>
      ${group('数据概览',`<div class="profile-stats">
        ${gridCell('data-profile="notes"','笔记',data.notes.length)}
        ${gridCell('data-profile="memos"','Memo',data.memos.length)}
        ${gridCell('data-profile="attachments"','附件',size(data.filesBytes))}
        ${gridCell('data-profile="week"','本周','+' + data.week.length)}
      </div>`)}
      ${group('内容',row('private','私人空间','lock','锁定') + row('tags','标签','tag',data.tags.size + ' 个'))}
      ${group('设置',
        row('appearance','外观','sun','暖灰橙') + row('editor','编辑与渲染','edit','正文 ' + prefs.fontSize) +
        row('security','加密与恢复码','lock') + row('resources','资源状态','layers','费用未接入') +
        row('backup','备份与恢复','cloud','未配置') + row('agent','MCP 与 Agent','settings','无授权'))}
      ${row('version','版本','circle','测试包 · 版本码 4')}
    </section>`;
  }
  function facts(pairs) {
    return `<dl class="profile-facts">${pairs.map(([name,value]) =>
      `<div><dt>${esc(name)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`;
  }
  function note(text) { return `<p class="profile-info">${esc(text)}</p>`; }
  function disclosure(label, text) {
    return `<details class="profile-disclosure"><summary>${esc(label)}${icon('chevron-down')}</summary>${note(text)}</details>`;
  }
  function pref(field, label, unit) {
    return `<label class="profile-pref">${esc(label)}<select data-profile-preference="${field}">
      ${preferenceOptions[field].map(v=>`<option value="${v}" ${prefs[field] === v ? 'selected' : ''}>${v}${unit}</option>`).join('')}</select></label>`;
  }
  function listing(items, listRow, empty) {
    return items.length ? `<div class="entries">${items.map(item => listRow(item,true)).join('')}</div>` : note(empty);
  }
  function detail(view, data, listRow) {
    if (view.startsWith('tag/')) {
      const tag = view.slice(4);
      const matches = data.tags.get(tag) || [];
      const memos = matches.filter(item => item.kind === 'memo');
      const kind = memos.length ? 'memo' : 'notes';
      const timeline = memos.map(item => `<button class="profile-tag-memo" data-entry="${esc(item.id)}">
        <small>${esc(item.date + ' · ' + item.time)}</small><span>${esc(item.body)}</span></button>`).join('');
      return `<button class="profile-active-tag" data-tab="${kind}" data-clear-tag aria-label="清除标签筛选，查看全部${memos.length ? ' Memo' : '笔记'}">
        ${icon('tag')}${esc(tag)}${icon('close')}</button>` + (memos.length ? timeline : listing(matches,listRow,'该标签还没有笔记。'));
    }
    switch (view) {
      case 'notes': case 'memos': case 'week':
        return (view === 'week' ? note('11月30日 — 12月6日 · 示例工作区本周新增') : '') +
          listing(data[view],listRow,'当前没有记录。');
      case 'attachments':
        return note('示例附件索引 · ' + data.attachments.length + ' 个文件 · ' + size(data.filesBytes)) +
          data.attachments.map(file => `<button class="panel-row profile-row" data-entry="${esc(file.owner.id)}">
            ${icon('file')}<span class="panel-copy"><strong>${esc(file.name)}</strong><small>来自《${esc(file.owner.title)}》</small></span>
            <small>${size(file.bytes)}</small>${icon('chevron-right')}</button>`).join('');
      case 'account':
        return facts([['当前账户','示例账户'],['实例','menote.example'],['角色','所有者']]) +
          row('users','用户管理','user','1 位成员');
      case 'users':
        return facts([['示例账户','所有者'],['注册入口','已关闭']]);
      case 'private':
        return `<div class="panel-empty">${icon('lock')}<strong>私人空间已锁定</strong><p>请在支持解锁的客户端输入私人空间密码。</p></div>`;
      case 'tags':
        return [...data.tags.entries()].map(([tag,items])=>row('tag/' + tag,'#' + tag,'tag',items.length + ' 条')).join('') ||
          note('可见内容中还没有标签。');
      case 'appearance':
        return themeSwitch() + facts([['配色','暖中性 · 橙色强调']]) + note('切换明暗会同步更新当前评审页的桌面和手机预览。');
      case 'editor':
        return pref('fontSize','正文字号',' px') + pref('leading','正文行距',' 倍') +
          group('阅读预览','<div class="panel-prose"><p>雾散以后，整条山脊慢慢显出来。有些风景，要走慢一点才看得见。</p></div>') +
          row('notes','打开一篇笔记查看效果','book');
      case 'security':
        return facts([['私人空间','已锁定'],['单篇加密笔记','保持锁定']]) +
          disclosure('恢复码有什么作用？','整个账户共用一个恢复码。忘记私人空间密码或单篇密码时，可在支持恢复的客户端使用它重设。请离线妥善保管。');
      case 'resources':
        return facts([['云端示例占用',size(data.cloudBytes)],['已同步的可读正文',size(data.textBytes)],['费用','未接入监控']]) +
          note('示例按已同步的可读正文和附件索引估算占用。计费信息需由实际实例提供。') +
          row('attachments','查看附件索引','file',size(data.filesBytes));
      case 'backup':
        return facts([['远端目标','未配置'],['上次备份','暂无记录']]) +
          row('inventory','查看示例备份清单','layers') + disclosure('恢复前要核对什么？','确认备份所属账户、快照时间和附件完整性，再在实际实例执行恢复。');
      case 'inventory':
        return note('当前可见工作区的清单预览') +
          facts([['笔记',data.notes.length + ' 篇'],['Memo',data.memos.length + ' 条'],['可见附件索引',data.attachments.length + ' 个']]);
      case 'agent':
        return facts([['已授权令牌','0 个'],['站点','menote.example']]) +
          disclosure('查看访问范围','令牌分别授权读取、创建、编辑和附件操作。私人空间对 MCP 隐藏；单篇加密笔记仅显示标题与锁定状态。');
      case 'version':
        return facts([['客户端','Menote Android 测试包'],['应用版本','0.0.0'],['Android 版本码','4']]);
    }
  }
  function render(view, items, queue, listRow) {
    const data = summarize(items);
    if (!view) return overview(data,queue);
    return window.androidPanels.returnBar(title(view)) + `<section class="panel-page profile-page">${detail(view,data,listRow)}</section>`;
  }
  function setPreference(field, value) {
    if (!preferenceOptions[field]?.includes(value)) return;
    prefs[field] = value;
    const device = document.querySelector('.device');
    device.style.setProperty('--profile-reader-size', prefs.fontSize + 'px');
    device.style.setProperty('--profile-reader-leading', prefs.leading);
  }
  window.mobileProfile = {render,title,setPreference};
})();
