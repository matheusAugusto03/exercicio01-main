import { Module } from '@nestjs/common';
import { MedicoController } from './medico.controller.js';
import { MedicoService } from './medico.service.js';
import { MongooseModule } from '@nestjs/mongoose';
import { Medico, MedicoSchema } from './schema/medicoschema.js';
import { Consulta, ConsultaSchema } from '../consulta/schema/consultaschema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Medico.name, schema: MedicoSchema },
      { name: Consulta.name, schema: ConsultaSchema },
    ]),
  ],
  controllers: [MedicoController],
  providers: [MedicoService],
  exports: [MongooseModule, MedicoService],
})
export class MedicoModule {}
