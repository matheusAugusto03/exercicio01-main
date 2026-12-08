import bcrypt from 'bcrypt';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type MedicoDocument = HydratedDocument<Medico>;

@Schema({ timestamps: true })
export class Medico {
  @Prop({ required: true, unique: true, trim: true })
  crm!: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email!: string;

  @Prop({ required: true, select: false })
  senha!: string;

  @Prop({ required: true, trim: true })
  nome!: string;

  @Prop({
    required: true,
    enum: ['Cardiologia', 'Ortopedia', 'Pediatria', 'Clinica Geral'],
    trim: true,
  })
  especialidade!: string;

  @Prop({ required: true, min: 0 })
  valorConsulta!: number;

  @Prop({ default: true })
  ativo!: boolean;

  @Prop({ default: false })
  protegido!: boolean;
}
export const MedicoSchema = SchemaFactory.createForClass(Medico);

MedicoSchema.pre('save', async function (this: MedicoDocument) {
  if (!this.isModified('senha')) return;

  const salt = await bcrypt.genSalt(10);
  this.senha = await bcrypt.hash(this.senha, salt);
});
