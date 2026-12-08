import { BadRequestException, NotFoundException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { ConsultaService } from './consulta.service.js';
import { Consulta } from './schema/consultaschema.js';
import { Paciente } from '../paciente/schema/pacienteschema.js';

describe('ConsultaService', () => {
  let service: ConsultaService;
  const consultaModel = {
    create: vi.fn(),
    find: vi.fn(),
    findOne: vi.fn(),
    findById: vi.fn(),
    findByIdAndUpdate: vi.fn(),
    findByIdAndDelete: vi.fn(),
    findOneAndUpdate: vi.fn(),
    findOneAndDelete: vi.fn(),
  };
  const pacienteModel = {
    findByIdAndUpdate: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ConsultaService,
        { provide: getModelToken(Consulta.name), useValue: consultaModel },
        { provide: getModelToken(Paciente.name), useValue: pacienteModel },
      ],
    }).compile();

    service = module.get<ConsultaService>(ConsultaService);
  });

  it('creates a consultation', async () => {
    const dto = {
      codigoAtendimento: 'ATD-001',
      paciente: '507f1f77bcf86cd799439011',
      medico: '507f1f77bcf86cd799439012',
      valorBaseConsulta: 150,
    };
    const created = { _id: '507f1f77bcf86cd799439013', ...dto };
    consultaModel.create.mockResolvedValue(created);

    await expect(service.create(dto)).resolves.toBe(created);
    expect(consultaModel.create).toHaveBeenCalledWith(dto);
  });

  it('forces a patient to create consultations under their own identity', async () => {
    const dto = {
      codigoAtendimento: 'ATD-001',
      paciente: '507f1f77bcf86cd799439012',
      medico: '507f1f77bcf86cd799439013',
      valorBaseConsulta: 150,
    };
    const user = {
      userId: '507f1f77bcf86cd799439011',
      email: 'ana@example.com',
      role: 'paciente' as const,
    };
    consultaModel.create.mockResolvedValue({});

    await service.create(dto, user);

    expect(consultaModel.create).toHaveBeenCalledWith({
      ...dto,
      paciente: user.userId,
    });
  });

  it('lists consultations', async () => {
    const consultations = [{ codigoAtendimento: 'ATD-001' }];
    const query = {
      select: vi.fn(),
      populate: vi.fn(),
      sort: vi.fn(),
      skip: vi.fn(),
      limit: vi.fn(),
      exec: vi.fn().mockResolvedValue(consultations),
    };
    query.select.mockReturnValue(query);
    query.populate.mockReturnValue(query);
    query.sort.mockReturnValue(query);
    query.skip.mockReturnValue(query);
    query.limit.mockReturnValue(query);
    consultaModel.find.mockReturnValue(query);

    await expect(
      service.findAll({
        status: 'Agendada',
        minValor: 50,
        maxValor: 200,
        page: 2,
        limit: 5,
        sortBy: 'valorTotal',
        sortOrder: 'asc',
      }),
    ).resolves.toBe(consultations);
    expect(consultaModel.find).toHaveBeenCalledWith({
      status: 'Agendada',
      valorTotal: { $gte: 50, $lte: 200 },
    });

    expect(query.select).toHaveBeenCalledWith('-__v');
    expect(query.populate).toHaveBeenNthCalledWith(
      1,
      'paciente',
      'nome email cpf',
    );
    expect(query.populate).toHaveBeenNthCalledWith(
      2,
      'medico',
      'nome email crm especialidade',
    );
    expect(query.sort).toHaveBeenCalledWith({ valorTotal: 1 });
    expect(query.skip).toHaveBeenCalledWith(5);
    expect(query.limit).toHaveBeenCalledWith(5);
  });

  it('limits patient consultation listings to the authenticated patient', async () => {
    const query = {
      select: vi.fn(),
      populate: vi.fn(),
      sort: vi.fn(),
      skip: vi.fn(),
      limit: vi.fn(),
      exec: vi.fn().mockResolvedValue([]),
    };
    query.select.mockReturnValue(query);
    query.populate.mockReturnValue(query);
    query.sort.mockReturnValue(query);
    query.skip.mockReturnValue(query);
    query.limit.mockReturnValue(query);
    consultaModel.find.mockReturnValue(query);
    const user = {
      userId: '507f1f77bcf86cd799439011',
      email: 'ana@example.com',
      role: 'paciente' as const,
    };

    await service.findAll({}, user);

    expect(consultaModel.find).toHaveBeenCalledWith({
      paciente: user.userId,
    });
  });

  it('does not disclose another patient consultation by ID', async () => {
    const query = {
      select: vi.fn(),
      populate: vi.fn(),
      exec: vi.fn().mockResolvedValue(null),
    };
    query.select.mockReturnValue(query);
    query.populate.mockReturnValue(query);
    consultaModel.findOne.mockReturnValue(query);
    const user = {
      userId: '507f1f77bcf86cd799439011',
      email: 'ana@example.com',
      role: 'paciente' as const,
    };

    await expect(
      service.findOne('507f1f77bcf86cd799439012', user),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(consultaModel.findOne).toHaveBeenCalledWith({
      _id: '507f1f77bcf86cd799439012',
      paciente: user.userId,
    });
  });

  it('finds a consultation by ID', async () => {
    const consultation = { codigoAtendimento: 'ATD-001' };
    const query = {
      select: vi.fn(),
      populate: vi.fn(),
      exec: vi.fn().mockResolvedValue(consultation),
    };
    query.select.mockReturnValue(query);
    query.populate.mockReturnValue(query);
    consultaModel.findById.mockReturnValue(query);

    await expect(service.findOne('507f1f77bcf86cd799439011')).resolves.toBe(
      consultation,
    );
    expect(query.select).toHaveBeenCalledWith('-__v');
    expect(query.populate).toHaveBeenNthCalledWith(
      1,
      'paciente',
      'nome email cpf',
    );
    expect(query.populate).toHaveBeenNthCalledWith(
      2,
      'medico',
      'nome email crm especialidade',
    );
  });

  it('rejects invalid and missing consultation IDs', async () => {
    await expect(service.findOne('invalid')).rejects.toBeInstanceOf(
      BadRequestException,
    );
    const query = {
      select: vi.fn(),
      populate: vi.fn(),
      exec: vi.fn().mockResolvedValue(null),
    };
    query.select.mockReturnValue(query);
    query.populate.mockReturnValue(query);
    consultaModel.findById.mockReturnValue(query);
    await expect(
      service.findOne('507f1f77bcf86cd799439011'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('returns a detailed medical record with only selected populated fields', async () => {
    const consultation = { codigoAtendimento: 'ATD-001' };
    const query = {
      select: vi.fn(),
      populate: vi.fn(),
      exec: vi.fn().mockResolvedValue(consultation),
    };
    query.select.mockReturnValue(query);
    query.populate.mockReturnValue(query);
    consultaModel.findById.mockReturnValue(query);

    await expect(service.prontuario('507f1f77bcf86cd799439011')).resolves.toBe(
      consultation,
    );
    expect(query.select).toHaveBeenCalledWith('-__v');
    expect(query.populate).toHaveBeenNthCalledWith(
      1,
      'paciente',
      'nome cpf convenio totalConsultasRealizadas',
    );
    expect(query.populate).toHaveBeenNthCalledWith(
      2,
      'medico',
      'nome crm especialidade',
    );
  });

  it('adds a procedure to an active consultation and returns its medical record', async () => {
    const consultation = {
      status: 'Agendada',
      procedimentosExtras: [] as object[],
      save: vi.fn().mockResolvedValue(undefined),
    };
    const query = { exec: vi.fn().mockResolvedValue(consultation) };
    consultaModel.findById.mockReturnValue(query);
    const prontuario = { valorTotal: 210 };
    const prontuarioSpy = vi
      .spyOn(service, 'prontuario')
      .mockResolvedValue(prontuario as never);

    await expect(
      service.adicionarProcedimento('507f1f77bcf86cd799439011', {
        descricao: 'Exame',
        quantidade: 2,
        valorUnitario: 30,
      }),
    ).resolves.toBe(prontuario);
    expect(consultation.procedimentosExtras).toEqual([
      {
        descricao: 'Exame',
        quantidade: 2,
        valorUnitario: 30,
        subtotal: 60,
      },
    ]);
    expect(consultation.save).toHaveBeenCalledOnce();
    expect(prontuarioSpy).toHaveBeenCalledWith(
      '507f1f77bcf86cd799439011',
      undefined,
    );
  });

  it('defaults the quantity of a new procedure to one', async () => {
    const consultation = {
      status: 'Agendada',
      procedimentosExtras: [] as object[],
      save: vi.fn().mockResolvedValue(undefined),
    };
    consultaModel.findById.mockReturnValue({
      exec: vi.fn().mockResolvedValue(consultation),
    });
    vi.spyOn(service, 'prontuario').mockResolvedValue({} as never);

    await service.adicionarProcedimento('507f1f77bcf86cd799439011', {
      descricao: 'Consulta de retorno',
      valorUnitario: 45,
    });

    expect(consultation.procedimentosExtras).toEqual([
      {
        descricao: 'Consulta de retorno',
        quantidade: 1,
        valorUnitario: 45,
        subtotal: 45,
      },
    ]);
  });

  it.each(['Cancelada', 'Realizada'])(
    'rejects adding a procedure to a %s consultation',
    async (status) => {
      consultaModel.findById.mockReturnValue({
        exec: vi.fn().mockResolvedValue({
          status,
          procedimentosExtras: [],
          save: vi.fn(),
        }),
      });

      await expect(
        service.adicionarProcedimento('507f1f77bcf86cd799439011', {
          descricao: 'Exame',
          valorUnitario: 30,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    },
  );

  it('returns not found when adding a procedure to a missing consultation', async () => {
    consultaModel.findById.mockReturnValue({
      exec: vi.fn().mockResolvedValue(null),
    });

    await expect(
      service.adicionarProcedimento('507f1f77bcf86cd799439011', {
        descricao: 'Exame',
        valorUnitario: 30,
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('updates a consultation and runs schema validators', async () => {
    const consultation = {
      observacoesMedicas: undefined,
      save: vi.fn().mockResolvedValue({ observacoesMedicas: 'Retorno' }),
    };
    const query = { exec: vi.fn().mockResolvedValue(consultation) };
    consultaModel.findById.mockReturnValue(query);

    await expect(
      service.update('507f1f77bcf86cd799439011', {
        observacoesMedicas: 'Retorno',
      }),
    ).resolves.toEqual({ observacoesMedicas: 'Retorno' });
    expect(consultaModel.findById).toHaveBeenCalledWith(
      '507f1f77bcf86cd799439011',
    );
    expect(consultation.observacoesMedicas).toBe('Retorno');
    expect(consultation.save).toHaveBeenCalledOnce();
  });

  it('finalizes an appointment and increments the linked patient history', async () => {
    const appointment = {
      status: 'Agendada',
      paciente: '507f1f77bcf86cd799439012',
    };
    const finalizedAppointment = {
      ...appointment,
      status: 'Realizada',
      observacoesMedicas: 'Retorno agendado',
    };
    const findQuery = { exec: vi.fn().mockResolvedValue(appointment) };
    const finalizeQuery = {
      exec: vi.fn().mockResolvedValue(finalizedAppointment),
    };
    const patientUpdateQuery = { exec: vi.fn().mockResolvedValue({}) };
    consultaModel.findById.mockReturnValue(findQuery);
    consultaModel.findOneAndUpdate.mockReturnValue(finalizeQuery);
    pacienteModel.findByIdAndUpdate.mockReturnValue(patientUpdateQuery);

    await expect(
      service.finalizar('507f1f77bcf86cd799439011', {
        observacoesMedicas: 'Retorno agendado',
      }),
    ).resolves.toBe(finalizedAppointment);
    expect(consultaModel.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: '507f1f77bcf86cd799439011', status: 'Agendada' },
      {
        $set: {
          status: 'Realizada',
          observacoesMedicas: 'Retorno agendado',
        },
      },
      { new: true, runValidators: true },
    );
    expect(pacienteModel.findByIdAndUpdate).toHaveBeenCalledWith(
      '507f1f77bcf86cd799439012',
      { $inc: { totalConsultasRealizadas: 1 } },
    );
  });

  it('rejects finalizing a consultation that is not scheduled', async () => {
    const findQuery = {
      exec: vi.fn().mockResolvedValue({ status: 'Cancelada' }),
    };
    consultaModel.findById.mockReturnValue(findQuery);

    await expect(service.finalizar('507f1f77bcf86cd799439011')).rejects.toThrow(
      'Apenas consultas agendadas podem ser finalizadas',
    );
    expect(consultaModel.findOneAndUpdate).not.toHaveBeenCalled();
    expect(pacienteModel.findByIdAndUpdate).not.toHaveBeenCalled();
  });

  it('returns not found when finalizing a missing consultation', async () => {
    const findQuery = { exec: vi.fn().mockResolvedValue(null) };
    consultaModel.findById.mockReturnValue(findQuery);

    await expect(
      service.finalizar('507f1f77bcf86cd799439011'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('cancels a consultation and records its deletion timestamp', async () => {
    const consultation = { status: 'Agendada' };
    const cancelled = { status: 'Cancelada', deletedAt: new Date() };
    const findQuery = { exec: vi.fn().mockResolvedValue(consultation) };
    const cancelQuery = { exec: vi.fn().mockResolvedValue(cancelled) };
    consultaModel.findById.mockReturnValue(findQuery);
    consultaModel.findOneAndUpdate.mockReturnValue(cancelQuery);

    await expect(service.cancelar('507f1f77bcf86cd799439011')).resolves.toBe(
      cancelled,
    );
    expect(consultaModel.findOneAndUpdate).toHaveBeenCalledWith(
      {
        _id: '507f1f77bcf86cd799439011',
        status: { $ne: 'Realizada' },
      },
      { $set: { status: 'Cancelada', deletedAt: expect.any(Date) } },
      { new: true, runValidators: true },
    );
  });

  it('rejects cancelling a finalized consultation', async () => {
    const findQuery = {
      exec: vi.fn().mockResolvedValue({ status: 'Realizada' }),
    };
    consultaModel.findById.mockReturnValue(findQuery);

    await expect(service.cancelar('507f1f77bcf86cd799439011')).rejects.toThrow(
      'Não é possível cancelar um atendimento já finalizado',
    );
    expect(consultaModel.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('returns not found when cancelling a missing consultation', async () => {
    const findQuery = { exec: vi.fn().mockResolvedValue(null) };
    consultaModel.findById.mockReturnValue(findQuery);

    await expect(
      service.cancelar('507f1f77bcf86cd799439011'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('hard-deletes a cancelled consultation', async () => {
    const consultationQuery = {
      exec: vi.fn().mockResolvedValue({ status: 'Cancelada' }),
    };
    const deleteQuery = { exec: vi.fn().mockResolvedValue({}) };
    consultaModel.findById.mockReturnValue(consultationQuery);
    consultaModel.findByIdAndDelete.mockReturnValue(deleteQuery);

    await expect(
      service.remove('507f1f77bcf86cd799439011'),
    ).resolves.toBeUndefined();
    expect(consultaModel.findByIdAndDelete).toHaveBeenCalledWith(
      '507f1f77bcf86cd799439011',
    );
  });

  it.each(['Agendada', 'Realizada'])(
    'rejects hard-deleting a consultation with status %s',
    async (status) => {
      consultaModel.findById.mockReturnValue({
        exec: vi.fn().mockResolvedValue({ status }),
      });

      await expect(service.remove('507f1f77bcf86cd799439011')).rejects.toThrow(
        'Cancele a consulta antes de removê-la fisicamente',
      );
      expect(consultaModel.findByIdAndDelete).not.toHaveBeenCalled();
    },
  );

  it('returns not found when hard-deleting a missing consultation', async () => {
    consultaModel.findById.mockReturnValue({
      exec: vi.fn().mockResolvedValue(null),
    });

    await expect(
      service.remove('507f1f77bcf86cd799439011'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
