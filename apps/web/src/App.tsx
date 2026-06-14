import { useEffect, useMemo, useState } from 'react';

import type { ExecutionMode, PublicToolPluginConfig, ToolDemoConfig, ToolDistributionConfig } from '@ai-tools/shared';

import { fetchCategories, fetchTools, launchTool, type PublicCategory, type PublicTool } from './api/catalog';
import { AdminPanel } from './features/admin/AdminPanel';
import { ToolRunner } from './features/tool-runner/ToolRunner';

type Language = 'zh' | 'en';
type ViewName = 'Tools' | 'Workflows' | 'Executions' | 'Datasets' | 'Integrations' | 'API Keys' | 'Settings' | 'Admin' | 'Runner';
type PublicViewName = Exclude<ViewName, 'Admin' | 'Runner'>;
type CategoryKey = 'all' | string;

interface ToolCardData {
  key: string;
  name: string;
  category: string;
  categoryKey: string;
  description: string;
  icon: string;
  featured: boolean;
  active: boolean;
  executionMode: ExecutionMode;
  pluginConfig?: PublicToolPluginConfig;
  demoConfig?: ToolDemoConfig;
  distributionConfig?: ToolDistributionConfig;
}

const navItems: PublicViewName[] = ['Tools', 'Workflows', 'Executions', 'Datasets', 'Integrations', 'API Keys', 'Settings'];

