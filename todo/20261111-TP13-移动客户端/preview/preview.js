(() => {
  const shapes = {
    home: '<path d="m3 10 9-7 9 7v10h-6v-6H9v6H3z"/>',
    book: '<path d="M4 4h12a3 3 0 0 1 3 3v14H6a3 3 0 0 1-3-3V6a2 2 0 0 1 1-2zm-1 13c1-.8 2-1 3-1h13M7 4v12"/>',
    feather: '<path d="M20.5 3.5c-5-1.6-10.7.6-13.8 5.1-1.9 2.8-2.1 5.2-1 8.5 3 .9 5.6.4 8-1.3l5-4.8-4.1-.3 4.8-2.6c.9-1.4 1.2-2.9 1.1-4.6zM3 21 13 11"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
    cloud: '<path d="M7 18h10a4.5 4.5 0 0 0 .3-9 6.3 6.3 0 0 0-12-1.1A5.2 5.2 0 0 0 7 18z"/>',
    refresh: '<path d="M20 7v5h-5M4 17v-5h5M5 8a7.5 7.5 0 0 1 12-3l3 3M4 16l3 3a7.5 7.5 0 0 0 12-3"/>',
    copy: '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V3H3v13h5"/>',
    moon: '<path d="M20 14A8.5 8.5 0 0 1 10 3a9 9 0 1 0 10 11z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
    lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
    folder: '<path d="M3 7V5h6l2 2h10v12H3z"/>',
    plus: '<path d="M12 4v16M4 12h16"/>',
    inbox: '<path d="m3 14 3-9h12l3 9v5H3zM3 14h5l2 3h4l2-3h5"/>',
    file: '<path d="M5 3h9l5 5v13H5zM14 3v6h5M8 13h8m-8 4h6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    wifi: '<path d="M2 8c6-5 14-5 20 0M5 12c4-3.5 10-3.5 14 0m-11 4c2.5-2 5.5-2 8 0"/><circle cx="12" cy="20" r=".6"/>',
    alert: '<path d="m12 3 10 17H2zM12 9v5m0 3h.01"/>',
    close: '<path d="m6 6 12 12M6 18 18 6"/>',
    settings: '<path d="M3 7h8m5 0h5M3 17h3m5 0h10"/><circle cx="13.5" cy="7" r="2.5"/><circle cx="8.5" cy="17" r="2.5"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 6 0 0 1 16 0v2"/>',
    tag: '<path d="M3 3h9l9 9-9 9-9-9z"/><circle cx="8" cy="8" r="1"/>',
    circle: '<circle cx="12" cy="12" r="8"/>',
    edit: '<path d="m5 15-1 5 5-1L20 8l-4-4zM13 7l4 4"/>',
    bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
    'arrow-left': '<path d="m10 5-7 7 7 7M3 12h18"/>',
    'chevron-right': '<path d="m9 5 7 7-7 7"/>',
    'chevron-down': '<path d="m5 9 7 7 7-7"/>'
  };
  const icon = name => '<svg class="glyph" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">' + (shapes[name] || '') + '</svg>';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[ch]);
  window.mobileUI = { icon, esc };

  const items = [
    { id:'ridge', kind:'note', title:'山脊上的步行笔记', topic:'山野观察', date:'12月2日', created:'2026-12-02', time:'09:32', cover:'ridge',
      tags:['散步'], attachments:[{ name:'雾中的山脊.jpg', bytes:1652000 }],
      body:'在雾散之前出发。山径沿着竹林向上，越过最后一道弯，整条山脊才慢慢显出来。\n\n## 路上的观察\n坡度缓下来以后，视野突然变宽。从这里回看，刚走过的路像一条浅色的线。\n\n> 同一段路，走慢一点，就会看到第二层风景。\n\n## 下次带上\n- 轻便望远镜\n- 一本能摊平的小册子\n- 标记过水源的纸地图' },
    { id:'shadow', kind:'memo', title:'留住窗边那一格光', topic:'日常观察', date:'12月2日', created:'2026-12-02', time:'08:46',
      body:'早上的光刚好落在窗台和墙面之间。明天在同一个位置，再看一次阴影的长度。\n\n#日常观察' },
    { id:'architecture', kind:'note', title:'建筑里的光与影', topic:'设计手记', date:'12月1日', created:'2026-12-01', time:'20:18', cover:'light',
      tags:['光影'], attachments:[{ name:'楼梯转角.jpg', bytes:832000 }],
      body:'光从侧面穿过，台阶的边缘就有了两种颜色。把几次参观时看见的光收在一起。\n\n## 一段楼梯\n最亮的是扶手上沿。走到转角，光线突然柔下来，才注意到墙面的细纹。' },
    { id:'route', kind:'note', title:'下次散步的路线', topic:'山野观察', date:'12月1日', created:'2026-12-01', time:'17:06', collection:'drafts', tags:['散步'],
      body:'从车站北口出发，沿河岸步行到旧桥。桥头有一条小路，留到下次再走。' },
    { id:'paper', kind:'note', title:'装帧与纸张的几种搭配', topic:'设计手记', date:'11月30日', created:'2026-11-30', time:'14:20', collection:'inbox', source:'share',
      body:'在书店看到一册锁线装订的小书。把纸张和装帧的搭配留在这里，下次整理样本时再翻。' },
    { id:'rain', kind:'memo', title:'雨停后，路面比天空更亮', topic:'日常观察', date:'11月30日', created:'2026-11-30', time:'10:24', pending:'pending', tags:['日常观察'],
      body:'雨停后，路面比天空更亮。记下街角倒影的三个颜色，下次带色卡对照。' },
    { id:'locked', kind:'note', title:'十二月的私人手记', date:'11月29日', time:'19:30', locked:true },
    { id:'color', kind:'note', title:'冬日的颜色样本', topic:'设计手记', date:'11月28日', time:'16:49', cover:'grid',
      body:'在路上采集的颜色，从松针的灰绿到公园座椅的砖红。' }
  ];
  const shareQueue = [{ id:'share-steps', kind:'note', title:'旧书店里的楼梯', body:'周末去河岸书店，看看二楼的木楼梯。', source:'share', pending:'retry' }];
  const topics = ['山野观察','设计手记','日常观察'];
  const screens = [
    ['home','home','首页'],['memo','feather','Memo 时间线'],['notes','book','笔记清单'],
    ['compose','edit','快速记录'],['reader','file','笔记阅读'],['profile','user','我的与同步']
  ];
  const specs = {
    home:['首页工作台',['收藏','横滑书封定位常看的内容，点开即可阅读。'],['最近更新','笔记与 Memo 共用时间顺序，左侧图标区分形态。'],['待整理','收件箱与草稿箱固定在记录键上方。']],
    memo:['Memo 时间线',['按天回看','日期分组，时间与正文沿同一条轴排列。'],['随手记','点中央记录键写下片段，保存后即可在时间线上找到。']],
    notes:['笔记清单',['主题切换','点主题名展开选择面板，返回清单保留当前筛选。'],['内容预览','普通笔记显示摘要，加密条目仅显示标题和锁。']],
    compose:['快速记录',['Memo 与笔记','Memo 使用半屏面板，切到笔记后展开标题和正文。'],['保存去向','Memo 进入时间线，未分类笔记进入草稿箱。取消后可继续本次草稿。']],
    reader:['笔记阅读',['先读正文','标题下折叠属性，主题和更新时间按需展开。'],['阅读节奏','正文、引述和列表分别留出段距，长文用同一列滚动。']],
    profile:['我的',['同步与备份','待上传队列、云端占用和最近备份各有独立入口。'],['数据概览','四格数字随当前示例工作区变化，点开可查对应内容。'],['设置','显示与阅读偏好可即时预览。']],
    queue:['同步队列',['样例状态','通过重试、复制及模拟同步查看队列变化。']],
    topics:['选择主题',['筛选范围','选择主题后返回笔记清单，选择全部主题可清除筛选。']],
    inbox:['收件箱',['收集','集中查看收到的条目，点开可读正文。']],
    drafts:['草稿箱',['整理','在手机上新建的笔记先进入这里。']]
  };

  const $ = selector => document.querySelector(selector);
  const screen = $('#screen');
  const overlay = $('#overlay');
  const sheet = overlay.firstElementChild;
  let page = 'home';
  let tab = 'home';
  let selected = items[0];
  let topic = '';
  let modal = '';
  let mode = 'memo';
  let draft = { title:'', body:'' };
  let history = [];
  let opener;
  let noticeTimer;
  const theme = () => document.documentElement.dataset.theme;
  const queued = () => [...shareQueue, ...items.filter(item => item.pending)];
  const count = group => items.filter(item => item.collection === group).length;

  function showNotice(message) {
    clearTimeout(noticeTimer);
    $('#notice').textContent = message;
    noticeTimer = setTimeout(() => { $('#notice').textContent = ''; }, 2400);
  }
  function header(name, meta, leading = '', tool = '') {
    const pending = queued().length;
    return '<header class="app-head"><div class="app-heading">' + leading + '<h2>' + esc(name) + '</h2>' +
      '<small>' + esc(meta) + '</small></div><div class="app-tools">' + tool +
      '<button class="sync-state" data-act="queue">' + icon('cloud') + (pending ? pending + ' 项待同步' : '已同步') + '</button></div></header>';
  }
  function listRow(item, preview = false) {
    const glyph = item.locked ? 'lock' : item.kind === 'memo' ? 'feather' : 'file';
    const meta = item.locked ? '已锁定' : [item.kind === 'memo' ? 'Memo' : '笔记', item.topic || (item.collection === 'drafts' ? '草稿箱' : '')].filter(Boolean).map(esc).join(' · ');
    const subtitle = !item.locked && preview && item.body ? esc(item.body.split('\n')[0]) : meta;
    return '<button class="entry" data-entry="' + esc(item.id) + '"><span class="entry-symbol">' + icon(glyph) +
      '</span><span class="entry-text"><strong>' + esc(item.title) + '</strong><small>' + subtitle +
      '</small></span><time>' + esc(item.date === '12月2日' ? item.time : item.date) + '</time></button>';
  }
  function home() {
    const favorites = items.filter(item => item.cover);
    const covers = favorites.map(item => '<button class="book-card" data-entry="' + esc(item.id) + '"><span class="cover-paper" data-cover="' + item.cover +
      '" aria-hidden="true"></span><span class="book-caption"><small>' + esc(item.topic) + '</small><strong>' +
      esc(item.title) + '</strong></span></button>').join('');
    return header('工作台','12月2日 周三','<img class="app-mark" src="../../../src/web/public/icon.svg" alt="Menote">') + '<div class="workspace">' +
      '<section><div class="section-title"><h3>收藏</h3><span>' + favorites.length + ' 篇</span></div><div class="book-shelf">' + covers +
      '</div></section><section><div class="section-title"><h3>最近更新</h3><span>' + items.length + ' 条</span></div><div class="entries">' +
      items.map(item => listRow(item)).join('') + '</div></section></div>';
  }
  function homeDock() {
    return '<div class="home-dock">' + [['inbox','收件箱','inbox'],['drafts','草稿箱','edit']].map(([id,name,glyph]) =>
      '<button data-go="' + id + '">' + icon(glyph) + '<span>' + name + '</span><b>' + count(id) + '</b></button>').join('') + '</div>';
  }
  function browse() {
    const isNotes = page === 'notes';
    const grouped = page === 'inbox' || page === 'drafts';
    const name = { notes:'笔记', memo:'Memo', inbox:'收件箱', drafts:'草稿箱' }[page];
    const visible = items.filter(item => grouped ? item.collection === page : isNotes ? item.kind === 'note' && (!topic || (!item.locked && item.topic === topic)) : item.kind === 'memo');
    const backButton = '<button class="back-link" data-act="back" aria-label="返回首页">' + icon('arrow-left') + '</button>';
    const filter = isNotes ? '<button class="topic-filter" data-act="topics" aria-label="选择主题，当前' + esc(topic || '全部主题') +
      '"><span>' + esc(topic || '全部主题') + '</span>' + icon('chevron-down') + '</button>' : '';
    let body = '';
    if (page === 'memo') {
      let day = '';
      for (const item of visible) {
        if (day !== item.date) {
          if (day) body += '</div>';
          day = item.date;
          body += '<h3 class="day">' + esc(day) + '</h3><div class="timeline">';
        }
        body += '<button class="moment" data-entry="' + esc(item.id) + '"><time>' + esc(item.time) + '</time><span>' +
          esc(item.locked ? item.title : item.body) + '</span></button>';
      }
      if (day) body += '</div>';
    } else {
      body = '<div class="entries">' + visible.map(item => listRow(item,true)).join('') + '</div>';
    }
    return header(name,visible.length + ' 条',grouped ? backButton : '',filter) + '<div class="workspace browse">' +
      (visible.length ? body : '<p class="empty">这里暂时没有条目。</p>') + '</div>';
  }

  function renderSpecs() {
    const active = modal || page;
    const profileView = active.startsWith('profile:') && active.slice(8);
    const [title,...rows] = profileView ? [window.mobileProfile.title(profileView), ...specs.profile.slice(1)] : specs[active];
    $('#view-title').textContent = title;
    $('#view-spec').innerHTML = rows.map(([name,text]) => '<div class="spec-row"><strong>' + name + '</strong><p>' + text + '</p></div>').join('');
    $('#catalog-nav').innerHTML = screens.map(([id,glyph,name]) =>
      '<button data-demo="' + id + '"' + ((id === active || (id === 'profile' && (active === 'queue' || profileView))) ? ' aria-current="page"' : '') + '>' +
      icon(glyph) + '<span>' + name + '</span></button>').join('');
    $('.theme-btn').innerHTML = icon(theme() === 'dark' ? 'sun' : 'moon') + (theme() === 'dark' ? '浅色' : '深色');
  }
  function renderNav() {
    $('#tabbar').innerHTML = [['home','home','首页'],['memo','feather','Memo'],['compose','plus','快速记录'],['notes','book','笔记'],['profile','user','我的']].map(([id,glyph,name]) =>
      id === 'compose' ? '<button class="record" aria-label="快速记录" data-act="compose"><span>' + icon('plus') + '</span></button>' :
        '<button data-tab="' + id + '"' + (id === tab ? ' aria-current="page"' : '') + '>' + icon(glyph) + '<span>' + name + '</span></button>').join('');
  }
  function render() {
    const p = window.androidPanels;
    if (page === 'home') screen.innerHTML = home();
    else if (page === 'reader') screen.innerHTML = p.reader(selected);
    else if (page === 'profile' || page.startsWith('profile:')) screen.innerHTML = window.mobileProfile.render(page.slice(8), items, queued(), listRow);
    else if (page === 'queue') screen.innerHTML = p.queue(queued());
    else screen.innerHTML = browse();
    $('#dock').innerHTML = page === 'home' ? homeDock() : '';
    renderNav();
    renderSpecs();
  }
  function navigate(id, asTab = false) {
    const previousTop = screen.scrollTop;
    if (modal) closeModal(false);
    if (asTab) { tab = id; history = []; }
    else history.push([page,previousTop,selected]);
    page = id;
    render();
    screen.scrollTop = 0;
    screen.focus({preventScroll:true});
  }
  function goBack() {
    if (modal) return closeModal();
    const prev = history.pop();
    if (!prev) return navigate(tab,true);
    [page,,selected] = prev;
    render();
    screen.scrollTop = prev[1];
    screen.focus({preventScroll:true});
  }
  function canSave() {
    const title = draft.title.trim();
    return draft.body.length <= 32000 && !draft.body.includes('\0') && !draft.title.includes('\0') &&
      (draft.body.trim() !== '' || (mode === 'note' && title !== '' && title !== '无标题'));
  }
  function setSaveState() {
    const save = sheet.querySelector('[data-act="save"]');
    if (save) save.disabled = !canSave();
  }
  function paintModal() {
    sheet.innerHTML = modal === 'compose' ? window.androidPanels.compose(mode,draft) : window.androidPanels.topics(topics,topic);
    sheet.dataset.type = modal === 'compose' ? mode : 'topics';
    sheet.setAttribute('aria-label', modal === 'compose' ? '快速记录' : '选择主题');
    setSaveState();
  }
  const behind = [screen,$('#dock'),$('#tabbar'),$('.catalog')];
  function openModal(id) {
    opener = document.activeElement;
    modal = id;
    paintModal();
    overlay.hidden = false;
    for (const el of behind) el.inert = true;
    renderSpecs();
    sheet.focus({preventScroll:true});
  }
  function closeModal(report = true) {
    const retained = modal === 'compose' && (draft.body.trim() || draft.title.trim());
    modal = '';
    overlay.hidden = true;
    for (const el of behind) el.inert = false;
    sheet.replaceChildren();
    renderSpecs();
    (opener?.isConnected ? opener : screen).focus({preventScroll:true});
    if (report && retained) showNotice('已保留本次草稿');
  }
  function save() {
    if (!canSave()) return;
    const note = mode === 'note';
    items.unshift({id:'local-' + Date.now(), kind:mode, title:draft.title.trim() || (note ? '无标题' : draft.body.trim().split('\n')[0]),
      body:draft.body, date:'12月2日', created:'2026-12-02', time:'09:41', topic:'', collection:note ? 'drafts' : '', pending:'pending'});
    draft = {title:'',body:''};
    closeModal(false);
    render();
    showNotice(note ? '笔记已存入草稿箱' : 'Memo 已存入时间线');
  }
  function switchMode(next) {
    if (next === mode) return;
    if (next === 'memo' && draft.title.trim()) draft.body = [draft.title,draft.body].filter(Boolean).join('\n');
    draft.title = '';
    mode = next;
    paintModal();
    sheet.querySelector('[data-mode="' + mode + '"]')?.focus();
  }
  function toggleTheme() {
    document.documentElement.dataset.theme = theme() === 'dark' ? 'light' : 'dark';
    const profileSwitch = screen.querySelector('[role="switch"][data-act="theme"]');
    if (profileSwitch) profileSwitch.setAttribute('aria-checked', String(theme() === 'dark'));
    renderSpecs();
  }
  async function copyItem(id) {
    const item = queued().find(i => i.id === id);
    if (!item || item.locked) return;
    try {
      await navigator.clipboard.writeText(item.body);
      showNotice('已复制正文');
    } catch { showNotice('浏览器未允许复制正文'); }
  }
  function sync(id) {
    const targets = queued().filter(item => id ? item.id === id && item.pending === 'retry' : item.pending !== 'blocked');
    for (const item of targets) {
      item.pending = false;
      const share = shareQueue.indexOf(item);
      if (share !== -1) {
        shareQueue.splice(share, 1);
        items.unshift({...item, collection:'inbox', date:'12月2日', created:'2026-12-02', time:'09:41'});
      }
    }
    render();
    showNotice(targets.length ? '示例记录已同步' : '没有可同步的记录');
  }
  function demo(id) {
    if (id === 'compose') return openModal('compose');
    if (id === 'reader') {
      navigate('notes',true);
      selected = items.find(item => item.id === 'ridge');
      return navigate('reader');
    }
    navigate(id,true);
  }
  document.addEventListener('input', event => {
    if (event.target.id === 'compose-title') draft.title = event.target.value;
    if (event.target.id === 'compose-body') draft.body = event.target.value;
    if (modal === 'compose') setSaveState();
  });
  document.addEventListener('click', event => {
    if (event.target === overlay) return closeModal();
    const b = event.target.closest('button');
    if (!b || b.disabled) return;
    const d = b.dataset;
    if (d.entry) {
      selected = items.find(i => i.id === d.entry);
      return navigate('reader');
    }
    if (d.tab) {
      if (d.clearTag !== undefined) topic = '';
      return navigate(d.tab,true);
    }
    if (d.go) return navigate(d.go);
    if (d.profile) return navigate('profile:' + d.profile);
    if (d.demo) return demo(d.demo);
    if (d.mode) return switchMode(d.mode);
    if (d.topic !== undefined) { topic = d.topic; closeModal(false); render(); screen.scrollTop = 0; return; }
    switch (d.act) {
      case 'back': return goBack();
      case 'queue': return navigate('queue');
      case 'theme': return toggleTheme();
      case 'compose': case 'topics': return openModal(d.act);
      case 'cancel': return closeModal();
      case 'save': return save();
      case 'sync': return sync();
      case 'retry': return sync(d.id);
      case 'copy': return copyItem(d.id);
    }
  });
  document.addEventListener('change', event => {
    const field = event.target.dataset.profilePreference;
    if (field) window.mobileProfile.setPreference(field, event.target.value);
  });
  document.addEventListener('keydown', event => {
    if ($('.board').hidden || !$('.board').contains(document.activeElement)) return;
    if (event.key === 'Escape' && (modal || history.length)) { event.preventDefault(); goBack(); }
    if (!modal || !sheet.contains(document.activeElement) || event.key !== 'Tab') return;
    const focusable = [...sheet.querySelectorAll('button:not([disabled]),input,textarea')].filter(el => el.offsetWidth);
    const first = focusable[0], last = focusable.at(-1);
    if (event.shiftKey && (document.activeElement === first || document.activeElement === sheet)) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  });
  const previewTheme = new URLSearchParams(location.search).get('theme');
  if (previewTheme === 'dark' || previewTheme === 'light') document.documentElement.dataset.theme = previewTheme;
  else if (window.matchMedia('(prefers-color-scheme: dark)').matches) document.documentElement.dataset.theme = 'dark';
  render();
})();
