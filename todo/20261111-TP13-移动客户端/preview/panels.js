(() => {
  const icon = name => window.mobileUI.icon(name);
  const esc = value => window.mobileUI.esc(String(value ?? ""));
  const stamp = item => [item.date, item.time].filter(Boolean).join(" · ");
  const kindLabel = item => item.kind === "memo" ? "Memo" : "笔记";
  const states = {
    pending: "待上传",
    sent: "已上传，待确认",
    retry: "上传失败，可重试",
    blocked: "服务器拒绝，本机已保留"
  };
  const queueState = item => item.pending === true ? "pending" : item.pending;
  const queued = items => items.filter(item => Object.hasOwn(states, queueState(item)));
  const shared = item => item.source === "share" || item.collection === "inbox";

  function returnBar(text) {
    return `<header class="panel-return">
      <button class="iconbtn" data-act="back" aria-label="返回上一页">${icon("arrow-left")}</button>
      <span>${esc(text)}</span>
    </header>`;
  }

  function inline(text) {
    // Keep sample and user-entered Markdown inert until each token has been escaped.
    const tokens = /(\x60[^\x60\n]+\x60|\*\*[^*\n]+\*\*|\[[^\]\n]+\]\(https?:\/\/[^\s)]+\))/g;
    return text.split(tokens).map(token => {
      if (token.startsWith("\x60") && token.endsWith("\x60") && token.length > 2) {
        return `<code>${esc(token.slice(1, -1))}</code>`;
      }
      if (token.startsWith("**") && token.endsWith("**") && token.length > 4) {
        return `<strong>${esc(token.slice(2, -2))}</strong>`;
      }
      const link = token.match(/^\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)$/);
      return link ? `<a href="${esc(link[2])}" target="_blank" rel="noreferrer">${esc(link[1])}</a>` : esc(token);
    }).join("");
  }

  function readingBody(markdown, stripFrontmatter) {
    const normalized = String(markdown ?? "").replace(/\r\n?/g, "\n");
    const source = stripFrontmatter ? normalized.replace(/^---\n[\s\S]*?\n---(?:\n|$)/, "") : normalized;
    const lines = source.trim().split("\n");
    const blocks = [];
    let index = 0;
    while (index < lines.length) {
      const line = lines[index++].trim();
      if (!line) continue;
      if (line.startsWith("\x60\x60\x60")) {
        const code = [];
        while (index < lines.length && !lines[index].trim().startsWith("\x60\x60\x60")) code.push(lines[index++]);
        index++;
        blocks.push(`<pre><code>${esc(code.join("\n"))}</code></pre>`);
        continue;
      }
      const heading = line.match(/^#{1,6}\s+(.+)/);
      if (heading) blocks.push(`<h3>${inline(heading[1])}</h3>`);
      else if (line.startsWith(">")) blocks.push(`<blockquote>${inline(line.replace(/^>\s?/, ""))}</blockquote>`);
      else if (/^([-*]|\d+\.)\s+/.test(line)) {
        const ordered = /^\d/.test(line);
        const prefix = ordered ? /^\d+\.\s+/ : /^[-*]\s+/;
        const rows = [line.replace(prefix, "")];
        while (index < lines.length && prefix.test(lines[index].trim())) rows.push(lines[index++].trim().replace(prefix, ""));
        const element = ordered ? "ol" : "ul";
        blocks.push(`<${element}>${rows.map(row => `<li>${inline(row)}</li>`).join("")}</${element}>`);
      } else blocks.push(`<p>${inline(line)}</p>`);
    }
    return blocks.join("") || '<p class="panel-muted">暂无正文</p>';
  }

  function reader(item) {
    const title = esc(item.title || (item.kind === "memo" ? "随记" : "无标题"));
    if (item.locked) return `${returnBar("阅读")}<article class="panel-page">
      <h1 class="panel-title">${title}</h1>
      <div class="panel-empty">${icon("lock")}<strong>此篇已加密</strong>
        <p>请在支持解锁的客户端打开。</p></div>
    </article>`;
    const note = item.kind !== "memo";
    const properties = note ? `<details class="panel-properties"><summary>
        <span>${icon("layers")}属性</span>${icon("chevron-down")}</summary>
        <dl>${item.topic ? `<dt>主题</dt><dd>${esc(item.topic)}</dd>` : ""}
          <dt>更新时间</dt><dd>${esc(stamp(item))}</dd>
          ${item.tags?.length ? `<dt>标签</dt><dd>${item.tags.map(esc).join(" · ")}</dd>` : ""}
        </dl></details>` : "";
    return `${returnBar(item.topic || kindLabel(item))}<article class="panel-page panel-reader">
      <h1 class="panel-title">${title}</h1>
      <p class="panel-byline">${icon(note ? "file" : "feather")}${kindLabel(item)}
        <span class="panel-byline-time">${esc(stamp(item))}</span></p>${properties}
      <div class="panel-prose">${readingBody(item.body, note)}</div>
    </article>`;
  }

  function profile(items) {
    const entries = queued(items);
    const shares = entries.filter(shared).length;
    const dark = document.documentElement.dataset.theme === "dark";
    return `<section class="panel-page">
      <h1 class="panel-title">我的</h1>
      <div class="panel-account"><span class="panel-tile">${icon("user")}</span>
        <span class="panel-copy"><strong>示例账户</strong><small>menote.example</small></span>
      </div>
      <section class="panel-group"><h2 class="section-title">同步</h2>
        <button class="panel-row panel-status" data-act="queue">
          <span class="panel-tile">${icon("cloud")}</span><span class="panel-copy">
            <strong>同步队列</strong><small>系统分享 ${shares} 条 · 快速记录 ${entries.length - shares} 条</small>
          </span><span class="panel-count">${entries.length}</span>${icon("chevron-right")}
        </button>
        <button class="panel-row" data-act="sync">${icon("refresh")}<span class="panel-copy">立即同步</span></button>
      </section>
      <section class="panel-group"><h2 class="section-title">外观</h2>
        <button class="panel-row" data-act="theme" role="switch" aria-checked="${dark}" aria-label="深色模式">
          ${icon("moon")}<span class="panel-copy">深色模式</span><span class="panel-switch" aria-hidden="true"></span>
        </button>
      </section>
    </section>`;
  }

  function queueRow(item) {
    const state = queueState(item);
    const failed = state === "retry" || state === "blocked";
    const id = esc(item.id);
    return `<li class="panel-queue-entry">
      <span class="panel-tile">${icon(item.locked ? "lock" : shared(item) ? "inbox" : item.kind === "memo" ? "feather" : "file")}</span>
      <div class="panel-copy"><strong>${esc(item.title || kindLabel(item))}</strong>
        <small class="${failed ? "panel-error" : ""}">${esc(states[state])}</small>
        ${failed ? `<div class="panel-actions">
          ${state === "retry" ? `<button data-act="retry" data-id="${id}">${icon("refresh")}重试</button>` : ""}
          ${!item.locked && item.body ? `<button data-act="copy" data-id="${id}">${icon("copy")}复制正文</button>` : ""}
        </div>` : ""}
      </div>
    </li>`;
  }

  function queue(items) {
    const entries = queued(items);
    const sections = [[true, "系统分享"], [false, "快速记录"]].map(([isShare, label]) => {
      const group = entries.filter(item => shared(item) === isShare);
      return group.length ? `<section class="panel-group"><h2 class="section-title">${label}</h2>
        <ul class="panel-queue-list">${group.map(queueRow).join("")}</ul></section>` : "";
    }).join("");
    return `${returnBar("我的")}<section class="panel-page">
      <h1 class="panel-title">同步队列</h1>
      ${sections || `<div class="panel-empty">${icon("check")}<strong>队列已清空</strong>
        <p>本机没有等待上传或确认的记录。</p></div>`}
    </section>`;
  }

  function topics(values, current) {
    const names = ["", ...new Set(values.filter(Boolean))];
    const rows = names.map(name => `<button class="panel-row panel-topic" data-topic="${esc(name)}" aria-pressed="${name === (current || "")}">
      ${icon(name ? "folder" : "layers")}<span class="panel-copy">${esc(name || "全部主题")}</span>
      ${name === (current || "") ? icon("check") : ""}
    </button>`).join("");
    return `<section class="panel-topics"><header class="panel-sheet-head">
      <h2>选择主题</h2><button class="iconbtn" data-act="cancel" aria-label="关闭主题筛选">${icon("close")}</button>
      </header><div class="panel-topic-list">${rows}</div></section>`;
  }

  function compose(mode, draft) {
    const note = mode === "note";
    const label = note ? "笔记" : "Memo";
    const modes = [["memo", "Memo"], ["note", "笔记"]].map(([value, text]) =>
      `<button class="panel-mode" data-mode="${value}" aria-pressed="${value === mode}">${text}</button>`).join("");
    return `<section class="panel-compose panel-compose-${note ? "note" : "memo"}" aria-label="记录${label}">
      <header class="panel-compose-head"><button data-act="cancel">取消</button>
        <div class="panel-modes" role="group" aria-label="记录类型">${modes}</div>
        <button class="panel-save" data-act="save" disabled>保存</button></header>
      <div class="panel-fields">
        ${note ? `<input id="compose-title" class="panel-compose-title" aria-label="笔记标题" placeholder="标题" maxlength="200" value="${esc(draft.title)}">` : ""}
        <textarea id="compose-body" aria-label="${label}正文" placeholder="${note ? "写下你的笔记…" : "记一笔…"}" maxlength="32000">${esc(draft.body)}</textarea>
      </div>
      <footer class="panel-compose-foot">${icon(note ? "folder" : "feather")}保存到${note ? "草稿箱" : " Memo"}</footer>
    </section>`;
  }

  window.androidPanels = { reader, profile, compose, topics, queue };
})();
