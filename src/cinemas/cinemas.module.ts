import { Module } from '@nestjs/common';
import { CinemasService } from './cinemas.service.js';
import { CinemasController } from './cinemas.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';

@Module({
  imports: [PrismaModule],
  controllers: [CinemasController],
  providers: [CinemasService],
  exports: [CinemasService],
})
export class CinemasModule {}
