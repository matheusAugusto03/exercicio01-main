import { ArgumentsHost } from '@nestjs/common';
import { MongoServerError } from 'mongodb';
import mongoose from 'mongoose';
import { MongoExceptionFilter } from './mongo-exception.filter.js';

describe('MongoExceptionFilter', () => {
  let filter: MongoExceptionFilter;
  let response: {
    status: ReturnType<typeof vi.fn>;
    json: ReturnType<typeof vi.fn>;
  };
  let host: ArgumentsHost;

  beforeEach(() => {
    filter = new MongoExceptionFilter();
    response = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    };
    host = {
      switchToHttp: () => ({ getResponse: () => response }),
    } as unknown as ArgumentsHost;
    vi.spyOn(filter['logger'], 'error').mockImplementation(() => undefined);
  });

  it('returns 409 and identifies the duplicated unique field', () => {
    const error = Object.assign(
      new MongoServerError({ message: 'Duplicate key' }),
      { code: 11000, keyPattern: { email: 1 } },
    );

    filter.catch(error, host);

    expect(response.status).toHaveBeenCalledWith(409);
    expect(response.json).toHaveBeenCalledWith({
      statusCode: 409,
      message: 'O campo email já está cadastrado',
      timestamp: expect.any(String),
    });
  });

  it('returns a clean 400 response for an invalid ObjectId cast', () => {
    const error = new mongoose.Error.CastError(
      'ObjectId',
      'invalid',
      'paciente',
    );

    filter.catch(error, host);

    expect(response.status).toHaveBeenCalledWith(400);
    expect(response.json).toHaveBeenCalledWith({
      statusCode: 400,
      message: 'O identificador informado deve ser um ObjectId válido',
      timestamp: expect.any(String),
    });
  });

  it('returns joined schema validation errors with status 422', async () => {
    const schema = new mongoose.Schema({
      quantidade: { type: Number, min: 1 },
      status: { type: String, enum: ['Agendada', 'Realizada'] },
    });
    const testMongoose = new mongoose.Mongoose();
    const ValidationModel = testMongoose.model('ValidationFilterTest', schema);
    const validationError = await new ValidationModel({
      quantidade: 0,
      status: 'Invalido',
    })
      .validate()
      .then(
        () => undefined,
        (error: unknown) => error,
      );
    expect(validationError).toBeInstanceOf(mongoose.Error.ValidationError);

    filter.catch(validationError!, host);

    expect(response.status).toHaveBeenCalledWith(422);
    expect(response.json).toHaveBeenCalledWith({
      statusCode: 422,
      message: expect.stringContaining('quantidade'),
      timestamp: expect.any(String),
    });
  });

  it('logs the stack server-side without returning it to the client', () => {
    const error = Object.assign(
      new MongoServerError({ message: 'Duplicate key' }),
      { code: 11000, keyPattern: { crm: 1 } },
    );
    const logError = vi.spyOn(filter['logger'], 'error');

    filter.catch(error, host);

    expect(logError).toHaveBeenCalledWith(
      'Erro de persistência MongoDB',
      expect.any(String),
    );
    expect(JSON.stringify(response.json.mock.calls[0]?.[0])).not.toContain(
      error.stack,
    );
  });
});
