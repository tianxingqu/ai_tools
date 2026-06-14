import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AdminPanel } from './AdminPanel';

const initialCategories = [
  {
    id: 'cat-video',
    name: '视频',
    slug: 'video',
    description: '视频处理',
    icon: 'video',
    sortOrder: 10,
    enabled: true,
  },
];

const initialTools = [
  {
    id: 'tool-local-video',
    name: '本地视频切割与抽帧工具',
    slug: 'local-video-toolkit',
    description: '本地运行的视频工具',
    icon: 'video',
    categoryId: 'cat-video',
    tags: ['video'],
    featured: true,
    sortOrder: 1,
    enabled: true,
    version: '0.1.0',
    reviewStatus: 'approved',
    executionMode: 'hybrid',
    distributionConfig: {
      type: 'local-package',
      packagePath: 'tools/local-video-toolkit',
      startCommand: 'tools/local-video-toolkit/start.bat',
    },
  },
];

function mockAdminApi() {
  const categories = [...initialCategories];
  const tools = [...initialTools];
  const requests: Array<{ method: string; url: string; body?: unknown; authorization?: string | null }> = [];

  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const body = init?.body ? JSON.parse(String(init.body)) : undefined;
      requests.push({
        method: init?.method ?? 'GET',
        url,
        body,
        authorization: init?.headers instanceof Headers ? init.headers.get('Authorization') : (init?.headers as Record<string, string> | undefined)?.Authorization,
      });

      if (url.endsWith('/auth/login')) {
        return Response.json({ accessToken: 'admin-token', user: { displayName: 'Admin', role: 'admin' } });
      }

      if (url.endsWith('/admin/categories') && init?.method === 'POST') {
        const category = { id: 'cat-writing', ...body };
        categories.push(category);
        return Response.json(category);
      }

      if (url.endsWith('/admin/tools') && init?.method === 'POST') {
        const tool = { id: 'tool-published', reviewStatus: 'approved', ...body };
        tools.push(tool);
        return Response.json(tool);
      }

      if (url.endsWith('/admin/categories')) {
        return Response.json(categories);
      }

      if (url.endsWith('/admin/tools')) {
        return Response.json(tools);
      }

      return new Response(null, { status: 404 });
    }),
  );

  return requests;
}

function findLastRequest(
  requests: Array<{ method: string; url: string; body?: unknown; authorization?: string | null }>,
  predicate: (request: { method: string; url: string; body?: unknown; authorization?: string | null }) => boolean,
) {
  return [...requests].reverse().find(predicate);
}

