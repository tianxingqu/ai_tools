import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { App } from '../../App';

describe('public portal', () => {
  it('renders featured tools first with card details', () => {
    render(<App />);

    const cards = screen.getAllByTestId('tool-card');

    expect(cards[0]).toHaveTextContent('Script Builder');
    expect(cards[0]).toHaveTextContent('Content & Writing');
    expect(cards[0]).toHaveTextContent('Generate structured scripts');
    expect(cards[0]).toHaveTextContent('Launch');
  });

  it('filters tools by category', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Video' }));

    const cards = screen.getAllByTestId('tool-card');
    expect(cards).toHaveLength(1);
    expect(within(cards[0]).getByText('Video Planner')).toBeInTheDocument();
    expect(within(cards[0]).queryByText('Prompt Optimizer')).not.toBeInTheDocument();
  });

  it('filters tools by keyword', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByRole('searchbox', { name: 'Search tools' }), 'image');

    const cards = screen.getAllByTestId('tool-card');
    expect(cards).toHaveLength(1);
    expect(within(cards[0]).getByText('Image Workflow')).toBeInTheDocument();
    expect(within(cards[0]).queryByText('Script Builder')).not.toBeInTheDocument();
  });
});
