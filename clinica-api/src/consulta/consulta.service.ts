import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isObjectIdOrHexString, Model } from 'mongoose';
import {
  AddProcedimentoDto,
  CreateConsultaDto,
} from './dto/create-consulta.dto.js';
import { FinalizarConsultaDto } from './dto/finalizar-consulta.dto.js';
import { FilterConsultaDto } from './dto/filter-consulta.dto.js';
import { UpdateConsultaDto } from './dto/update-consulta.dto.js';
import { Consulta } from './schema/consultaschema.js';
import { Paciente } from '../paciente/schema/pacienteschema.js';
import type { AuthenticatedUser } from '../auth/authenticated-user.js';

@Injectable()
export class ConsultaService {
  constructor(
    @InjectModel(Consulta.name)
    private readonly consultaModel: Model<Consulta>,
    @InjectModel(Paciente.name)
    private readonly pacienteModel: Model<Paciente>,
  ) {}

  async create(
    createConsultaDto: CreateConsultaDto,
    user?: AuthenticatedUser,
  ) {
    const consulta =
      user?.role === 'paciente'
        ? { ...createConsultaDto, paciente: user.userId }
        : createConsultaDto;
    return this.consultaModel.create(consulta);
  }

  findAll(filterDto: FilterConsultaDto, user?: AuthenticatedUser) {
    const valorTotal: { $gte?: number; $lte?: number } = {};
    if (filterDto.minValor !== undefined || filterDto.maxValor !== undefined) {
      if (filterDto.minValor !== undefined) {
        valorTotal.$gte = filterDto.minValor;
      }
      if (filterDto.maxValor !== undefined) {
        valorTotal.$lte = filterDto.maxValor;
      }
    }
    const filter = {
      ...(filterDto.status ? { status: filterDto.status } : {}),
      ...(Object.keys(valorTotal).length > 0 ? { valorTotal } : {}),
      ...(user?.role === 'paciente' ? { paciente: user.userId } : {}),
    };

    const page = filterDto.page ?? 1;
    const limit = filterDto.limit ?? 10;
    const sortBy = filterDto.sortBy ?? 'createdAt';
    const sortOrder = filterDto.sortOrder === 'asc' ? 1 : -1;

    return this.consultaModel
      .find(filter)
      .select('-__v')
      .populate('paciente', 'nome email cpf')
      .populate('medico', 'nome email crm especialidade')
      .sort({ [sortBy]: sortOrder })
      .skip((page - 1) * limit)
      .limit(limit)
      .exec();
  }

  async findOne(id: string, user?: AuthenticatedUser) {
    if (!isObjectIdOrHexString(id)) {
      throw new BadRequestException('O ID da consulta é inválido');
    }

    const consulta = await this.findByIdForUser(id, user)
      .select('-__v')
      .populate('paciente', 'nome email cpf')
      .populate('medico', 'nome email crm especialidade')
      .exec();
    if (!consulta) {
      throw new NotFoundException(`Consulta com ID ${id} não encontrada`);
    }

    return consulta;
  }

  async prontuario(id: string, user?: AuthenticatedUser) {
    if (!isObjectIdOrHexString(id)) {
      throw new BadRequestException('O ID da consulta é inválido');
    }

    const consulta = await this.findByIdForUser(id, user)
      .select('-__v')
      .populate('paciente', 'nome cpf convenio totalConsultasRealizadas')
      .populate('medico', 'nome crm especialidade')
      .exec();
    if (!consulta) {
      throw new NotFoundException(`Consulta com ID ${id} não encontrada`);
    }

    return consulta;
  }

  async adicionarProcedimento(
    id: string,
    dto: AddProcedimentoDto,
    user?: AuthenticatedUser,
  ) {
    if (!isObjectIdOrHexString(id)) {
      throw new BadRequestException('O ID da consulta é inválido');
    }

    const consulta = await this.findByIdForUser(id, user).exec();
    if (!consulta) {
      throw new NotFoundException(`Consulta com ID ${id} não encontrada`);
    }
    if (consulta.status !== 'Agendada') {
      throw new BadRequestException(
        'Só é possível adicionar procedimentos a consultas agendadas',
      );
    }

    const quantidade = dto.quantidade ?? 1;
    consulta.procedimentosExtras.push({
      descricao: dto.descricao,
      quantidade,
      valorUnitario: dto.valorUnitario,
      subtotal: quantidade * dto.valorUnitario,
    });
    await consulta.save();

    return this.prontuario(id, user);
  }

