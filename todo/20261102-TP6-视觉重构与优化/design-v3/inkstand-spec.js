/* Static design markup is loaded by a classic script for offline file previews. */
document.getElementById("inkstand-spec").insertAdjacentHTML("beforebegin", `
      <div class="spec-inner inkstand-spec">
        <div class="spec-eyebrow"><span class="rule"></span>Menote visual language · v3</div>
        <h1 class="spec-title">墨台 <span>/ INKSTAND</span></h1>
        <p class="spec-lede">一套围绕「纸与栏线」建立的界面语言。它不追求轻盈，而追求可读、可辨、可长期注视。以下令牌与五个视图中使用的完全一致 —— 切换明暗，整页会同步换算。</p>

        <div class="principles">
          <div class="pr">
            <div class="no">01</div>
            <h3>栏线优先于卡片</h3>
            <p>结构由 1px 线与留白建立，不用阴影堆叠浮层。阴影只留给真正脱离纸面的东西：弹层、抽屉、inspector。</p>
          </div>
          <div class="pr">
            <div class="no">02</div>
            <h3>双声部排版</h3>
            <p>衬线承担内容与标题，无衬线承担界面骨架，等宽承担数字与标识。三种字体各司其职，不互相借用。</p>
          </div>
          <div class="pr">
            <div class="no">03</div>
            <h3>朱砂只有一个用法</h3>
            <p>标记「此刻正在发生的事」：光标、当前项、选中行、未保存的动作。整屏只允许出现一到两处朱砂。</p>
          </div>
        </div>

        <section class="spec-sec">
          <div class="spec-hd">
            <span class="no">01</span><h2>色彩</h2>
            <span class="note">所有色块均绑定 CSS 变量，随主题换算</span>
          </div>

          <div class="sw-row">
            <div class="sw-row-hd"><span class="t-label">背景阶梯</span><span class="u">由深到浅，五级，每级只差 4–6 点明度</span></div>
            <div class="sw-grid">
              <div class="sw"><div class="c" style="background:var(--rail-bg)"></div><div class="sw-meta"><b>书脊</b><span>--rail-bg</span></div></div>
              <div class="sw"><div class="c" style="background:var(--panel-bg)"></div><div class="sw-meta"><b>面板</b><span>--panel-bg</span></div></div>
              <div class="sw"><div class="c" style="background:var(--canvas-bg)"></div><div class="sw-meta"><b>画布</b><span>--canvas-bg</span></div></div>
              <div class="sw"><div class="c" style="background:var(--sheet-bg)"></div><div class="sw-meta"><b>纸面</b><span>--sheet-bg</span></div></div>
              <div class="sw"><div class="c" style="background:var(--raise-bg)"></div><div class="sw-meta"><b>浮起</b><span>--raise-bg</span></div></div>
            </div>
          </div>

          <div class="sw-row">
            <div class="sw-row-hd"><span class="t-label">墨色阶梯</span><span class="u">正文永远用 ink，ink-4 只用于不可交互的标注</span></div>
            <div class="sw-grid">
              <div class="sw"><div class="c" style="background:var(--ink)"></div><div class="sw-meta"><b>主墨</b><span>--ink</span></div></div>
              <div class="sw"><div class="c" style="background:var(--ink-2)"></div><div class="sw-meta"><b>次墨</b><span>--ink-2</span></div></div>
              <div class="sw"><div class="c" style="background:var(--ink-3)"></div><div class="sw-meta"><b>辅墨</b><span>--ink-3</span></div></div>
              <div class="sw"><div class="c" style="background:var(--ink-4)"></div><div class="sw-meta"><b>淡墨</b><span>--ink-4</span></div></div>
              <div class="sw"><div class="c" style="background:var(--line-strong)"></div><div class="sw-meta"><b>强栏线</b><span>--line-strong</span></div></div>
            </div>
          </div>

          <div class="sw-row">
            <div class="sw-row-hd"><span class="t-label">语义色</span><span class="u">仅朱砂可作交互强调，其余四色只作分类标识</span></div>
            <div class="sw-grid">
              <div class="sw"><div class="c" style="background:var(--accent)"></div><div class="sw-meta"><b>朱砂</b><span>--accent</span></div></div>
              <div class="sw"><div class="c" style="background:var(--moss)"></div><div class="sw-meta"><b>苔绿</b><span>--moss</span></div></div>
              <div class="sw"><div class="c" style="background:var(--amber)"></div><div class="sw-meta"><b>琥珀</b><span>--amber</span></div></div>
              <div class="sw"><div class="c" style="background:var(--sky)"></div><div class="sw-meta"><b>天青</b><span>--sky</span></div></div>
              <div class="sw"><div class="c" style="background:var(--iris)"></div><div class="sw-meta"><b>鸢尾</b><span>--iris</span></div></div>
            </div>
          </div>
        </section>

        <section class="spec-sec">
          <div class="spec-hd">
            <span class="no">02</span><h2>字体阶梯</h2>
            <span class="note">七级，字距随字号递减</span>
          </div>
          <div class="type-list">
            <div class="type-row">
              <span class="u">Display</span><span class="s">40 / 1.20 / -25</span>
              <span class="d t-serif" style="font-size:40px;line-height:1.2;letter-spacing:-.025em;font-weight:600">墨台</span>
            </div>
            <div class="type-row">
              <span class="u">Title</span><span class="s">33 / 1.30 / -18</span>
              <span class="d t-serif" style="font-size:31px;line-height:1.3;letter-spacing:-.018em;font-weight:600">本地优先的密钥分层</span>
            </div>
            <div class="type-row">
              <span class="u">Heading</span><span class="s">20.5 / 1.40 / -12</span>
              <span class="d t-serif" style="font-size:20.5px;line-height:1.4;letter-spacing:-.012em;font-weight:600">三层密钥</span>
            </div>
            <div class="type-row">
              <span class="u">Body</span><span class="s">15.5 / 1.92 / +3</span>
              <span class="d" style="font-size:15.5px;line-height:1.92">服务端只保存密文，主密码永不离开发起设备。</span>
            </div>
            <div class="type-row">
              <span class="u">UI</span><span class="s">12.5 / 1.50 / +10</span>
              <span class="d" style="font-size:12.5px;line-height:1.5">新建记录 · 添加筛选 · 按模块分组</span>
            </div>
            <div class="type-row">
              <span class="u">Caption</span><span class="s">9.5 / 1.00 / +100</span>
              <span class="d t-label" style="font-size:9.5px">RECORDS · 状态 ≠ 已完成</span>
            </div>
            <div class="type-row">
              <span class="u">Mono</span><span class="s">10.5 / 1.50 / +40</span>
              <span class="d mono" style="font-size:10.5px;letter-spacing:.04em;color:var(--ink-2)">M3-07 · 08:42 · 62% · AES-GCM</span>
            </div>
          </div>
        </section>

        <section class="spec-sec">
          <div class="spec-hd">
            <span class="no">03</span><h2>控件状态</h2>
            <span class="note">五种状态 × 三种控件</span>
          </div>
          <div class="matrix" style="grid-template-columns:76px repeat(3,1fr)">
            <div class="mx-h"></div>
            <div class="mx-h">主按钮</div>
            <div class="mx-h">次按钮</div>
            <div class="mx-h">输入框</div>

            <div class="mx-rh">默认</div>
            <div class="mx-c"><button class="btn btn--primary btn--sm">新建</button></div>
            <div class="mx-c"><button class="demo-btn">筛选</button></div>
            <div class="mx-c"><div style="height:26px;width:88px;border:1px solid var(--line);border-radius:5px;background:var(--canvas-bg)"></div></div>

            <div class="mx-rh">悬停</div>
            <div class="mx-c"><button class="btn btn--primary btn--sm" style="background:var(--accent-ink)">新建</button></div>
            <div class="mx-c"><button class="demo-btn hv">筛选</button></div>
            <div class="mx-c"><div style="height:26px;width:88px;border:1px solid var(--line-strong);border-radius:5px;background:var(--canvas-bg)"></div></div>

            <div class="mx-rh">聚焦</div>
            <div class="mx-c"><button class="btn btn--primary btn--sm" style="box-shadow:0 0 0 3px var(--accent-soft)">新建</button></div>
            <div class="mx-c"><button class="demo-btn fo">筛选</button></div>
            <div class="mx-c"><div style="height:26px;width:88px;border:1px solid var(--accent-line);box-shadow:0 0 0 3px var(--accent-soft);border-radius:5px;background:var(--canvas-bg)"></div></div>

            <div class="mx-rh">按下</div>
            <div class="mx-c"><button class="btn btn--primary btn--sm" style="filter:brightness(.86)">新建</button></div>
            <div class="mx-c"><button class="demo-btn ac">筛选</button></div>
            <div class="mx-c"><div style="height:26px;width:88px;border:1px solid var(--line-strong);border-radius:5px;background:var(--line-faint)"></div></div>

            <div class="mx-rh">禁用</div>
            <div class="mx-c"><button class="btn btn--primary btn--sm" style="opacity:.34;box-shadow:none">新建</button></div>
            <div class="mx-c"><button class="demo-btn ds">筛选</button></div>
            <div class="mx-c"><div style="height:26px;width:88px;border:1px solid var(--line-faint);border-radius:5px;background:var(--line-faint);opacity:.5"></div></div>
          </div>
        </section>

        <section class="spec-sec">
          <div class="spec-hd">
            <span class="no">04</span><h2>微件剖面</h2>
            <span class="note">Memo 条目 · 1:1</span>
          </div>
          <div class="anatomy">
            <div class="an-card">
              <span class="an-mark" style="left:-8px;top:10px">1</span>
              <span class="an-mark" style="right:-8px;top:10px">2</span>
              <span class="an-mark" style="left:-8px;top:40px">3</span>
              <span class="an-mark" style="left:-8px;top:86px">4</span>
              <div class="memo-hd">
                <span class="memo-time">08:42</span>
                <span class="src"><svg class="i" viewBox="0 0 24 24"><rect x="7" y="3" width="10" height="18" rx="2"/></svg></span>
              </div>
              <p class="memo-text" style="font-size:13.5px">如果笔记的默认单位是「一天」而不是「一篇」，会怎样？</p>
              <div class="memo-tags" style="margin-top:8px">
                <span class="tag tag--acc"><i class="dot"></i>想法</span>
                <span class="tag tag--sky"><i class="dot"></i>产品</span>
              </div>
            </div>

            <div class="an-list">
              <div class="an-row"><span class="n">1</span><span>时间戳 —— 等宽 10.5，字距 +0.04em，辅墨色</span><span class="v">10.5 / mono</span></div>
              <div class="an-row"><span class="n">2</span><span>操作条 —— 悬停浮出，仅此时出现阴影与边框</span><span class="v">hover only</span></div>
              <div class="an-row"><span class="n">3</span><span>时间轴 —— 1px 竖线贯穿，圆点 7px、2px 内缩</span><span class="v">1px / 7px</span></div>
              <div class="an-row"><span class="n">4</span><span>标签 —— 高度 19，色点 5px，底色为语义色 8–13% 透明</span><span class="v">h 19</span></div>
              <div class="an-row"><span class="n">·</span><span>正文 —— 14.5 / 1.82，主墨色，一行不超过 42 字</span><span class="v">14.5 / 1.82</span></div>
              <div class="an-row"><span class="n">·</span><span>悬停洗色 —— 3.2% 主墨叠加，不改变布局</span><span class="v">wash 3.2%</span></div>
              <div class="an-row"><span class="n">·</span><span>日分隔 —— 上距 26，等宽 9 大写 +0.14em</span><span class="v">26 / 9</span></div>
            </div>
          </div>
        </section>

        <section class="spec-sec">
          <div class="spec-hd">
            <span class="no">05</span><h2>两种侧栏形态</h2>
            <span class="note">只换最左一条，清单与主区不变</span>
          </div>
          <div class="form-demo">
            <div class="fd">
              <div class="fd-frame">
                <div class="fd-rail"><i></i><i></i><i></i><i></i></div>
                <div class="fd-panel" style="width:98px"><i class="hd"></i><i></i><i></i><i></i></div>
                <div class="fd-main"><i></i><i class="short"></i><i></i><i class="short"></i></div>
              </div>
              <div class="fd-cap">
                <b>书脊 + 清单</b>
                <span>56 纯图标 + 264 清单。只留 logo、新建、回看、队列、账号。</span>
              </div>
            </div>
            <div class="fd">
              <div class="fd-frame">
                <div class="fd-rail" style="width:60px"><i></i><i></i><i></i><i></i><i></i></div>
                <div class="fd-panel" style="width:98px"><i class="hd"></i><i></i><i></i><i></i></div>
                <div class="fd-main"><i></i><i class="short"></i><i></i><i class="short"></i></div>
              </div>
              <div class="fd-cap">
                <b>工具栏 + 清单</b>
                <span>248 完整导航：三段切换、快速输入、回看、队列、主题树、标签。</span>
              </div>
            </div>
          </div>
          <p style="margin-top:18px;font-size:11.5px;line-height:1.8;color:var(--ink-3);max-width:700px">
            折叠时分类与标签不会消失，而是<b style="color:var(--ink-2);font-weight:500">下沉到清单栏顶部</b>：左栏收窄到图标，中栏从「纯清单」变成「分类 + 标签 + 清单」。两栏始终互补，信息总量不变；<b style="color:var(--ink-2);font-weight:500">清单栏只属于笔记视图</b>，Memo 与表格视图没有中栏。形态与 <code style="font-family:var(--font-mono);font-size:11px">appearance</code> 一并存储、随账号同步；窄屏由断点强制接管（&lt; 1024 一律抽屉），宽屏才尊重选择。
          </p>
        </section>

        <section class="spec-sec">
          <div class="spec-hd">
            <span class="no">06</span><h2>列表 + 抽屉</h2>
            <span class="note">表格不是唯一用法，这是一个可复用范式</span>
          </div>
          <div class="pat-demo">
            <div class="pat">
              <div class="n">01</div>
              <div class="t">列表保持完整</div>
              <div class="box"><div class="rows"><div class="row"></div><div class="row"></div><div class="row on"></div><div class="row"></div><div class="row"></div></div></div>
              <div class="d">列表宽度保持不变；详情浮在右侧，不挤动行内容。</div>
            </div>
            <div class="pat">
              <div class="n">02</div>
              <div class="t">抽屉从右侧展开</div>
              <div class="box">
                <div class="rows" style="flex:1.2"><div class="row"></div><div class="row"></div><div class="row on"></div><div class="row"></div><div class="row"></div></div>
                <div class="drawer" style="width:40%"><i class="hd"></i><i></i><i></i><i></i><i></i></div>
              </div>
              <div class="d">抽屉覆盖列表右侧；关闭后回到原表格位置。</div>
            </div>
            <div class="pat">
              <div class="n">03</div>
              <div class="t">就地编辑</div>
              <div class="box">
                <div class="rows" style="flex:.8"><div class="row"></div><div class="row"></div><div class="row on"></div><div class="row"></div></div>
                <div class="drawer" style="width:56%"><i class="hd"></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
              </div>
              <div class="d">属性、正文、备注都在抽屉里原位编辑，不跳页也不重排表格。</div>
            </div>
          </div>
          <p style="margin-top:18px;font-size:11.5px;line-height:1.8;color:var(--ink-3);max-width:660px">
            适用：表格行、收件箱条目、文档列表、搜索结果。宽屏从行号入口打开覆盖式详情；表格列宽不因抽屉开合变化。
          </p>
        </section>

        <section class="spec-sec">
          <div class="spec-hd">
            <span class="no">07</span><h2>布局规格</h2>
            <span class="note">可直接对照实现</span>
          </div>

          <div class="spec-rows">
            <div class="sr c5"><span class="k">工具栏</span><span class="v"><b>248</b> / <b>264</b> / <b>316</b></span><span class="c">默认 · ≥ 1280</span></div>
            <div class="sr c5"><span class="k">书脊</span><span class="v"><b>56</b> / <b>264</b> / <b>316</b></span><span class="c">用户折叠</span></div>
            <div class="sr c5"><span class="k">抽屉</span><span class="v"><b>248</b> 覆盖 / <b>264</b> / —</span><span class="c">&lt; 1024 强制</span></div>
          </div>

          <div class="spec-rows" style="margin-top:24px">
            <div class="sr c4"><span class="k">品牌行</span><span class="m">.sb-top</span><span class="m">mn-sb-top</span><span class="c">30</span></div>
            <div class="sr c4"><span class="k">视图切换</span><span class="m">.sb-seg</span><span class="m">mn-formseg</span><span class="c">24</span></div>
            <div class="sr c4"><span class="k">快速输入</span><span class="m">.sb-cap</span><span class="m">QuickComposer</span><span class="c">30</span></div>
            <div class="sr c4"><span class="k">新建</span><span class="m">.sb-new</span><span class="m">mn-btn</span><span class="c">30</span></div>
            <div class="sr c4"><span class="k">回看三格</span><span class="m">.sb-quick</span><span class="m">mn-quick</span><span class="c">32</span></div>
            <div class="sr c4"><span class="k">队列两格</span><span class="m">.sb-queue</span><span class="m">mn-queue</span><span class="c">29</span></div>
            <div class="sr c4"><span class="k">分类树</span><span class="m">.sb-tree</span><span class="m">TopicTree</span><span class="c">26 / 行</span></div>
            <div class="sr c4"><span class="k">标签</span><span class="m">.sb-tags</span><span class="m">mn-tags</span><span class="c">20</span></div>
            <div class="sr c4"><span class="k">清单头</span><span class="m">.lst-head</span><span class="m">mn-listhead</span><span class="c">44</span></div>
            <div class="sr c4"><span class="k">清单搜索</span><span class="m">.lst-search</span><span class="m">mn-listsearch</span><span class="c">28</span></div>
            <div class="sr c4"><span class="k">清单条目</span><span class="m">.lst-item</span><span class="m">mn-note-row</span><span class="c">56</span></div>
            <div class="sr c4"><span class="k">补偿块</span><span class="m">.panel-nav</span><span class="m">— 新增</span><span class="c">auto</span></div>
          </div>

          <div class="t-label" style="color:var(--ink-3);margin:24px 0 8px">形态开关</div>
          <div class="spec-rows">
            <div class="sr c4"><span class="k">属性位置</span><span class="m">data-props</span><span class="m">side | top</span><span class="c">默认 side · top 时右栏属性块隐藏</span></div>
            <div class="sr c4"><span class="k">工具栏位置</span><span class="m">data-dock</span><span class="m">top | bottom</span><span class="c">默认 top · bottom 为纸面浮动坞</span></div>
            <div class="sr c4"><span class="k">清单主题</span><span class="m">.lst-theme</span><span class="m">.menu</span><span class="c">点击弹出主题选择，浮层复用 Menu 组件</span></div>
          </div>

          <div class="t-label" style="color:var(--ink-3);margin:24px 0 8px">视图组成</div>
          <div class="spec-rows">
            <div class="sr c4"><span class="k">Memo</span><span class="m">.memo-main</span><span class="m">侧栏 + 时间流 + 工作栏</span><span class="c">无清单栏：清单栏只属于笔记视图</span></div>
            <div class="sr c4"><span class="k">表格</span><span class="m">.grid</span><span class="m">100% · min 860</span><span class="c">随主区铺满，与页头同 22px 内距；窄屏横向滚动</span></div>
            <div class="sr c4"><span class="k">文档</span><span class="m">.docbar</span><span class="m">38 · 通栏</span><span class="c">工具条铺满文档列，内容与纸面同轴（--note-balance）</span></div>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:22px;margin-top:24px">
            <div>
              <div class="t-label" style="color:var(--ink-3);margin-bottom:8px">中栏组成</div>
              <div style="font-size:11.5px;line-height:1.9;color:var(--ink-3)">
                <b style="color:var(--ink-2);font-weight:500">工具栏</b> 清单头 → 搜索 → 条目<br>
                <b style="color:var(--ink-2);font-weight:500">书脊</b> 清单头 → 分类 → 标签 → 搜索 → 条目
              </div>
            </div>
            <div>
              <div class="t-label" style="color:var(--ink-3);margin-bottom:8px">命名约定</div>
              <div style="font-size:11.5px;line-height:1.9;color:var(--ink-3)">
                <span class="mono" style="font-size:10px">sb-</span> 侧栏 ·
                <span class="mono" style="font-size:10px">pn-</span> 补偿块 ·
                <span class="mono" style="font-size:10px">lst-</span> 清单<br>
                形态开关只允许一个：<span class="mono" style="font-size:10px">data-rail="bar|rail"</span>
              </div>
            </div>
          </div>

          </section>

        <section class="spec-sec">
          <div class="spec-hd">
            <span class="no">08</span><h2>间距与圆角</h2>
            <span class="note">只允许这几档</span>
          </div>
          <div class="spec-rows">
            <div class="sr c5"><span class="k">间距</span><span class="v">4 / 8 / 12 / 16 / 20 / 24</span><span class="c">块内 4–8 · 块间 12–16 · 分区 20–24</span></div>
            <div class="sr c5"><span class="k">圆角</span><span class="v">3 / 5 / 8 / 12</span><span class="c">行内 3 · 输入与按钮 5 · 卡片 8 · 浮层 12</span></div>
            <div class="sr c5"><span class="k">字号</span><span class="v">9.5 / 11 / 12 / 13 / 15.5 / 21 / 33</span><span class="c">元信息 9.5 · 控件 11–12 · 界面正文 13 · 文档正文 15.5</span></div>
            <div class="sr c5"><span class="k">行高</span><span class="v">1.3 / 1.5 / 1.8</span><span class="c">单行控件 1.3 · 列表 1.5 · 正文 1.8</span></div>
            <div class="sr c5"><span class="k">描边</span><span class="v">1px</span><span class="c">只有一档；层级靠颜色（faint / line / strong）表达</span></div>
          </div>
          <p style="margin-top:20px;font-size:11.5px;line-height:1.8;color:var(--ink-3);max-width:720px">
            这张表是收敛目标，不是现状：目前仍有 2 / 5 / 6 / 7 的余量散落在个别 gap 与内距里（例如回看三格的 gap: 2），下一轮按此表统一清理。新增样式只允许从上表取值。
          </p>
        </section>

        <section class="spec-sec">
          <div class="spec-hd">
            <span class="no">09</span><h2>通用组件</h2>
            <span class="note">四处复用，不各自发明</span>
          </div>
          <div class="comp-grid">
            <div class="comp">
              <div class="comp-hd">下拉菜单 · Menu</div>
              <div class="comp-body">
                <div class="menu is-on" style="position:static">
                  <div class="menu-hd">切换到主题</div>
                  <button class="menu-item is-on"><span style="width:6px;height:6px;border-radius:50%;background:var(--accent)"></span>收集<span class="tail">128</span></button>
                  <button class="menu-item"><span style="width:6px;height:6px;border-radius:50%;background:var(--moss)"></span>产品<span class="tail">42</span></button>
                  <div class="menu-sep"></div>
                  <button class="menu-item"><svg class="i" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>新建主题</button>
                  <button class="menu-item danger"><svg class="i" viewBox="0 0 24 24"><path d="M5 7h14M9 7V4.5h6V7M7 7l1 13h8l1-13"/></svg>删除主题</button>
                </div>
              </div>
            </div>

            <div class="comp">
              <div class="comp-hd">回执 · Toast</div>
              <div class="comp-body" style="flex-direction:column;gap:10px">
                <div class="toast">
                  <svg class="i" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>
                  已存入收集箱 · 20:51
                  <button class="undo">撤销</button>
                  <button class="cls"><svg class="i" style="width:10px;height:10px" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
                </div>
                <div class="toast" style="border-color:var(--accent-line)">
                  <svg class="i" style="color:var(--accent)" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.2"/><path d="M12 8v5M12 16h.01"/></svg>
                  同步失败 · 已存入本地
                  <button class="undo">重试</button>
                </div>
              </div>
            </div>

            <div class="comp">
              <div class="comp-hd">空状态 · Empty</div>
              <div class="comp-body" style="padding:0">
                <div class="empty">
                  <span class="art"><svg class="i" viewBox="0 0 24 24"><path d="M4.5 5.5h15v10.5h-10l-5 4z"/></svg></span>
                  <span class="t">这里还没有内容</span>
                  <span class="d">在左侧选一个主题，或按 ⌘N 新建一篇。收件箱里的条目整理后会出现在这里。</span>
                </div>
              </div>
            </div>

            <div class="comp">
              <div class="comp-hd">确认 · Confirm</div>
              <div class="comp-body" style="padding:0">
                <div class="confirm-card" style="width:100%;border:0;box-shadow:none;background:transparent">
                  <div class="ics"><svg class="i" viewBox="0 0 24 24"><path d="M5 7h14M9 7V4.5h6V7M7 7l1 13h8l1-13"/></svg></div>
                  <h4>移到回收站？</h4>
                  <p>内容将从当前清单移除，30 天内可恢复。</p>
                  <div class="ft">
                    <button class="btn btn--sm">取消</button>
                    <button class="btn btn--danger btn--sm">删除</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <p style="margin-top:18px;font-size:11.5px;line-height:1.8;color:var(--ink-3);max-width:720px">
            四个组件共用的规则：圆角 8（浮层）· 描边 1px · 阴影只用于脱离纸面的元素 · 危险操作只用朱砂且必须二次确认。
          </p>
        </section>

        <section class="spec-sec" id="completionSpec">
          <div class="spec-hd">
            <span class="no">10</span><h2>完成态与异常态</h2>
            <span class="note">选择状态，查看明确的反馈与恢复入口</span>
          </div>
          <div class="state-lab" data-state="saved">
            <div class="state-controls" role="group" aria-label="切换界面状态">
              <button class="state-choice is-on" data-state-choice="saved" aria-pressed="true">本地已保存</button>
              <button class="state-choice" data-state-choice="offline" aria-pressed="false">离线待同步</button>
              <button class="state-choice" data-state-choice="sync-error" aria-pressed="false">同步失败</button>
              <button class="state-choice" data-state-choice="unsaved" aria-pressed="false">正文未保存</button>
              <button class="state-choice" data-state-choice="locked" aria-pressed="false">加密锁定</button>
              <button class="state-choice" data-state-choice="loading" aria-pressed="false">加载中</button>
              <button class="state-choice" data-state-choice="empty" aria-pressed="false">空清单</button>
              <button class="state-choice" data-state-choice="no-results" aria-pressed="false">无搜索结果</button>
              <button class="state-choice" data-state-choice="load-error" aria-pressed="false">加载失败</button>
              <button class="state-choice" data-state-choice="recovery" aria-pressed="false">崩溃恢复</button>
            </div>
            <div class="state-preview" aria-live="polite" aria-atomic="true">
              <div class="state-preview-head">
                <span class="state-eyebrow">界面状态样例</span>
                <span class="state-signal" id="stateSignal"><i></i><span>本地已保存</span></span>
              </div>
              <div class="state-preview-body" id="statePreviewBody">
                <div class="state-doc-icon">M</div>
                <div class="state-preview-copy">
                  <strong id="stateTitle">本地已保存</strong>
                  <p id="stateDescription">内容已写入此设备。云端同步状态独立显示，不用“已同步”替代本地保存反馈。</p>
                </div>
                <button class="state-action" id="stateAction" hidden>重试同步</button>
              </div>
              <div class="state-preview-foot" id="stateFoot">保存状态与同步状态分开呈现；离线时仍可继续编辑。</div>
            </div>
          </div>

          <div class="state-guides">
            <article class="guide-card">
              <span class="guide-index">A</span>
              <div><h3>锁定内容</h3><p>隐藏正文、属性值、摘要、附件缩略图和搜索片段；只显示允许公开的标题与加密标识。解锁入口明确说明作用范围，锁定期间不产生明文恢复副本。</p></div>
            </article>
            <article class="guide-card">
              <span class="guide-index">B</span>
              <div><h3>编辑恢复</h3><p>编辑态保留未保存提示与 Ctrl/⌘+S 反馈；离开前有未保存内容时先保存或留在当前页。崩溃恢复提示说明副本仅在本机，且加密笔记副本仍加密。</p></div>
            </article>
            <article class="guide-card">
              <span class="guide-index">C</span>
              <div><h3>菜单与焦点</h3><p>菜单支持键盘打开、方向键移动、Enter 执行、Esc 关闭；关闭后焦点回到触发按钮。对话框限制焦点在弹层内，关闭后恢复原焦点；触屏提供可见的等价入口。</p></div>
            </article>
            <article class="guide-card">
              <span class="guide-index">D</span>
              <div><h3>拖动的替代操作</h3><p>主题树重排、跨主题移动、清单归类与表格列重排，都提供键盘菜单或移动入口；拖动中显示目标位置，取消后恢复原顺序，完成后给出可撤销回执。</p></div>
            </article>
          </div>
        </section>

        <section class="spec-sec">
          <div class="spec-hd">
            <span class="no">11</span><h2>响应式与布局边界</h2>
            <span class="note">视口收缩时保持任务连续</span>
          </div>
          <div class="responsive-grid">
            <article class="viewport-card">
              <div class="viewport-meta"><b>桌面</b><span>≥ 1280</span></div>
              <div class="viewport-sample desktop" aria-hidden="true">
                <div class="vs-bar"><i class="vs-logo"></i><i class="vs-crumb"></i><i class="vs-tab"></i><i class="vs-save"></i></div>
                <div class="vs-cols"><div class="vs-rail"><i></i><i class="is-on"></i><i></i><i></i></div><div class="vs-list"><i class="ttl"></i><i></i><i class="is-on"></i><i></i><i></i><i></i></div><div class="vs-paper"><i class="h"></i><i class="l"></i><i class="l"></i><i class="l short"></i><i class="l"></i><i class="l short"></i></div></div>
                <div class="vs-dock"><i></i><i></i><i></i></div>
              </div>
              <p>完整侧栏、清单、文档同屏；纸面居中，属性和大纲占边注列。</p>
            </article>
            <article class="viewport-card">
              <div class="viewport-meta"><b>平板</b><span>768–1279</span></div>
              <div class="viewport-sample tablet" aria-hidden="true">
                <div class="vs-bar"><i class="vs-logo"></i><i class="vs-crumb"></i><i class="vs-tab"></i><i class="vs-save"></i></div>
                <div class="vs-cols"><div class="vs-rail"><i></i><i class="is-on"></i><i></i><i></i></div><div class="vs-list"><i class="ttl"></i><i></i><i class="is-on"></i><i></i><i></i><i></i></div><div class="vs-paper"><i class="h"></i><i class="l"></i><i class="l"></i><i class="l short"></i><i class="l"></i><i class="l short"></i></div></div>
                <div class="vs-dock"><i></i><i></i><i></i></div>
              </div>
              <p>侧栏转抽屉，清单与文档按当前任务切换；文档正文保留可读最小宽度。</p>
            </article>
            <article class="viewport-card">
              <div class="viewport-meta"><b>手机</b><span>&lt; 768</span></div>
              <div class="viewport-sample mobile" aria-hidden="true">
                <div class="vs-bar"><i class="vs-logo"></i><i class="vs-crumb"></i><i class="vs-tab"></i><i class="vs-save"></i></div>
                <div class="vs-cols"><div class="vs-paper"><i class="h"></i><i class="l"></i><i class="l"></i><i class="l short"></i><i class="l"></i><i class="l"></i><i class="l short"></i></div></div>
                <div class="vs-dock"><i></i><i></i><i></i></div>
              </div>
              <p>单主视图；导航、清单、属性/大纲从抽屉进入。底部工具栏避开安全区和软键盘。</p>
            </article>
          </div>
          <div class="boundary-list">
            <div><b>表格</b><span>列不压到不可读；超出视口时只在表格区横向滚动。表头与行号保持可辨，键盘焦点滚入视口。</span></div>
            <div><b>长文</b><span>纸张随正文延展；大纲高亮跟随当前章节。浮动工具坞不遮住最后一行，Esc 可退出专注模式。</span></div>
            <div><b>设置归属</b><span>主题、布局与阅读偏好按账号隔离并同步；表格列宽等设备偏好标明仅保存在本机。</span></div>
            <div><b>首页数字</b><span>样例数字只展示已有本地数据可可靠计算的数量，并标明周期；锁定内容不展示摘要或内容长度，不暗示额外的行为追踪。</span></div>
          </div>
        </section>

        <section class="spec-sec">
          <div class="spec-hd">
            <span class="no">12</span><h2>编辑器与表格覆盖</h2>
            <span class="note">把需求中的高频完成态落到画面</span>
          </div>
          <div class="coverage-grid">
            <article class="coverage-card">
              <div class="coverage-head"><span>NOTE EDITOR</span><b>写作工具保持两种常驻模式</b></div>
              <div class="coverage-modes"><span class="is-current">编辑</span><span>预览</span><span class="more-trigger">更多⌄</span></div>
              <div class="coverage-menu"><span>查看源码</span><span>版本历史</span><span>加密设置</span><span>整理到主题（未归类时）</span></div>
              <div class="paper-variants" aria-label="纸张容器关闭与开启对照">
                <div class="paper-variant"><span>连续阅读 · 默认</span><div class="paper-swatch flow"><i></i><i></i><i></i><i></i></div></div>
                <div class="paper-variant"><span>A4 纸张 · 开启</span><div class="paper-swatch a4"><i></i><i></i><i></i></div></div>
              </div>
              <div class="selection-demo"><span class="selection-text">选中文字后设色，<mark>颜色写入选区</mark>，也可清除。</span><div class="color-swatches" aria-label="示例文字色板"><i></i><i></i><i></i><i></i><i></i><i></i></div></div>
              <div class="feature-chips"><span>纸张 A4 开关</span><span>浮动大纲</span><span>选区颜色</span><span>专注 · Esc 返回</span></div>
              <p>编辑 / 预览是仅有的常驻模式。源码、版本历史、加密和归类放入“更多”；选区工具条不遮挡光标与当前选区。</p>
            </article>
            <article class="coverage-card">
              <div class="coverage-head"><span>FOCUS & OUTLINE</span><b>专注时保留编辑上下文</b></div>
              <div class="focus-preview">
                <div class="focus-bar"><span>专注写作</span><button>退出专注 · Esc</button></div>
                <div class="focus-content"><div class="focus-outline"><b>大纲</b><span>一、背景</span><span class="current">二、方案</span><span>三、结论</span></div><div class="focus-paper"><b>方案设计</b><i></i><i></i><i class="short"></i><i></i></div></div>
              </div>
              <div class="feature-chips"><span>隐藏侧栏与清单</span><span>大纲跟随滚动</span><span>Esc 返回原位置</span></div>
              <p>专注模式保留主编辑区，退出后回到原文档与滚动位置；大纲点击定位标题，并随当前章节更新。</p>
            </article>
            <article class="coverage-card">
              <div class="coverage-head"><span>TABLE</span><b>横向空间不足时仍可操作</b></div>
              <div class="mini-table-wrap" tabindex="0" aria-label="可横向滚动的表格样例">
                <div class="mini-table">
                  <div class="mini-row mini-head"><span>名称</span><span>状态</span><span>优先级</span><span>负责人</span><span>截止日期</span><span>标签</span><span>备注</span></div>
                  <div class="mini-row"><span>边界回归</span><span class="mini-pill">进行中</span><span>P1</span><span>林</span><span>11-08</span><span>安全</span><span>回归检查</span></div>
                </div>
              </div>
              <div class="feature-chips"><span>列宽拖动</span><span>列顺序拖动</span><span>行键盘编辑</span><span>窄屏横滚</span></div>
              <p>列宽和顺序变化有明确把手与焦点态；拖动之外提供键盘入口。筛选隐藏行时提示“视图已筛选”，避免误认为数据丢失。</p>
            </article>
            <article class="coverage-card">
              <div class="coverage-head"><span>HOME · LOCAL METRICS</span><b>首页数字有来源、有周期</b></div>
              <div class="metric-preview">
                <div><span>随手记</span><b>6 条</b><small>今天 · 本地创建</small></div>
                <div><span>写了</span><b>428 字</b><small>今天 · 本地内容</small></div>
                <div><span>文档</span><b>1 篇</b><small>今天 · 打开过</small></div>
                <div><span>待整理</span><b>3 条</b><small>当前收件箱</small></div>
              </div>
              <div class="metric-week"><span>近 7 天</span><i></i><i></i><i></i><i></i><i></i><i></i><i></i><b>连续 12 天</b></div>
              <p>样例数值只展示已有本地数据可可靠计算的数量；周期清楚可见。加密锁定时不显示摘要或内容长度，不增加隐式行为追踪。</p>
            </article>
          </div>
        </section>

      </div>
`);
document.getElementById("inkstand-spec").remove();
