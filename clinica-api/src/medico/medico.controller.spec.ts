import { Test, TestingModule } from '@nestjs/testing';
import { MedicoController } from './medico.controller.js';
import { MedicoService } from './medico.service.js';

describe('MedicoController', () => {
  let controller: MedicoController;
  const medicoService = {
    create: vi.fn(),
    findAll: vi.fn(),
    findOne: vi.fn(),
    remove: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MedicoController],
      providers: [{ provide: MedicoService, useValue: medicoService }],
    }).compile();

    controller = module.get<MedicoController>(MedicoController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('returns the created doctor location', async () => {
    const medico = { id: '507f1f77bcf86cd799439011' };
    const response: Pick<import('express').Response, 'location'> = {
      location: vi.fn(),
    };
    medicoService.create.mockResolvedValue(medico);

    await expect(
      controller.create(
        {
          crm: '12345',
          nome: 'Dr. João',
          especialidade: 'Cardiologia',
          valorConsulta: 150,
        },
        response,
      ),
    ).resolves.toBe(medico);
    expect(response.location).toHaveBeenCalledWith(
      '/medicos/507f1f77bcf86cd799439011',
    );
  });

  it('delegates doctor deletion to the service', async () => {
    medicoService.remove.mockResolvedValue(undefined);

    await expect(
      controller.remove('507f1f77bcf86cd799439011'),
    ).resolves.toBeUndefined();
    expect(medicoService.remove).toHaveBeenCalledWith(
      '507f1f77bcf86cd799439011',
    );
  });
});
