import { useMemo, useState } from 'react';

import type { ExecutionMode, PublicToolPluginConfig, ToolDemoConfig, ToolDistributionConfig } from '@ai-tools/shared';

import { AdminPanel } from './features/admin/AdminPanel';
import { ToolRunner } from './features/tool-runner/ToolRunner';

type Language = 'zh' | 'en';
type ViewName =
  | 'Workspace'
  | 'Tools'
  | 'Workflows'
  | 'Executions'
  | 'Datasets'
  | 'Integrations'
  | 'API Keys'
  | 'Settings'
  | 'Admin'
  | 'Runner';
type PublicViewName = Exclude<ViewName, 'Admin' | 'Runner'>;
type CategoryKey = 'all' | 'content' | 'productivity' | 'media' | 'video';

interface ToolDefinition {
  key: string;
  icon: string;
  categoryKey: Exclude<CategoryKey, 'all'>;
  featured: boolean;
  active: boolean;
  executionMode?: ExecutionMode;
  pluginConfig?: PublicToolPluginConfig;
  demoConfig?: ToolDemoConfig;
  distributionConfig?: ToolDistributionConfig;
  copy: Record<Language, { name: string; description: string }>;
}

interface ToolCardData {
  key: string;
  name: string;
  category: string;
  categoryKey: Exclude<CategoryKey, 'all'>;
  description: string;
  icon: string;
  featured: boolean;
  active: boolean;
  executionMode: ExecutionMode;
  pluginConfig?: PublicToolPluginConfig;
  demoConfig?: ToolDemoConfig;
  distributionConfig?: ToolDistributionConfig;
}

const basePluginConfig: PublicToolPluginConfig = {
  inputs: [
    {
      name: 'topic',
      label: '主题',
      type: 'textarea',
      required: true,
      placeholder: '描述你希望 AI 工具生成的内容',
    },
    {
      name: 'tone',
      label: '语气',
      type: 'select',
      options: [
        { label: '专业', value: 'professional' },
        { label: '有活力', value: 'energetic' },
        { label: '简洁', value: 'concise' },
      ],
    },
    {
      name: 'duration',
      label: '时长',
      type: 'number',
      defaultValue: 60,
    },
  ],
  result: { type: 'text' },
  async: { enabled: false },
};

const englishPluginConfig: PublicToolPluginConfig = {
  inputs: [
    {
      name: 'topic',
      label: 'Topic',
      type: 'textarea',
      required: true,
      placeholder: 'Describe what you want this AI tool to produce',
    },
    {
      name: 'tone',
      label: 'Tone',
      type: 'select',
      options: [
        { label: 'Professional', value: 'professional' },
        { label: 'Energetic', value: 'energetic' },
        { label: 'Concise', value: 'concise' },
      ],
    },
    {
      name: 'duration',
      label: 'Duration',
      type: 'number',
      defaultValue: 60,
    },
  ],
  result: { type: 'text' },
  async: { enabled: false },
};

