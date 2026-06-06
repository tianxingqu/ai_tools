import { useState } from 'react';

interface CategoryRow {
  name: string;
  slug: string;
}

interface ToolRow {
  name: string;
  slug: string;
}

type AdminLanguage = 'zh' | 'en';

const adminCopy = {
  zh: {
    loginTitle: '管理员登录',
    email: '邮箱',
    password: '密码',
    signIn: '登录',
    workspaceTitle: '管理工作台',
    workspaceSubtitle: '维护分类、工具、推荐位和插件化元数据。',
    categoryManagement: '分类管理',
    categoryName: '分类名称',
    categorySlug: '分类标识',
    createCategory: '创建分类',
    toolManagement: '工具管理',
    toolName: '工具名称',
    toolSlug: '工具标识',
    createTool: '创建工具',
  },
  en: {
    loginTitle: 'Admin Login',
    email: 'Email',
    password: 'Password',
    signIn: 'Sign In',
    workspaceTitle: 'Admin Workspace',
    workspaceSubtitle: 'Maintain categories, tools, recommendations, and plugin-ready metadata.',
    categoryManagement: 'Category Management',
    categoryName: 'Category name',
    categorySlug: 'Category slug',
    createCategory: 'Create Category',
    toolManagement: 'Tool Management',
    toolName: 'Tool name',
    toolSlug: 'Tool slug',
    createTool: 'Create Tool',
  },
} satisfies Record<AdminLanguage, Record<string, string>>;

export function AdminPanel({ language = 'en' }: { language?: AdminLanguage }) {
  const [loggedIn, setLoggedIn] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [categoryName, setCategoryName] = useState('');
  const [categorySlug, setCategorySlug] = useState('');
  const [toolName, setToolName] = useState('');
  const [toolSlug, setToolSlug] = useState('');
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [tools, setTools] = useState<ToolRow[]>([]);
  const copy = adminCopy[language];

  if (!loggedIn) {
    return (
      <section className="admin-login">
        <h1>{copy.loginTitle}</h1>
        <label>
          <span>{copy.email}</span>
          <input aria-label={copy.email} value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
        <label>
          <span>{copy.password}</span>
          <input
            aria-label={copy.password}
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
          {copy.signIn}
        </button>
      </section>
    );
  }

  return (
    <section className="admin-panel">
      <div className="section-heading">
        <div>
          <h1>{copy.workspaceTitle}</h1>
          <p>{copy.workspaceSubtitle}</p>
        </div>
      </div>

      <div className="admin-grid">
        <section className="admin-card">
          <h2>{copy.categoryManagement}</h2>
          <label>
            <span>{copy.categoryName}</span>
            <input
              aria-label={copy.categoryName}
              value={categoryName}
              onChange={(event) => setCategoryName(event.target.value)}
            />
          </label>
          <label>
            <span>{copy.categorySlug}</span>
            <input
              aria-label={copy.categorySlug}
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
            {copy.createCategory}
          </button>
          <div className="admin-list">
            {categories.map((category) => (
              <span key={category.slug}>{category.name}</span>
            ))}
          </div>
        </section>

        <section className="admin-card">
          <h2>{copy.toolManagement}</h2>
          <label>
            <span>{copy.toolName}</span>
            <input aria-label={copy.toolName} value={toolName} onChange={(event) => setToolName(event.target.value)} />
          </label>
          <label>
            <span>{copy.toolSlug}</span>
            <input aria-label={copy.toolSlug} value={toolSlug} onChange={(event) => setToolSlug(event.target.value)} />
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
            {copy.createTool}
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
