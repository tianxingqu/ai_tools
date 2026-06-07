export type PluginInputType = 'text' | 'textarea' | 'number' | 'select';

export type PluginHttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH';

export type PluginResultType = 'text' | 'json' | 'markdown' | 'link' | 'task';

export type ExecutionMode = 'hosted' | 'local' | 'hybrid';

export type DistributionType = 'local-package' | 'repository' | 'external-download';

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

export interface ToolDemoConfig {
  enabled: boolean;
  label?: string;
  description?: string;
  sampleInputs?: Record<string, unknown>;
  limitations?: string[];
}

export interface ToolDistributionConfig {
  type: DistributionType;
  packagePath?: string;
  repositoryUrl?: string;
  downloadUrl?: string;
  readmePath?: string;
  startCommand?: string;
  expectedLocalUrl?: string;
  requirements?: string[];
  supportedPlatforms?: string[];
}

export interface ToolRuntimeConfig {
  executionMode: ExecutionMode;
  pluginConfig?: ToolPluginConfig;
  demoConfig?: ToolDemoConfig;
  distributionConfig?: ToolDistributionConfig;
}

export interface PublicToolRuntimeConfig {
  executionMode: ExecutionMode;
  pluginConfig?: PublicToolPluginConfig;
  demoConfig?: ToolDemoConfig;
  distributionConfig?: ToolDistributionConfig;
}

const inputTypes = new Set<PluginInputType>(['text', 'textarea', 'number', 'select']);
const httpMethods = new Set<PluginHttpMethod>(['GET', 'POST', 'PUT', 'PATCH']);
const resultTypes = new Set<PluginResultType>(['text', 'json', 'markdown', 'link', 'task']);
const executionModes = new Set<ExecutionMode>(['hosted', 'local', 'hybrid']);
const distributionTypes = new Set<DistributionType>(['local-package', 'repository', 'external-download']);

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

export function parseToolRuntimeConfig(value: unknown): ToolRuntimeConfig {
  if (!isRecord(value)) {
    throw new Error('runtime config must be an object');
  }

  const executionMode = requireExecutionMode(value.executionMode);
  const pluginConfig = value.pluginConfig === undefined ? undefined : parsePluginConfig(value.pluginConfig);
  const demoConfig = value.demoConfig === undefined ? undefined : parseDemoConfig(value.demoConfig);
  const distributionConfig =
    value.distributionConfig === undefined ? undefined : parseDistributionConfig(value.distributionConfig);

  if (executionMode === 'hosted' && !pluginConfig) {
    throw new Error('pluginConfig is required for hosted tools');
  }

  return {
    executionMode,
    ...(pluginConfig ? { pluginConfig } : {}),
    ...(demoConfig ? { demoConfig } : {}),
    ...(distributionConfig ? { distributionConfig } : {}),
  };
}

export function toPublicToolRuntimeConfig(config: ToolRuntimeConfig): PublicToolRuntimeConfig {
  return {
    executionMode: config.executionMode,
    ...(config.pluginConfig ? { pluginConfig: toPublicPluginConfig(config.pluginConfig) } : {}),
    ...(config.demoConfig ? { demoConfig: config.demoConfig } : {}),
    ...(config.distributionConfig ? { distributionConfig: config.distributionConfig } : {}),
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

function parseDemoConfig(value: unknown): ToolDemoConfig {
  if (!isRecord(value)) {
    throw new Error('demoConfig must be an object');
  }

  if (typeof value.enabled !== 'boolean') {
    throw new Error('demoConfig.enabled must be a boolean');
  }

  return {
    enabled: value.enabled,
    ...(typeof value.label === 'string' ? { label: value.label } : {}),
    ...(typeof value.description === 'string' ? { description: value.description } : {}),
    ...(isRecord(value.sampleInputs) ? { sampleInputs: value.sampleInputs } : {}),
    ...(Array.isArray(value.limitations) ? { limitations: parseStringArray(value.limitations, 'demoConfig.limitations') } : {}),
  };
}

function parseDistributionConfig(value: unknown): ToolDistributionConfig {
  if (!isRecord(value)) {
    throw new Error('distributionConfig must be an object');
  }

  return {
    type: requireDistributionType(value.type),
    ...(typeof value.packagePath === 'string' ? { packagePath: value.packagePath } : {}),
    ...(typeof value.repositoryUrl === 'string' ? { repositoryUrl: value.repositoryUrl } : {}),
    ...(typeof value.downloadUrl === 'string' ? { downloadUrl: value.downloadUrl } : {}),
    ...(typeof value.readmePath === 'string' ? { readmePath: value.readmePath } : {}),
    ...(typeof value.startCommand === 'string' ? { startCommand: value.startCommand } : {}),
    ...(typeof value.expectedLocalUrl === 'string' ? { expectedLocalUrl: value.expectedLocalUrl } : {}),
    ...(Array.isArray(value.requirements)
      ? { requirements: parseStringArray(value.requirements, 'distributionConfig.requirements') }
      : {}),
    ...(Array.isArray(value.supportedPlatforms)
      ? { supportedPlatforms: parseStringArray(value.supportedPlatforms, 'distributionConfig.supportedPlatforms') }
      : {}),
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

function requireExecutionMode(value: unknown): ExecutionMode {
  const mode = requireString(value, 'executionMode');
  if (!executionModes.has(mode as ExecutionMode)) {
    throw new Error('executionMode is invalid');
  }

  return mode as ExecutionMode;
}

function requireDistributionType(value: unknown): DistributionType {
  const type = requireString(value, 'distributionConfig.type');
  if (!distributionTypes.has(type as DistributionType)) {
    throw new Error('distributionConfig.type is invalid');
  }

  return type as DistributionType;
}

function parseStringArray(value: unknown[], path: string): string[] {
  return value.map((item, index) => {
    if (typeof item !== 'string' || item.trim().length === 0) {
      throw new Error(`${path}[${index}] must be a string`);
    }

    return item;
  });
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
