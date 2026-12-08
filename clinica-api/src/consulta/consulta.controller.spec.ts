import { Test, TestingModule } from '@nestjs/testing';
import { ConsultaController } from './consulta.controller.js';
import { ConsultaService } from './consulta.service.js';

describe('ConsultaController', () => {
  let controller: ConsultaController;
  const consultaService = {
    create: vi.fn(),
    findAll: vi.fn(),
    findOne: vi.fn(),
    prontuario: vi.fn(),
    adicionarProcedimento: vi.fn(),
    finalizar: vi.fn(),
    cancelar: vi.fn(),
    remove: vi.fn(),
  };
  const request = {
    user: {
      userId: '507f1f77bcf86cd799439011',
      email: 'ana@example.com',
      role: 'medico' as const,
    },
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ConsultaController],
      providers: [{ provide: ConsultaService, useValue: consultaService }],
    }).compile();

    controller = module.get<ConsultaController>(ConsultaController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('returns the created consultation location', async () => {
    const consulta = { id: '507f1f77bcf86cd799439011' };
    const response: Pick<import('express').Response, 'location'> = {
      location: vi.fn(),
    };
    consultaService.create.mockResolvedValue(consulta);

    await expect(
      controller.create(
        {
          codigoAtendimento: 'ATD-001',
          paciente: '507f1f77bcf86cd799439011',
          medico: '507f1f77bcf86cd799439012',
          valorBaseConsulta: 150,
        },
        request as never,
        response,
      ),
    ).resolves.toBe(consulta);
    expect(response.location).toHaveBeenCalledWith(
      '/consultas/507f1f77bcf86cd799439011',
    );
  });

  it('delegates appointment finalization to the service', async () => {
    const finalized = { status: 'Realizada' };
    consultaService.finalizar.mockResolvedValue(finalized);

    await expect(
      controller.finalizar(
        '507f1f77bcf86cd799439011',
        request as never,
        { observacoesMedicas: 'Retorno agendado' },
      ),
    ).resolves.toBe(finalized);
    expect(consultaService.finalizar).toHaveBeenCalledWith(
      '507f1f77bcf86cd799439011',
      { observacoesMedicas: 'Retorno agendado' },
      request.user,
    );
  });

  it('delegates procedure addition to the service', async () => {
    const consultation = { valorTotal: 180 };
    consultaService.adicionarProcedimento.mockResolvedValue(consultation);

    await expect(
      controller.adicionarProcedimento('507f1f77bcf86cd799439011', {
        descricao: 'Exame',
        quantidade: 2,
        valorUnitario: 15,
      }, request as never),
    ).resolves.toBe(consultation);
    expect(consultaService.adicionarProcedimento).toHaveBeenCalledWith(
      '507f1f77bcf86cd799439011',
      { descricao: 'Exame', quantidade: 2, valorUnitario: 15 },
      request.user,
    );
  });

  it('delegates medical record lookup to the service', async () => {
    const consultation = { codigoAtendimento: 'ATD-001' };
    consultaService.prontuario.mockResolvedValue(consultation);

    await expect(
      controller.prontuario('507f1f77bcf86cd799439011', request as never),
    ).resolves.toBe(consultation);
    expect(consultaService.prontuario).toHaveBeenCalledWith(
      '507f1f77bcf86cd799439011',
      request.user,
    );
  });

  it('delegates appointment cancellation to the service', async () => {
    const cancelled = { status: 'Cancelada' };
    consultaService.cancelar.mockResolvedValue(cancelled);

    await expect(
      controller.cancelar('507f1f77bcf86cd799439011', request as never),
    ).resolves.toBe(cancelled);
    expect(consultaService.cancelar).toHaveBeenCalledWith(
      '507f1f77bcf86cd799439011',
      request.user,
    );
  });

  it('delegates consultation deletion to the service', async () => {
    consultaService.remove.mockResolvedValue(undefined);

    await expect(
      controller.remove('507f1f77bcf86cd799439011', request as never),
    ).resolves.toBeUndefined();
    expect(consultaService.remove).toHaveBeenCalledWith(
      '507f1f77bcf86cd799439011',
      request.user,
    );
  });
});
