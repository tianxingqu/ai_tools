import { useState } from 'react';

import type { PublicToolPluginConfig } from '@ai-tools/shared';

export interface ToolRunnerTool {
  name: string;
  description: string;
  pluginConfig: PublicToolPluginConfig;
}

export interface ToolRunnerCopy {
  runTool: string;
  running: string;
  result: string;
  emptyResult: string;
  taskStatusArea: string;
  taskStatusDescription: string;
  asyncReady: string;
  syncHttp: string;
  selectPlaceholder: string;
  requiredMessage: (label: string) => string;
}

interface ToolRunnerProps {
  tool: ToolRunnerTool;
  executeTool: (input: Record<string, string | number>) => Promise<{ type: string; value: unknown }>;
  copy?: ToolRunnerCopy;
}

const defaultCopy: ToolRunnerCopy = {
  runTool: 'Run Tool',
  running: 'Running...',
  result: 'Result',
  emptyResult: 'Run the tool to generate a result.',
  taskStatusArea: 'Task status area',
  taskStatusDescription: 'Reserved for future image, video, workflow, and batch jobs.',
  asyncReady: 'Async ready',
  syncHttp: 'Sync HTTP',
  selectPlaceholder: 'Select',
  requiredMessage: (label) => `${label} is required`,
};

export function ToolRunner({ tool, executeTool, copy = defaultCopy }: ToolRunnerProps) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [result, setResult] = useState<{ type: string; value: unknown }>();
  const [running, setRunning] = useState(false);

  async function runTool() {
    const nextErrors = Object.fromEntries(
      tool.pluginConfig.inputs
        .filter((field) => field.required && !values[field.name]?.trim())
        .map((field) => [field.name, copy.requiredMessage(field.label)]),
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
        <span className="runner-state">{tool.pluginConfig.async.enabled ? copy.asyncReady : copy.syncHttp}</span>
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
                  <option value="">{copy.selectPlaceholder}</option>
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
            {running ? copy.running : copy.runTool}
          </button>
        </form>

        <aside className="result-panel">
          <h2>{copy.result}</h2>
          {result ? <pre>{String(result.value)}</pre> : <p>{copy.emptyResult}</p>}
          <div className="task-reservation">
            <span>{copy.taskStatusArea}</span>
            <p>{copy.taskStatusDescription}</p>
          </div>
        </aside>
      </div>
    </section>
  );
}
