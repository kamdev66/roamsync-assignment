import {
  PipeTransform,
  Injectable,
  ArgumentMetadata,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { ZodSchema, ZodError } from 'zod';

/**
 * ZodValidationPipe
 *
 * Enforces strict compile-time and runtime boundary checking on all incoming
 * request payloads. Any field that fails Zod schema validation throws a
 * structured 400 Bad Request with precise field-level error messages.
 *
 * Usage:
 *   @UsePipes(new ZodValidationPipe(MyZodSchema))
 */
@Injectable()
export class ZodValidationPipe implements PipeTransform {
  private readonly logger = new Logger(ZodValidationPipe.name);

  constructor(private readonly schema: ZodSchema) {}

  transform(value: unknown, metadata: ArgumentMetadata) {
    const result = this.schema.safeParse(value);

    if (!result.success) {
      const errors = this.formatErrors(result.error);
      this.logger.warn(`Validation failed for ${metadata.type}: ${JSON.stringify(errors)}`);
      throw new BadRequestException({
        statusCode: 400,
        message: 'Validation failed',
        errors,
      });
    }

    return result.data;
  }

  private formatErrors(error: ZodError): Record<string, string[]> {
    return error.issues.reduce((acc, issue) => {
      const path = issue.path.join('.') || 'root';
      if (!acc[path]) acc[path] = [];
      acc[path].push(issue.message);
      return acc;
    }, {} as Record<string, string[]>);
  }
}
