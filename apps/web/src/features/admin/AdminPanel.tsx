import { useEffect, useMemo, useState } from 'react';

import type { ExecutionMode } from '@ai-tools/shared';

import {
  createAdminCategory,
  createAdminTool,
  fetchAdminCategories,
  fetchAdminTools,
  loginAdmin,
  type CategoryInput,
  type ToolInput,
} from '../../api/admin';
import type { PublicCategory, PublicTool } from '../../api/catalog';

type AdminLanguage = 'zh' | 'en';

const adminCopy = {
  zh: {
    loginTitle: '管理员登录',
    email: '邮箱',
    password: '密码',
    signIn: '登录',
    workspaceTitle: '工具发布',
    workspaceSubtitle: '维护数据库里的分类和工具，让前台工具库可以直接展示和运行。',
    categoryManagement: '分类管理',
    categoryName: '分类名称',
    categorySlug: '分类标识',
    categoryDescription: '分类描述',
    categoryIcon: '分类图标',
    categorySortOrder: '分类排序',
    enabled: '启用',
    createCategory: '创建分类',
    toolManagement: '工具发布',
    toolName: '工具名称',
    toolSlug: '工具标识',
    toolDescription: '工具描述',
    toolIcon: '工具图标',
    toolCategory: '工具分类',
    toolTags: '工具标签',
    toolSortOrder: '工具排序',
    toolVersion: '工具版本',
    executionMode: '运行模式',
    featured: '精选',
    distributionType: '分发类型',
    packagePath: '工具包路径',
    readmePath: '说明文档路径',
    startCommand: '启动命令',
    expectedLocalUrl: '本地地址',
    requirements: '运行依赖',
    supportedPlatforms: '支持平台',
    publishTool: '发布工具',
    existingCategories: '已有分类',
    existingTools: '已有工具',
    loading: '加载中...',
    error: '操作失败',
    signedIn: '已登录',
    disabled: '停用',
  },
  en: {
    loginTitle: 'Admin Login',
    email: 'Email',
    password: 'Password',
    signIn: 'Sign In',
    workspaceTitle: 'Tool Publishing',
    workspaceSubtitle: 'Maintain database-backed categories and tools for the public tool library.',
    categoryManagement: 'Category Management',
    categoryName: 'Category name',
    categorySlug: 'Category slug',
    categoryDescription: 'Category description',
    categoryIcon: 'Category icon',
    categorySortOrder: 'Category sort order',
    enabled: 'Enabled',
    createCategory: 'Create Category',
    toolManagement: 'Tool Publishing',
    toolName: 'Tool name',
    toolSlug: 'Tool slug',
    toolDescription: 'Tool description',
    toolIcon: 'Tool icon',
    toolCategory: 'Tool category',
    toolTags: 'Tool tags',
    toolSortOrder: 'Tool sort order',
    toolVersion: 'Tool version',
    executionMode: 'Execution mode',
    featured: 'Featured',
    distributionType: 'Distribution type',
    packagePath: 'Package path',
    readmePath: 'README path',
    startCommand: 'Start command',
    expectedLocalUrl: 'Expected local URL',
    requirements: 'Requirements',
    supportedPlatforms: 'Supported platforms',
    publishTool: 'Publish Tool',
    existingCategories: 'Existing Categories',
    existingTools: 'Existing Tools',
    loading: 'Loading...',
    error: 'Operation failed',
    signedIn: 'signed in',
    disabled: 'Disabled',
  },
} satisfies Record<AdminLanguage, Record<string, string>>;

const defaultCategoryForm: CategoryInput = {
  name: '',
  slug: '',
  description: '',
  icon: 'folder',
  sortOrder: 10,
  enabled: true,
};

const defaultToolForm: ToolInput = {
  name: '',
  slug: '',
  description: '',
  icon: 'video',
  categoryId: '',
  tags: [],
  featured: false,
  sortOrder: 10,
  enabled: true,
  version: '',
  executionMode: 'local',
};

