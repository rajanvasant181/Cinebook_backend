import { Module } from '@nestjs/common';
import { AddonsService } from './addons.service.js';
import { AddonsController } from './addons.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';

@Module({
  imports: [PrismaModule],
  controllers: [AddonsController],
  providers: [AddonsService],
  exports: [AddonsService],
})
export class AddonsModule {}
