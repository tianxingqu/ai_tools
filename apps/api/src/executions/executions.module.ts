import { Module } from '@nestjs/common';

import { ToolsModule } from '../tools/tools.module';
import { ExecutionsController } from './executions.controller';
import { ExecutionsService, FETCH_CLIENT } from './executions.service';

@Module({
  imports: [ToolsModule],
  controllers: [ExecutionsController],
  providers: [ExecutionsService, { provide: FETCH_CLIENT, useValue: fetch }],
  exports: [ExecutionsService],
})
export class ExecutionsModule {}
