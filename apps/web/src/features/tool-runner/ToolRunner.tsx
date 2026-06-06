import { useState } from 'react';

import type { PublicToolPluginConfig } from '@ai-tools/shared';

export interface ToolRunnerTool {
  name: string;
  description: string;
  pluginConfig: PublicToolPluginConfig;
}

interface ToolRunnerProps {
  tool: ToolRunnerTool;
  executeTool: (input: Record<string, string | number>) => Promise<{ type: string; value: unknown }>;
}

export function ToolRunner({ tool, executeTool }: ToolRunnerProps) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [result, setResult] = useState<{ type: string; value: unknown }>();
  const [running, setRunning] = useState(false);

  async function runTool() {
    const nextErrors = Object.fromEntries(
      tool.pluginConfig.inputs
        .filter((field) => field.required && !values[field.name]?.trim())
        .map((field) => [field.name, `${field.label} is required`]),
    );

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setRunning(true);
    try {
      const payload = Object.fromEntries(
        tool.pluginConfig.inputs.map((field) => [
          field.name,
          field.type === 'number' ? Number(values[field.name] ?? 0) : values[field.name] ?? '',
        ]),
      );
      setResult(await executeTool(payload));
    } finally {
      setRunning(false);
    }
  }

  return (
    <section className="runner-panel">
      <div className="runner-header">
        <div>
          <h1>{tool.name}</h1>
          <p>{tool.description}</p>
        </div>
        <span className="runner-state">{tool.pluginConfig.async.enabled ? 'Async ready' : 'Sync HTTP'}</span>
      </div>

      <div className="runner-grid">
        <form className="runner-form" onSubmit={(event) => event.preventDefault()}>
          {tool.pluginConfig.inputs.map((field) => (
            <label className="runner-field" key={field.name}>
              <span>{field.label}</span>
              {field.type === 'textarea' ? (
                <textarea
                  aria-label={field.label}
                  value={values[field.name] ?? ''}
                  onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))}
                />
              ) : null}
              {field.type === 'select' ? (
                <select
                  aria-label={field.label}
                  value={values[field.name] ?? ''}
                  onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))}
                >
                  <option value="">Select</option>
                  {field.options?.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              ) : null}
              {field.type === 'text' || field.type === 'number' ? (
                <input
                  aria-label={field.label}
                  type={field.type}
                  value={values[field.name] ?? ''}
                  onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))}
                />
              ) : null}
              {errors[field.name] ? <strong className="field-error">{errors[field.name]}</strong> : null}
            </label>
          ))}

          <button className="primary-button run-button" disabled={running} onClick={runTool} type="button">
            {running ? 'Running...' : 'Run Tool'}
          </button>
        </form>

        <aside className="result-panel">
          <h2>Result</h2>
          {result ? <pre>{String(result.value)}</pre> : <p>Run the tool to generate a result.</p>}
          <div className="task-reservation">
            <span>Task status area</span>
            <p>Reserved for future image, video, workflow, and batch jobs.</p>
          </div>
        </aside>
      </div>
    </section>
  );
}
