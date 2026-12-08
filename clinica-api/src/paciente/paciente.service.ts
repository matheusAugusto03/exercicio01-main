import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isObjectIdOrHexString, Model } from 'mongoose';
import { Consulta } from '../consulta/schema/consultaschema.js';
import { CreatePacienteDto } from './dto/create-paciente.dto.js';
import { FilterPacienteDto } from './dto/filter-paciente.dto.js';
import { UpdatePacienteDto } from './dto/update-paciente.dto.js';
import { Paciente } from './schema/pacienteschema.js';

@Injectable()
export class PacienteService {
  constructor(
    @InjectModel(Paciente.name)
    private readonly pacienteModel: Model<Paciente>,
    @InjectModel(Consulta.name)
    private readonly consultaModel: Model<Consulta>,
  ) {}

  buscarPorEmailComSenha(email: string) {
    return this.pacienteModel
      .findOne({ email })
      .select('+senha')
      .exec();
  }

  buscarPorIdEEmail(id: string, email: string) {
    return this.pacienteModel
      .findOne({ _id: id, email })
      .select('_id email ativo')
      .exec();
  }

  async create(createPacienteDto: CreatePacienteDto) {
    const novoPaciente = new this.pacienteModel(createPacienteDto);
    const salvo = await novoPaciente.save();
    const { senha, ...resultado } = salvo.toObject();
    void senha;
    return { ...resultado, id: salvo.id };
  }

  findAll(filterDto: FilterPacienteDto) {
    const filter = {
      ativo: true,
      ...(filterDto.convenio ? { convenio: filterDto.convenio } : {}),
      ...(filterDto.nome
        ? {
            nome: {
              $regex: filterDto.nome.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
              $options: 'i' as const,
            },
          }
        : {}),
    };

    const page = filterDto.page ?? 1;
    const limit = filterDto.limit ?? 10;
    const sortBy = filterDto.sortBy ?? 'createdAt';
    const sortOrder = filterDto.sortOrder === 'asc' ? 1 : -1;

    return this.pacienteModel
      .find(filter)
      .select('-__v')
      .sort({ [sortBy]: sortOrder })
      .skip((page - 1) * limit)
      .limit(limit)
      .exec();
  }

  async findOne(id: string) {
    if (!isObjectIdOrHexString(id)) {
      throw new BadRequestException('O ID do paciente é inválido');
    }

    const paciente = await this.pacienteModel
      .findById(id)
      .select('-__v')
      .exec();
    if (!paciente) {
      throw new NotFoundException(`Paciente com ID ${id} não encontrado`);
    }

    return paciente;
  }

  async update(id: string, updatePacienteDto: UpdatePacienteDto) {
    if (!isObjectIdOrHexString(id)) {
      throw new BadRequestException('O ID do paciente é inválido');
    }

    const paciente = await this.pacienteModel
      .findByIdAndUpdate(
        id,
        { $set: updatePacienteDto },
        {
          new: true,
          runValidators: true,
        },
      )
      .exec();
    if (!paciente) {
      throw new NotFoundException(`Paciente com ID ${id} não encontrado`);
    }

    return paciente;
  }

  async reativar(id: string) {
    if (!isObjectIdOrHexString(id)) {
      throw new BadRequestException('O ID do paciente é inválido');
    }

    const paciente = await this.pacienteModel
      .findByIdAndUpdate(id, { $set: { ativo: true } }, { new: true })
      .exec();
    if (!paciente) {
      throw new NotFoundException(`Paciente com ID ${id} não encontrado`);
    }

    return paciente;
  }

  async remove(id: string) {
    if (!isObjectIdOrHexString(id)) {
      throw new BadRequestException('O ID do paciente é inválido');
    }

    const paciente = await this.pacienteModel.findById(id).exec();
    if (!paciente) {
      throw new NotFoundException(`Paciente com ID ${id} não encontrado`);
    }

    const consultaAgendada = await this.consultaModel
      .findOne({ paciente: id, status: 'Agendada' })
      .exec();
    if (consultaAgendada) {
      throw new BadRequestException(
        'Não é possível desativar paciente com consultas agendadas',
      );
    }

    const pacienteDesativado = await this.pacienteModel
      .findByIdAndUpdate(id, { $set: { ativo: false } })
      .exec();
    if (!pacienteDesativado) {
      throw new NotFoundException(`Paciente com ID ${id} não encontrado`);
    }
  }
}
