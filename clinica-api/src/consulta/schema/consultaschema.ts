import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { HydratedDocument, Types } from 'mongoose';

export type ConsultaDocument = HydratedDocument<Consulta>;

@Schema({ _id: false })
export class ProcedimentoExtra {
  @Prop({ required: true, trim: true })
  descricao!: string;

  @Prop({ min: 1, default: 1 })
  quantidade!: number;

  @Prop({ required: true, min: 0 })
  valorUnitario!: number;

  @Prop({ default: 0 })
  subtotal!: number;
}

export const ProcedimentoExtraSchema =
  SchemaFactory.createForClass(ProcedimentoExtra);

@Schema({ timestamps: true })
export class Consulta {
  @Prop({ required: true, unique: true })
  codigoAtendimento!: string;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Paciente',
    required: true,
  })
  paciente!: Types.ObjectId;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Medico',
    required: true,
  })
  medico!: Types.ObjectId;

  @Prop({ required: true, min: 0 })
  valorBaseConsulta!: number;

  @Prop({ type: [ProcedimentoExtraSchema], default: [] })
  procedimentosExtras!: ProcedimentoExtra[];

  @Prop({ default: 0 })
  valorTotal!: number;

  @Prop({ enum: ['Agendada', 'Realizada', 'Cancelada'], default: 'Agendada' })
  status!: string;

  @Prop({ trim: true })
  observacoesMedicas!: string;

  @Prop({ type: Date, default: null })
  deletedAt!: Date | null;
}

export const ConsultaSchema = SchemaFactory.createForClass(Consulta);

ConsultaSchema.pre('save', function (this: ConsultaDocument) {
  this.valorTotal =
    this.valorBaseConsulta +
    this.procedimentosExtras.reduce(
      (total, procedimento) => total + procedimento.subtotal,
      0,
    );
});
