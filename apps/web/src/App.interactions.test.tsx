import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { App } from './App';

const categories = [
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

const tools = [
  {
    id: 'tool-local-video',
    name: '本地视频切割与抽帧工具',
    slug: 'local-video-toolkit',
    description: '本地运行的视频切割、并发抽帧和可选合并工具。',
    icon: 'video',
    categoryId: 'cat-video',
    tags: ['video', 'local'],
    featured: true,
    sortOrder: 1,
    enabled: true,
    version: '0.1.0',
    reviewStatus: 'approved',
    executionMode: 'hybrid',
    demoConfig: { enabled: false },
    distributionConfig: {
      type: 'local-package',
      packagePath: 'tools/local-video-toolkit',
      readmePath: 'tools/local-video-toolkit/README.md',
      startCommand: 'tools/local-video-toolkit/start.bat',
      expectedLocalUrl: 'http://127.0.0.1:7860',
      requirements: ['Python 3.9+', 'FFmpeg', 'FFprobe'],
      supportedPlatforms: ['Windows'],
    },
  },
];

function mockCatalog() {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/categories')) {
        return Response.json(categories);
      }
      if (url.endsWith('/tools')) {
        return Response.json(tools);
      }
      return new Response(null, { status: 404 });
    }),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('App interactions', () => {
  it('switches between Chinese and English interface copy without translating database tool data', async () => {
    const user = userEvent.setup();
    mockCatalog();
    render(<App />);

    expect(await screen.findByRole('heading', { name: '工具库' })).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Language'), 'en');

    expect(screen.getByRole('heading', { name: 'Tool Library' })).toBeInTheDocument();
    expect(screen.getByText('本地视频切割与抽帧工具')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Launch' })).not.toHaveLength(0);

    await user.selectOptions(screen.getByLabelText('Language'), 'zh');

    expect(screen.getByRole('heading', { name: '工具库' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: '启动' })).not.toHaveLength(0);
  });

  it('opens Local Video Toolkit as a hybrid local package detail', async () => {
    const user = userEvent.setup();
    mockCatalog();
    render(<App />);

    const localVideoCard = await screen.findByTestId('tool-card');
    await user.click(within(localVideoCard).getByRole('button', { name: '启动' }));

    expect(screen.getByRole('heading', { name: '本地视频切割与抽帧工具' })).toBeInTheDocument();
    expect(screen.getAllByText('本地运行')).not.toHaveLength(0);
    expect(screen.getByText('tools/local-video-toolkit/start.bat')).toBeInTheDocument();
    expect(screen.getByText('http://127.0.0.1:7860')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '运行工具' })).not.toBeInTheDocument();
  });

  it('opens the admin page from the New button', async () => {
    const user = userEvent.setup();
    mockCatalog();
    render(<App />);

    await user.click(await screen.findByRole('button', { name: '新建' }));

    expect(screen.getByText('管理员登录')).toBeInTheDocument();
  });

  it('changes visible page when sidebar nav is clicked', async () => {
    const user = userEvent.setup();
    mockCatalog();
    render(<App />);

    await user.click(await screen.findByRole('button', { name: '执行记录' }));

    expect(screen.getByRole('heading', { name: '执行记录' })).toBeInTheDocument();
    expect(screen.getByText('查看工具运行、排队任务和执行结果。')).toBeInTheDocument();
  });

  it('toggles bookmark state from a database tool card', async () => {
    const user = userEvent.setup();
    mockCatalog();
    render(<App />);

    const card = await screen.findByTestId('tool-card');
    await user.click(within(card).getByRole('button', { name: '收藏 本地视频切割与抽帧工具' }));

    expect(within(card).getByRole('button', { name: '已收藏 本地视频切割与抽帧工具' })).toBeInTheDocument();
  });
});
