import { ArgumentsHost, Catch, ExceptionFilter, Logger } from '@nestjs/common';
import type { Response } from 'express';
import { MongoServerError } from 'mongodb';
import mongoose from 'mongoose';

const UNIQUE_FIELDS = new Set(['email', 'cpf', 'crm', 'codigoAtendimento']);

@Catch(
  MongoServerError,
  mongoose.Error.CastError,
  mongoose.Error.ValidationError,
)
export class MongoExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(MongoExceptionFilter.name);

  catch(
    exception:
      | MongoServerError
      | mongoose.Error.CastError
      | mongoose.Error.ValidationError,
    host: ArgumentsHost,
  ) {
    this.logger.error(
      'Erro de persistência MongoDB',
      exception.stack ?? exception.message,
    );

    const response = host.switchToHttp().getResponse<Response>();
    const timestamp = new Date().toISOString();

    if (exception instanceof MongoServerError && exception.code === 11000) {
      const field = this.getDuplicateField(exception);
      response.status(409).json({
        statusCode: 409,
        message: field
          ? `O campo ${field} já está cadastrado`
          : 'Registro duplicado',
        timestamp,
      });
      return;
    }

    if (exception instanceof mongoose.Error.CastError) {
      response.status(400).json({
        statusCode: 400,
        message: 'O identificador informado deve ser um ObjectId válido',
        timestamp,
      });
      return;
    }

    if (exception instanceof mongoose.Error.ValidationError) {
      response.status(422).json({
        statusCode: 422,
        message: Object.values(exception.errors)
          .map((error) => error.message)
          .join('; '),
        timestamp,
      });
      return;
    }

    response.status(500).json({
      statusCode: 500,
      message: 'Erro interno ao acessar o banco de dados',
      timestamp,
    });
  }

  private getDuplicateField(exception: MongoServerError): string | undefined {
    const details = exception as MongoServerError & {
      keyPattern?: Record<string, unknown>;
      keyValue?: Record<string, unknown>;
    };
    const duplicateFields = Object.keys(
      details.keyPattern ?? details.keyValue ?? {},
    );
    return duplicateFields.find((field) => UNIQUE_FIELDS.has(field));
  }
}