  async update(
    id: string,
    updateConsultaDto: UpdateConsultaDto,
    user?: AuthenticatedUser,
  ) {
    if (!isObjectIdOrHexString(id)) {
      throw new BadRequestException('O ID da consulta é inválido');
    }

    const consulta = await this.findByIdForUser(id, user).exec();
    if (!consulta) {
      throw new NotFoundException(`Consulta com ID ${id} não encontrada`);
    }

    Object.assign(consulta, updateConsultaDto);
    return consulta.save();
  }

  async finalizar(
    id: string,
    dto: FinalizarConsultaDto = {},
    user?: AuthenticatedUser,
  ) {
    if (!isObjectIdOrHexString(id)) {
      throw new BadRequestException('O ID da consulta é inválido');
    }

    const consulta = await this.findByIdForUser(id, user).exec();
    if (!consulta) {
      throw new NotFoundException(`Consulta com ID ${id} não encontrada`);
    }
    if (consulta.status !== 'Agendada') {
      throw new BadRequestException(
        'Apenas consultas agendadas podem ser finalizadas',
      );
    }

    const update = {
      $set: {
        status: 'Realizada',
        ...(dto.observacoesMedicas !== undefined
          ? { observacoesMedicas: dto.observacoesMedicas }
          : {}),
      },
    };
    const finalizedConsulta = await this.consultaModel
      .findOneAndUpdate(
        {
          _id: id,
          status: 'Agendada',
          ...this.patientFilter(user),
        },
        update,
        {
          new: true,
          runValidators: true,
        },
      )
      .exec();

    if (!finalizedConsulta) {
      const currentConsulta = await this.findByIdForUser(id, user).exec();
      if (!currentConsulta) {
        throw new NotFoundException(`Consulta com ID ${id} não encontrada`);
      }

      throw new BadRequestException(
        'Apenas consultas agendadas podem ser finalizadas',
      );
    }

    await this.pacienteModel
      .findByIdAndUpdate(consulta.paciente, {
        $inc: { totalConsultasRealizadas: 1 },
      })
      .exec();

    return finalizedConsulta;
  }

  async cancelar(id: string, user?: AuthenticatedUser) {
    if (!isObjectIdOrHexString(id)) {
      throw new BadRequestException('O ID da consulta é inválido');
    }

    const consulta = await this.findByIdForUser(id, user).exec();
    if (!consulta) {
      throw new NotFoundException(`Consulta com ID ${id} não encontrada`);
    }
    if (consulta.status === 'Realizada') {
      throw new BadRequestException(
        'Não é possível cancelar um atendimento já finalizado',
      );
    }

    const cancelledConsulta = await this.consultaModel
      .findOneAndUpdate(
        {
          _id: id,
          status: { $ne: 'Realizada' },
          ...this.patientFilter(user),
        },
        { $set: { status: 'Cancelada', deletedAt: new Date() } },
        { new: true, runValidators: true },
      )
      .exec();

    if (!cancelledConsulta) {
      const currentConsulta = await this.findByIdForUser(id, user).exec();
      if (!currentConsulta) {
        throw new NotFoundException(`Consulta com ID ${id} não encontrada`);
      }

      throw new BadRequestException(
        'Não é possível cancelar um atendimento já finalizado',
      );
    }

    return cancelledConsulta;
  }

  async remove(id: string, user?: AuthenticatedUser) {
    if (!isObjectIdOrHexString(id)) {
      throw new BadRequestException('O ID da consulta é inválido');
    }

    const consulta = await this.findByIdForUser(id, user).exec();
    if (!consulta) {
      throw new NotFoundException(`Consulta com ID ${id} não encontrada`);
    }
    if (consulta.status !== 'Cancelada') {
      throw new BadRequestException(
        'Cancele a consulta antes de removê-la fisicamente',
      );
    }

    const consultaRemovida =
      user?.role === 'paciente'
        ? await this.consultaModel
            .findOneAndDelete({ _id: id, paciente: user.userId })
            .exec()
        : await this.consultaModel.findByIdAndDelete(id).exec();
    if (!consultaRemovida) {
      throw new NotFoundException(`Consulta com ID ${id} não encontrada`);
    }
  }

  private findByIdForUser(id: string, user?: AuthenticatedUser) {
    return user?.role === 'paciente'
      ? this.consultaModel.findOne({ _id: id, paciente: user.userId })
      : this.consultaModel.findById(id);
  }

  private patientFilter(user?: AuthenticatedUser) {
    return user?.role === 'paciente' ? { paciente: user.userId } : {};
  }
}
