import type { ExecutionMode, ToolDistributionConfig } from '@ai-tools/shared';

import type { PublicCategory, PublicTool } from './catalog';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:3001';

export interface AdminLoginResult {
  accessToken: string;
  user: {
    displayName?: string;
    role?: string;
  };
}

export interface CategoryInput {
  name: string;
  slug: string;
  description: string;
  icon: string;
  sortOrder: number;
  enabled: boolean;
}

export interface ToolInput {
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
  executionMode: ExecutionMode;
  distributionConfig?: ToolDistributionConfig;
}

export function loginAdmin(email: string, password: string) {
  return fetchJson<AdminLoginResult>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function fetchAdminCategories(token: string) {
  return fetchJson<PublicCategory[]>('/admin/categories', { token });
}

export function fetchAdminTools(token: string) {
  return fetchJson<PublicTool[]>('/admin/tools', { token });
}

export function createAdminCategory(token: string, input: CategoryInput) {
  return fetchJson<PublicCategory>('/admin/categories', {
    method: 'POST',
    token,
    body: JSON.stringify(input),
  });
}

export function createAdminTool(token: string, input: ToolInput) {
  return fetchJson<PublicTool>('/admin/tools', {
    method: 'POST',
    token,
    body: JSON.stringify(input),
  });
}

async function fetchJson<T>(path: string, init: RequestInit & { token?: string } = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('Content-Type', 'application/json');
  if (init.token) {
    headers.set('Authorization', `Bearer ${init.token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
  });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return response.json() as Promise<T>;
}

async function readErrorMessage(response: Response) {
  try {
    const body = (await response.json()) as { message?: string | string[] };
    if (Array.isArray(body.message)) {
      return body.message.join(', ');
    }
    return body.message ?? `Request failed: ${response.status}`;
  } catch {
    return `Request failed: ${response.status}`;
  }
}
