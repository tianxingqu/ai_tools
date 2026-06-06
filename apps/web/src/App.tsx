import { useMemo, useState } from 'react';

const tools = [
  {
    name: 'Script Builder',
    category: 'Content & Writing',
    description: 'Generate structured scripts, outlines, and content drafts with AI assistance.',
    icon: 'doc',
    featured: true,
    active: true,
  },
  {
    name: 'Prompt Optimizer',
    category: 'Productivity',
    description: 'Refine prompts for stronger responses, cleaner structure, and higher output quality.',
    icon: 'chat',
    featured: true,
    active: true,
  },
  {
    name: 'Image Workflow',
    category: 'Media & Design',
    description: 'Create, edit, and enhance images using advanced AI image pipelines.',
    icon: 'image',
    featured: true,
    active: true,
  },
  {
    name: 'Video Planner',
    category: 'Video',
    description: 'Plan video content with AI-powered storyboards, shot lists, and scripting.',
    icon: 'video',
    featured: true,
    active: true,
  },
];

const categories = ['All', 'Content & Writing', 'Productivity', 'Media & Design', 'Video'];

const recentExecutions = [
  { name: 'YouTube Script - AI Trends', tool: 'Script Builder', status: 'Completed', duration: '1m 32s' },
  { name: 'Blog Header Visuals', tool: 'Image Workflow', status: 'Running', duration: '-' },
  { name: 'Explainer Video Plan', tool: 'Video Planner', status: 'Queued', duration: '-' },
];

export function App() {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [query, setQuery] = useState('');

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

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Main navigation">
        <div className="brand">
          <div className="brand-mark">A</div>
          <span>AI Tools Lab</span>
        </div>

        <nav className="nav-list">
          {['Workspace', 'Tools', 'Workflows', 'Executions', 'Datasets', 'Integrations', 'API Keys', 'Settings'].map(
            (item, index) => (
              <button className={index === 0 ? 'nav-item active' : 'nav-item'} key={item}>
                <span className="nav-icon" aria-hidden="true" />
                {item}
              </button>
            ),
          )}
        </nav>

        <div className="workspace-switcher">
          <span>Current Workspace</span>
          <strong>AI Tools Lab</strong>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <button className="icon-button" aria-label="Toggle navigation">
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
            />
          </label>
          <button className="primary-button">New</button>
        </header>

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
              {visibleTools.map((tool) => (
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
                    <button className="launch-button">Launch</button>
                    <button className="bookmark-button" aria-label={`Save ${tool.name}`} />
                  </div>
                </article>
              ))}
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
              {['Create New Execution', 'Browse All Tools', 'Create Workflow', 'Import Dataset'].map((item) => (
                <button className="quick-link" key={item}>
                  <span />
                  {item}
                </button>
              ))}
            </section>
          </aside>
        </section>
      </main>
    </div>
  );
}
