export type PluginInputType = 'text' | 'textarea' | 'number' | 'select';

export type PluginHttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH';

export type PluginResultType = 'text' | 'json' | 'markdown' | 'link' | 'task';

export interface PluginInputOption {
  label: string;
  value: string;
}

export interface PluginInputField {
  name: string;
  label: string;
  type: PluginInputType;
  required?: boolean;
  placeholder?: string;
  defaultValue?: string | number;
  options?: PluginInputOption[];
}

export interface PluginExecutionConfig {
  type: 'http';
  method: PluginHttpMethod;
  url: string;
  headers?: Record<string, string>;
  bodyMapping?: Record<string, string>;
  timeoutMs?: number;
}

export interface PluginResultConfig {
  type: PluginResultType;
  path?: string;
}

export interface PluginAsyncConfig {
  enabled: boolean;
  pollingPath?: string;
}

export interface ToolPluginConfig {
  inputs: PluginInputField[];
  execution: PluginExecutionConfig;
  result: PluginResultConfig;
  async?: PluginAsyncConfig;
}

export interface PublicToolPluginConfig {
  inputs: PluginInputField[];
  result: PluginResultConfig;
  async: PluginAsyncConfig;
}

const inputTypes = new Set<PluginInputType>(['text', 'textarea', 'number', 'select']);
const httpMethods = new Set<PluginHttpMethod>(['GET', 'POST', 'PUT', 'PATCH']);
const resultTypes = new Set<PluginResultType>(['text', 'json', 'markdown', 'link', 'task']);

export function parsePluginConfig(value: unknown): ToolPluginConfig {
  if (!isRecord(value)) {
    throw new Error('plugin config must be an object');
  }

  const inputs = parseInputs(value.inputs);
  const execution = parseExecution(value.execution);
  const result = parseResult(value.result);
  const asyncConfig = parseAsync(value.async);

  return {
    inputs,
    execution,
    result,
    ...(asyncConfig ? { async: asyncConfig } : {}),
  };
}

export function toPublicPluginConfig(config: ToolPluginConfig): PublicToolPluginConfig {
  return {
    inputs: config.inputs,
    result: config.result,
    async: config.async ?? { enabled: false },
  };
}

function parseInputs(value: unknown): PluginInputField[] {
  if (!Array.isArray(value)) {
    throw new Error('inputs must be an array');
  }

  return value.map((item, index) => {
    if (!isRecord(item)) {
      throw new Error(`inputs[${index}] must be an object`);
    }

    const name = requireString(item.name, `inputs[${index}].name`);
    const label = requireString(item.label, `inputs[${index}].label`);
    const type = requireInputType(item.type, `inputs[${index}].type`);

    return {
      name,
      label,
      type,
      ...(typeof item.required === 'boolean' ? { required: item.required } : {}),
      ...(typeof item.placeholder === 'string' ? { placeholder: item.placeholder } : {}),
      ...(typeof item.defaultValue === 'string' || typeof item.defaultValue === 'number'
        ? { defaultValue: item.defaultValue }
        : {}),
      ...(Array.isArray(item.options)
        ? { options: item.options.map((option, optionIndex) => parseOption(option, index, optionIndex)) }
        : {}),
    };
  });
}

function parseExecution(value: unknown): PluginExecutionConfig {
  if (!isRecord(value)) {
    throw new Error('execution must be an object');
  }

  const type = requireString(value.type, 'execution.type');
  if (type !== 'http') {
    throw new Error('execution.type must be http');
  }

  const method = requireHttpMethod(value.method, 'execution.method');
  const url = requireString(value.url, 'execution.url');

  return {
    type,
    method,
    url,
    ...(isStringRecord(value.headers) ? { headers: value.headers } : {}),
    ...(isStringRecord(value.bodyMapping) ? { bodyMapping: value.bodyMapping } : {}),
    ...(typeof value.timeoutMs === 'number' ? { timeoutMs: value.timeoutMs } : {}),
  };
}

function parseResult(value: unknown): PluginResultConfig {
  if (!isRecord(value)) {
    throw new Error('result must be an object');
  }

  return {
    type: requireResultType(value.type, 'result.type'),
    ...(typeof value.path === 'string' ? { path: value.path } : {}),
  };
}

function parseAsync(value: unknown): PluginAsyncConfig | undefined {
  if (value === undefined) {
    return undefined;
  }

  if (!isRecord(value)) {
    throw new Error('async must be an object');
  }

  if (typeof value.enabled !== 'boolean') {
    throw new Error('async.enabled must be a boolean');
  }

  return {
    enabled: value.enabled,
    ...(typeof value.pollingPath === 'string' ? { pollingPath: value.pollingPath } : {}),
  };
}

function parseOption(value: unknown, inputIndex: number, optionIndex: number): PluginInputOption {
  if (!isRecord(value)) {
    throw new Error(`inputs[${inputIndex}].options[${optionIndex}] must be an object`);
  }

  return {
    label: requireString(value.label, `inputs[${inputIndex}].options[${optionIndex}].label`),
    value: requireString(value.value, `inputs[${inputIndex}].options[${optionIndex}].value`),
  };
}

function requireString(value: unknown, path: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`${path} is required`);
  }

  return value;
}

function requireInputType(value: unknown, path: string): PluginInputType {
  const type = requireString(value, path);
  if (!inputTypes.has(type as PluginInputType)) {
    throw new Error(`${path} is invalid`);
  }

  return type as PluginInputType;
}

function requireHttpMethod(value: unknown, path: string): PluginHttpMethod {
  const method = requireString(value, path);
  if (!httpMethods.has(method as PluginHttpMethod)) {
    throw new Error(`${path} is invalid`);
  }

  return method as PluginHttpMethod;
}

function requireResultType(value: unknown, path: string): PluginResultType {
  const type = requireString(value, path);
  if (!resultTypes.has(type as PluginResultType)) {
    throw new Error(`${path} is invalid`);
  }

  return type as PluginResultType;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStringRecord(value: unknown): value is Record<string, string> {
  return (
    isRecord(value) &&
    Object.values(value).every((recordValue) => typeof recordValue === 'string')
  );
}
