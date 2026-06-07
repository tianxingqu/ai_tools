import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { App } from './App';

describe('App interactions', () => {
  it('switches between Chinese and English interface copy', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByRole('heading', { name: '精选 AI 工具' })).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Language'), 'en');

    expect(screen.getByRole('heading', { name: 'Featured AI Tools' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Launch' })).not.toHaveLength(0);

    await user.selectOptions(screen.getByLabelText('Language'), 'zh');

    expect(screen.getByRole('heading', { name: '精选 AI 工具' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: '启动' })).not.toHaveLength(0);
  });

  it('opens the plugin tool runner from a tool card launch button', async () => {
    const user = userEvent.setup();
    render(<App />);

    const firstCard = screen.getAllByTestId('tool-card')[0];
    await user.click(within(firstCard).getByRole('button', { name: '启动' }));

    expect(screen.getByRole('heading', { name: '脚本生成器' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '运行工具' })).toBeInTheDocument();
  });

  it('opens the admin workspace from the New button', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: '新建' }));

    expect(screen.getByText('管理员登录')).toBeInTheDocument();
  });

  it('changes visible workspace when sidebar nav is clicked', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: '执行记录' }));

    expect(screen.getByRole('heading', { name: '执行记录' })).toBeInTheDocument();
    expect(screen.getByText('监控最近的工具运行、排队任务和执行结果。')).toBeInTheDocument();
  });

  it('toggles bookmark state from a tool card', async () => {
    const user = userEvent.setup();
    render(<App />);

    const firstCard = screen.getAllByTestId('tool-card')[0];
    await user.click(within(firstCard).getByRole('button', { name: '收藏 脚本生成器' }));

    expect(within(firstCard).getByRole('button', { name: '已收藏 脚本生成器' })).toBeInTheDocument();
  });

  it('opens Local Video Toolkit as a hybrid local package detail', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: '视频' }));
    const localVideoCard = screen.getByText('本地视频切割与抽帧工具').closest('[data-testid="tool-card"]');
    expect(localVideoCard).not.toBeNull();

    await user.click(within(localVideoCard as HTMLElement).getByRole('button', { name: '启动' }));

    expect(screen.getByRole('heading', { name: '本地视频切割与抽帧工具' })).toBeInTheDocument();
    expect(screen.getAllByText('本地运行')).not.toHaveLength(0);
    expect(screen.getByText('tools/local-video-toolkit/start.bat')).toBeInTheDocument();
    expect(screen.getByText('http://127.0.0.1:7860')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '运行工具' })).not.toBeInTheDocument();
  });
});