const toolDefinitions: ToolDefinition[] = [
  {
    key: 'script-builder',
    categoryKey: 'content',
    icon: 'doc',
    featured: true,
    active: true,
    pluginConfig: basePluginConfig,
    copy: {
      zh: {
        name: '脚本生成器',
        description: '生成结构化脚本、大纲和内容初稿，适合短视频、图文和课程内容。',
      },
      en: {
        name: 'Script Builder',
        description: 'Generate structured scripts, outlines, and content drafts with AI assistance.',
      },
    },
  },
  {
    key: 'prompt-optimizer',
    categoryKey: 'productivity',
    icon: 'chat',
    featured: true,
    active: true,
    pluginConfig: basePluginConfig,
    copy: {
      zh: {
        name: '提示词优化器',
        description: '优化提示词结构、上下文和约束，让输出更稳定、更清晰。',
      },
      en: {
        name: 'Prompt Optimizer',
        description: 'Refine prompts for stronger responses, cleaner structure, and higher output quality.',
      },
    },
  },
  {
    key: 'image-workflow',
    categoryKey: 'media',
    icon: 'image',
    featured: true,
    active: true,
    pluginConfig: basePluginConfig,
    copy: {
      zh: {
        name: '图像工作流',
        description: '编排图像生成、编辑、增强和批量处理能力，沉淀可复用流程。',
      },
      en: {
        name: 'Image Workflow',
        description: 'Create, edit, and enhance images using advanced AI image pipelines.',
      },
    },
  },
  {
    key: 'video-planner',
    categoryKey: 'video',
    icon: 'video',
    featured: true,
    active: true,
    pluginConfig: basePluginConfig,
    copy: {
      zh: {
        name: '视频策划器',
        description: '规划视频选题、分镜、镜头清单和脚本，适合内容生产团队。',
      },
      en: {
        name: 'Video Planner',
        description: 'Plan video content with AI-powered storyboards, shot lists, and scripting.',
      },
    },
  },
  {
    key: 'local-video-toolkit',
    categoryKey: 'video',
    icon: 'video',
    featured: true,
    active: true,
    executionMode: 'hybrid',
    demoConfig: {
      enabled: false,
      description: '当前版本优先支持本地真实视频处理；平台演示后续使用小样例视频实现。',
      limitations: ['真实视频处理在本机运行', '需要本地安装 FFmpeg/FFprobe'],
    },
    distributionConfig: {
      type: 'local-package',
      packagePath: 'tools/local-video-toolkit',
      readmePath: 'tools/local-video-toolkit/README.md',
      startCommand: 'tools/local-video-toolkit/start.bat',
      expectedLocalUrl: 'http://127.0.0.1:7860',
      requirements: ['Python 3.9+', 'FFmpeg', 'FFprobe'],
      supportedPlatforms: ['Windows'],
    },
    copy: {
      zh: {
        name: '本地视频切割与抽帧工具',
        description: '本地运行的视频切割、并发抽帧和可选合并工具，适合长直播录屏和课程录屏拆分。',
      },
      en: {
        name: 'Local Video Toolkit',
        description: 'Split long recordings, extract frames in parallel, and optionally merge video segments locally.',
      },
    },
  },
];

const categoryKeys: CategoryKey[] = ['all', 'content', 'productivity', 'media', 'video'];
const navItems: PublicViewName[] = [
  'Workspace',
  'Tools',
  'Workflows',
  'Executions',
  'Datasets',
  'Integrations',
  'API Keys',
  'Settings',
];

