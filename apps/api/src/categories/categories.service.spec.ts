import { beforeEach, describe, expect, it } from 'vitest';

import { CategoriesService } from './categories.service';

describe('CategoriesService', () => {
  let service: CategoriesService;

  beforeEach(() => {
    service = new CategoriesService();
  });

  it('returns enabled categories sorted by sort order for public users', () => {
    service.create({
      name: 'Video',
      slug: 'video',
      description: 'Video tools',
      icon: 'sparkles',
      sortOrder: 20,
      enabled: true,
    });
    service.create({
      name: 'Writing',
      slug: 'writing',
      description: 'Writing tools',
      icon: 'pen',
      sortOrder: 10,
      enabled: true,
    });
    service.create({
      name: 'Hidden',
      slug: 'hidden',
      description: 'Hidden tools',
      icon: 'lock',
      sortOrder: 1,
      enabled: false,
    });

    expect(service.listPublic().map((category) => category.slug)).toEqual(['writing', 'video']);
  });

  it('rejects duplicate category slugs', () => {
    service.create({
      name: 'Writing',
      slug: 'writing',
      description: 'Writing tools',
      icon: 'pen',
      sortOrder: 10,
      enabled: true,
    });

    expect(() =>
      service.create({
        name: 'Writing Copy',
        slug: 'writing',
        description: 'Duplicate',
        icon: 'copy',
        sortOrder: 11,
        enabled: true,
      }),
    ).toThrow('Category slug already exists');
  });

  it('keeps disabled categories visible to admin users', () => {
    const category = service.create({
      name: 'Writing',
      slug: 'writing',
      description: 'Writing tools',
      icon: 'pen',
      sortOrder: 10,
      enabled: true,
    });

    service.update(category.id, { enabled: false });

    expect(service.listAdmin()).toHaveLength(1);
    expect(service.listPublic()).toHaveLength(0);
  });
});
