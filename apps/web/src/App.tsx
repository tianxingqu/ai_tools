import { useMemo, useState } from 'react';

import type { PublicToolPluginConfig } from '@ai-tools/shared';

import { AdminPanel } from './features/admin/AdminPanel';
import { ToolRunner } from './features/tool-runner/ToolRunner';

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

interface ToolCardData {
  name: string;
  category: string;
  description: string;
  icon: string;
  featured: boolean;
  active: boolean;
  pluginConfig: PublicToolPluginConfig;
}

const basePluginConfig: PublicToolPluginConfig = {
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

const tools: ToolCardData[] = [
  {
    name: 'Script Builder',
    category: 'Content & Writing',
    description: 'Generate structured scripts, outlines, and content drafts with AI assistance.',
    icon: 'doc',
    featured: true,
    active: true,
    pluginConfig: basePluginConfig,
  },
  {
    name: 'Prompt Optimizer',
    category: 'Productivity',
    description: 'Refine prompts for stronger responses, cleaner structure, and higher output quality.',
    icon: 'chat',
    featured: true,
    active: true,
    pluginConfig: basePluginConfig,
  },
  {
    name: 'Image Workflow',
    category: 'Media & Design',
    description: 'Create, edit, and enhance images using advanced AI image pipelines.',
    icon: 'image',
    featured: true,
    active: true,
    pluginConfig: basePluginConfig,
  },
  {
    name: 'Video Planner',
    category: 'Video',
    description: 'Plan video content with AI-powered storyboards, shot lists, and scripting.',
    icon: 'video',
    featured: true,
    active: true,
    pluginConfig: basePluginConfig,
  },
];

const categories = ['All', 'Content & Writing', 'Productivity', 'Media & Design', 'Video'];
const navItems: ViewName[] = ['Workspace', 'Tools', 'Workflows', 'Executions', 'Datasets', 'Integrations', 'API Keys', 'Settings'];

const recentExecutions = [
  { name: 'YouTube Script - AI Trends', tool: 'Script Builder', status: 'Completed', duration: '1m 32s' },
  { name: 'Blog Header Visuals', tool: 'Image Workflow', status: 'Running', duration: '-' },
  { name: 'Explainer Video Plan', tool: 'Video Planner', status: 'Queued', duration: '-' },
];

const viewDescriptions: Record<Exclude<ViewName, 'Workspace' | 'Admin' | 'Runner'>, string> = {
  Tools: 'Browse all available AI tools and open a configured tool runner.',
  Workflows: 'Compose multi-step AI workflows from individual tools and tasks.',
  Executions: 'Monitor recent tool runs, queued jobs, and execution outcomes.',
  Datasets: 'Prepare reusable data sources for future AI tool workflows.',
  Integrations: 'Connect external AI providers, APIs, and publishing channels.',
  'API Keys': 'Reserve credential profiles and provider keys for secure tool execution.',
  Settings: 'Configure platform policies, registration controls, and system defaults.',
};

export function App() {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [view, setView] = useState<ViewName>('Workspace');
  const [selectedTool, setSelectedTool] = useState<ToolCardData | undefined>();
  const [savedTools, setSavedTools] = useState<Set<string>>(() => new Set());

  const visibleTools = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return tools.filter((tool) => {
      const matchesCategory = selectedCategory === 'All' || tool.category === selectedCategory;
      const matchesQuery =
        normalizedQuery.length === 0 ||
        tool.name.toLowerCase().includes(normalizedQuery) ||
        tool.description.toLowerCase().includes(normalizedQuery) ||
        tool.category.toLowerCase().includes(normalizedQuery);

      return matchesCategory && matchesQuery;
    });
  }, [query, selectedCategory]);

  function openTool(tool: ToolCardData) {
    setSelectedTool(tool);
    setView('Runner');
  }

  function toggleSaved(toolName: string) {
    setSavedTools((current) => {
      const next = new Set(current);
      if (next.has(toolName)) {
        next.delete(toolName);
      } else {
        next.add(toolName);
      }
      return next;
    });
  }

  const activeNav = view === 'Runner' || view === 'Admin' ? 'Workspace' : view;

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Main navigation">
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
              {item}
            </button>
          ))}
        </nav>

        <div className="workspace-switcher">
          <span>Current Workspace</span>
          <strong>AI Tools Lab</strong>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <button className="icon-button" aria-label="Toggle navigation" onClick={() => setView('Workspace')}>
            <span />
            <span />
            <span />
          </button>
          <label className="search-box">
            <span aria-hidden="true">⌕</span>
            <input
              aria-label="Search tools"
              role="searchbox"
              placeholder="Search tools, workflows, executions..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onFocus={() => setView('Workspace')}
            />
          </label>
          <button className="primary-button" onClick={() => setView('Admin')}>
            New
          </button>
        </header>

        {view === 'Admin' ? <AdminPanel /> : null}

        {view === 'Runner' && selectedTool ? (
          <div>
            <button className="back-button" onClick={() => setView('Workspace')}>
              Back to workspace
            </button>
            <ToolRunner
              executeTool={async (input) => ({
                type: 'text',
                value: `${selectedTool.name} completed with input: ${JSON.stringify(input)}`,
              })}
              tool={{
                name: selectedTool.name,
                description: selectedTool.description,
                pluginConfig: selectedTool.pluginConfig,
              }}
            />
          </div>
        ) : null}

        {view !== 'Admin' && view !== 'Runner' ? (
          view === 'Workspace' || view === 'Tools' ? (
            <WorkspaceView
              onOpenTool={openTool}
              onQuickAction={(nextView) => setView(nextView)}
              onToggleSaved={toggleSaved}
              query={query}
              savedTools={savedTools}
              selectedCategory={selectedCategory}
              setSelectedCategory={setSelectedCategory}
              tools={visibleTools}
            />
          ) : (
            <UtilityView view={view} />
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
}: {
  tools: ToolCardData[];
  query: string;
  selectedCategory: string;
  setSelectedCategory: (category: string) => void;
  savedTools: Set<string>;
  onToggleSaved: (toolName: string) => void;
  onOpenTool: (tool: ToolCardData) => void;
  onQuickAction: (view: ViewName) => void;
}) {
  return (
    <section className="content-grid">
      <div className="workspace-content">
        <div className="section-heading">
          <div>
            <h1>Featured AI Tools</h1>
            <p>Curated tools to accelerate AI projects. All tools are production-ready and actively maintained.</p>
          </div>
          <a href="#tools">View all tools</a>
        </div>

        <div className="tool-grid" id="tools">
          {visibleTools.map((tool) => {
            const saved = savedTools.has(tool.name);
            return (
              <article className="tool-card" data-testid="tool-card" key={tool.name}>
                <div className="card-meta">
                  {tool.featured ? <span className="state-chip">Featured</span> : <span />}
                  <span className="active-state">Active</span>
                </div>
                <div className={`tool-icon ${tool.icon}`} aria-hidden="true" />
                <h2>{tool.name}</h2>
                <span className="tool-category">{tool.category}</span>
                <p>{tool.description}</p>
                <div className="card-actions">
                  <button className="launch-button" onClick={() => onOpenTool(tool)}>
                    Launch
                  </button>
                  <button
                    className={saved ? 'bookmark-button saved' : 'bookmark-button'}
                    aria-label={`${saved ? 'Saved' : 'Save'} ${tool.name}`}
                    onClick={() => onToggleSaved(tool.name)}
                  />
                </div>
              </article>
            );
          })}
        </div>

        <div className="category-strip" aria-label="Tool categories">
          {categories.map((category) => (
            <button
              className={selectedCategory === category ? 'category-chip selected' : 'category-chip'}
              key={category}
              onClick={() => setSelectedCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>

        <section className="recent-section">
          <div className="section-heading compact">
            <div>
              <h2>Recent Executions</h2>
              <p>Your latest tool runs and workflows.</p>
            </div>
          </div>

          <div className="execution-table">
            <div className="table-row table-head">
              <span>Name</span>
              <span>Tool</span>
              <span>Status</span>
              <span>Duration</span>
            </div>
            {recentExecutions.map((execution) => (
              <div className="table-row" key={execution.name}>
                <strong>{execution.name}</strong>
                <span>{execution.tool}</span>
                <span className={`status ${execution.status.toLowerCase()}`}>{execution.status}</span>
                <span>{execution.duration}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <aside className="activity-panel" aria-label="Platform activity">
        <section className="side-panel">
          <h2>System Status</h2>
          <p className="ok-text">All systems operational</p>
          <span>Updated 2m ago</span>
        </section>

        <section className="side-panel">
          <div className="side-title">
            <h2>Tool Activity</h2>
            <span className="live-pill">Live</span>
          </div>
          {['Image run completed', 'Script run completed', 'Video run queued'].map((item, index) => (
            <div className="activity-item" key={item}>
              <span className="activity-icon" />
              <div>
                <strong>{item}</strong>
                <p>{index + 2}m ago</p>
              </div>
            </div>
          ))}
        </section>

        <section className="side-panel">
          <h2>Quick Start</h2>
          {[
            ['Create New Execution', 'Executions'],
            ['Browse All Tools', 'Tools'],
            ['Create Workflow', 'Workflows'],
            ['Import Dataset', 'Datasets'],
          ].map(([item, nextView]) => (
            <button className="quick-link" key={item} onClick={() => onQuickAction(nextView as ViewName)}>
              <span />
              {item}
            </button>
          ))}
        </section>
      </aside>
    </section>
  );
}

function UtilityView({ view }: { view: Exclude<ViewName, 'Workspace' | 'Admin' | 'Runner'> }) {
  return (
    <section className="utility-view">
      <div className="section-heading">
        <div>
          <h1>{view}</h1>
          <p>{viewDescriptions[view]}</p>
        </div>
      </div>
      <div className="utility-panel">
        <h2>{view} workspace</h2>
        <p>This area is wired as a real navigation state and ready for the next implementation slice.</p>
      </div>
    </section>
  );
}