const copy = {
  zh: {
    nav: {
      Workspace: '工作台',
      Tools: '工具库',
      Workflows: '工作流',
      Executions: '执行记录',
      Datasets: '数据集',
      Integrations: '集成',
      'API Keys': 'API 密钥',
      Settings: '设置',
    } satisfies Record<PublicViewName, string>,
    categories: {
      all: '全部',
      content: '内容与写作',
      productivity: '效率工具',
      media: '媒体与设计',
      video: '视频',
    } satisfies Record<CategoryKey, string>,
    topbar: {
      mainNavigation: '主导航',
      toggleNavigation: '返回工作台',
      searchLabel: '搜索工具',
      searchPlaceholder: '搜索工具、工作流、执行记录...',
      newButton: '新建',
    },
    workspace: {
      current: '当前工作区',
      title: '精选 AI 工具',
      subtitle: '面向工程实战的 AI 工具入口。工具可注册、可分类、可运行，并预留运营能力。',
      viewAll: '查看全部工具',
      featured: '精选',
      active: '启用',
      runtime: {
        hosted: 'Hosted',
        local: 'Local',
        hybrid: 'Hybrid',
      } satisfies Record<ExecutionMode, string>,
      launch: '启动',
      save: '收藏',
      saved: '已收藏',
      categoryLabel: '工具分类',
      activityLabel: '平台动态',
    },
    recent: {
      title: '最近执行',
      subtitle: '最近的工具运行和工作流任务。',
      columns: ['名称', '工具', '状态', '耗时'],
      rows: [
        { name: 'YouTube 脚本 - AI 趋势', tool: '脚本生成器', status: '已完成', statusKey: 'completed', duration: '1分32秒' },
        { name: '博客头图视觉', tool: '图像工作流', status: '运行中', statusKey: 'running', duration: '-' },
        { name: '解释型视频方案', tool: '视频策划器', status: '排队中', statusKey: 'queued', duration: '-' },
      ],
    },
    side: {
      systemStatus: '系统状态',
      allOperational: '全部系统运行正常',
      updated: '2 分钟前更新',
      toolActivity: '工具动态',
      live: '实时',
      activities: ['图像任务已完成', '脚本任务已完成', '视频任务已排队'],
      ago: '分钟前',
      quickStart: '快速开始',
      quickLinks: [
        ['创建执行任务', 'Executions'],
        ['浏览全部工具', 'Tools'],
        ['创建工作流', 'Workflows'],
        ['导入数据集', 'Datasets'],
      ] as Array<[string, PublicViewName]>,
    },
    views: {
      Tools: '浏览所有可用 AI 工具，并打开已配置的工具运行器。',
      Workflows: '将单个工具和任务组合成多步骤 AI 工作流。',
      Executions: '监控最近的工具运行、排队任务和执行结果。',
      Datasets: '为未来的 AI 工具流程准备可复用数据源。',
      Integrations: '连接外部 AI 服务、API 和发布渠道。',
      'API Keys': '预留凭据配置和服务商密钥能力，支持安全执行。',
      Settings: '配置平台策略、注册控制和系统默认项。',
    } satisfies Record<Exclude<PublicViewName, 'Workspace'>, string>,
    utility: {
      workspaceSuffix: '工作区',
      ready: '这里已经接入真实导航状态，后续可以继续实现业务模块。',
    },
    runner: {
      back: '返回工作台',
      runTool: '运行工具',
      running: '运行中...',
      result: '结果',
      emptyResult: '运行工具后会在这里生成结果。',
      taskStatusArea: '任务状态区',
      taskStatusDescription: '为未来的图像、视频、工作流和批量任务预留。',
      asyncReady: '异步就绪',
      syncHttp: '同步 HTTP',
      localMode: '本地运行',
      packagePath: '工具包路径',
      startCommand: '启动命令',
      expectedLocalUrl: '本地地址',
      requirements: '运行依赖',
      readmePath: '说明文档',
      openLocalTool: '打开本地工具',
      hostedDemoUnavailable: '平台演示暂未启用，真实视频处理请在本机运行。',
      selectPlaceholder: '请选择',
      requiredMessage: (label: string) => `${label}为必填项`,
      completedMessage: (toolName: string, input: Record<string, string | number>) =>
        `${toolName} 已完成，输入参数：${JSON.stringify(input)}`,
    },
  },
  en: {
    nav: {
      Workspace: 'Workspace',
      Tools: 'Tools',
      Workflows: 'Workflows',
      Executions: 'Executions',
      Datasets: 'Datasets',
      Integrations: 'Integrations',
      'API Keys': 'API Keys',
      Settings: 'Settings',
    } satisfies Record<PublicViewName, string>,
    categories: {
      all: 'All',
      content: 'Content & Writing',
      productivity: 'Productivity',
      media: 'Media & Design',
      video: 'Video',
    } satisfies Record<CategoryKey, string>,
    topbar: {
      mainNavigation: 'Main navigation',
      toggleNavigation: 'Toggle navigation',
      searchLabel: 'Search tools',
      searchPlaceholder: 'Search tools, workflows, executions...',
      newButton: 'New',
    },
    workspace: {
      current: 'Current Workspace',
      title: 'Featured AI Tools',
      subtitle: 'Curated tools to accelerate AI projects. All tools are production-ready and actively maintained.',
      viewAll: 'View all tools',
      featured: 'Featured',
      active: 'Active',
      runtime: {
        hosted: 'Hosted',
        local: 'Local',
        hybrid: 'Hybrid',
      } satisfies Record<ExecutionMode, string>,
      launch: 'Launch',
      save: 'Save',
      saved: 'Saved',
      categoryLabel: 'Tool categories',
      activityLabel: 'Platform activity',
    },
    recent: {
      title: 'Recent Executions',
      subtitle: 'Your latest tool runs and workflows.',
      columns: ['Name', 'Tool', 'Status', 'Duration'],
      rows: [
        { name: 'YouTube Script - AI Trends', tool: 'Script Builder', status: 'Completed', statusKey: 'completed', duration: '1m 32s' },
        { name: 'Blog Header Visuals', tool: 'Image Workflow', status: 'Running', statusKey: 'running', duration: '-' },
        { name: 'Explainer Video Plan', tool: 'Video Planner', status: 'Queued', statusKey: 'queued', duration: '-' },
      ],
    },
    side: {
      systemStatus: 'System Status',
      allOperational: 'All systems operational',
      updated: 'Updated 2m ago',
      toolActivity: 'Tool Activity',
      live: 'Live',
      activities: ['Image run completed', 'Script run completed', 'Video run queued'],
      ago: 'm ago',
      quickStart: 'Quick Start',
      quickLinks: [
        ['Create New Execution', 'Executions'],
        ['Browse All Tools', 'Tools'],
        ['Create Workflow', 'Workflows'],
        ['Import Dataset', 'Datasets'],
      ] as Array<[string, PublicViewName]>,
    },
    views: {
      Tools: 'Browse all available AI tools and open a configured tool runner.',
      Workflows: 'Compose multi-step AI workflows from individual tools and tasks.',
      Executions: 'Monitor recent tool runs, queued jobs, and execution outcomes.',
      Datasets: 'Prepare reusable data sources for future AI tool workflows.',
      Integrations: 'Connect external AI providers, APIs, and publishing channels.',
      'API Keys': 'Reserve credential profiles and provider keys for secure tool execution.',
      Settings: 'Configure platform policies, registration controls, and system defaults.',
    } satisfies Record<Exclude<PublicViewName, 'Workspace'>, string>,
    utility: {
      workspaceSuffix: 'workspace',
      ready: 'This area is wired as a real navigation state and ready for the next implementation slice.',
    },
    runner: {
      back: 'Back to workspace',
      runTool: 'Run Tool',
      running: 'Running...',
      result: 'Result',
      emptyResult: 'Run the tool to generate a result.',
      taskStatusArea: 'Task status area',
      taskStatusDescription: 'Reserved for future image, video, workflow, and batch jobs.',
      asyncReady: 'Async ready',
      syncHttp: 'Sync HTTP',
      localMode: 'Local run',
      packagePath: 'Package path',
      startCommand: 'Start command',
      expectedLocalUrl: 'Local URL',
      requirements: 'Requirements',
      readmePath: 'README',
      openLocalTool: 'Open local tool',
      hostedDemoUnavailable: 'Hosted demo is not enabled yet. Run real video jobs locally.',
      selectPlaceholder: 'Select',
      requiredMessage: (label: string) => `${label} is required`,
      completedMessage: (toolName: string, input: Record<string, string | number>) =>
        `${toolName} completed with input: ${JSON.stringify(input)}`,
    },
  },
} satisfies Record<Language, object>;

