(() => {
  const rail = document.querySelector("aside.rail");
  const app = document.getElementById("app");
  const form = rail.querySelector(".rail-topic-form");
  const dialog = rail.querySelector(".rail-dialog");
  const body = dialog.querySelector(".rail-dialog-body");
  const tree = rail.querySelector(".sb-tree");
  const route = (action, value) => document.dispatchEvent(new CustomEvent("menote-preview-rail", { detail: { action, value } }));

  function markNavigation() {
    const mode = document.querySelector(".mode.is-on")?.dataset.mode;
    const section = document.querySelector('#panelStack [data-panel="note"] .lst-theme span')?.textContent;
    const note = document.querySelector('.mode[data-mode="note"]');
    const title = note.querySelector(".doc-title")?.textContent;
    const hasDocument = !note.querySelector(".wk-no-selection");
    rail.querySelectorAll(".sb-seg button").forEach(button => {
      const active = button.dataset.nav === (mode === "table" ? "note" : mode);
      button.classList.toggle("is-on", active);
      if (active) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });
    rail.querySelectorAll("[data-browse]").forEach(button => {
      const active = mode === "note" && button.dataset.browse === section;
      button.classList.toggle("is-on", active);
      if (active) button.setAttribute("aria-current", "location");
      else button.removeAttribute("aria-current");
    });
    rail.querySelectorAll("[data-rail-item]").forEach(button => {
      const active = mode === "note" && hasDocument && title === button.querySelector(".tt").textContent;
      if (active) button.setAttribute("aria-current", "location");
      else button.removeAttribute("aria-current");
    });
    rail.querySelectorAll(".sb-tag").forEach(tag => {
      if (mode === "note") tag.classList.toggle("is-on", section === tag.textContent.slice(1));
      const active = (mode === "memo" || mode === "note") && tag.classList.contains("is-on");
      tag.toggleAttribute("data-active",active);
      if (active) tag.setAttribute("aria-current","location");
      else tag.removeAttribute("aria-current");
    });
    rail.querySelectorAll(".sb-queue button").forEach(button => {
      const title = button.dataset.browse;
      button.setAttribute("aria-label", title + "，" + button.querySelector(".cnt").textContent + " 条");
    });
  }

  function showDirectory(action) {
    body.replaceChildren();
    const title = dialog.querySelector("h2");
    if (action === "private") {
      title.textContent = "加密空间已锁定";
      body.textContent = "此原型仅展示锁定状态，正文与附件已隐藏。";
    } else {
      title.textContent = "全部标签";
      document.dispatchEvent(new CustomEvent("menote-preview-rail", { detail: {
        action:"tags", receive(tags) {
          for (const tag of tags) {
            const button = document.createElement("button");
            button.type = "button";
            button.textContent = "#" + tag;
            button.onclick = () => { dialog.close(); route("tag", button.textContent); };
            body.append(button);
          }
        }
      }}));
    }
    dialog.showModal();
  }

  rail.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.classList.contains("rail-chevron")) {
      const children = document.getElementById(button.getAttribute("aria-controls"));
      children.hidden = !children.hidden;
      const name = button.nextElementSibling.textContent.trim();
      button.setAttribute("aria-expanded", String(!children.hidden));
      button.setAttribute("aria-label", (children.hidden ? "展开" : "收起") + name + "目录");
    }
    if (button.hasAttribute("data-rail-new-topic")) {
      form.hidden = !form.hidden;
      if (!form.hidden) form.elements.topic.focus();
    }
    if (button.dataset.railDialog) showDirectory(button.dataset.railDialog);
    if (button.dataset.railItem) route("item", button.dataset.railItem);
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    const field = form.elements.topic;
    const value = field.value.trim();
    const existing = [...tree.querySelectorAll("[data-browse]")].some(button => button.dataset.browse === value);
    if (!value || existing) {
      field.setCustomValidity(existing ? "同名主题已存在" : "请输入主题名称");
      field.reportValidity();
      return;
    }
    const template = tree.querySelector(".rail-branch .sb-row");
    const row = template.cloneNode(true);
    row.querySelector(".tt").textContent = value;
    row.dataset.browse = value;
    row.classList.remove("is-on");
    row.classList.add("rail-new-topic");
    row.removeAttribute("aria-current");
    row.onclick = () => route("collection", value);
    tree.append(row);
    form.reset();
    form.hidden = true;
    row.click();
    row.focus();
  });
  form.elements.topic.addEventListener("input", () => form.elements.topic.setCustomValidity(""));
  form.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      form.reset(); form.hidden = true;
      rail.querySelector("[data-rail-new-topic]").focus();
    }
  });

  const observer = new MutationObserver(markNavigation);
  document.querySelectorAll(".mode[data-mode]").forEach(mode => observer.observe(mode, { attributes:true, attributeFilter:["class"] }));
  document.querySelectorAll('#panelStack [data-panel="note"] .lst-theme, .mode[data-mode="note"] .doc-title, .sb-queue .cnt, #memoCount')
    .forEach(node => observer.observe(node, { childList:true, characterData:true, subtree:true }));
  new MutationObserver(() => {
    rail.querySelector(".rail-scroll").scrollTop = 0;
    form.hidden = true;
  }).observe(app, {attributes:true, attributeFilter:["data-rail"]});
  markNavigation();
})();
