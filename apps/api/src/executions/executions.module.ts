import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { ToolsModule } from '../tools/tools.module';
import { ExecutionsController } from './executions.controller';
import { ExecutionsService, FETCH_CLIENT } from './executions.service';

@Module({
  imports: [AuthModule, ToolsModule],
  controllers: [ExecutionsController],
  providers: [ExecutionsService, { provide: FETCH_CLIENT, useValue: fetch }],
  exports: [ExecutionsService],
})
export class ExecutionsModule {}
