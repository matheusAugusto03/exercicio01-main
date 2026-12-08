import { Module } from '@nestjs/common';
import { PacienteController } from './paciente.controller.js';
import { PacienteService } from './paciente.service.js';
import { MongooseModule } from '@nestjs/mongoose';
import { Paciente, PacienteSchema } from './schema/pacienteschema.js';
import { Consulta, ConsultaSchema } from '../consulta/schema/consultaschema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Paciente.name, schema: PacienteSchema },
      { name: Consulta.name, schema: ConsultaSchema },
    ]),
  ],
  controllers: [PacienteController],
  providers: [PacienteService],
  exports: [MongooseModule, PacienteService],
})
export class PacienteModule {}
