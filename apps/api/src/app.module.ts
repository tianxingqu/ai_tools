import { Module } from '@nestjs/common';

import { AuthModule } from './auth/auth.module';
import { CategoriesModule } from './categories/categories.module';
import { ExecutionsModule } from './executions/executions.module';
import { HealthController } from './health/health.controller';
import { ToolsModule } from './tools/tools.module';

@Module({
  imports: [AuthModule, CategoriesModule, ToolsModule, ExecutionsModule],
  controllers: [HealthController],
})
export class AppModule {}
