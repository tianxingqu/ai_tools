import { Test } from '@nestjs/testing';
import { describe, expect, it } from 'vitest';

import { CatalogDatabase } from '../database/catalog-database';
import { CategoriesModule } from './categories.module';

describe('CategoriesModule', () => {
  it('compiles admin category routes with the admin guard', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [CategoriesModule],
    })
      .overrideProvider(CatalogDatabase)
      .useValue(new CatalogDatabase(':memory:'))
      .compile();

    expect(moduleRef).toBeDefined();
    await moduleRef.close();
  });
});
