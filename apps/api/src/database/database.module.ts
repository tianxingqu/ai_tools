import { Module } from '@nestjs/common';

import { CatalogDatabase } from './catalog-database';

@Module({
  providers: [
    {
      provide: CatalogDatabase,
      useFactory: () => new CatalogDatabase(),
    },
  ],
  exports: [CatalogDatabase],
})
export class DatabaseModule {}