async function login(user = userEvent.setup()) {
  await user.type(screen.getByLabelText('Email'), 'admin@ai-tools.local');
  await user.type(screen.getByLabelText('Password'), 'admin123456');
  await user.click(screen.getByRole('button', { name: 'Sign In' }));
  await screen.findByRole('heading', { level: 1, name: 'Tool Publishing' });
  return user;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('AdminPanel', () => {
  it('shows login before admin content', () => {
    render(<AdminPanel />);

    expect(screen.getByText('Admin Login')).toBeInTheDocument();
    expect(screen.queryByText('Tool Publishing')).not.toBeInTheDocument();
  });

  it('logs in through the API and loads admin catalog data', async () => {
    const requests = mockAdminApi();
    const user = userEvent.setup();
    render(<AdminPanel />);

    await login(user);

    expect(screen.getByText('本地视频切割与抽帧工具')).toBeInTheDocument();
    expect(screen.getAllByText('视频').length).toBeGreaterThan(0);
    expect(requests.find((request) => request.url.endsWith('/auth/login'))?.body).toEqual({
      email: 'admin@ai-tools.local',
      password: 'admin123456',
    });
    expect(requests.some((request) => request.url.endsWith('/admin/categories') && request.authorization === 'Bearer admin-token')).toBe(true);
    expect(requests.some((request) => request.url.endsWith('/admin/tools') && request.authorization === 'Bearer admin-token')).toBe(true);
  });

  it('creates a database category through the API', async () => {
    const requests = mockAdminApi();
    const user = userEvent.setup();
    render(<AdminPanel />);
    await login(user);

    await user.type(screen.getByLabelText('Category name'), '内容');
    await user.type(screen.getByLabelText('Category slug'), 'content');
    await user.type(screen.getByLabelText('Category description'), '内容处理工具');
    await user.clear(screen.getByLabelText('Category icon'));
    await user.type(screen.getByLabelText('Category icon'), 'file-text');
    await user.clear(screen.getByLabelText('Category sort order'));
    await user.type(screen.getByLabelText('Category sort order'), '20');
    await user.click(screen.getByRole('button', { name: 'Create Category' }));

    await waitFor(() => expect(screen.getAllByText('内容').length).toBeGreaterThan(0));
    expect(findLastRequest(requests, (request) => request.url.endsWith('/admin/categories') && request.method === 'POST')?.body).toEqual({
      name: '内容',
      slug: 'content',
      description: '内容处理工具',
      icon: 'file-text',
      sortOrder: 20,
      enabled: true,
    });
  });

  it('publishes a local tool with distribution metadata through the API', async () => {
    const requests = mockAdminApi();
    const user = userEvent.setup();
    render(<AdminPanel />);
    await login(user);

    await user.type(screen.getByLabelText('Tool name'), '批量视频工具');
    await user.type(screen.getByLabelText('Tool slug'), 'batch-video-tool');
    await user.type(screen.getByLabelText('Tool description'), '本地批量处理视频');
    await user.clear(screen.getByLabelText('Tool icon'));
    await user.type(screen.getByLabelText('Tool icon'), 'video');
    await user.selectOptions(screen.getByLabelText('Tool category'), 'cat-video');
    await user.type(screen.getByLabelText('Tool tags'), 'video, local');
    await user.clear(screen.getByLabelText('Tool sort order'));
    await user.type(screen.getByLabelText('Tool sort order'), '5');
    await user.type(screen.getByLabelText('Tool version'), '1.0.0');
    await user.selectOptions(screen.getByLabelText('Execution mode'), 'local');
    await user.type(screen.getByLabelText('Package path'), 'tools/batch-video');
    await user.type(screen.getByLabelText('README path'), 'tools/batch-video/README.md');
    await user.type(screen.getByLabelText('Start command'), 'tools/batch-video/start.bat');
    await user.type(screen.getByLabelText('Expected local URL'), 'http://127.0.0.1:7900');
    await user.type(screen.getByLabelText('Requirements'), 'Python 3.9+, FFmpeg');
    await user.type(screen.getByLabelText('Supported platforms'), 'Windows');
    await user.click(screen.getByRole('button', { name: 'Publish Tool' }));

    await waitFor(() => expect(screen.getByText('批量视频工具')).toBeInTheDocument());
    expect(findLastRequest(requests, (request) => request.url.endsWith('/admin/tools') && request.method === 'POST')?.body).toEqual({
      name: '批量视频工具',
      slug: 'batch-video-tool',
      description: '本地批量处理视频',
      icon: 'video',
      categoryId: 'cat-video',
      tags: ['video', 'local'],
      featured: false,
      sortOrder: 5,
      enabled: true,
      version: '1.0.0',
      executionMode: 'local',
      distributionConfig: {
        type: 'local-package',
        packagePath: 'tools/batch-video',
        readmePath: 'tools/batch-video/README.md',
        startCommand: 'tools/batch-video/start.bat',
        expectedLocalUrl: 'http://127.0.0.1:7900',
        requirements: ['Python 3.9+', 'FFmpeg'],
        supportedPlatforms: ['Windows'],
      },
    });
  });

  it('shows API errors without clearing the tool form', async () => {
    mockAdminApi();
    vi.mocked(fetch).mockImplementationOnce(async () => Response.json({ accessToken: 'admin-token', user: { role: 'admin' } }));
    vi.mocked(fetch).mockImplementationOnce(async () => Response.json(initialCategories));
    vi.mocked(fetch).mockImplementationOnce(async () => Response.json(initialTools));
    vi.mocked(fetch).mockImplementationOnce(async () => new Response(JSON.stringify({ message: 'hosted config required' }), { status: 400 }));

    const user = userEvent.setup();
    render(<AdminPanel />);
    await login(user);

    await user.type(screen.getByLabelText('Tool name'), 'Hosted Tool');
    await user.type(screen.getByLabelText('Tool slug'), 'hosted-tool');
    await user.type(screen.getByLabelText('Tool description'), 'Hosted tool without config');
    await user.type(screen.getByLabelText('Tool icon'), 'chat');
    await user.selectOptions(screen.getByLabelText('Tool category'), 'cat-video');
    await user.type(screen.getByLabelText('Tool version'), '1.0.0');
    await user.selectOptions(screen.getByLabelText('Execution mode'), 'hosted');
    await user.click(screen.getByRole('button', { name: 'Publish Tool' }));

    expect(await screen.findByText('hosted config required')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Hosted Tool')).toBeInTheDocument();
  });

  it('renders readable Chinese admin copy', () => {
    render(<AdminPanel language="zh" />);

    expect(screen.getByText('管理员登录')).toBeInTheDocument();
    expect(screen.getByText('登录')).toBeInTheDocument();
    expect(screen.queryByText('绠＄悊鍛樼櫥褰?')).not.toBeInTheDocument();
  });
});
