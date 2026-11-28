import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import { errorResponse } from './problem';

type HttpRequest = { originalUrl?: string; url?: string; headers?: Record<string, string | string[] | undefined> };
type HttpResponse = { status(code: number): HttpResponse; type(contentType: string): HttpResponse; send(body: string): unknown };

@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  private readonly logger = new Logger('ProblemDetailsFilter');

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const req = http.getRequest<HttpRequest>();
    const res = http.getResponse<HttpResponse>();
    let status = 500;
    let detail = 'The service could not process the request';
    let code: string | undefined;
    let errors: unknown;
    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse() as string | { detail?: string; message?: string | string[]; code?: string; errors?: unknown };
      if (typeof body === 'string') detail = body;
      else {
        const message = body.detail ?? body.message;
        detail = Array.isArray(message) ? message.join('; ') : message ?? exception.message;
        code = body.code;
        errors = body.errors;
      }
    } else {
      this.logger.error((exception as Error)?.stack ?? String(exception));
    }
    const traceparent = req.headers?.traceparent;
    const { contentType, body } = errorResponse(status, detail, { code, errors, instance: req.originalUrl ?? req.url, traceparent: Array.isArray(traceparent) ? traceparent[0] : traceparent });
    res.status(status).type(contentType).send(JSON.stringify(body));
  }
}
