import type { ExecutionMode, PublicToolPluginConfig, ToolDemoConfig, ToolDistributionConfig } from '@ai-tools/shared';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:3001';

export interface PublicCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  sortOrder: number;
  enabled: boolean;
}

export interface PublicTool {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  categoryId: string;
  tags: string[];
  featured: boolean;
  sortOrder: number;
  enabled: boolean;
  version: string;
  reviewStatus: string;
  executionMode: ExecutionMode;
  pluginConfig?: PublicToolPluginConfig;
  demoConfig?: ToolDemoConfig;
  distributionConfig?: ToolDistributionConfig;
}

export async function fetchCategories() {
  return fetchJson<PublicCategory[]>('/categories');
}

export async function fetchTools() {
  return fetchJson<PublicTool[]>('/tools');
}

async function fetchJson<T>(path: string): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`);
  if (!response.ok) {
    throw new Error(`Catalog request failed: ${response.status}`);
  }

  return response.json() as Promise<T>;
}