export function AdminPanel({ language = 'en' }: { language?: AdminLanguage }) {
  const [accessToken, setAccessToken] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [categories, setCategories] = useState<PublicCategory[]>([]);
  const [tools, setTools] = useState<PublicTool[]>([]);
  const [categoryForm, setCategoryForm] = useState<CategoryInput>(defaultCategoryForm);
  const [toolForm, setToolForm] = useState<ToolInput>(defaultToolForm);
  const [tagInput, setTagInput] = useState('');
  const [distributionType, setDistributionType] = useState('local-package');
  const [packagePath, setPackagePath] = useState('');
  const [readmePath, setReadmePath] = useState('');
  const [startCommand, setStartCommand] = useState('');
  const [expectedLocalUrl, setExpectedLocalUrl] = useState('');
  const [requirementsInput, setRequirementsInput] = useState('');
  const [platformsInput, setPlatformsInput] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const copy = adminCopy[language];

  const categoryNameById = useMemo(() => new Map(categories.map((category) => [category.id, category.name])), [categories]);

  useEffect(() => {
    if (!accessToken || toolForm.categoryId || categories.length === 0) {
      return;
    }
    setToolForm((current) => ({ ...current, categoryId: categories[0].id }));
  }, [accessToken, categories, toolForm.categoryId]);

  async function loadCatalog(token = accessToken) {
    if (!token) {
      return;
    }

    const [nextCategories, nextTools] = await Promise.all([fetchAdminCategories(token), fetchAdminTools(token)]);
    setCategories(nextCategories);
    setTools(nextTools);
  }

  async function handleLogin() {
    setLoading(true);
    setErrorMessage('');
    try {
      const result = await loginAdmin(email, password);
      setAccessToken(result.accessToken);
      const [nextCategories, nextTools] = await Promise.all([
        fetchAdminCategories(result.accessToken),
        fetchAdminTools(result.accessToken),
      ]);
      setCategories(nextCategories);
      setTools(nextTools);
      setStatusMessage(result.user.displayName ? `${result.user.displayName} ${copy.signedIn}` : '');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : copy.error);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateCategory() {
    setLoading(true);
    setErrorMessage('');
    try {
      await createAdminCategory(accessToken, categoryForm);
      setCategoryForm(defaultCategoryForm);
      await loadCatalog();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : copy.error);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateTool() {
    setLoading(true);
    setErrorMessage('');
    try {
      const input: ToolInput = {
        ...toolForm,
        tags: parseList(tagInput),
        ...(toolForm.executionMode === 'local' || toolForm.executionMode === 'hybrid'
          ? {
              distributionConfig: {
                type: distributionType as 'local-package',
                ...(packagePath ? { packagePath } : {}),
                ...(readmePath ? { readmePath } : {}),
                ...(startCommand ? { startCommand } : {}),
                ...(expectedLocalUrl ? { expectedLocalUrl } : {}),
                ...(requirementsInput ? { requirements: parseList(requirementsInput) } : {}),
                ...(platformsInput ? { supportedPlatforms: parseList(platformsInput) } : {}),
              },
            }
          : {}),
      };
      await createAdminTool(accessToken, input);
      resetToolForm(categories[0]?.id ?? '');
      await loadCatalog();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : copy.error);
    } finally {
      setLoading(false);
    }
  }

  function resetToolForm(categoryId: string) {
    setToolForm({ ...defaultToolForm, categoryId });
    setTagInput('');
    setDistributionType('local-package');
    setPackagePath('');
    setReadmePath('');
    setStartCommand('');
    setExpectedLocalUrl('');
    setRequirementsInput('');
    setPlatformsInput('');
  }

  if (!accessToken) {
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
        {errorMessage ? <p className="admin-error">{errorMessage}</p> : null}
        <button className="primary-button" disabled={loading} onClick={handleLogin} type="button">
          {loading ? copy.loading : copy.signIn}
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

      {statusMessage ? <p className="admin-status">{statusMessage}</p> : null}
      {errorMessage ? <p className="admin-error">{errorMessage}</p> : null}

      <div className="admin-grid">
        <section className="admin-card">
          <h2>{copy.categoryManagement}</h2>
          <AdminTextField label={copy.categoryName} value={categoryForm.name} onChange={(name) => setCategoryForm({ ...categoryForm, name })} />
          <AdminTextField label={copy.categorySlug} value={categoryForm.slug} onChange={(slug) => setCategoryForm({ ...categoryForm, slug })} />
          <AdminTextField
            label={copy.categoryDescription}
            value={categoryForm.description}
            onChange={(description) => setCategoryForm({ ...categoryForm, description })}
          />
          <AdminTextField label={copy.categoryIcon} value={categoryForm.icon} onChange={(icon) => setCategoryForm({ ...categoryForm, icon })} />
          <AdminNumberField
            label={copy.categorySortOrder}
            value={categoryForm.sortOrder}
            onChange={(sortOrder) => setCategoryForm({ ...categoryForm, sortOrder })}
          />
          <AdminCheckbox label={copy.enabled} checked={categoryForm.enabled} onChange={(enabled) => setCategoryForm({ ...categoryForm, enabled })} />
          <button className="primary-button" disabled={loading} onClick={handleCreateCategory} type="button">
            {copy.createCategory}
          </button>
        </section>

        <section className="admin-card">
          <h2>{copy.toolManagement}</h2>
          <AdminTextField label={copy.toolName} value={toolForm.name} onChange={(name) => setToolForm({ ...toolForm, name })} />
          <AdminTextField label={copy.toolSlug} value={toolForm.slug} onChange={(slug) => setToolForm({ ...toolForm, slug })} />
          <AdminTextField
            label={copy.toolDescription}
            value={toolForm.description}
            onChange={(description) => setToolForm({ ...toolForm, description })}
          />
          <AdminTextField label={copy.toolIcon} value={toolForm.icon} onChange={(icon) => setToolForm({ ...toolForm, icon })} />
          <label>
            <span>{copy.toolCategory}</span>
            <select
              aria-label={copy.toolCategory}
              value={toolForm.categoryId}
              onChange={(event) => setToolForm({ ...toolForm, categoryId: event.target.value })}
            >
              <option value="">{copy.toolCategory}</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
          <AdminTextField label={copy.toolTags} value={tagInput} onChange={setTagInput} />
          <AdminNumberField label={copy.toolSortOrder} value={toolForm.sortOrder} onChange={(sortOrder) => setToolForm({ ...toolForm, sortOrder })} />
          <AdminTextField label={copy.toolVersion} value={toolForm.version} onChange={(version) => setToolForm({ ...toolForm, version })} />
          <label>
            <span>{copy.executionMode}</span>
            <select
              aria-label={copy.executionMode}
              value={toolForm.executionMode}
              onChange={(event) => setToolForm({ ...toolForm, executionMode: event.target.value as ExecutionMode })}
            >
              <option value="local">local</option>
              <option value="hybrid">hybrid</option>
              <option value="hosted">hosted</option>
            </select>
          </label>
          <AdminCheckbox label={copy.featured} checked={toolForm.featured} onChange={(featured) => setToolForm({ ...toolForm, featured })} />
          <AdminCheckbox label={copy.enabled} checked={toolForm.enabled} onChange={(enabled) => setToolForm({ ...toolForm, enabled })} />

          {toolForm.executionMode === 'local' || toolForm.executionMode === 'hybrid' ? (
            <div className="admin-subgrid">
              <AdminTextField label={copy.distributionType} value={distributionType} onChange={setDistributionType} />
              <AdminTextField label={copy.packagePath} value={packagePath} onChange={setPackagePath} />
              <AdminTextField label={copy.readmePath} value={readmePath} onChange={setReadmePath} />
              <AdminTextField label={copy.startCommand} value={startCommand} onChange={setStartCommand} />
              <AdminTextField label={copy.expectedLocalUrl} value={expectedLocalUrl} onChange={setExpectedLocalUrl} />
              <AdminTextField label={copy.requirements} value={requirementsInput} onChange={setRequirementsInput} />
              <AdminTextField label={copy.supportedPlatforms} value={platformsInput} onChange={setPlatformsInput} />
            </div>
          ) : null}

          <button className="primary-button" disabled={loading} onClick={handleCreateTool} type="button">
            {copy.publishTool}
          </button>
        </section>
      </div>

      <div className="admin-grid admin-lists">
        <section className="admin-card">
          <h2>{copy.existingCategories}</h2>
          <div className="admin-list">
            {categories.map((category) => (
              <span key={category.id}>{category.name}</span>
            ))}
          </div>
        </section>

        <section className="admin-card">
          <h2>{copy.existingTools}</h2>
          <div className="admin-table">
            {tools.map((tool) => (
              <div className="admin-table-row" key={tool.id}>
                <strong>{tool.name}</strong>
                <span>{tool.slug}</span>
                <span>{tool.executionMode}</span>
                <span>{categoryNameById.get(tool.categoryId) ?? tool.categoryId}</span>
                <span>{tool.enabled ? copy.enabled : copy.disabled}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </section>
  );
}

function AdminTextField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label>
      <span>{label}</span>
      <input aria-label={label} value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function AdminNumberField({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label>
      <span>{label}</span>
      <input aria-label={label} type="number" value={value} onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  );
}

function AdminCheckbox({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="admin-check">
      <input checked={checked} type="checkbox" onChange={(event) => onChange(event.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

function parseList(value: string) {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}
