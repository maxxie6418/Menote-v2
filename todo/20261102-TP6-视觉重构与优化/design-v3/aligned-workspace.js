/* Local examples for the interactive desktop prototype. Reloading resets the examples. */
(() => {
  const $ = (selector, parent = document) => parent.querySelector(selector);
  const all = (selector, parent = document) => [...parent.querySelectorAll(selector)];
  const byId = id => document.getElementById(id);
  const make = (tag, text, className) => {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = text;
    if (className) element.className = className;
    return element;
  };
  const items = [
    { title:'本地优先的密钥分层', time:'20:18', topic:'技术', tags:'架构 加密', featured:true, original:true, encrypted:true },
    { title:'Worker 分层约束', time:'18:42', topic:'技术', tags:'架构', body:'路由负责接收请求，业务规则集中在服务层，数据库操作统一由数据层处理。', inbox:true },
    { title:'视觉语言 v3', time:'11-03', topic:'产品', tags:'设计', body:'阅读和编辑使用相同的正文宽度。选中状态同时通过字重和底色表达。', featured:true },
    { title:'迭代计划 · M3', time:'11-02', topic:'产品', type:'table', tags:'待办', inbox:true },
    { title:'本地库迁移', time:'11-02', topic:'技术', tags:'架构', body:'迁移完成后，逐项核对记录与附件。', draft:true, inbox:false },
    { title:'核心重设计', time:'10-31', topic:'产品', tags:'设计', body:'先处理查找和快速记录，再进入需要集中注意力的长文编辑。' },
    { title:'密钥轮换流程', time:'10-29', topic:'技术', tags:'加密', body:'为每一步记录完成状态，以便中断后重新开始。', draft:true }
  ];
  const original = items[0];
  let selected = original;
  let section = '最近编辑';
  let todaySaved = 0;
  let todayWords = 0;
  let selectedTag = '';
  let selectedRange = '全部';
  const memoItems = [];
  const iconPaths = {
    note:'M6 3.5h8l4.5 4.5v12H6z M14 3.5v5h4.5 M9 13h6 M9 16h4',
    table:'M3.5 5h17v14h-17z M3.5 10h17 M10 10v9',
    memo:'M4 5h16v11H9l-5 4z M8 9h8'
  };
  function icon(type = 'note') {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('class','i');
    svg.setAttribute('aria-hidden','true');
    const path = document.createElementNS(ns,'path');
    path.setAttribute('d',iconPaths[type]);
    svg.append(path);
    return svg;
  }
  const now = () => new Intl.DateTimeFormat('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date());
  const updateClock = () => {
    const date = new Date();
    const hour = date.getHours();
    const greeting = hour < 6 ? '夜深了' : hour < 11 ? '早上好' : hour < 14 ? '中午好' : hour < 18 ? '下午好' : '晚上好';
    byId('homeDate').textContent = new Intl.DateTimeFormat('zh-CN',{year:'numeric',month:'numeric',day:'numeric',weekday:'long'}).format(date);
    byId('homeTime').textContent = now();
    byId('homeGreeting').textContent = greeting + '，林';
  };
  updateClock();
  setInterval(updateClock,30_000);

  function collection(name) {
    switch (name) {
      case '收件箱': return [...items,...memoItems].filter(item => item.inbox);
      case '草稿箱': return items.filter(item => item.draft);
      case '收藏': return items.filter(item => item.featured);
      case '回收站': return [];
      case '最近编辑': return items;
      default: return items.filter(item => item.topic === name || item.tags?.split(' ').includes(name));
    }
  }
  const listItems = new WeakMap();
  function rows(container, entries, empty = '暂无内容') {
    container.replaceChildren();
    if (!entries.length) container.append(make('p',empty,'wk-empty'));
    for (const item of entries) {
      const button = make('button',undefined,'wk-row');
      if (container.classList.contains('lst')) listItems.set(button,item);
      button.append(icon(item.type),make('span',item.title),make('small',item.time));
      button.addEventListener('click',() => openItem(item));
      container.append(button);
    }
  }
  const search = byId('homeSearch');
  function refreshHome() {
    const inbox = collection('收件箱');
    byId('inboxCount').textContent = inbox.length;
    byId('recentCount').textContent = items.length;
    rows(byId('homeInbox'),inbox.slice(0,4),'收件箱为空');
    rows(byId('homeRecent'),items.slice(0,4),'还没有最近编辑的文档');
    byId('todayMemos').textContent = 'Memo ' + (4 + todaySaved) + ' 条 · ' + (304 + todayWords) + ' 字';
    byId('updatedNotes').textContent = items.filter(item => item.time.includes(':')).length;
    $('.sb-queue .hot .cnt').textContent = inbox.length;
    $('.sb-queue button:last-child .cnt').textContent = collection('草稿箱').length;
    const term = search.value.trim().replace(/^#/,'').toLowerCase();
    byId('homeResults').hidden = !term;
    byId('homeSections').hidden = !!term;
    if (term) rows(byId('resultList'),[...items,...memoItems].filter(item => [item.title,item.body,item.topic,item.tags].join(' ').toLowerCase().includes(term)),'没有匹配的内容');
  }
  search.addEventListener('input',refreshHome);
  byId('clearSearch').onclick = () => { search.value = ''; refreshHome(); search.focus(); };
  document.addEventListener('keydown',event => {
    if ((event.ctrlKey || event.metaKey) && !event.shiftKey && event.key.toLowerCase() === 'k' && $('.mode.is-on')?.dataset.mode === 'home') {
      event.preventDefault(); search.focus(); search.select();
    }
  });

  const panel = $('[data-panel="note"]',byId('panelStack'));
  const note = $('.mode[data-mode="note"]');
  const title = $('.doc-title',note);
  const paper = $('.paper',note);
  const prose = $('.prose',paper);
  const alternative = make('div',undefined,'wk-custom-body');
  alternative.hidden = true;
  prose.after(alternative);
  const list = $('.lst',panel);
  const listSearch = $('.lst-search input',panel);
  const listHeading = $('.lst-theme span',panel);
  let edit = true;
  function markOpenNote() {
    for (const button of list.querySelectorAll('.wk-row')) {
      if (listItems.get(button) === selected) button.setAttribute('aria-current','page');
      else button.removeAttribute('aria-current');
    }
  }
  function renderList() {
    listHeading.textContent = section;
    const entries = collection(section);
    $('.lst-head > .cnt',panel).textContent = entries.length;
    const term = listSearch.value.trim().toLowerCase();
    rows(list,entries.filter(item => item.title.toLowerCase().includes(term)),term ? '没有匹配的内容' : '这里还没有内容');
    markOpenNote();
  }
  listSearch.addEventListener('input',renderList);
  function showCollection(name) {
    section = name;
    listSearch.value = '';
    renderList();
    setMode('note');
    const first = collection(name).find(item => !item.type);
    if (first) showDocument(first);
    $('.workspace',note).classList.toggle('wk-no-selection',!first);
    all('.rail [data-browse]').forEach(button => button.classList.toggle('is-on',button.dataset.browse === name));
  }
  const emptyNote = make('p','选择一条内容以查看正文','wk-no-document');
  $('.workspace',note).append(emptyNote);
  function updateDocumentInfo() {
    byId('wkNoteDate').textContent = selected.original ? '2026-10-28' : (selected.created || '2026-11-02');
    byId('wkNoteUpdated').textContent = '更新于 ' + selected.time;
    const count = (selected.original ? prose.textContent.trim().length : (selected.body || '').length).toLocaleString('zh-CN');
    byId('wkNoteChars').textContent = count + ' 字符';
    $('#wkTopCount .v').textContent = count;
    $('#wkSideCount .pv').textContent = count;
    const visibility = selected.encrypted ? '已加密 · 已解锁' : '未加密';
    $('#wkTopVisibility .v').textContent = visibility;
    $('#wkSideVisibility .pv').textContent = visibility;
    byId('wkNoteTags').textContent = (selected.tags || '').split(' ').filter(Boolean).map(tag => '#' + tag).join(' ');
  }
  function editability() {
    title.contentEditable = String(edit);
    alternative.contentEditable = String(edit);
    for (const block of all('.blk > p, .blk > h2, .blk > blockquote',prose)) block.contentEditable = String(edit);
    note.classList.toggle('wk-reading',!edit);
  }
  function refreshOutline() {
    const outline = $('#wkOutline .outline');
    outline.replaceChildren();
    const headings = selected.original ? all('h2,h3',prose) : [];
    if (!headings.length) outline.append(make('span','正文暂无标题','wk-empty'));
    for (const heading of headings) {
      const button = make('button',heading.textContent.trim());
      button.onclick = () => heading.scrollIntoView({block:'center'});
      outline.append(button);
    }
    $('#wkOutline .ns-hd .act').textContent = headings.length + ' 节';
  }
  function showDocument(item) {
    selected = item;
    markOpenNote();
    $('.workspace',note).classList.remove('wk-no-selection');
    note.classList.toggle('wk-alternative',!item.original);
    title.textContent = item.title;
    $('.doc-collection',note).textContent = item.topic || '草稿箱';
    prose.hidden = !item.original;
    alternative.hidden = !!item.original;
    alternative.textContent = item.body || '';
    editability();
    updateDocumentInfo();
    refreshOutline();
    $('.note-scroll',note).scrollTop = 0;
  }
  function openItem(item) {
    if (item.type === 'table') {
      setMode('table');
      document.dispatchEvent(new Event('menote-preview-open-table'));
      return;
    }
    if (item.type === 'memo') {
      setMode('memo');
      setMemoTag('');
      $('[data-memo-view="timeline"]').click();
      item.card.scrollIntoView({block:'center'});
      return;
    }
    showDocument(item);
    setMode('note');
  }
  function createNote(label='无标题',body='') {
    const item = {title:label,body,topic:'',tags:'',draft:true,time:now(),created:new Date().toLocaleDateString('zh-CN')};
    edit = true;
    all('.doc-mode-controls .seg button',note).forEach((button,index) => button.classList.toggle('is-on',index === 0));
    items.unshift(item);
    showCollection('草稿箱');
    showDocument(item);
    refreshHome();
    title.focus();
    const range = document.createRange();
    range.selectNodeContents(title);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  }
  title.addEventListener('input',() => {
    selected.title = title.textContent.trim() || '无标题';
    renderList(); refreshHome();
  });
  alternative.addEventListener('input',() => { selected.body = alternative.innerText; updateDocumentInfo(); });
  prose.addEventListener('input',() => { updateDocumentInfo(); refreshOutline(); });
  all('.doc-mode-controls .seg button',note).forEach((button,index) => button.addEventListener('click',() => {
    edit = index === 0;
    all('.doc-mode-controls .seg button',note).forEach(b => b.classList.toggle('is-on',b === button));
    editability();
  }));
  all('[data-create-note]').forEach(button => { button.onclick = () => createNote(); });
  $('[data-create-table]').addEventListener('click',() => {
    document.dispatchEvent(new Event('menote-preview-new-table'));
  });
  byId('importMarkdown').onclick = () => byId('markdownFiles').click();
  byId('markdownFiles').onchange = async event => {
    const files = Array.from(event.target.files || []);
    for (const file of files) {
      const body = await file.text();
      items.unshift({title:file.name.replace(/\.md$/i,''),body,topic:'',tags:'',draft:true,time:now(),created:new Date().toLocaleDateString('zh-CN')});
    }
    if (files.length) byId('homeToast').textContent = '已导入 ' + files.length + ' 篇 Markdown 笔记';
    event.target.value = '';
    refreshHome();
  };
  all('.sb-quick button, .sb-queue button').forEach(button => {
    button.dataset.browse = button.querySelector('span:not(.cnt)').textContent.trim();
  });
  all('[data-browse]').forEach(button => {button.onclick = () => showCollection(button.dataset.browse);});
  all('.sb-tree .sb-row:not([data-nav])').forEach(button => {
    const name = $('.tt',button)?.textContent;
    if (name === '产品' || name === '技术') button.onclick = () => showCollection(name);
  });
  all('.tp-item',panel).forEach(button => button.onclick = () => {
    const name = button.childNodes[1]?.textContent?.trim();
    if (name === '技术' || name === '产品') showCollection(name);
  });
  formSidebarTags();
  function formSidebarTags() {
    all('.sb-tag').forEach(link => {
      link.setAttribute('href','#');
      link.onclick = event => { event.preventDefault(); followRailTag(link.textContent); };
    });
  }
  function followRailTag(label) {
    const tag = label.replace(/^#/,'');
    if (memoItems.some(item => item.tags.split(' ').includes(tag))) {
      const same = $('.mode.is-on')?.dataset.mode === 'memo' && selectedTag === label;
      setMode('memo');
      setMemoTag(same ? '' : label);
    } else {
      const same = $('.mode.is-on')?.dataset.mode === 'note' && section === tag;
      showCollection(same ? '最近编辑' : tag);
    }
  }
  const railEntries = new Map(all('[data-rail-item]').map(button => {
    const item = items.find(entry => entry.title === button.dataset.railItem);
    return [button.dataset.railItem, { item, button }];
  }));
  title.addEventListener('input', () => {
    for (const { item, button } of railEntries.values()) {
      if (item === selected) $('.tt',button).textContent = item.title;
    }
  });
  document.addEventListener('menote-preview-rail', ({detail}) => {
    if (detail.action === 'collection') showCollection(detail.value);
    if (detail.action === 'tag') followRailTag(detail.value);
    if (detail.action === 'tags') {
      const tags = [...items,...memoItems].flatMap(item => (item.tags || '').split(' ')).filter(Boolean);
      detail.receive([...new Set(tags)]);
    }
    if (detail.action === 'item') {
      const item = railEntries.get(detail.value)?.item;
      if (item) { showCollection(item.topic); openItem(item); }
    }
  });

  const infoTabs = $('.wk-tablist[data-tabs="info"]');
  for (const group of all('.wk-tablist')) {
    const controls = all('[role="tab"]',group);
    function selectTab(active) {
      for (const control of controls) {
        const selected = control === active;
        control.setAttribute('aria-selected',String(selected));
        control.tabIndex = selected ? 0 : -1;
        byId(control.getAttribute('aria-controls')).hidden = !selected;
      }
    }
    controls.forEach((control,index) => {
      control.onclick = () => selectTab(control);
      control.onkeydown = event => {
        const next = event.key === 'ArrowRight' ? (index + 1) % controls.length : event.key === 'ArrowLeft' ? (index + controls.length - 1) % controls.length : event.key === 'Home' ? 0 : event.key === 'End' ? controls.length - 1 : -1;
        if (next < 0) return;
        event.preventDefault(); selectTab(controls[next]); controls[next].focus();
      };
    });
  }
  function applyPropertyLocation() {
    const above = byId('app').dataset.props === 'top';
    byId('btnProps').textContent = above ? '将属性移到文档侧栏' : '将属性移到正文顶部';
    if (above) {
      byId('wkProps').hidden = true;
      byId('wkOutline').hidden = false;
    } else {
      for (const tab of all('[role=tab]',infoTabs)) byId(tab.getAttribute('aria-controls')).hidden = tab.getAttribute('aria-selected') !== 'true';
    }
  }
  byId('btnProps').addEventListener('click',applyPropertyLocation);
  applyPropertyLocation();
  const dockButton = byId('btnDock');
  const updateDockLabel = () => { dockButton.textContent = byId('app').dataset.dock === 'top' ? '将编辑工具栏移到底部' : '将编辑工具栏移到顶部'; };
  dockButton.addEventListener('click',updateDockLabel);
  updateDockLabel();

  const inspector = byId('desktopInspector');
  const inspectorToggle = byId('inspectorToggle');
  const backdrop = byId('inspectorBackdrop');
  const workspace = $('.workspace',note);
  let wideOpen = true;
  let drawerOpen = false;
  let docked = false;
  function displayInspector() {
    const open = docked ? wideOpen : drawerOpen;
    const drawer = open && !docked;
    note.dataset.inspectorLayout = docked ? 'docked' : 'drawer';
    inspector.hidden = !open;
    backdrop.hidden = !drawer;
    $('.note-col',note).inert = drawer;
    inspectorToggle.setAttribute('aria-expanded',String(open));
    inspectorToggle.setAttribute('aria-label',(open ? '关闭' : '打开') + '文档侧栏');
    if (drawer) {
      inspector.setAttribute('role','dialog');
      inspector.setAttribute('aria-modal','true');
    } else {
      inspector.removeAttribute('role');
      inspector.removeAttribute('aria-modal');
    }
  }
  function openInspector(open, returnFocus = true) {
    if (docked) wideOpen = open;
    else drawerOpen = open;
    displayInspector();
    if (open && !docked) byId('inspectorClose').focus({preventScroll:true});
    if (!open && returnFocus) inspectorToggle.focus({preventScroll:true});
  }
  function fitInspector(width) {
    if (!width) return;
    const next = width >= 790;
    if (next !== docked) {
      const wasFocused = inspector.contains(document.activeElement);
      docked = next;
      drawerOpen = false;
      displayInspector();
      if (wasFocused && inspector.hidden) inspectorToggle.focus({preventScroll:true});
    } else displayInspector();
  }
  new ResizeObserver(([entry]) => fitInspector(entry.contentRect.width)).observe(workspace);
  fitInspector(workspace.clientWidth);
  inspectorToggle.onclick = () => openInspector(inspector.hidden);
  byId('inspectorClose').onclick = backdrop.onclick = () => openInspector(false);
  byId('inspectHistory').onclick = () => {
    openInspector(true);
    const versions = byId('wkVersions');
    versions.open = true;
    $('summary',versions).focus();
  };
  byId('inspectVisibility').onclick = () => {
    const above = byId('app').dataset.props === 'top';
    if (!above) {
      openInspector(true);
      $('[aria-controls="wkProps"]',infoTabs).click();
    }
    const field = byId(above ? 'wkTopVisibility' : 'wkSideVisibility');
    if (!field) return;
    field.tabIndex = -1;
    field.focus({preventScroll:true});
    field.scrollIntoView({block:'nearest'});
  };
  function documentSource() {
    if (!selected.original) return '# ' + selected.title + '\n\n' + selected.body;
    const sections = all('.blk > p,.blk > h2,.blk > blockquote,.blk .callout,.blk pre,.blk .todo,.blk table,.blk figcaption',prose);
    const blocks = sections.map(block => {
      if (block.matches('table')) {
        const lines = all('tr',block).map(row => '| ' + [...row.cells].map(cell => cell.textContent.trim()).join(' | ') + ' |');
        lines.splice(1,0,'| ' + Array(block.rows[0].cells.length).fill('---').join(' | ') + ' |');
        return lines.join('\n');
      }
      if (block.matches('pre')) return '```\n' + block.textContent.trim() + '\n```';
      const prefix = block.matches('h2') ? '## ' : block.matches('blockquote,.callout') ? '> ' : block.matches('.todo') ? '- [ ] ' : '';
      return prefix + block.textContent.trim();
    });
    return ['# ' + selected.title,...blocks].join('\n\n');
  }
  byId('inspectSource').onclick = () => {
    const dialog = byId('sourcePreview');
    $('pre',dialog).textContent = documentSource();
    dialog.showModal();
  };
  byId('exportDoc').onclick = () => {
    const link = make('a');
    const url = URL.createObjectURL(new Blob([documentSource()],{type:'text/markdown;charset=utf-8'}));
    link.href = url;
    link.download = (selected.title || '无标题') + '.md';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url),1000);
  };
  inspector.addEventListener('keydown',event => {
    if (event.key === 'Escape') { event.preventDefault(); openInspector(false); return; }
    if (docked || !drawerOpen || event.key !== 'Tab') return;
    const controls = all('button,summary,[tabindex]',inspector).filter(el => el.tabIndex >= 0 && !el.disabled && el.getClientRects().length);
    const first = controls[0], last = controls.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  });
  const togglePane = (button,pane) => {
    const opened = pane.classList.toggle('wk-open');
    button.setAttribute('aria-expanded',String(opened));
  };
  byId('workbarToggle').onclick = () => togglePane(byId('workbarToggle'),byId('desktopMemoWork'));
  document.addEventListener('keydown',event => {
    if (event.key !== 'Escape') return;
    if (byId('desktopMemoWork').classList.contains('wk-open')) {
      togglePane(byId('workbarToggle'),byId('desktopMemoWork')); byId('workbarToggle').focus();
    }
  });

  const feed = $('.feed');
  function registerMemo(card,tags,source) {
    const content = $('.memo-text',card)?.textContent.trim() || '';
    if (!content || $('.lock',card)) return;
    const stamp = $('.memo-time',card)?.textContent || now();
    const item = {type:'memo',title:content.split('\n')[0].slice(0,30),body:content,time:stamp,tags,card};
    memoItems.push(item);
    const label = $('.src',card);
    if (label) label.textContent = source;
    return item;
  }
  all('.feed > .memo').forEach((card,index) => {
    const source = card.id === 'memo-quote' ? '浏览器剪藏' : '手动记录';
    const tags = card.id === 'memo-quote' ? '摘录 书摘' : card.id === 'memo-checklist' ? '待办' : index % 2 ? '灵感' : '想法';
    registerMemo(card,tags,source);
  });
  function countVisibleMemos() {
    const gallery = $('.memo-body').classList.contains('is-gallery');
    const count = gallery ? all('.memo-gallery figure:not([hidden])').length : all('.feed > .memo:not([hidden])').length;
    const filtered = selectedTag || selectedRange !== '全部';
    byId('memoCount').textContent = (filtered ? '筛选' : '全部') + ' · ' + count + (gallery ? ' 张' : ' 条');
  }
  function setMemoTag(value) {
    selectedTag = value;
    let day;
    for (const child of feed.children) {
      if (child.classList.contains('feed-day')) { day = child; day.hidden = true; continue; }
      if (!child.classList.contains('memo')) continue;
      const item = memoItems.find(entry => entry.card === child);
      const outsideDay = selectedRange === '今天' && $('.n',day)?.textContent !== '今天';
      const outsideTag = value && !item?.tags.split(' ').includes(value.replace(/^#/,''));
      child.hidden = Boolean(outsideDay || outsideTag);
      if (!child.hidden && day) day.hidden = false;
    }
    for (const figure of all('.memo-gallery figure')) {
      const target = byId($('[data-gallery-jump]',figure).dataset.galleryJump)?.closest('.memo');
      figure.hidden = !target || target.hidden;
    }
    all('.memo-filter-tags button').forEach(button => {
      const name = button.firstChild.textContent.trim();
      button.classList.toggle('is-on',value ? name === value : name === '全部');
    });
    all('.sb-tag').forEach(link => link.classList.toggle('is-on',link.textContent === value));
    countVisibleMemos();
  }
  all('[data-memo-view]').forEach(button => button.addEventListener('click',countVisibleMemos));
  all('.memo-range-options button').forEach(button => button.addEventListener('click',() => {
    selectedRange = button.textContent;
    setMemoTag(selectedTag);
  }));
  all('.memo-filter-tags button').forEach(button => button.addEventListener('click',() => {
    const label = button.firstChild.textContent.trim();
    setMemoTag(label === '全部' ? '' : label);
  }));
  const handle = $('.wk-memo-resize');
  let start;
  function resize(width) {
    const next = Math.max(208,Math.min(384,Math.round(width)));
    $('.memo-body').style.setProperty('--wk-memo-width',next + 'px');
    handle.setAttribute('aria-valuenow',String(next));
  }
  handle.onpointerdown = event => {
    if (event.button !== 0) return;
    start = {x:event.clientX,width:byId('desktopMemoWork').offsetWidth};
    handle.setPointerCapture(event.pointerId);
  };
  handle.onpointermove = event => { if (start) resize(start.width + event.clientX - start.x); };
  handle.onlostpointercapture = () => { start = null; };
  handle.onkeydown = event => {
    const width = Number(handle.getAttribute('aria-valuenow'));
    const values = {ArrowLeft:width-16, ArrowRight:width+16, Home:208, End:384};
    if (Object.hasOwn(values,event.key)) { event.preventDefault(); resize(values[event.key]); }
  };

  const attachmentPicker = make('input');
  attachmentPicker.type = 'file';
  attachmentPicker.accept = 'image/*';
  attachmentPicker.multiple = true;
  attachmentPicker.hidden = true;
  document.body.append(attachmentPicker);
  let attachmentTarget;
  const imagesByInput = new Map();
  function attachImages(input, files) {
    const images = imagesByInput.get(input) || [];
    for (const file of files) {
      if (!file.type.startsWith('image/')) continue;
      const reference = '![' + file.name + '](attachment:' + encodeURIComponent(file.name) + ')';
      images.push({name:file.name,url:URL.createObjectURL(file),reference});
      input.value += (input.value && !input.value.endsWith('\n') ? '\n' : '') + reference;
    }
    imagesByInput.set(input,images);
    input.dispatchEvent(new Event('input'));
  }
  attachmentPicker.onchange = () => {
    if (!attachmentTarget) return;
    attachImages(attachmentTarget,attachmentPicker.files);
    attachmentPicker.value = '';
    attachmentTarget.focus();
  };
  all('[data-attach-to]').forEach(button => button.onclick = () => {
    attachmentTarget = byId(button.dataset.attachTo);
    attachmentPicker.click();
  });
  all('[data-tags-for]').forEach(button => button.onclick = () => {
    const input = byId(button.dataset.tagsFor);
    input.hidden = !input.hidden;
    button.setAttribute('aria-expanded',String(!input.hidden));
    if (!input.hidden) input.focus();
  });
  all('[data-save-from]').forEach(button => {
    const input = byId(button.dataset.saveFrom);
    input.addEventListener('paste',event => {
      const files = [...(event.clipboardData?.files || [])].filter(file => file.type.startsWith('image/'));
      if (files.length) { event.preventDefault(); attachImages(input,files); }
    });
    input.addEventListener('input',() => { button.disabled = !input.value.trim(); });
    input.addEventListener('keydown',event => {
      if (!event.isComposing && (event.ctrlKey || event.metaKey) && event.key === 'Enter') { event.preventDefault(); button.click(); }
    });
    button.onclick = () => {
      const body = input.value.trim();
      if (!body) return;
      const tagField = input === byId('homeInput') ? byId('homeTags') : input === byId('timelineInput') ? byId('timelineTags') : null;
      const card = make('article',undefined,'memo');
      const head = make('div',undefined,'memo-hd');
      head.append(make('span',now(),'memo-time'),make('span','手动记录','src'));
      let text = body;
      const images = (imagesByInput.get(input) || []).filter(image => body.includes(image.reference));
      for (const image of images) text = text.replace(image.reference,'').trim();
      card.append(head,make('p',text || images[0]?.name || body,'memo-text'));
      for (const image of images) {
        const thumbnail = make('img',undefined,'wk-memo-image');
        thumbnail.alt = image.name;
        thumbnail.src = image.url;
        card.append(thumbnail);
      }
      imagesByInput.delete(input);
      $('.feed-day',feed).after(card);
      registerMemo(card,(tagField?.value || '').replace(/[,，]/g,' '),'手动记录');
      if (tagField) tagField.value = '';
      todaySaved++;
      todayWords += body.length;
      input.value = '';
      button.disabled = true;
      byId('homeToast').textContent = '已保存 Memo';
      setMemoTag(''); refreshHome(); input.focus();
    };
  });
  setMemoTag('');
  renderList();
  showDocument(original);
  refreshHome();
})();
