import { Module } from '@nestjs/common';
import { TraduccionMyMemoryService } from './mymemory.service.js';

@Module({
  providers: [TraduccionMyMemoryService],
  exports: [TraduccionMyMemoryService],
})
export class TraduccionModule {}
