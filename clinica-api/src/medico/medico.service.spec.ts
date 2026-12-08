import { BadRequestException, NotFoundException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { MedicoService } from './medico.service.js';
import { Medico } from './schema/medicoschema.js';
import { Consulta } from '../consulta/schema/consultaschema.js';

describe('MedicoService', () => {
  let service: MedicoService;
  const medicoModel = Object.assign(vi.fn(), {
    create: vi.fn(),
    find: vi.fn(),
    findOne: vi.fn(),
    findById: vi.fn(),
    findByIdAndUpdate: vi.fn(),
    findByIdAndDelete: vi.fn(),
  });
  const consultaModel = {
    findOne: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MedicoService,
        { provide: getModelToken(Medico.name), useValue: medicoModel },
        { provide: getModelToken(Consulta.name), useValue: consultaModel },
      ],
    }).compile();

    service = module.get<MedicoService>(MedicoService);
  });

  it('loads the doctor password hash only for authentication', async () => {
    const doctor = { email: 'joao@example.com', senha: 'bcrypt-hash' };
    const query = {
      select: vi.fn(),
      exec: vi.fn().mockResolvedValue(doctor),
    };
    query.select.mockReturnValue(query);
    medicoModel.findOne.mockReturnValue(query);

    await expect(
      service.buscarPorEmailComSenha('joao@example.com'),
    ).resolves.toBe(doctor);
    expect(medicoModel.findOne).toHaveBeenCalledWith({
      email: 'joao@example.com',
    });
    expect(query.select).toHaveBeenCalledWith('+senha');
  });

  it('creates a doctor', async () => {
    const dto = {
      crm: '12345',
      email: 'joao@example.com',
      senha: 'senha-segura',
      nome: 'Dr. João',
      especialidade: 'Cardiologia',
      valorConsulta: 150,
    };
    const created = { _id: '507f1f77bcf86cd799439011', ...dto };
    const save = vi.fn().mockResolvedValue({
      toObject: () => created,
      id: '507f1f77bcf86cd799439011',
    });
    medicoModel.mockImplementation(function () {
      return { save };
    });

    await expect(service.create(dto)).resolves.toEqual({
      _id: '507f1f77bcf86cd799439011',
      id: '507f1f77bcf86cd799439011',
      crm: dto.crm,
      email: dto.email,
      nome: dto.nome,
      especialidade: dto.especialidade,
      valorConsulta: dto.valorConsulta,
    });
    expect(medicoModel).toHaveBeenCalledWith(dto);
    expect(save).toHaveBeenCalledOnce();
  });

  it('lists doctors', async () => {
    const doctors = [{ nome: 'Dr. João' }];
    const query = {
      select: vi.fn(),
      sort: vi.fn(),
      skip: vi.fn(),
      limit: vi.fn(),
      exec: vi.fn().mockResolvedValue(doctors),
    };
    query.select.mockReturnValue(query);
    query.sort.mockReturnValue(query);
    query.skip.mockReturnValue(query);
    query.limit.mockReturnValue(query);
    medicoModel.find.mockReturnValue(query);

    await expect(
      service.findAll({
        especialidade: 'Cardiologia',
        minValor: 100,
        maxValor: 300,
        page: 2,
        limit: 5,
        sortBy: 'valorConsulta',
        sortOrder: 'asc',
      }),
    ).resolves.toBe(doctors);
    expect(medicoModel.find).toHaveBeenCalledWith({
      especialidade: 'Cardiologia',
      valorConsulta: { $gte: 100, $lte: 300 },
    });
    expect(query.select).toHaveBeenCalledWith('-__v');
    expect(query.sort).toHaveBeenCalledWith({ valorConsulta: 1 });
    expect(query.skip).toHaveBeenCalledWith(5);
    expect(query.limit).toHaveBeenCalledWith(5);
  });

  it('finds a doctor by ID', async () => {
    const doctor = { nome: 'Dr. João' };
    const query = {
      select: vi.fn(),
      exec: vi.fn().mockResolvedValue(doctor),
    };
    query.select.mockReturnValue(query);
    medicoModel.findById.mockReturnValue(query);

    await expect(service.findOne('507f1f77bcf86cd799439011')).resolves.toBe(
      doctor,
    );
    expect(query.select).toHaveBeenCalledWith('-__v');
  });

  it('rejects invalid and missing doctor IDs', async () => {
    await expect(service.findOne('invalid')).rejects.toBeInstanceOf(
      BadRequestException,
    );
    const query = {
      select: vi.fn(),
      exec: vi.fn().mockResolvedValue(null),
    };
    query.select.mockReturnValue(query);
    medicoModel.findById.mockReturnValue(query);
    await expect(
      service.findOne('507f1f77bcf86cd799439011'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('updates a doctor and warns when the consultation fee is below the clinic floor', async () => {
    const doctor = { valorConsulta: 40 };
    const query = { exec: vi.fn().mockResolvedValue(doctor) };
    medicoModel.findByIdAndUpdate.mockReturnValue(query);
    const warn = vi.spyOn(service['logger'], 'warn');

    await expect(
      service.update('507f1f77bcf86cd799439011', { valorConsulta: 40 }),
    ).resolves.toBe(doctor);
    expect(medicoModel.findByIdAndUpdate).toHaveBeenCalledWith(
      '507f1f77bcf86cd799439011',
      { $set: { valorConsulta: 40 } },
      { new: true, runValidators: true },
    );
    expect(warn).toHaveBeenCalledWith(
      'Atenção: Valor de consulta abaixo do piso da clínica.',
    );
  });

  it('hard-deletes an unprotected doctor without consultation history', async () => {
    const doctorQuery = {
      exec: vi.fn().mockResolvedValue({ protegido: false }),
    };
    const consultationQuery = { exec: vi.fn().mockResolvedValue(null) };
    const deleteQuery = { exec: vi.fn().mockResolvedValue({}) };
    medicoModel.findById.mockReturnValue(doctorQuery);
    consultaModel.findOne.mockReturnValue(consultationQuery);
    medicoModel.findByIdAndDelete.mockReturnValue(deleteQuery);

    await expect(
      service.remove('507f1f77bcf86cd799439011'),
    ).resolves.toBeUndefined();
    expect(consultaModel.findOne).toHaveBeenCalledWith({
      medico: '507f1f77bcf86cd799439011',
    });
    expect(medicoModel.findByIdAndDelete).toHaveBeenCalledWith(
      '507f1f77bcf86cd799439011',
    );
  });

  it('rejects deleting a protected doctor', async () => {
    medicoModel.findById.mockReturnValue({
      exec: vi.fn().mockResolvedValue({ protegido: true }),
    });

    await expect(service.remove('507f1f77bcf86cd799439011')).rejects.toThrow(
      'Registro protegido do sistema não pode ser excluído',
    );
    expect(consultaModel.findOne).not.toHaveBeenCalled();
    expect(medicoModel.findByIdAndDelete).not.toHaveBeenCalled();
  });

  it('rejects deleting a doctor with consultation history', async () => {
    medicoModel.findById.mockReturnValue({
      exec: vi.fn().mockResolvedValue({ protegido: false }),
    });
    consultaModel.findOne.mockReturnValue({
      exec: vi.fn().mockResolvedValue({ status: 'Cancelada' }),
    });

    await expect(service.remove('507f1f77bcf86cd799439011')).rejects.toThrow(
      'Médico possui histórico de atendimentos e não pode ser removido fisicamente',
    );
    expect(medicoModel.findByIdAndDelete).not.toHaveBeenCalled();
  });

  it('returns not found when deleting a missing doctor', async () => {
    medicoModel.findById.mockReturnValue({
      exec: vi.fn().mockResolvedValue(null),
    });

    await expect(
      service.remove('507f1f77bcf86cd799439011'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
