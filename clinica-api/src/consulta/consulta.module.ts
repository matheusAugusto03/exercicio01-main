import { Module } from '@nestjs/common';
import { ConsultaService } from './consulta.service.js';
import { ConsultaController } from './consulta.controller.js';
import { MongooseModule } from '@nestjs/mongoose';
import { Consulta, ConsultaSchema } from './schema/consultaschema.js';
import { PacienteModule } from '../paciente/paciente.module.js';
import { MedicoModule } from '../medico/medico.module.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Consulta.name, schema: ConsultaSchema },
    ]),
    PacienteModule,
    MedicoModule,
  ],
  providers: [ConsultaService],
  controllers: [ConsultaController],
})
export class ConsultaModule {}
