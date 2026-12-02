/* Static design markup is loaded by a classic script for offline file previews. */
document.getElementById("settings-preview").insertAdjacentHTML("beforebegin", `
<div class="modal" id="appearanceModal" role="presentation">
  <div class="modal-card settings-admin-card" role="dialog" aria-modal="true" aria-label="设置管理中心">
    <nav class="modal-nav settings-nav" aria-label="设置管理分类">
      <div class="mt">设置</div>
      <div class="group-label">常用</div>
      <button class="mnav is-on" data-settings-page="appearance">外观</button>
      <button class="mnav" data-settings-page="sync">同步</button>
      <button class="mnav" data-settings-page="backup">备份</button>
      <div class="group-label">内容</div>
      <button class="mnav" data-settings-page="style">样式</button>
      <button class="mnav" data-settings-page="propertyTemplates">默认属性</button>
      <button class="mnav" data-settings-page="attachments">附件</button>
      <button class="mnav" data-settings-page="recovery">恢复码</button>
      <div class="group-label">高级</div>
      <button class="mnav" data-settings-page="syncLogs">同步日志</button>
      <button class="mnav" data-settings-page="ai">AI 助手</button>
      <button class="mnav" data-settings-page="mcp">MCP 接入</button>
      <button class="mnav" data-settings-page="clipTemplates">剪藏模板</button>
      <button class="mnav" data-settings-page="plugins">插件</button>
      <div class="sp"></div><div class="acc"><span class="av">林</span><span class="nm">林<span>个人空间</span></span></div>
    </nav>
    <div class="modal-main">
      <div class="modal-body">
        <section class="settings-page is-on" data-settings-content="appearance">
          <div class="modal-hd"><div><h3>外观</h3><p>主题、版心和编辑器布局偏好，即时生效并随账号同步。</p></div><button class="icon-btn" id="modalClose" aria-label="关闭设置">×</button></div>
          <div class="settings-setting-row"><div><p class="title">界面主题</p><p class="desc">主题和深浅模式可分别选择。</p></div><div class="sel" data-sel><button type="button" class="sel-btn" aria-haspopup="listbox" aria-expanded="false"><span data-sel-value>默认</span><svg class="i sel-caret" viewBox="0 0 24 24"><path d="M7 10l5 5 5-5"/></svg></button><ul class="sel-menu" role="listbox" hidden><li role="option" aria-selected="true">默认</li><li role="option" aria-selected="false">素灰</li><li role="option" aria-selected="false">墨台</li></ul></div></div>
          <div class="settings-setting-row"><div><p class="title">属性位置</p><p class="desc">顶部显示或侧边页边注；窄屏自动回落顶部。</p></div><div class="sel" data-sel><button type="button" class="sel-btn" aria-haspopup="listbox" aria-expanded="false"><span data-sel-value>顶部</span><svg class="i sel-caret" viewBox="0 0 24 24"><path d="M7 10l5 5 5-5"/></svg></button><ul class="sel-menu" role="listbox" hidden><li role="option" aria-selected="true">顶部</li><li role="option" aria-selected="false">侧边</li></ul></div></div>
          <div class="settings-setting-row"><div><p class="title">编辑工具栏</p><p class="desc">跟随主题，或固定在顶部 / 底部。</p></div><div class="sel" data-sel><button type="button" class="sel-btn" aria-haspopup="listbox" aria-expanded="false"><span data-sel-value>跟随主题</span><svg class="i sel-caret" viewBox="0 0 24 24"><path d="M7 10l5 5 5-5"/></svg></button><ul class="sel-menu" role="listbox" hidden><li role="option" aria-selected="true">跟随主题</li><li role="option" aria-selected="false">顶部固定</li><li role="option" aria-selected="false">底部浮动</li></ul></div></div>
          <div class="settings-setting-row"><div><p class="title">字体与阅读宽度</p><p class="desc">Noto Sans SC / 系统字体；窄 / 加宽 / 撑满。</p></div><div class="sel" data-sel><button type="button" class="sel-btn" aria-haspopup="listbox" aria-expanded="false"><span data-sel-value>窄版心</span><svg class="i sel-caret" viewBox="0 0 24 24"><path d="M7 10l5 5 5-5"/></svg></button><ul class="sel-menu" role="listbox" hidden><li role="option" aria-selected="true">窄版心</li><li role="option" aria-selected="false">加宽</li><li role="option" aria-selected="false">撑满</li></ul></div></div>
          <div class="appearance-preview">
            <div class="ap-head"><b>预览</b><span>当前组合即时生效，随账号同步</span></div>
            <div class="viewport-sample desktop" aria-hidden="true">
              <div class="vs-bar"><i class="vs-logo"></i><i class="vs-crumb"></i><i class="vs-tab"></i><i class="vs-save"></i></div>
              <div class="vs-cols"><div class="vs-rail"><i></i><i class="is-on"></i><i></i><i></i></div><div class="vs-list"><i class="ttl"></i><i></i><i class="is-on"></i><i></i><i></i></div><div class="vs-paper"><i class="h"></i><i class="l"></i><i class="l"></i><i class="l short"></i><i class="l"></i></div></div>
              <div class="vs-dock"><i></i><i></i><i></i></div>
            </div>
            <div class="ap-chips"><span class="pill">默认皮肤</span><span class="pill">属性顶部</span><span class="pill">工具栏跟随主题</span><span class="pill">窄版心</span></div>
          </div>
        </section>
        <section class="settings-page" data-settings-content="sync"><div class="modal-hd"><div><h3>同步</h3><p>本地优先；同步状态、待上传队列与失败项。</p></div></div><div class="settings-state"><i class="led"></i><b>已保存，等待上传</b><span>· 2 项待上传</span></div><div class="settings-action"><button>立即同步</button><button data-settings-go="syncLogs">查看诊断日志</button></div></section>
        <section class="settings-page" data-settings-content="backup"><div class="modal-hd"><div><h3>远程备份</h3><p>管理备份目标、手动备份与快照恢复。</p></div></div><div class="settings-state"><i class="led"></i><b>备份目标已连接</b><span>上次备份：今天 09:30</span></div><div class="settings-action"><button>立即备份</button><button>管理快照</button></div><p class="desc">恢复操作会先确认目标快照与覆盖范围。</p></section>
        <section class="settings-page" data-settings-content="style"><div class="modal-hd"><div><h3>样式</h3><p>编辑全局 Markdown 渲染样式；支持预览和恢复默认。</p></div></div><div class="settings-placeholder">CSS 样式编辑器预览区<br><code>/* 全局渲染样式 */</code><div class="settings-action"><button>预览</button><button>恢复默认</button><button>保存样式</button></div></div></section>
        <section class="settings-page" data-settings-content="propertyTemplates"><div class="modal-hd"><div><h3>默认属性</h3><p>维护新建笔记使用的属性字段与默认值。</p></div></div><table class="settings-table"><thead><tr><th>属性</th><th>类型</th><th>默认值</th><th>操作</th></tr></thead><tbody><tr><td>状态</td><td>单选</td><td>草稿</td><td>编辑</td></tr><tr><td>标签</td><td>多选</td><td>空</td><td>编辑</td></tr></tbody></table><div class="settings-action"><button>＋ 添加属性</button><button>保存预设</button></div></section>
        <section class="settings-page" data-settings-content="attachments"><div class="modal-hd"><div><h3>附件管理</h3><p>查看引用位置、文件大小，并清理未引用附件。</p></div></div><table class="settings-table"><thead><tr><th>文件</th><th>大小</th><th>引用</th><th>操作</th></tr></thead><tbody><tr><td>architecture.png</td><td>1.8 MB</td><td>2 篇笔记</td><td>查看</td></tr><tr><td>未引用附件</td><td>640 KB</td><td>0</td><td>清理</td></tr></tbody></table><div class="settings-action"><button>扫描未引用附件</button></div></section>
        <section class="settings-page" data-settings-content="recovery"><div class="modal-hd"><div><h3>恢复码</h3><p>恢复码仅在首次启用加密时展示一次；明文不会保存，也不能事后查看。</p></div></div><div class="settings-state"><i class="led"></i><b>加密条目</b><span>8 篇 · 共用同一恢复码体系</span></div><div class="settings-placeholder">遗失恢复码可能导致加密内容永久不可解。恢复码轮换尚未开放；此处不提供查看明文的入口。</div></section>
        <section class="settings-page" data-settings-content="syncLogs"><div class="modal-hd"><div><h3>同步日志</h3><p>查看最近同步结果、错误原因与重试情况。</p></div></div><table class="settings-table"><thead><tr><th>时间</th><th>操作</th><th>结果</th><th>详情</th></tr></thead><tbody><tr><td>10:42</td><td>上传 2 项</td><td>失败</td><td>网络暂不可用</td></tr><tr><td>10:38</td><td>下载变更</td><td>成功</td><td>无冲突</td></tr></tbody></table><div class="settings-action"><button>重试失败项</button><button>刷新</button></div></section>
        <section class="settings-page" data-settings-content="ai"><div class="modal-hd"><div><h3>AI 助手</h3><p>配置服务提供方与请求偏好；密钥仅展示掩码。</p></div></div><div class="settings-setting-row"><div><p class="title">服务提供方</p><p class="desc">选择已配置的 AI 服务。</p></div><div class="sel" data-sel><button type="button" class="sel-btn" aria-haspopup="listbox" aria-expanded="false"><span data-sel-value>未配置</span><svg class="i sel-caret" viewBox="0 0 24 24"><path d="M7 10l5 5 5-5"/></svg></button><ul class="sel-menu" role="listbox" hidden><li role="option" aria-selected="true">未配置</li><li role="option" aria-selected="false">自定义服务</li></ul></div></div><div class="settings-placeholder">连接状态：未配置 · 凭据不在此视觉稿中展示</div></section>
        <section class="settings-page" data-settings-content="mcp"><div class="modal-hd"><div><h3>MCP 接入</h3><p>管理接入状态与权限范围。</p></div></div><table class="settings-table"><thead><tr><th>Token</th><th>权限</th><th>状态</th><th>操作</th></tr></thead><tbody><tr><td>Desktop · •••• 82F1</td><td>只读</td><td>有效</td><td>撤销</td></tr></tbody></table><div class="settings-action"><button>创建 Token</button></div></section>
        <section class="settings-page" data-settings-content="clipTemplates"><div class="modal-hd"><div><h3>剪藏模板</h3><p>编辑网页剪藏后的标题、来源与正文模板。</p></div></div><div class="settings-placeholder">模板预览：标题 / 来源链接 / 正文摘录<div class="settings-action"><button>新增模板</button><button>设为默认</button></div></div></section>
        <section class="settings-page" data-settings-content="plugins"><div class="modal-hd"><div><h3>插件</h3><p>管理已连接插件与 Raindrop 收藏导入。</p></div></div><div class="settings-state"><i class="led"></i><b>Raindrop</b><span>未连接</span></div><div class="settings-action"><button>连接 Raindrop</button><button>管理插件</button></div></section>
      </div>
      <div class="modal-foot"><span class="lf">设置即时生效 · 此处为管理流程视觉示例，非真实数据</span><div class="rt"><button class="btn btn--primary btn--sm" id="modalDone">完成</button></div></div>
    </div>
  </div>
</div>
<template id="appearanceModal_legacy">
  <div class="modal-card">
    <div class="modal-nav">
      <div class="mt">外观</div>
      <button class="mnav is-on">
        <svg class="i i--sm" viewBox="0 0 24 24"><rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M9 4.5v15"/></svg>
        布局
      </button>
      <button class="mnav">
        <svg class="i i--sm" viewBox="0 0 24 24"><circle cx="12" cy="12" r="7.5"/><path d="M12 4.5v15"/></svg>
        主题
      </button>
      <button class="mnav">
        <svg class="i i--sm" viewBox="0 0 24 24"><path d="M4 6h16M4 12h11M4 18h7"/></svg>
        阅读
      </button>
      <button class="mnav">
        <svg class="i i--sm" viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h.01M11 10h.01M15 10h.01M7 14h10"/></svg>
        快捷键
      </button>
      <div class="settings-existing-features">
        <div class="settings-feature-title">当前产品设置</div>
        <button class="mnav">同步状态与重试</button><button class="mnav">远程备份</button>
        <button class="mnav">样式编辑器</button><button class="mnav">默认属性预设</button>
        <button class="mnav">附件管理</button><button class="mnav">恢复码</button>
        <button class="mnav">同步诊断日志</button><button class="mnav">AI 助手</button>
        <button class="mnav">MCP Token 与权限</button><button class="mnav">剪藏模板</button>
        <button class="mnav">插件与 Raindrop</button>
      </div>
      <div class="sp"></div>
      <div class="acc">
        <span class="av">林</span>
        <span class="nm">林<span>个人空间</span></span>
      </div>
    </div>

    <div class="modal-main">
      <div class="modal-body">
        <div class="modal-hd">
          <div>
            <h3>布局</h3>
            <p>只换最左一条的密度。笔记清单与主区宽度不受影响。</p>
          </div>
          <button class="icon-btn" id="modalClose"><svg class="i i--sm" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
        </div>

        <div class="msec">
          <div class="msec-hd"><span class="t-label">侧边栏形态</span></div>
          <div class="opt-grid">
            <button class="opt is-on" data-rail-opt="bar">
              <div class="thumb">
                <div class="t-side" style="width:62px"><i></i><i></i><i></i><i></i><i></i><i></i></div>
                <div class="t-side" style="width:40px;background:var(--panel-bg)"><i></i><i></i><i></i><i></i></div>
                <div class="t-main"><i></i><i style="width:60%"></i></div>
              </div>
              <div class="nm">工具栏 + 清单<span class="chk"><svg class="i" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span></div>
              <div class="ds">248 完整导航：视图切换、回看、队列、树、标签。</div>
            </button>
            <button class="opt" data-rail-opt="rail">
              <div class="thumb">
                <div class="t-side" style="width:14px"><i></i><i></i><i></i><i></i></div>
                <div class="t-side" style="width:40px;background:var(--panel-bg)"><i></i><i></i><i></i><i></i></div>
                <div class="t-main"><i></i><i style="width:60%"></i></div>
              </div>
              <div class="nm">书脊 + 清单<span class="chk"><svg class="i" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span></div>
              <div class="ds">56 纯图标，悬停出提示。清单紧邻，主区最宽。</div>
            </button>
          </div>
        </div>

        <div class="msec">
          <div class="msec-hd"><span class="t-label">预设</span><span class="hint">一次改多项</span></div>
          <div class="seg-row">
            <button class="segopt" data-preset="focus">专注</button>
            <button class="segopt" data-preset="organize">整理</button>
            <button class="segopt is-on" data-preset="default">默认</button>
            <button class="segopt">自定义</button>
          </div>
        </div>

        <div class="sync-note">
          <svg class="i" viewBox="0 0 24 24"><path d="M12 3.5l7 3v6c0 4.2-3 7.3-7 8.5-4-1.2-7-4.3-7-8.5v-6z"/><path d="M8.8 12.2l2.2 2.2 4.2-4.4"/></svg>
          <span>此偏好写入<b>账号级外观设置</b>，随账号同步到其他设备。换账号互不影响，同一设备也会各自记住。</span>
        </div>
        <section class="settings-feature-catalog" aria-label="其他现有设置功能">
          <h4>其他设置功能</h4>
          <div><b>同步</b><span>本地保存状态、待上传数量、失败重试与诊断日志</span></div>
          <div><b>备份与恢复</b><span>远程目标、手动/定时备份、快照管理与恢复码</span></div>
          <div><b>内容管理</b><span>附件引用与清理、默认属性预设、全局样式编辑</span></div>
          <div><b>接入管理</b><span>AI 助手、MCP Token 权限、剪藏模板和插件/Raindrop</span></div>
        </section>
      </div>

      <div class="modal-foot">
        <span class="lf">改动即时生效 · 无「应用」等待</span>
        <div class="rt">
          <button class="btn btn--primary btn--sm" id="modalDone">完成</button>
        </div>
      </div>
    </div>
  </div>
</template>
`);
document.getElementById("settings-preview").remove();
