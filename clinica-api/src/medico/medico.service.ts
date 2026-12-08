import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isObjectIdOrHexString, Model } from 'mongoose';
import { Consulta } from '../consulta/schema/consultaschema.js';
import { CreateMedicoDto } from './dto/create-medico.dto.js';
import { FilterMedicoDto } from './dto/filter-medico.dto.js';
import { UpdateMedicoDto } from './dto/update-medico.dto.js';
import { Medico } from './schema/medicoschema.js';

@Injectable()
export class MedicoService {
  private readonly logger = new Logger(MedicoService.name);

  constructor(
    @InjectModel(Medico.name)
    private readonly medicoModel: Model<Medico>,
    @InjectModel(Consulta.name)
    private readonly consultaModel: Model<Consulta>,
  ) {}

  buscarPorEmailComSenha(email: string) {
    return this.medicoModel
      .findOne({ email })
      .select('+senha')
      .exec();
  }

  buscarPorIdEEmail(id: string, email: string) {
    return this.medicoModel
      .findOne({ _id: id, email })
      .select('_id email ativo')
      .exec();
  }

  async create(createMedicoDto: CreateMedicoDto) {
    const novoMedico = new this.medicoModel(createMedicoDto);
    const salvo = await novoMedico.save();
    const { senha, ...resultado } = salvo.toObject();
    void senha;
    return { ...resultado, id: salvo.id };
  }

  findAll(filterDto: FilterMedicoDto) {
    const valorConsulta: { $gte?: number; $lte?: number } = {};
    if (filterDto.minValor !== undefined || filterDto.maxValor !== undefined) {
      if (filterDto.minValor !== undefined) {
        valorConsulta.$gte = filterDto.minValor;
      }
      if (filterDto.maxValor !== undefined) {
        valorConsulta.$lte = filterDto.maxValor;
      }
    }
    const filter = {
      ...(filterDto.especialidade
        ? { especialidade: filterDto.especialidade }
        : {}),
      ...(Object.keys(valorConsulta).length > 0 ? { valorConsulta } : {}),
    };

    const page = filterDto.page ?? 1;
    const limit = filterDto.limit ?? 10;
    const sortBy = filterDto.sortBy ?? 'createdAt';
    const sortOrder = filterDto.sortOrder === 'asc' ? 1 : -1;

    return this.medicoModel
      .find(filter)
      .select('-__v')
      .sort({ [sortBy]: sortOrder })
      .skip((page - 1) * limit)
      .limit(limit)
      .exec();
  }

  async findOne(id: string) {
    if (!isObjectIdOrHexString(id)) {
      throw new BadRequestException('O ID do médico é inválido');
    }

    const medico = await this.medicoModel.findById(id).select('-__v').exec();
    if (!medico) {
      throw new NotFoundException(`Médico com ID ${id} não encontrado`);
    }

    return medico;
  }

  async update(id: string, updateMedicoDto: UpdateMedicoDto) {
    if (!isObjectIdOrHexString(id)) {
      throw new BadRequestException('O ID do médico é inválido');
    }

    const medico = await this.medicoModel
      .findByIdAndUpdate(
        id,
        { $set: updateMedicoDto },
        {
          new: true,
          runValidators: true,
        },
      )
      .exec();
    if (!medico) {
      throw new NotFoundException(`Médico com ID ${id} não encontrado`);
    }

    if (
      updateMedicoDto.valorConsulta !== undefined &&
      updateMedicoDto.valorConsulta < 50
    ) {
      this.logger.warn('Atenção: Valor de consulta abaixo do piso da clínica.');
    }

    return medico;
  }

  async remove(id: string) {
    if (!isObjectIdOrHexString(id)) {
      throw new BadRequestException('O ID do médico é inválido');
    }

    const medico = await this.medicoModel.findById(id).exec();
    if (!medico) {
      throw new NotFoundException(`Médico com ID ${id} não encontrado`);
    }
    if (medico.protegido === true) {
      throw new BadRequestException(
        'Registro protegido do sistema não pode ser excluído',
      );
    }

    const consultaVinculada = await this.consultaModel
      .findOne({ medico: id })
      .exec();
    if (consultaVinculada) {
      throw new BadRequestException(
        'Médico possui histórico de atendimentos e não pode ser removido fisicamente',
      );
    }

    const medicoRemovido = await this.medicoModel.findByIdAndDelete(id).exec();
    if (!medicoRemovido) {
      throw new NotFoundException(`Médico com ID ${id} não encontrado`);
    }
  }
}
