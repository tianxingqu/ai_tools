import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ToolRunner, type ToolRunnerTool } from './ToolRunner';

const tool = {
  name: 'Script Builder',
  description: 'Generate scripts',
  pluginConfig: {
    inputs: [
      { name: 'topic', label: 'Topic', type: 'textarea', required: true },
      {
        name: 'tone',
        label: 'Tone',
        type: 'select',
        options: [
          { label: 'Professional', value: 'professional' },
          { label: 'Energetic', value: 'energetic' },
        ],
      },
      { name: 'duration', label: 'Duration', type: 'number' },
    ],
    result: { type: 'text' },
    async: { enabled: false },
  },
} satisfies ToolRunnerTool;

describe('ToolRunner', () => {
  it('renders dynamic fields from plugin config', () => {
    render(<ToolRunner executeTool={vi.fn()} tool={tool} />);

    expect(screen.getByLabelText('Topic')).toBeInTheDocument();
    expect(screen.getByLabelText('Tone')).toBeInTheDocument();
    expect(screen.getByLabelText('Duration')).toBeInTheDocument();
  });

  it('blocks submit when a required field is empty', async () => {
    const user = userEvent.setup();
    const executeTool = vi.fn();
    render(<ToolRunner executeTool={executeTool} tool={tool} />);

    await user.click(screen.getByRole('button', { name: 'Run Tool' }));

    expect(screen.getByText('Topic is required')).toBeInTheDocument();
    expect(executeTool).not.toHaveBeenCalled();
  });

  it('displays a successful text result', async () => {
    const user = userEvent.setup();
    const executeTool = vi.fn().mockResolvedValue({ type: 'text', value: 'Generated script result' });
    render(<ToolRunner executeTool={executeTool} tool={tool} />);

    await user.type(screen.getByLabelText('Topic'), 'AI tools');
    await user.selectOptions(screen.getByLabelText('Tone'), 'energetic');
    await user.type(screen.getByLabelText('Duration'), '60');
    await user.click(screen.getByRole('button', { name: 'Run Tool' }));

    expect(executeTool).toHaveBeenCalledWith({
      topic: 'AI tools',
      tone: 'energetic',
      duration: 60,
    });
    expect(await screen.findByText('Generated script result')).toBeInTheDocument();
  });
});
