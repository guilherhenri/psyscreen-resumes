import { Injectable, LoggerService } from '@nestjs/common'
import { trace } from '@opentelemetry/api'
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node'
import { resourceFromAttributes } from '@opentelemetry/resources'
import { NodeSDK } from '@opentelemetry/sdk-node'
import {
  ATTR_SERVICE_NAME,
  ATTR_SERVICE_VERSION,
} from '@opentelemetry/semantic-conventions'
import * as winston from 'winston'

import { EnvService } from '@/infra/env/env.service'

@Injectable()
export class AppLogger implements LoggerService {
  private logger: winston.Logger
  private tracer = trace.getTracer('documents-service')

  constructor(private envService: EnvService) {
    this.logger = winston.createLogger({
      level: this.envService.get('LOG_LEVEL'),
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json(),
        winston.format.printf((info) => {
          const {
            timestamp,
            level,
            message,
            context,
            traceId,
            spanId,
            ...meta
          } = info
          const logEntry = {
            timestamp,
            level,
            message,
            service: 'documents-service',
            ...(context ? { context } : {}),
            ...(traceId ? { traceId } : {}),
            ...(spanId ? { spanId } : {}),
            ...meta,
          }
          return JSON.stringify(logEntry)
        })
      ),
      transports: [
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.colorize(),
            winston.format.simple()
          ),
        }),
      ],
    })

    if (this.envService.get('OTEL_ENABLED')) {
      this.initializeOpenTelemetry()
    }
  }

  private initializeOpenTelemetry(): void {
    const sdk = new NodeSDK({
      resource: resourceFromAttributes({
        [ATTR_SERVICE_NAME]: this.envService.get('OTEL_SERVICE_NAME'),
        [ATTR_SERVICE_VERSION]: this.envService.get('OTEL_SERVICE_VERSION'),
      }),
      instrumentations: [getNodeAutoInstrumentations()],
    })

    sdk.start()
  }

  log(message: string, context?: string): void {
    const span = this.tracer.startSpan('log')
    span.setAttributes({
      'log.level': 'info',
      'log.message': message,
      ...(context && { 'log.context': context }),
    })

    this.logger.info(message, {
      context,
      traceId: span.spanContext().traceId,
      spanId: span.spanContext().spanId,
    })

    span.end()
  }

  error(message: string, trace?: string, context?: string): void {
    const span = this.tracer.startSpan('error')
    span.setAttributes({
      'log.level': 'error',
      'log.message': message,
      ...(trace && { 'log.trace': trace }),
      ...(context && { 'log.context': context }),
    })

    this.logger.error(message, {
      context,
      trace,
      traceId: span.spanContext().traceId,
      spanId: span.spanContext().spanId,
    })

    span.end()
  }

  warn(message: string, context?: string): void {
    const span = this.tracer.startSpan('warn')
    span.setAttributes({
      'log.level': 'warn',
      'log.message': message,
      ...(context && { 'log.context': context }),
    })

    this.logger.warn(message, {
      context,
      traceId: span.spanContext().traceId,
      spanId: span.spanContext().spanId,
    })

    span.end()
  }

  debug(message: string, context?: string): void {
    const span = this.tracer.startSpan('debug')
    span.setAttributes({
      'log.level': 'debug',
      'log.message': message,
      ...(context && { 'log.context': context }),
    })

    this.logger.debug(message, {
      context,
      traceId: span.spanContext().traceId,
      spanId: span.spanContext().spanId,
    })

    span.end()
  }

  verbose(message: string, context?: string): void {
    const span = this.tracer.startSpan('verbose')
    span.setAttributes({
      'log.level': 'verbose',
      'log.message': message,
      ...(context && { 'log.context': context }),
    })

    this.logger.verbose(message, {
      context,
      traceId: span.spanContext().traceId,
      spanId: span.spanContext().spanId,
    })

    span.end()
  }

  logWithFields(
    message: string,
    fields: Record<string, unknown>,
    context?: string
  ): void {
    const span = this.tracer.startSpan('logWithFields')
    span.setAttributes({
      'log.level': 'info',
      'log.message': message,
      ...(context && { 'log.context': context }),
      ...fields,
    })

    this.logger.info(message, {
      context,
      traceId: span.spanContext().traceId,
      spanId: span.spanContext().spanId,
      ...fields,
    })

    span.end()
  }

  logError(
    error: Error,
    context?: string,
    additionalFields?: Record<string, unknown>
  ): void {
    const span = this.tracer.startSpan('logError')
    const errorFields = {
      name: error.name,
      message: error.message,
      stack: error.stack,
      ...additionalFields,
    }

    span.setAttributes({
      'log.level': 'error',
      'log.message': error.message,
      'error.name': error.name,
      ...(context && { 'log.context': context }),
      ...additionalFields,
    })

    this.logger.error(error.message, {
      context,
      error: errorFields,
      traceId: span.spanContext().traceId,
      spanId: span.spanContext().spanId,
    })

    span.end()
  }
}
