import { Module } from '@nestjs/common';
import { EntityHistoryController } from './entity-history.controller.js';
import { EntityHistoryService } from './entity-history.service.js';

@Module({
  controllers: [EntityHistoryController],
  providers: [EntityHistoryService],
  exports: [EntityHistoryService],
})
export class EntityHistoryModule {}
