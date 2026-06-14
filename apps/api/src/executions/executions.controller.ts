import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';

import { AdminGuard } from '../auth/admin.guard';
import { ExecutionsService } from './executions.service';

@Controller()
export class ExecutionsController {
  constructor(private readonly executionsService: ExecutionsService) {}

  @Post('tools/:slug/execute')
  execute(@Param('slug') slug: string, @Body() input: Record<string, unknown>) {
    return this.executionsService.execute(slug, input);
  }

  @Get('admin/executions')
  @UseGuards(AdminGuard)
  listLogs() {
    return this.executionsService.listLogs();
  }
}
