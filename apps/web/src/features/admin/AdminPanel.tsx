import { useState } from 'react';

interface CategoryRow {
  name: string;
  slug: string;
}

interface ToolRow {
  name: string;
  slug: string;
}

export function AdminPanel() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [categoryName, setCategoryName] = useState('');
  const [categorySlug, setCategorySlug] = useState('');
  const [toolName, setToolName] = useState('');
  const [toolSlug, setToolSlug] = useState('');
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [tools, setTools] = useState<ToolRow[]>([]);

  if (!loggedIn) {
    return (
      <section className="admin-login">
        <h1>Admin Login</h1>
        <label>
          <span>Email</span>
          <input aria-label="Email" value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
        <label>
          <span>Password</span>
          <input
            aria-label="Password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
        <button
          className="primary-button"
          onClick={() => {
            if (email === 'admin@ai-tools.local' && password === 'admin123456') {
              setLoggedIn(true);
            }
          }}
          type="button"
        >
          Sign In
        </button>
      </section>
    );
  }

  return (
    <section className="admin-panel">
      <div className="section-heading">
        <div>
          <h1>Admin Workspace</h1>
          <p>Maintain categories, tools, recommendations, and plugin-ready metadata.</p>
        </div>
      </div>

      <div className="admin-grid">
        <section className="admin-card">
          <h2>Category Management</h2>
          <label>
            <span>Category name</span>
            <input
              aria-label="Category name"
              value={categoryName}
              onChange={(event) => setCategoryName(event.target.value)}
            />
          </label>
          <label>
            <span>Category slug</span>
            <input
              aria-label="Category slug"
              value={categorySlug}
              onChange={(event) => setCategorySlug(event.target.value)}
            />
          </label>
          <button
            className="primary-button"
            onClick={() => {
              setCategories((current) => [...current, { name: categoryName, slug: categorySlug }]);
              setCategoryName('');
              setCategorySlug('');
            }}
            type="button"
          >
            Create Category
          </button>
          <div className="admin-list">
            {categories.map((category) => (
              <span key={category.slug}>{category.name}</span>
            ))}
          </div>
        </section>

        <section className="admin-card">
          <h2>Tool Management</h2>
          <label>
            <span>Tool name</span>
            <input aria-label="Tool name" value={toolName} onChange={(event) => setToolName(event.target.value)} />
          </label>
          <label>
            <span>Tool slug</span>
            <input aria-label="Tool slug" value={toolSlug} onChange={(event) => setToolSlug(event.target.value)} />
          </label>
          <button
            className="primary-button"
            onClick={() => {
              setTools((current) => [...current, { name: toolName, slug: toolSlug }]);
              setToolName('');
              setToolSlug('');
            }}
            type="button"
          >
            Create Tool
          </button>
          <div className="admin-list">
            {tools.map((tool) => (
              <span key={tool.slug}>{tool.name}</span>
            ))}
          </div>
        </section>
      </div>
    </section>
  );
}
