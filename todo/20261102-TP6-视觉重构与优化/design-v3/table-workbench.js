(() => {
  const root = document.querySelector(".tbl-main");
  if (!root) return;
  const find = (selector) => root.querySelector(selector);
  const fields = [
    { key: "name", label: "任务", type: "text" },
    { key: "status", label: "状态", choices: ["待开始", "进行中", "已完成"] },
    { key: "hours", label: "工时", type: "number" },
    { key: "priority", label: "优先级", choices: ["高", "中", "低"] },
    { key: "due", label: "截止", type: "date" },
    { key: "progress", label: "进度", type: "number" },
  ];
  const byKey = Object.fromEntries(fields.map(field => [field.key, field]));
  let rows = [
    ["07", "加密边界回归测试", "进行中", 6, "高", "11-06", 62],
    ["08", "表格视图行详情", "进行中", 4, "高", "11-07", 45],
    ["11", "离线队列冲突合并", "进行中", 8, "中", "11-08", 30],
    ["12", "MCP 可见性谓词", "进行中", 3, "中", "11-03", 78],
    ["14", "导出格式对比", "待开始", 2, "低", "11-11", 0],
    ["15", "快捷键面板", "待开始", 2, "低", "11-12", 0],
    ["16", "移动端手势", "待开始", 5, "中", "11-13", 0],
    ["01", "本地库 schema", "已完成", 4, "高", "11-01", 100],
    ["02", "Token 刷新", "已完成", 3, "中", "11-02", 100],
    ["03", "部署脚本", "已完成", 2, "低", "11-02", 100],
    ["04", "路由骨架", "已完成", 6, "高", "10-31", 100],
    ["05", "设计令牌", "已完成", 3, "中", "11-02", 100],
  ].map(([id, name, status, hours, priority, due, progress]) =>
    ({ id: "M3-" + id, name, status, hours, priority, due: "2026-" + due, progress }));
  let nextId = 17;
  let filter = null;
  let sort = null;
  let panel = "";
  let editingId = null;
  let multi = false;
  let selected = new Set();
  let visibleFields = fields.slice();
  let prior = null;
  let previousTrigger = null;
  let originalTable = null;
  let feedbackTimer;
  const pop = find("#tbl-pop");
  const detail = find(".tbl-detail");
  const confirm = find(".tbl-confirm");
  const symbols = {
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    name: '<path d="M4 6h16M4 12h13M4 18h8"/>',
    status: '<circle cx="12" cy="12" r="8"/>',
    hours: '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>',
    priority: '<path d="M4 19v-4m7 4V10m7 9V4"/>',
    due: '<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 10h18M8 3v4m8-4v4"/>',
    progress: '<path d="M4 12h16"/><circle cx="9" cy="12" r="3"/>',
  };
  const icon = name => '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + symbols[name] + '</svg>';
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const option = (value, label, current) => '<option value="' + esc(value) + '"' + (value === current ? ' selected' : '') + '>' + esc(label) + '</option>';
  const options = (list, current) => list.map(value => option(value, value, current)).join("");
  const fieldOptions = key => fields.map(field => option(field.key, field.label, key)).join("");
  const directions = { asc: "升序", desc: "降序" };
  const operators = { eq: "等于", gt: "大于", lt: "小于", contains: "包含" };

  function matches(row, rule) {
    if (!rule || rule.value === "") return true;
    const field = byKey[rule.key];
    if (field.type === "text") return row[rule.key].toLocaleLowerCase().includes(rule.value.toLocaleLowerCase());
    if (row[rule.key] === "") return false;
    const value = field.type === "number" ? Number(rule.value) : rule.value;
    if (rule.op === "gt") return row[rule.key] > value;
    if (rule.op === "lt") return row[rule.key] < value;
    return row[rule.key] === value;
  }
  const displayed = () => rows.filter(row => matches(row, filter));

  function orderRows(a, b, key, direction) {
    const left = a[key], right = b[key];
    if (left === right) return 0;
    if (left === "") return 1;
    if (right === "") return -1;
    const field = byKey[key];
    let value;
    if (field.choices) value = field.choices.indexOf(left) - field.choices.indexOf(right);
    else if (field.type === "number") value = left - right;
    else value = String(left).localeCompare(String(right), "zh-CN", { numeric: true });
    return direction === "asc" ? value : -value;
  }

  function remember() {
    prior = { rows: rows.map(row => ({ ...row })), sort: sort && { ...sort } };
  }

  function feedback(text, offerUndo = false) {
    clearTimeout(feedbackTimer);
    const box = find(".tbl-feedback");
    box.textContent = text;
    if (offerUndo && prior) box.insertAdjacentHTML("beforeend", '<button type="button" data-tbl-action="undo">撤销</button>');
    feedbackTimer = setTimeout(() => { box.textContent = ""; }, offerUndo ? 15000 : 3500);
  }

  function printCell(row, key) {
    if (key === "name") return '<button class="tbl-row-name" data-row="' + row.id + '"><span class="tbl-row-id">' + row.id + '</span><span>' + esc(row.name) + '</span></button>';
    if (row[key] === "") return '<span class="tbl-num">—</span>';
    if (key === "status") return '<span class="tbl-status" data-status="' + esc(row.status) + '">' + esc(row.status) + '</span>';
    if (key === "priority") return '<span class="tbl-priority" data-priority="' + esc(row.priority) + '"><i></i>' + esc(row.priority) + '</span>';
    if (key === "progress") return '<span class="tbl-progress"><meter min="0" max="100" value="' + row.progress + '"></meter>' + row.progress + '%</span>';
    return '<span class="tbl-num">' + (key === "due" ? esc(row.due.slice(5)) : row.hours + ' h') + '</span>';
  }

  function render() {
    const visible = displayed();
    const visibleIds = new Set(visible.map(row => row.id));
    selected = new Set([...selected].filter(id => visibleIds.has(id)));
    find("#tbl-count").textContent = filter ? visible.length + " / " + rows.length + " 条" : rows.length + " 条记录";
    const filterSummary = filter ? byKey[filter.key].label + " " + ({ eq: "=", gt: ">", lt: "<", contains: "含" })[filter.op] + " " + filter.value : "";
    const summaries = { filter: filterSummary, sort: sort ? byKey[sort.key].label + (sort.dir === "asc" ? " ↑" : " ↓") : "", columns: visibleFields.length === fields.length ? "" : visibleFields.length + "/" + fields.length };
    root.querySelectorAll("[data-tbl-pop]").forEach(button => {
      const value = summaries[button.dataset.tblPop];
      button.querySelector("small").textContent = value;
      button.classList.toggle("is-applied", Boolean(value));
      button.title = value || button.querySelector("span").textContent;
    });
    find('[data-tbl-action="multi"]').setAttribute("aria-pressed", String(multi));
    const bulk = find("#tbl-bulk");
    bulk.hidden = !multi;
    bulk.innerHTML = !multi ? "" : '<strong>已选 ' + selected.size + ' 行</strong><button data-tbl-action="copy"' + (!selected.size ? ' disabled' : '') + '>复制所选</button><button data-tbl-action="delete"' + (!selected.size ? ' disabled' : '') + '>删除所选</button><button data-tbl-action="multi">完成</button>';
    const selectAll = multi ? '<input type="checkbox" data-tbl-all aria-label="选择全部可见记录"' + (!visible.length ? ' disabled' : '') + '>' : '#';
    find("thead").innerHTML = '<tr><th scope="col">' + selectAll + '</th>' + visibleFields.map(field => {
      const active = sort?.key === field.key;
      return '<th scope="col" aria-sort="' + (active ? sort.dir === "asc" ? "ascending" : "descending" : "none") + '"><button data-sort-field="' + field.key + '" aria-label="按' + field.label + '排序">' + icon(field.key) + field.label + (active ? (sort.dir === "asc" ? ' ↑' : ' ↓') : '') + '</button></th>';
    }).join("") + '</tr>';
    if (multi) {
      const box = find("[data-tbl-all]");
      box.checked = visible.length > 0 && selected.size === visible.length;
      box.indeterminate = selected.size > 0 && !box.checked;
    }
    find("tbody").innerHTML = visible.map(row => {
      const index = rows.indexOf(row) + 1;
      const control = multi ? '<input type="checkbox" data-select-id="' + row.id + '" aria-label="选择 ' + esc(row.name) + '"' + (selected.has(row.id) ? ' checked' : '') + '>'
        : '<button class="tbl-row-no" data-row="' + row.id + '" aria-label="查看 ' + esc(row.name) + ' 详情">' + index + '</button>';
      return '<tr data-id="' + row.id + '" class="' + (selected.has(row.id) ? 'is-selected' : '') + '"><td>' + control + '</td>' + visibleFields.map(field => '<td data-field="' + field.key + '">' + printCell(row, field.key) + '</td>').join("") + '</tr>';
    }).join("");
    const empty = find("#tbl-empty");
    empty.hidden = visible.length > 0;
    empty.innerHTML = filter ? '<p>没有符合条件的记录</p><button class="tbl-secondary" data-tbl-action="clear-filter">清除筛选</button>' : '<p>还没有记录</p><button class="tbl-secondary" data-tbl-action="add">新建记录</button>';
  }

  const closeControl = '<button type="button" class="tbl-icon-button" data-tbl-action="close" aria-label="关闭">' + icon("close") + '</button>';
  const fieldSelect = (key, label) => '<label class="tbl-field">' + label + '<select name="field">' + fieldOptions(key) + '</select></label>';
  function filterInputs(key, rule) {
    const field = byKey[key];
    const op = rule?.op || (field.type === "text" ? "contains" : "eq");
    const value = rule?.value || "";
    const comparison = (field.type === "number" || field.type === "date")
      ? '<label class="tbl-field">条件<select name="op">' + ["eq", "gt", "lt"].map(k => option(k, operators[k], op)).join("") + '</select></label>' : "";
    const control = field.choices ? '<select name="value"><option value="">选择候选值</option>' + options(field.choices, value) + '</select>'
      : '<input name="value" type="' + (field.type === "text" ? "search" : field.type) + '" value="' + esc(value) + '" ' + (field.type === "number" ? 'step="any"' : '') + ' placeholder="输入筛选值">';
    return comparison + '<label class="tbl-field">' + (field.type === "text" ? "包含文字" : "匹配值") + control + '</label>';
  }

  function readFilter() {
    const key = pop.querySelector('[name="field"]').value;
    return { key, op: pop.querySelector('[name="op"]')?.value || (byKey[key].type === "text" ? "contains" : "eq"), value: pop.querySelector('[name="value"]').value.trim() };
  }
  function previewFilter() {
    const draft = readFilter();
    pop.querySelector(".tbl-note").textContent = rows.filter(row => matches(row, draft)).length + " / " + rows.length + " 条记录符合条件";
    pop.querySelector('[data-tbl-action="apply-filter"]').disabled = !draft.value;
  }
  function closePanel(restore = true) {
    if (!panel) return;
    const button = find('[data-tbl-pop="' + panel + '"]');
    button.setAttribute("aria-expanded", "false");
    panel = "";
    pop.hidden = true;
    if (restore) button.focus();
  }
  function openPanel(name, column) {
    closePanel(false);
    panel = name;
    find('[data-tbl-pop="' + name + '"]').setAttribute("aria-expanded", "true");
    const title = { filter: "筛选记录", sort: "排列记录", columns: "显示字段" }[name];
    const actions = (clear, apply, active) => '<div class="tbl-pop-foot">' + (active ? '<button type="button" class="tbl-quiet" data-tbl-action="clear-' + name + '">' + clear + '</button>' : '') + '<button type="button" class="tbl-secondary" data-tbl-action="close">取消</button><button type="submit" class="tbl-primary" data-tbl-action="apply-' + name + '">' + apply + '</button></div>';
    let body;
    if (name === "filter") {
      const key = filter?.key || "status";
      body = fieldSelect(key, "字段") + '<div data-filter-controls>' + filterInputs(key, filter) + '</div><p class="tbl-note" aria-live="polite"></p>' + actions("清除筛选", "应用筛选", filter);
    } else if (name === "sort") {
      const key = column || sort?.key || "due";
      body = fieldSelect(key, "排序字段") + '<label class="tbl-field">方向<select name="dir">' + Object.entries(directions).map(([value, label]) => option(value, label, sort?.dir || "asc")).join("") + '</select></label><p class="tbl-note">排序会重排全部 ' + rows.length + ' 行。清除排序标记会保留当前行序。</p>' + actions("清除标记", "应用排序", sort);
    } else {
      body = fields.map(field => {
        const checked = visibleFields.includes(field);
        return '<label class="tbl-choice"><input type="checkbox" value="' + field.key + '" data-tbl-column' + (checked ? ' checked' : '') + (checked && visibleFields.length === 1 ? ' disabled' : '') + '>' + field.label + '</label>';
      }).join("") + '<div class="tbl-pop-foot"><button type="button" class="tbl-quiet" data-tbl-action="show-all">全部显示</button><button class="tbl-secondary" type="button" data-tbl-action="close">完成</button></div>';
    }
    pop.innerHTML = '<div class="tbl-pop-head"><h2>' + title + '</h2>' + closeControl + '</div><form>' + body + '</form>';
    pop.hidden = false;
    if (name === "filter") previewFilter();
    pop.querySelector("select, input")?.focus();
  }

  function openDetail(id, trigger) {
    closePanel(false);
    previousTrigger = trigger;
    editingId = id || null;
    const row = rows.find(item => item.id === id) || { name: "", status: "待开始", hours: "", priority: "中", due: "", progress: 0 };
    const controls = fields.map(field => {
      const value = row[field.key];
      const control = field.choices ? '<select name="' + field.key + '">' + options(field.choices, value) + '</select>'
        : '<input name="' + field.key + '" type="' + field.type + '" value="' + esc(value) + '"' + (field.key === "name" ? ' required maxlength="160"' : '') + (field.key === "progress" ? ' min="0" max="100"' : '') + (field.key === "hours" ? ' min="0" step="any"' : '') + '>';
      return '<label class="tbl-field">' + field.label + control + '</label>';
    }).join("");
    detail.setAttribute("aria-label", id ? "记录详情" : "新建记录");
    detail.innerHTML = '<form><div class="tbl-detail-head"><h2>' + (id ? "记录详情" : "新建记录") + '</h2>' + closeControl + '</div>' + (id ? '<p class="tbl-detail-id">' + id + '</p>' : '') + controls + '<div class="tbl-dialog-foot">' + (id ? '<button class="tbl-quiet tbl-danger" type="button" data-tbl-action="delete-one">删除记录</button>' : '') + '<button class="tbl-secondary" type="button" data-tbl-action="close">取消</button><button class="tbl-primary" type="submit">保存</button></div></form>';
    detail.showModal();
    detail.querySelector('[name="name"]').focus();
  }

  function saveDetail() {
    const data = new FormData(detail.querySelector("form"));
    const nameInput = detail.querySelector('[name="name"]');
    if (!nameInput.value.trim()) { nameInput.setCustomValidity("请输入任务名称"); nameInput.reportValidity(); return; }
    const row = { id: editingId || (originalTable ? "R-" : "M3-") + nextId++ };
    fields.forEach(field => {
      const value = data.get(field.key).trim();
      row[field.key] = field.type === "number" && value ? Number(value) : value;
    });
    remember();
    if (editingId) rows = rows.map(existing => existing.id === editingId ? row : existing);
    else { rows.push(row); filter = null; }
    sort = null;
    render();
    detail.close();
    feedback(editingId ? "记录已更新" : "已添加一条记录", true);
  }

  let deleteIds = [];
  function confirmDelete(ids) {
    deleteIds = ids;
    confirm.setAttribute("aria-label", "确认删除");
    confirm.innerHTML = '<h2>删除 ' + ids.length + ' 条记录？</h2><p class="tbl-note">删除后可从提示中撤销。</p><div class="tbl-dialog-foot"><button class="tbl-secondary" data-tbl-action="cancel-delete">取消</button><button class="tbl-primary" data-tbl-action="confirm-delete">删除</button></div>';
    confirm.showModal();
    confirm.querySelector("button").focus();
  }

  root.addEventListener("click", async event => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.tblPop) {
      const name = button.dataset.tblPop;
      if (name === panel) closePanel();
      else openPanel(name);
      return;
    }
    if (button.dataset.sortField) { openPanel("sort", button.dataset.sortField); return; }
    if (button.dataset.row) { openDetail(button.dataset.row, button); return; }
    switch (button.dataset.tblAction) {
      case "close": if (detail.open) detail.close(); else closePanel(); break;
      case "clear-filter": filter = null; closePanel(); render(); feedback("已显示全部记录"); break;
      case "clear-sort": sort = null; closePanel(); render(); feedback("已清除排序标记，当前行序已保留"); break;
      case "show-all": visibleFields = fields.slice(); render(); openPanel("columns"); break;
      case "add": openDetail(null, button); break;
      case "multi": multi = !multi; selected.clear(); closePanel(false); render(); break;
      case "copy": {
        const text = displayed().filter(row => selected.has(row.id)).map(row => fields.map(field => row[field.key]).join("\t")).join("\n");
        try { await navigator.clipboard.writeText(text); feedback("已复制 " + selected.size + " 行"); }
        catch { feedback("浏览器未允许复制，请允许剪贴板访问后重试"); }
        break;
      }
      case "delete": confirmDelete([...selected]); break;
      case "delete-one": confirmDelete([editingId]); break;
      case "cancel-delete": confirm.close(); break;
      case "confirm-delete":
        remember();
        rows = rows.filter(row => !deleteIds.includes(row.id));
        confirm.close();
        if (detail.open) detail.close();
        render();
        feedback("已删除 " + deleteIds.length + " 条记录", true);
        break;
      case "undo":
        if (prior) { rows = prior.rows; sort = prior.sort; prior = null; render(); feedback("已撤销上次更改"); }
        break;
    }
  });

  root.addEventListener("input", event => {
    if (detail.contains(event.target) && event.target.name === "name") event.target.setCustomValidity("");
    if (panel === "filter" && pop.contains(event.target) && event.target.name !== "field") previewFilter();
  });
  root.addEventListener("change", event => {
    const target = event.target;
    if (panel === "filter" && pop.contains(target) && target.name === "field") {
      pop.querySelector("[data-filter-controls]").innerHTML = filterInputs(target.value);
      previewFilter();
    }
    if (target.matches("[data-tbl-column]")) {
      visibleFields = fields.filter(field => field.key === target.value ? target.checked : visibleFields.includes(field));
      render();
      pop.querySelectorAll("[data-tbl-column]").forEach(box => { box.disabled = box.checked && visibleFields.length === 1; });
    }
    if (target.matches("[data-tbl-all], [data-select-id]")) {
      if (target.hasAttribute("data-tbl-all")) selected = new Set(target.checked ? displayed().map(row => row.id) : []);
      else if (target.checked) selected.add(target.dataset.selectId);
      else selected.delete(target.dataset.selectId);
      const focus = target.dataset.selectId ? '[data-select-id="' + target.dataset.selectId + '"]' : '[data-tbl-all]';
      render();
      find(focus)?.focus({ preventScroll: true });
    }
  });
  root.addEventListener("submit", event => {
    event.preventDefault();
    if (detail.contains(event.target)) { saveDetail(); return; }
    if (panel === "filter") {
      const draft = readFilter();
      if (!draft.value) return;
      filter = draft;
    } else if (panel === "sort") {
      remember();
      const data = new FormData(event.target);
      sort = { key: data.get("field"), dir: data.get("dir") };
      rows.sort((a, b) => orderRows(a, b, sort.key, sort.dir));
      feedback("全部 " + rows.length + " 条记录已按" + byKey[sort.key].label + directions[sort.dir] + "排列", true);
    }
    closePanel();
    render();
  });
  document.addEventListener("pointerdown", event => {
    if (panel && !pop.contains(event.target) && !event.target.closest("[data-tbl-pop], [data-sort-field]")) closePanel(false);
  });
  document.addEventListener("keydown", event => {
    if (panel && event.key === "Escape") { event.preventDefault(); closePanel(); }
  });
  detail.addEventListener("close", () => {
    if (previousTrigger?.isConnected) previousTrigger.focus({ preventScroll: true });
    else (find('[data-row="' + editingId + '"]') || find('[data-tbl-action="add"]')).focus({ preventScroll: true });
  });

  const infoButton = find(".tbl-info-toggle");
  const info = find("#tbl-info");
  infoButton.addEventListener("click", () => {
    info.hidden = !info.hidden;
    infoButton.setAttribute("aria-expanded", String(!info.hidden));
  });

  // 首页创建的是隔离的示例表，侧栏的迭代计划保留原行序和视图偏好。
  function changeTable(create) {
    if (!create && !originalTable) return;
    closePanel(false);
    if (confirm.open) confirm.close();
    if (detail.open) detail.close();
    if (create) {
      originalTable ??= { rows, nextId, filter, sort, visibleFields, prior };
      rows = [];
      nextId = 1;
      filter = sort = prior = null;
      visibleFields = fields.slice();
    } else {
      ({ rows, nextId, filter, sort, visibleFields, prior } = originalTable);
      originalTable = null;
    }
    multi = false;
    selected.clear();
    const title = create ? "未命名表格" : "迭代计划 · M3";
    find("#tbl-title").textContent = title;
    find("#tbl-parent").textContent = create ? "草稿箱" : "产品";
    find(".tbl-scroll").setAttribute("aria-label", title + "网格");
    info.textContent = create ? "新表 · 沿用示例任务字段" : "工程与体验组 · 十一月迭代";
    info.hidden = true;
    infoButton.setAttribute("aria-expanded","false");
    find(".tbl-feedback").textContent = "";
    render();
  }
  document.addEventListener("menote-preview-new-table", () => changeTable(true));
  document.addEventListener("menote-preview-open-table", () => changeTable(false));
  document.querySelectorAll('[data-nav="table"]').forEach(button => button.addEventListener("click", () => changeTable(false)));
  render();
})();
