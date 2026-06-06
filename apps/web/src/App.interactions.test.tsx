import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { App } from './App';

describe('App interactions', () => {
  it('opens the plugin tool runner from a tool card launch button', async () => {
    const user = userEvent.setup();
    render(<App />);

    const firstCard = screen.getAllByTestId('tool-card')[0];
    await user.click(within(firstCard).getByRole('button', { name: 'Launch' }));

    expect(screen.getByRole('heading', { name: 'Script Builder' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Run Tool' })).toBeInTheDocument();
  });

  it('opens the admin workspace from the New button', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'New' }));

    expect(screen.getByText('Admin Login')).toBeInTheDocument();
  });

  it('changes visible workspace when sidebar nav is clicked', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Executions' }));

    expect(screen.getByRole('heading', { name: 'Executions' })).toBeInTheDocument();
    expect(screen.getByText('Monitor recent tool runs, queued jobs, and execution outcomes.')).toBeInTheDocument();
  });

  it('toggles bookmark state from a tool card', async () => {
    const user = userEvent.setup();
    render(<App />);

    const firstCard = screen.getAllByTestId('tool-card')[0];
    await user.click(within(firstCard).getByRole('button', { name: 'Save Script Builder' }));

    expect(within(firstCard).getByRole('button', { name: 'Saved Script Builder' })).toBeInTheDocument();
  });
});