const copy = {
  zh: {
    nav: {
      Tools: '工具库',
      Workflows: '工作流',
      Executions: '执行记录',
      Datasets: '数据集',
      Integrations: '集成',
      'API Keys': 'API 密钥',
      Settings: '设置',
    } satisfies Record<PublicViewName, string>,
    topbar: {
      mainNavigation: '主导航',
      toggleNavigation: '返回工具库',
      searchLabel: '搜索工具',
      searchPlaceholder: '搜索工具、分类、标签...',
      newButton: '新建',
      language: '语言',
    },
    library: {
      title: '工具库',
      subtitle: '从数据库配置工具，平台负责展示、演示和发布入口；工具本体可以下载到本地运行。',
      all: '全部',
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
      emptyTitle: '暂无可用工具',
      emptyText: '数据库里还没有启用的工具。发布或启用工具后，这里会自动显示。',
      loading: '正在加载工具...',
      error: '工具库加载失败，请检查 API 服务是否已启动。',
    },
    views: {
      Workflows: '把多个工具编排成可复用流程，后续支持人工节点、批处理和审批。',
      Executions: '查看工具运行、排队任务和执行结果。',
      Datasets: '管理工具运行需要的本地或平台数据源。',
      Integrations: '预留外部模型服务、发布渠道和第三方 API 集成。',
      'API Keys': '预留凭据配置能力，后续用于安全执行和服务商接入。',
      Settings: '配置平台策略、注册规则和运营开关。',
    } satisfies Record<Exclude<PublicViewName, 'Tools'>, string>,
    utility: {
      suffix: '模块',
      ready: '这个模块已保留导航入口，后续可以按运营需求继续扩展。',
    },
    runner: {
      back: '返回工具库',
      runTool: '运行工具',
      running: '运行中...',
      result: '结果',
      emptyResult: '运行工具后会在这里生成结果。',
      taskStatusArea: '任务状态区',
      taskStatusDescription: '为未来图片、视频、工作流和批量任务预留。',
      asyncReady: '异步就绪',
      syncHttp: '同步 HTTP',
      localMode: '本地运行',
      packagePath: '工具包路径',
      startCommand: '启动命令',
      expectedLocalUrl: '本地地址',
      requirements: '运行依赖',
      readmePath: '说明文档',
      openLocalTool: '打开本地工具',
      startLocalTool: '启动本地工具',
      launchingLocalTool: '正在启动本地工具...',
      localLaunchSuccess: '本地工具启动请求已发送。',
      hostedDemoUnavailable: '平台演示暂未启用，真实视频处理请在本机运行。',
      selectPlaceholder: '请选择',
      requiredMessage: (label: string) => `${label}为必填项`,
      completedMessage: (toolName: string, input: Record<string, string | number>) =>
        `${toolName} 已完成，输入参数：${JSON.stringify(input)}`,
    },
  },
  en: {
    nav: {
      Tools: 'Tools',
      Workflows: 'Workflows',
      Executions: 'Executions',
      Datasets: 'Datasets',
      Integrations: 'Integrations',
      'API Keys': 'API Keys',
      Settings: 'Settings',
    } satisfies Record<PublicViewName, string>,
    topbar: {
      mainNavigation: 'Main navigation',
      toggleNavigation: 'Back to tools',
      searchLabel: 'Search tools',
      searchPlaceholder: 'Search tools, categories, tags...',
      newButton: 'New',
      language: 'Language',
    },
    library: {
      title: 'Tool Library',
      subtitle: 'Tools are configured from the database. The platform shows, demos, and publishes them while local packages can run on your machine.',
      all: 'All',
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
      emptyTitle: 'No tools available',
      emptyText: 'No enabled tools exist in the database yet. Published tools will appear here automatically.',
      loading: 'Loading tools...',
      error: 'Tool library failed to load. Check that the API service is running.',
    },
    views: {
      Workflows: 'Compose reusable workflows from tools, manual steps, batch jobs, and approvals.',
      Executions: 'Review tool runs, queued jobs, and execution results.',
      Datasets: 'Manage local and platform data sources used by tools.',
      Integrations: 'Reserve integrations for model providers, publishing channels, and third-party APIs.',
      'API Keys': 'Reserve credential profiles for secure execution and provider access.',
      Settings: 'Configure platform policy, registration rules, and operations switches.',
    } satisfies Record<Exclude<PublicViewName, 'Tools'>, string>,
    utility: {
      suffix: 'module',
      ready: 'This module keeps the navigation entry ready for future product expansion.',
    },
    runner: {
      back: 'Back to tools',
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
      startLocalTool: 'Start local tool',
      launchingLocalTool: 'Starting local tool...',
      localLaunchSuccess: 'Local tool launch requested.',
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
  const [view, setView] = useState<ViewName>('Tools');
  const [selectedToolKey, setSelectedToolKey] = useState<string>();
  const [savedTools, setSavedTools] = useState<Set<string>>(() => new Set());
  const [categories, setCategories] = useState<PublicCategory[]>([]);
  const [catalogTools, setCatalogTools] = useState<PublicTool[]>([]);
  const [catalogState, setCatalogState] = useState<'loading' | 'ready' | 'error'>('loading');
  const t = copy[language];

  useEffect(() => {
    let cancelled = false;

    async function loadCatalog() {
      setCatalogState('loading');
      try {
        const [nextCategories, nextTools] = await Promise.all([fetchCategories(), fetchTools()]);
        if (!cancelled) {
          setCategories(nextCategories);
          setCatalogTools(nextTools);
          setCatalogState('ready');
        }
      } catch {
        if (!cancelled) {
          setCatalogState('error');
        }
      }
    }

    void loadCatalog();

    return () => {
      cancelled = true;
    };
  }, []);

  const categoryById = useMemo(() => new Map(categories.map((category) => [category.id, category])), [categories]);
  const tools = useMemo<ToolCardData[]>(
    () =>
      catalogTools.map((tool) => {
        const category = categoryById.get(tool.categoryId);
        return {
          key: tool.slug,
          name: tool.name,
          category: category?.name ?? '未分类',
          categoryKey: category?.slug ?? 'uncategorized',
          description: tool.description,
          icon: tool.icon,
          featured: tool.featured,
          active: tool.enabled,
          executionMode: tool.executionMode,
          pluginConfig: tool.pluginConfig,
          demoConfig: tool.demoConfig,
          distributionConfig: tool.distributionConfig,
        };
      }),
    [catalogTools, categoryById],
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

  const activeNav = view === 'Runner' || view === 'Admin' ? 'Tools' : view;

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label={t.topbar.mainNavigation}>
        <div className="brand">
          <div className="brand-mark">A</div>
          <span>AI Tools Lab</span>
        </div>

        <nav className="nav-list">
          {navItems.map((item) => (
            <button className={activeNav === item ? 'nav-item active' : 'nav-item'} key={item} onClick={() => setView(item)}>
              <span className={`nav-icon ${iconClassForView(item)}`} aria-hidden="true">
                {iconForView(item)}
              </span>
              {t.nav[item]}
            </button>
          ))}
        </nav>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <button className="icon-button" aria-label={t.topbar.toggleNavigation} onClick={() => setView('Tools')}>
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
              onFocus={() => setView('Tools')}
            />
          </label>
          <label className="language-control">
            <span>{t.topbar.language}</span>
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
            <button className="back-button" onClick={() => setView('Tools')}>
              {t.runner.back}
            </button>
            {selectedTool.pluginConfig && (selectedTool.executionMode === 'hosted' || selectedTool.executionMode === 'hybrid') ? (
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
          view === 'Tools' ? (
            <ToolLibraryView
              categories={categories}
              catalogState={catalogState}
              copy={t}
              onOpenTool={openTool}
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

function ToolLibraryView({
  categories,
  tools: visibleTools,
  selectedCategory,
  setSelectedCategory,
  savedTools,
  onToggleSaved,
  onOpenTool,
  copy: t,
  catalogState,
}: {
  categories: PublicCategory[];
  tools: ToolCardData[];
  selectedCategory: CategoryKey;
  setSelectedCategory: (category: CategoryKey) => void;
  savedTools: Set<string>;
  onToggleSaved: (toolName: string) => void;
  onOpenTool: (tool: ToolCardData) => void;
  copy: (typeof copy)[Language];
  catalogState: 'loading' | 'ready' | 'error';
}) {
  return (
    <section className="content-grid library-page">
      <div className="workspace-content">
        <div className="section-heading">
          <div>
            <h1>{t.library.title}</h1>
            <p>{t.library.subtitle}</p>
          </div>
        </div>

        <div className="category-strip" aria-label={t.library.categoryLabel}>
          <button className={selectedCategory === 'all' ? 'category-chip selected' : 'category-chip'} onClick={() => setSelectedCategory('all')}>
            <span className="category-icon" aria-hidden="true">
              #
            </span>
            {t.library.all}
          </button>
          {categories.map((category) => (
            <button
              className={selectedCategory === category.slug ? 'category-chip selected' : 'category-chip'}
              key={category.slug}
              onClick={() => setSelectedCategory(category.slug)}
            >
              <span className="category-icon" aria-hidden="true">
                {iconForKey(category.icon)}
              </span>
              {category.name}
            </button>
          ))}
        </div>

        {catalogState === 'loading' ? <div className="empty-state">{t.library.loading}</div> : null}
        {catalogState === 'error' ? <div className="empty-state">{t.library.error}</div> : null}

        {catalogState === 'ready' && visibleTools.length === 0 ? (
          <div className="empty-state">
            <h2>{t.library.emptyTitle}</h2>
            <p>{t.library.emptyText}</p>
          </div>
        ) : null}

        {catalogState === 'ready' && visibleTools.length > 0 ? (
          <div className="tool-grid" id="tools">
            {visibleTools.map((tool) => {
              const saved = savedTools.has(tool.key);
              return (
                <article className="tool-card" data-testid="tool-card" key={tool.key}>
                  <div className="card-meta">
                    {tool.featured ? <span className="state-chip">{t.library.featured}</span> : <span />}
                    <span className={`runtime-chip ${tool.executionMode}`}>{t.library.runtime[tool.executionMode]}</span>
                    {tool.active ? <span className="active-state">{t.library.active}</span> : null}
                  </div>
                  <div className={`tool-icon ${tool.icon}`} data-testid="tool-icon" aria-hidden="true">
                    {iconForKey(tool.icon)}
                  </div>
                  <h2>{tool.name}</h2>
                  <span className="tool-category">{tool.category}</span>
                  <p>{tool.description}</p>
                  <div className="card-actions">
                    <button className="launch-button" onClick={() => onOpenTool(tool)}>
                      {t.library.launch}
                    </button>
                    <button
                      className={saved ? 'bookmark-button saved' : 'bookmark-button'}
                      aria-label={`${saved ? t.library.saved : t.library.save} ${tool.name}`}
                      onClick={() => onToggleSaved(tool.key)}
                    />
                  </div>
                </article>
              );
            })}
          </div>
        ) : null}
      </div>
    </section>
  );
}

function LocalToolDetail({ tool, copy: runnerCopy }: { tool: ToolCardData; copy: (typeof copy)[Language]['runner'] }) {
  const distribution = tool.distributionConfig;
  const requirements = distribution?.requirements ?? [];
  const [launching, setLaunching] = useState(false);
  const [launchMessage, setLaunchMessage] = useState('');
  const [launchError, setLaunchError] = useState('');

  async function startLocalTool() {
    setLaunching(true);
    setLaunchMessage('');
    setLaunchError('');
    try {
      const result = await launchTool(tool.key);
      setLaunchMessage(runnerCopy.localLaunchSuccess);
      window.open(result.url, '_blank', 'noopener,noreferrer');
    } catch (error) {
      setLaunchError(error instanceof Error ? error.message : String(error));
    } finally {
      setLaunching(false);
    }
  }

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
            <div className="local-actions">
              <button className="primary-button local-link" disabled={launching} onClick={startLocalTool} type="button">
                {launching ? runnerCopy.launchingLocalTool : runnerCopy.startLocalTool}
              </button>
              <a className="secondary-button local-link" href={distribution.expectedLocalUrl} rel="noreferrer" target="_blank">
                {runnerCopy.openLocalTool}
              </a>
            </div>
          ) : null}
          {launchMessage ? <p className="local-launch-status">{launchMessage}</p> : null}
          {launchError ? <p className="local-launch-error">{launchError}</p> : null}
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

function UtilityView({ view, copy: t }: { view: Exclude<PublicViewName, 'Tools'>; copy: (typeof copy)[Language] }) {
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
          {t.nav[view]} {t.utility.suffix}
        </h2>
        <p>{t.utility.ready}</p>
      </div>
    </section>
  );
}

function iconForKey(icon: string) {
  const icons: Record<string, string> = {
    video: '▶',
    'file-text': '文',
    pen: '✎',
    image: '□',
    chat: '…',
    workflow: '↔',
    database: '▦',
    key: '⌘',
    settings: '⚙',
  };

  return icons[icon] ?? '◆';
}

function iconForView(view: PublicViewName) {
  const icons: Record<PublicViewName, string> = {
    Tools: '◆',
    Workflows: '↔',
    Executions: '✓',
    Datasets: '▦',
    Integrations: '+',
    'API Keys': '⌘',
    Settings: '⚙',
  };

  return icons[view];
}

function iconClassForView(view: PublicViewName) {
  return view.toLowerCase().replace(/\s+/g, '-');
}
