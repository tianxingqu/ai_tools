import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { App } from '../../App';

const videoCategory = {
  id: 'cat-video',
  name: '视频',
  slug: 'video',
  description: '视频处理',
  icon: 'video',
  sortOrder: 10,
  enabled: true,
};

const localVideoTool = {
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
};

function mockCatalog(categories = [videoCategory], tools = [localVideoTool]) {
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

describe('public portal', () => {
  it('renders database configured tools without workspace-only chrome or fake demo cards', async () => {
    mockCatalog();
    render(<App />);

    expect(await screen.findByRole('heading', { name: '工具库' })).toBeInTheDocument();
    expect(screen.getByText('本地视频切割与抽帧工具')).toBeInTheDocument();
    expect(screen.queryByText('脚本生成器')).not.toBeInTheDocument();
    expect(screen.queryByText('当前工作区')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '工作台' })).not.toBeInTheDocument();

    const card = screen.getByTestId('tool-card');
    expect(within(card).getByTestId('tool-icon')).toHaveTextContent('▶');
    expect(within(card).getByText('Hybrid')).toBeInTheDocument();
  });

  it('filters tools by database category and keyword', async () => {
    const user = userEvent.setup();
    mockCatalog(
      [
        videoCategory,
        { ...videoCategory, id: 'cat-writing', name: '内容', slug: 'content', icon: 'file-text', sortOrder: 20 },
      ],
      [
        localVideoTool,
        {
          ...localVideoTool,
          id: 'tool-writing',
          name: '数据库里的写作工具',
          slug: 'writer-from-db',
          categoryId: 'cat-writing',
          icon: 'file-text',
          executionMode: 'local',
        },
      ],
    );
    render(<App />);

    await screen.findByText('本地视频切割与抽帧工具');
    const categoryStrip = screen.getByLabelText('工具分类');
    await user.click(within(categoryStrip).getByRole('button', { name: /视频/ }));

    expect(screen.getAllByTestId('tool-card')).toHaveLength(1);
    expect(screen.getByText('本地视频切割与抽帧工具')).toBeInTheDocument();
    expect(screen.queryByText('数据库里的写作工具')).not.toBeInTheDocument();

    await user.click(within(categoryStrip).getByRole('button', { name: /全部/ }));
    await user.type(screen.getByRole('searchbox', { name: '搜索工具' }), '写作');

    expect(screen.getAllByTestId('tool-card')).toHaveLength(1);
    expect(screen.getByText('数据库里的写作工具')).toBeInTheDocument();
  });

  it('shows an empty state when the database has no public tools', async () => {
    mockCatalog([videoCategory], []);
    render(<App />);

    await waitFor(() => expect(screen.getByText('暂无可用工具')).toBeInTheDocument());
    expect(screen.queryByTestId('tool-card')).not.toBeInTheDocument();
  });
});
