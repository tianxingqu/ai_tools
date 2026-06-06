import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { AdminPanel } from './AdminPanel';

describe('AdminPanel', () => {
  it('shows login before admin content', () => {
    render(<AdminPanel />);

    expect(screen.getByText('Admin Login')).toBeInTheDocument();
    expect(screen.queryByText('Tool Management')).not.toBeInTheDocument();
  });

  it('logs in and displays admin overview', async () => {
    const user = userEvent.setup();
    render(<AdminPanel />);

    await user.type(screen.getByLabelText('Email'), 'admin@ai-tools.local');
    await user.type(screen.getByLabelText('Password'), 'admin123456');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    expect(screen.getByText('Tool Management')).toBeInTheDocument();
    expect(screen.getByText('Category Management')).toBeInTheDocument();
  });

  it('creates a category and plugin tool', async () => {
    const user = userEvent.setup();
    render(<AdminPanel />);

    await user.type(screen.getByLabelText('Email'), 'admin@ai-tools.local');
    await user.type(screen.getByLabelText('Password'), 'admin123456');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));
    await user.type(screen.getByLabelText('Category name'), 'Writing');
    await user.type(screen.getByLabelText('Category slug'), 'writing');
    await user.click(screen.getByRole('button', { name: 'Create Category' }));
    await user.type(screen.getByLabelText('Tool name'), 'Script Builder');
    await user.type(screen.getByLabelText('Tool slug'), 'script-builder');
    await user.click(screen.getByRole('button', { name: 'Create Tool' }));

    expect(screen.getByText('Writing')).toBeInTheDocument();
    expect(screen.getByText('Script Builder')).toBeInTheDocument();
  });
});
