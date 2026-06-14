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

export interface LocalToolLaunchResult {
  status: 'starting';
  url: string;
  message: string;
}

export async function fetchCategories() {
  return fetchJson<PublicCategory[]>('/categories');
}

export async function fetchTools() {
  return fetchJson<PublicTool[]>('/tools');
}

export async function launchTool(slug: string) {
  return fetchJson<LocalToolLaunchResult>(`/tools/${slug}/launch`, { method: 'POST' });
}

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, init);
  if (!response.ok) {
    let message = `Catalog request failed: ${response.status}`;
    try {
      const body = (await response.json()) as { message?: string };
      message = body.message ?? message;
    } catch {
      // Keep the status-based fallback.
    }
    throw new Error(message);
  }

  return response.json() as Promise<T>;
}