export function App() {
  const [language, setLanguage] = useState<Language>('zh');
  const [selectedCategory, setSelectedCategory] = useState<CategoryKey>('all');
  const [query, setQuery] = useState('');
  const [view, setView] = useState<ViewName>('Workspace');
  const [selectedToolKey, setSelectedToolKey] = useState<string>();
  const [savedTools, setSavedTools] = useState<Set<string>>(() => new Set());
  const t = copy[language];

  const tools = useMemo<ToolCardData[]>(
    () =>
      toolDefinitions.map((tool) => ({
        key: tool.key,
        name: tool.copy[language].name,
        category: t.categories[tool.categoryKey],
        categoryKey: tool.categoryKey,
        description: tool.copy[language].description,
        icon: tool.icon,
        featured: tool.featured,
        active: tool.active,
        executionMode: tool.executionMode ?? 'hosted',
        pluginConfig: tool.pluginConfig ? (language === 'zh' ? tool.pluginConfig : englishPluginConfig) : undefined,
        demoConfig: tool.demoConfig,
        distributionConfig: tool.distributionConfig,
      })),
    [language, t.categories],
  );
  const selectedTool = tools.find((tool) => tool.key === selectedToolKey);

  const visibleTools = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return tools.filter((tool) => {
      const matchesCategory = selectedCategory === 'all' || tool.categoryKey === selectedCategory;
      const matchesQuery =
        normalizedQuery.length === 0 ||
        tool.name.toLowerCase().includes(normalizedQuery) ||
        tool.description.toLowerCase().includes(normalizedQuery) ||
        tool.category.toLowerCase().includes(normalizedQuery);

      return matchesCategory && matchesQuery;
    });
  }, [query, selectedCategory, tools]);

  function openTool(tool: ToolCardData) {
    setSelectedToolKey(tool.key);
    setView('Runner');
  }

  function toggleSaved(toolKey: string) {
    setSavedTools((current) => {
      const next = new Set(current);
      if (next.has(toolKey)) {
        next.delete(toolKey);
      } else {
        next.add(toolKey);
      }
      return next;
    });
  }

  const activeNav = view === 'Runner' || view === 'Admin' ? 'Workspace' : view;

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label={t.topbar.mainNavigation}>
        <div className="brand">
          <div className="brand-mark">A</div>
          <span>AI Tools Lab</span>
        </div>

        <nav className="nav-list">
          {navItems.map((item) => (
            <button
              className={activeNav === item ? 'nav-item active' : 'nav-item'}
              key={item}
              onClick={() => setView(item)}
            >
              <span className="nav-icon" aria-hidden="true" />
              {t.nav[item]}
            </button>
          ))}
        </nav>

        <div className="workspace-switcher">
          <span>{t.workspace.current}</span>
          <strong>AI Tools Lab</strong>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <button className="icon-button" aria-label={t.topbar.toggleNavigation} onClick={() => setView('Workspace')}>
            <span />
            <span />
            <span />
          </button>
          <label className="search-box">
            <span aria-hidden="true">⌕</span>
            <input
              aria-label={t.topbar.searchLabel}
              role="searchbox"
              placeholder={t.topbar.searchPlaceholder}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onFocus={() => setView('Workspace')}
            />
          </label>
          <label className="language-control">
            <span>{language === 'zh' ? '语言' : 'Language'}</span>
            <select aria-label="Language" value={language} onChange={(event) => setLanguage(event.target.value as Language)}>
              <option value="zh">中文</option>
              <option value="en">English</option>
            </select>
          </label>
          <button className="primary-button" onClick={() => setView('Admin')}>
            {t.topbar.newButton}
          </button>
        </header>

        {view === 'Admin' ? <AdminPanel language={language} /> : null}

        {view === 'Runner' && selectedTool ? (
          <div>
            <button className="back-button" onClick={() => setView('Workspace')}>
              {t.runner.back}
            </button>
            {selectedTool.pluginConfig && selectedTool.executionMode === 'hosted' ? (
              <ToolRunner
                copy={t.runner}
                executeTool={async (input) => ({
                  type: 'text',
                  value: t.runner.completedMessage(selectedTool.name, input),
                })}
                tool={{
                  name: selectedTool.name,
                  description: selectedTool.description,
                  pluginConfig: selectedTool.pluginConfig,
                }}
              />
            ) : (
              <LocalToolDetail copy={t.runner} tool={selectedTool} />
            )}
          </div>
        ) : null}

        {view !== 'Admin' && view !== 'Runner' ? (
          view === 'Workspace' || view === 'Tools' ? (
            <WorkspaceView
              categoryLabels={t.categories}
              copy={t}
              onOpenTool={openTool}
              onQuickAction={(nextView) => setView(nextView)}
              onToggleSaved={toggleSaved}
              savedTools={savedTools}
              selectedCategory={selectedCategory}
              setSelectedCategory={setSelectedCategory}
              tools={visibleTools}
            />
          ) : (
            <UtilityView copy={t} view={view} />
          )
        ) : null}
      </main>
    </div>
  );
}

