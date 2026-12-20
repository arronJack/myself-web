/* 生成专业化博客种子数据（多章节长文） */
const fs = require("fs");
const out = "E:/AI block/my-web/backend/src/main/resources/seed/posts.json";

const posts = [
  {
    slug: "pasm-19-layer",
    title: "从零构建认知智能体引擎：PASM 的 19 层认知栈",
    excerpt:
      "为什么放弃「一个大 Prompt」路线，转而把记忆、事实、世界模型、规划拆成可独立验证的层次？一篇讲清 PASM V2 的架构取舍、分层职责与验证方法。",
    tag: "架构",
    publishedAt: "2026-10-12",
    readMinutes: 9,
    featured: true,
    sortOrder: 0,
    body: `
<p>做智能体一年下来，我最深的体会是：<strong>「一个超长 System Prompt + 工具调用」在 Demo 阶段很香，但一旦进入真实业务，就会迅速塌方</strong>——幻觉、遗忘、无法自我纠错、行为不可解释。这四类问题不是「提示词写得不够好」，而是缺少结构。</p>
<p>PASM 的出发点，是把「认知」当成一套可以分层、可以逐层验证的系统来建，而不是一个黑箱。V2.0 我把它收敛成 19 层认知栈。</p>
<h2>为什么不用「一个大 Prompt」</h2>
<p>单层方案在真实业务里会暴露三个结构性缺陷：</p>
<ul>
<li><b>遗忘不可控</b>：上下文窗口一满，早期关键事实被挤掉，且没有任何机制保证它回来。</li>
<li><b>不可解释</b>：出错时无法定位是「没记住」「记错了」还是「推理错了」。</li>
<li><b>不可回归</b>：改一处提示词，可能同时影响十种行为，无法做单元测试。</li>
</ul>
<p>把认知拆层，本质是<strong>把「运气」换成「结构」</strong>：每一层有明确输入输出，可以单独测、单独换。</p>
<h2>19 层怎么分组</h2>
<table>
<thead><tr><th>分组</th><th>典型层</th><th>职责</th></tr></thead>
<tbody>
<tr><td>感知与编码</td><td>输入归一、意图识别、状态编码</td><td>把对话 / 文档 / 观测编码成统一心智状态</td></tr>
<tr><td>记忆与事实</td><td>工作记忆、长期记忆、向量记忆、事实层</td><td>记住什么、忘掉什么、关键事实如何直查</td></tr>
<tr><td>世界模型与规划</td><td>世界模型、规划器、推演轨迹</td><td>在「脑内」推演，而不是盲试工具</td></tr>
<tr><td>执行与守卫</td><td>动作池、回复模板、BoundaryGuard</td><td>安全兜底、一致性校验、输出成形</td></tr>
</tbody>
</table>
<h2>事实层：关键事实走标签直查</h2>
<p>最容易出事故的是「用户明确说过的事，下次又忘了」。所以我把关键事实单独抽成一层，用标签直查而不是语义检索，命中率可以做到接近 100%。</p>
<pre><code class="language-python"># 事实层：标签直查，不参与向量召回竞争
FACT_TAGS = {"allergy", "medication", "grade", "deadline"}

def recall_fact(state, tag):
    return state.fact_store.get(tag, default=None)
</code></pre>
<p>向量检索擅长「相似」，但它不保证「必现」。把「必现」的事实从相似度竞争里拿出来，是这套架构最关键的一刀。</p>
<h2>每层可独立验证</h2>
<p>分层真正的收益在验证：事实层有 selftest，记忆路由有回归用例，规划器有可重放的推演轨迹。我可以<strong>在不碰上层的情况下</strong>，单独回答「记忆会不会丢」「情绪会不会漂」「行为会不会僵化」。</p>
<blockquote>与其赌一个模型变强，不如把认知拆解成可验证的层次，让「可靠」成为结构属性，而不是运气。</blockquote>
<p>这也是我后来能把它复用到教育、客服、游戏 NPC 等场景的原因：换的是领域知识和动作池，底层认知结构不动。</p>
`
  },
  {
    slug: "local-llm-slow",
    title: "本地大模型为什么「变慢」：一次 Ollama 性能诊疗实录",
    excerpt:
      "显存装不下、思考链偷跑、冷加载——三个让本地模型从 16 tok/s 掉到 6 tok/s 的真凶，以及一套可复用的定位与调优清单。",
    tag: "性能",
    publishedAt: "2026-09-18",
    readMinutes: 7,
    featured: false,
    sortOrder: 1,
    body: `
<p>BlackWarrior 早期接入本地 Ollama 时，首问要等一分钟，生成只有 6 tok/s。用户不会关心「模型多大」，只会觉得「你这软件卡」。我按「先量再改」的原则做了一轮系统诊断。</p>
<h2>先量再改：三组指标</h2>
<table>
<thead><tr><th>指标</th><th>调优前</th><th>调优后</th></tr></thead>
<tbody>
<tr><td>首问延迟</td><td>约 60s</td><td>&lt; 2s（预热后）</td></tr>
<tr><td>生成速度</td><td>约 6 tok/s</td><td>约 16 tok/s</td></tr>
<tr><td>显存占用</td><td>溢出，部分层走 CPU</td><td>稳定在显存内</td></tr>
</tbody>
</table>
<h2>真凶一：显存装不下，悄悄走 CPU 卸载</h2>
<p>模型权重 + KV cache 超过显存后，Ollama 会把部分层卸载到内存，速度直接腰斩，而且日志不一定显眼。</p>
<pre><code class="language-bash">nvidia-smi            # 看显存占用与是否有进程溢出
ollama ps             # 看模型是否 100% GPU
</code></pre>
<p>对策：换更小的量化版本、缩短上下文、限制并发，确保 <code>ollama ps</code> 显示 100% GPU。</p>
<h2>真凶二：思考链在「非推理模型」上也偷跑</h2>
<p>有些客户端默认塞一段很长的思维链前缀，普通模型也会跟着啰嗦，token 数暴涨。显式约束输出长度与格式后，响应立刻变短变快。</p>
<h2>真凶三：冷加载</h2>
<p>进程没常驻时，首个请求要现场 mmap 权重。改成常驻 + 启动预热一次，首问从 60s 降到 2s 内。</p>
<h2>调优清单</h2>
<ul>
<li><b>量化</b>：优先 q4_K_M，显存吃紧再降 q4_0。</li>
<li><b>上下文</b>：按场景裁剪，不要默认拉满。</li>
<li><b>并发</b>：本地单卡建议 num_parallel=1。</li>
<li><b>预热</b>：启动后先发一个空请求，把权重映射进显存。</li>
<li><b>度量</b>：把首问延迟、tok/s、显存写进监控，别靠体感。</li>
</ul>
<blockquote>本地模型的「慢」几乎都能归因到资源与配置，不是模型本身不行。</blockquote>
`
  },
  {
    slug: "ai-study-agent",
    title: "做一款多租户 AI 学习系统：学生专属智能体怎么落地",
    excerpt:
      "霖云智学的四个核心设计决策：一人一智能体、五端 RBAC、OCR 批改管线、考试预测 v2 三源融合，以及数据飞轮如何反哺画像。",
    tag: "产品",
    publishedAt: "2026-08-22",
    readMinutes: 8,
    featured: true,
    sortOrder: 2,
    body: `
<p>霖云智学（学习网）是我把 PASM 思路用到教育场景的一次完整落地。教育场景的难点不在「生成一道题」，而在<strong>多租户、多角色、长期陪伴与可信评估</strong>。</p>
<h2>一人一智能体</h2>
<p>每个学生自动实例化一个专属智能体，记住他的学科、进度、错题与偏好，而不是共用一个通用助教。这样「因材施教」才有载体：智能体的记忆就是学生的学情档案。</p>
<h2>五端门户与 RBAC</h2>
<table>
<thead><tr><th>端</th><th>核心职责</th></tr></thead>
<tbody>
<tr><td>学生端</td><td>学习程序、题库作业、错题本、智能体对话</td></tr>
<tr><td>家长端</td><td>学情报告、考试预测、习惯反馈</td></tr>
<tr><td>教师端</td><td>布置作业、批改复核、班级分析</td></tr>
<tr><td>校管端</td><td>学校级租户配置、教师与学生管理</td></tr>
<tr><td>超管端</td><td>多学校多租户、平台配置</td></tr>
</tbody>
</table>
<p>鉴权用 JWT + RBAC，租户 ID 贯穿所有查询，避免跨校数据串读。</p>
<h2>OCR 拍照批改管线</h2>
<ol>
<li>拍照上传 → 图像预处理（纠偏、增强）。</li>
<li>OCR 识别 → 结构化抽取题号与答案。</li>
<li>客观题自动判分，主观题走 AI 预批改 + 教师复核。</li>
<li>结果写回作业与错题本，触发画像更新。</li>
</ol>
<h2>考试预测 v2：三源融合</h2>
<p>只靠历史分数预测很脆弱。v2 把<strong>成绩序列 + 学生画像特征 + 学习习惯</strong>三源融合，输出不仅是分数预测，还有可执行的备考建议。</p>
<h2>信奥 OJ 与数据飞轮</h2>
<p>信奥 OJ 用本地 C++ 判题，支持 AC / WA / TLE / RE / CE。作答、浏览、对话、提交全链路埋点（StudyLog），反哺画像与量化分析引擎，形成「越用越懂学生」的飞轮。</p>
<blockquote>教育产品的护城河不是模型，而是长期、结构化、可解释的学情数据。</blockquote>
`
  },
  {
    slug: "pasm-pypi-release",
    title: "把智能体变成 pip 包：pasm-skills / pasm-agents 的发布流水线",
    excerpt:
      "基座与成品分离、entry points 自动发现、三包版本对齐与发布清单——把「别人下载基座就能造智能体」真正做成工程能力。",
    tag: "工程",
    publishedAt: "2026-07-15",
    readMinutes: 6,
    featured: false,
    sortOrder: 3,
    body: `
<p>为了让「别人下载基座就能造自己的智能体」，我把 PASM 拆成了三个可独立发布的 PyPI 包。关键不是打包本身，而是<strong>分层契约</strong>。</p>
<h2>三包分层</h2>
<table>
<thead><tr><th>包</th><th>角色</th><th>安装方式</th></tr></thead>
<tbody>
<tr><td><code>pasm-skills</code></td><td>基座 SDK（BaseAgent + 认知能力）</td><td><code>pip install pasm-skills</code></td></tr>
<tr><td><code>pasm-agents</code></td><td>成品智能体集，依赖基座</td><td><code>pip install pasm-agents</code></td></tr>
<tr><td><code>pasm-framework</code></td><td>应用框架（防腐层），统一 Engine API</td><td><code>pip install pasm-framework</code></td></tr>
</tbody>
</table>
<h2>entry points 自动发现</h2>
<p>成品装完不需要手动注册，基座通过 entry points 自动发现：</p>
<pre><code class="language-toml">[project.entry-points."pasm.agents"]
npc = "pasm_agents.npc:NPCAgent"
tutor = "pasm_agents.tutor:TutorAgent"
companion = "pasm_agents.companion:CompanionAgent"
</code></pre>
<h2>版本对齐与发布清单</h2>
<ul>
<li>基座与成品版本号对齐，一眼看出配套关系。</li>
<li>本地 <code>python -m build</code> + <code>twine check</code> 通过后再上传。</li>
<li>先发基座，再发成品，最后验证干净环境能发现 N 个智能体。</li>
<li>发布后核验 PyPI 页面与 <code>pip install</code> 实际可用。</li>
</ul>
<h2>踩过的坑</h2>
<p>Gitee 建仓「传 private:false 仍建私库、空仓不能改公开」，以及 Release 附件 1GB 配额超限——这些都固化进了发布检查清单，现在发版基本一次过。</p>
<blockquote>可安装、可发现、可组合，才算真正的「生态」，而不是一堆仓库。</blockquote>
`
  },
  {
    slug: "jusuo-microservice",
    title: "把 Laravel 单体重构成 Spring Cloud：居索平台的绞杀者之路",
    excerpt:
      "3226 条路由映射、不合理点清单、JDK17 + Nacos + Gateway 的十服务拆分，以及「先试点再核心域」的落地顺序与鉴权设计。",
    tag: "架构",
    publishedAt: "2026-06-10",
    readMinutes: 10,
    featured: true,
    sortOrder: 4,
    body: `
<p>居索（ijusuo.com）原本是一个 Laravel 5.5 单体，承载品牌门户、商学院、设计师、画册、产品等模块。要上量又不想推倒重来，我选了<strong>绞杀者（Strangler Fig）模式</strong>：新功能长在新服务上，旧路由逐步迁走。</p>
<h2>先做「深度剖析」</h2>
<p>我把原站 3226 条路由映射全部梳理出来，列出不合理点清单，作为拆分依据。这一步很枯燥，但决定了后面不走弯路：哪些是读多写少、哪些强耦合、哪些可以整块迁移。</p>
<h2>服务拆分与落地顺序</h2>
<table>
<thead><tr><th>阶段</th><th>内容</th><th>目标</th></tr></thead>
<tbody>
<tr><td>P0</td><td>基建 + 网关 + 认证 + 样板服务</td><td>跑通一条最小链路</td></tr>
<tr><td>P1</td><td>cms-service、file-service 试点</td><td>验证拆分收益，修遗留坑</td></tr>
<tr><td>P2</td><td>user-org / product / rbac / album / designer</td><td>核心域完整落地</td></tr>
</tbody>
</table>
<h2>网关与鉴权</h2>
<p>鉴权模型对应 Laravel 的四端（平台 / 品牌商 / 经销商 / 业主）：网关做 JWT 全局过滤并注入身份头，各服务二次校验防直连，<code>@RequireRole</code> 做角色准入。</p>
<pre><code class="language-yaml">spring:
  cloud:
    gateway:
      routes:
        - id: cms-service
          uri: lb://cms-service
          predicates:
            - Path=/api/cms/**
          filters:
            - StripPrefix=1
</code></pre>
<h2>本地可跑</h2>
<p>为了让新人不用先装 Nacos 就能开发，我加了 H2 自动建表 + 种子数据的本地模式；生产再切 MySQL + Nacos。降低上手门槛，比写十页文档更有效。</p>
<blockquote>重构不是重写。绞杀者的核心是「每一步都可上线、可回滚」。</blockquote>
`
  },
  {
    slug: "zhichuangdao",
    title: "智创岛：给 AI 创业 / 副业人群做一本「活指南」",
    excerpt:
      "从《AI 兼职创业指南平台方案》到真实产品：React 19 + Vite 前端、Python 后端、管理后台与软著材料的一次性梳理。",
    tag: "产品",
    publishedAt: "2026-05-08",
    readMinutes: 6,
    featured: false,
    sortOrder: 5,
    body: `
<p>智创岛的定位很朴素：把「AI 时代怎么搞副业 / 创业」从零散经验，沉淀成一个可查、可对接的平台。它不是又一个小工具，而是一套<strong>指南 + 对接</strong>的产品。</p>
<h2>技术选型</h2>
<table>
<thead><tr><th>层</th><th>选型</th><th>理由</th></tr></thead>
<tbody>
<tr><td>前端</td><td>React 19 + TypeScript + Vite</td><td>组件化、类型安全、热更新快</td></tr>
<tr><td>后端</td><td>Python（FastAPI / SQLAlchemy，Alembic 迁移）</td><td>与 PASM 积累复用，迭代快</td></tr>
<tr><td>运营</td><td>admin 后台 + infra</td><td>内容与配置可自助维护</td></tr>
</tbody>
</table>
<h2>内容与对接</h2>
<p>内容侧做结构化：方向、门槛、投入、收益模型、案例；对接侧做匹配：让有需求的人和能交付的人互相找到。相比「信息聚合」，更强调<strong>可执行</strong>。</p>
<h2>软著材料一次性整理</h2>
<ul>
<li>使用说明（HTML / PDF）</li>
<li>源程序鉴别材料（前后各 30 页）</li>
<li>申请表填写模板与功能说明</li>
</ul>
<p>产品化和合规一起走，省得后面补。这一步看起来不「技术」，但对独立开发者是刚需。</p>
<blockquote>独立产品要活下来，除了能写，还要能交付、能合规、能运营。</blockquote>
`
  }
];

fs.writeFileSync(out, JSON.stringify(posts, null, 2), "utf8");
console.log("posts written:", posts.length, "->", out);
