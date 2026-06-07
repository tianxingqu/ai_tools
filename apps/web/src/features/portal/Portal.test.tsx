import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { App } from '../../App';

describe('public portal', () => {
  it('renders featured tools first with Chinese card details by default', () => {
    render(<App />);

    const cards = screen.getAllByTestId('tool-card');

    expect(screen.getByRole('heading', { name: '精选 AI 工具' })).toBeInTheDocument();
    expect(cards[0]).toHaveTextContent('脚本生成器');
    expect(cards[0]).toHaveTextContent('内容与写作');
    expect(cards[0]).toHaveTextContent('生成结构化脚本');
    expect(cards[0]).toHaveTextContent('启动');
  });

  it('filters tools by category', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: '视频' }));

    const cards = screen.getAllByTestId('tool-card');
    expect(cards).toHaveLength(2);
    expect(within(cards[0]).getByText('视频策划器')).toBeInTheDocument();
    expect(within(cards[1]).getByText('本地视频切割与抽帧工具')).toBeInTheDocument();
    expect(within(cards[1]).getByText('Hybrid')).toBeInTheDocument();
    expect(within(cards[0]).queryByText('提示词优化器')).not.toBeInTheDocument();
  });

  it('filters tools by keyword', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByRole('searchbox', { name: '搜索工具' }), '图像');

    const cards = screen.getAllByTestId('tool-card');
    expect(cards).toHaveLength(1);
    expect(within(cards[0]).getByText('图像工作流')).toBeInTheDocument();
    expect(within(cards[0]).queryByText('脚本生成器')).not.toBeInTheDocument();
  });
});