function WorkspaceView({
  tools: visibleTools,
  selectedCategory,
  setSelectedCategory,
  savedTools,
  onToggleSaved,
  onOpenTool,
  onQuickAction,
  copy: t,
  categoryLabels,
}: {
  tools: ToolCardData[];
  selectedCategory: CategoryKey;
  setSelectedCategory: (category: CategoryKey) => void;
  savedTools: Set<string>;
  onToggleSaved: (toolName: string) => void;
  onOpenTool: (tool: ToolCardData) => void;
  onQuickAction: (view: PublicViewName) => void;
  copy: (typeof copy)[Language];
  categoryLabels: Record<CategoryKey, string>;
}) {
  return (
    <section className="content-grid">
      <div className="workspace-content">
        <div className="section-heading">
          <div>
            <h1>{t.workspace.title}</h1>
            <p>{t.workspace.subtitle}</p>
          </div>
          <a href="#tools">{t.workspace.viewAll}</a>
        </div>

        <div className="tool-grid" id="tools">
          {visibleTools.map((tool) => {
            const saved = savedTools.has(tool.key);
            return (
              <article className="tool-card" data-testid="tool-card" key={tool.key}>
                <div className="card-meta">
                  {tool.featured ? <span className="state-chip">{t.workspace.featured}</span> : <span />}
                  <span className={`runtime-chip ${tool.executionMode}`}>{t.workspace.runtime[tool.executionMode]}</span>
                  <span className="active-state">{t.workspace.active}</span>
                </div>
                <div className={`tool-icon ${tool.icon}`} aria-hidden="true" />
                <h2>{tool.name}</h2>
                <span className="tool-category">{tool.category}</span>
                <p>{tool.description}</p>
                <div className="card-actions">
                  <button className="launch-button" onClick={() => onOpenTool(tool)}>
                    {t.workspace.launch}
                  </button>
                  <button
                    className={saved ? 'bookmark-button saved' : 'bookmark-button'}
                    aria-label={`${saved ? t.workspace.saved : t.workspace.save} ${tool.name}`}
                    onClick={() => onToggleSaved(tool.key)}
                  />
                </div>
              </article>
            );
          })}
        </div>

        <div className="category-strip" aria-label={t.workspace.categoryLabel}>
          {categoryKeys.map((category) => (
            <button
              className={selectedCategory === category ? 'category-chip selected' : 'category-chip'}
              key={category}
              onClick={() => setSelectedCategory(category)}
            >
              {categoryLabels[category]}
            </button>
          ))}
        </div>

        <section className="recent-section">
          <div className="section-heading compact">
            <div>
              <h2>{t.recent.title}</h2>
              <p>{t.recent.subtitle}</p>
            </div>
          </div>

          <div className="execution-table">
            <div className="table-row table-head">
              {t.recent.columns.map((column) => (
                <span key={column}>{column}</span>
              ))}
            </div>
            {t.recent.rows.map((execution) => (
              <div className="table-row" key={execution.name}>
                <strong>{execution.name}</strong>
                <span>{execution.tool}</span>
                <span className={`status ${execution.statusKey}`}>{execution.status}</span>
                <span>{execution.duration}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <aside className="activity-panel" aria-label={t.workspace.activityLabel}>
        <section className="side-panel">
          <h2>{t.side.systemStatus}</h2>
          <p className="ok-text">{t.side.allOperational}</p>
          <span>{t.side.updated}</span>
        </section>

        <section className="side-panel">
          <div className="side-title">
            <h2>{t.side.toolActivity}</h2>
            <span className="live-pill">{t.side.live}</span>
          </div>
          {t.side.activities.map((item, index) => (
            <div className="activity-item" key={item}>
              <span className="activity-icon" />
              <div>
                <strong>{item}</strong>
                <p>{index + 2}{t.side.ago}</p>
              </div>
            </div>
          ))}
        </section>

        <section className="side-panel">
          <h2>{t.side.quickStart}</h2>
          {t.side.quickLinks.map(([item, nextView]) => (
            <button className="quick-link" key={item} onClick={() => onQuickAction(nextView)}>
              <span />
              {item}
            </button>
          ))}
        </section>
      </aside>
    </section>
  );
}

function LocalToolDetail({ tool, copy: runnerCopy }: { tool: ToolCardData; copy: (typeof copy)[Language]['runner'] }) {
  const distribution = tool.distributionConfig;
  const requirements = distribution?.requirements ?? [];

  return (
    <section className="runner-panel local-tool-panel">
      <div className="runner-header">
        <div>
          <h1>{tool.name}</h1>
          <p>{tool.description}</p>
        </div>
        <span className={`runner-state ${tool.executionMode}`}>{runnerCopy.localMode}</span>
      </div>

      <div className="local-tool-grid">
        <section className="local-setup">
          <h2>{runnerCopy.localMode}</h2>
          {tool.demoConfig?.enabled === false ? <p>{runnerCopy.hostedDemoUnavailable}</p> : null}
          <dl>
            {distribution?.packagePath ? (
              <>
                <dt>{runnerCopy.packagePath}</dt>
                <dd>{distribution.packagePath}</dd>
              </>
            ) : null}
            {distribution?.startCommand ? (
              <>
                <dt>{runnerCopy.startCommand}</dt>
                <dd>{distribution.startCommand}</dd>
              </>
            ) : null}
            {distribution?.expectedLocalUrl ? (
              <>
                <dt>{runnerCopy.expectedLocalUrl}</dt>
                <dd>{distribution.expectedLocalUrl}</dd>
              </>
            ) : null}
            {distribution?.readmePath ? (
              <>
                <dt>{runnerCopy.readmePath}</dt>
                <dd>{distribution.readmePath}</dd>
              </>
            ) : null}
          </dl>
          {distribution?.expectedLocalUrl ? (
            <a className="primary-button local-link" href={distribution.expectedLocalUrl} rel="noreferrer" target="_blank">
              {runnerCopy.openLocalTool}
            </a>
          ) : null}
        </section>

        <aside className="local-requirements">
          <h2>{runnerCopy.requirements}</h2>
          {requirements.length > 0 ? (
            <ul>
              {requirements.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : (
            <p>{runnerCopy.hostedDemoUnavailable}</p>
          )}
        </aside>
      </div>
    </section>
  );
}

function UtilityView({ view, copy: t }: { view: Exclude<PublicViewName, 'Workspace'>; copy: (typeof copy)[Language] }) {
  return (
    <section className="utility-view">
      <div className="section-heading">
        <div>
          <h1>{t.nav[view]}</h1>
          <p>{t.views[view]}</p>
        </div>
      </div>
      <div className="utility-panel">
        <h2>
          {t.nav[view]} {t.utility.workspaceSuffix}
        </h2>
        <p>{t.utility.ready}</p>
      </div>
    </section>
  );
}
