import { Injectable } from '@nestjs/common'
import * as client from 'prom-client'

import { AppLogger } from '@/infra/logging/app-logger.service'

@Injectable()
export class MetricsService {
  private readonly register: client.Registry
  private readonly documentProcessingDuration: client.Histogram<string>
  private readonly documentProcessingTotal: client.Counter<string>
  private readonly documentProcessingErrors: client.Counter<string>
  private readonly activeConnections: client.Gauge<string>
  private readonly circuitBreakerState: client.Gauge<string>

  constructor(private readonly logger: AppLogger) {
    this.register = new client.Registry()

    client.collectDefaultMetrics({ register: this.register })

    this.documentProcessingDuration = new client.Histogram({
      name: 'document_processing_duration_seconds',
      help: 'Duration of document processing in seconds',
      labelNames: ['document_type', 'status'],
      buckets: [0.1, 0.5, 1, 2, 5, 10, 30],
      registers: [this.register],
    })

    this.documentProcessingTotal = new client.Counter({
      name: 'document_processing_total',
      help: 'Total number of documents processed',
      labelNames: ['document_type', 'status'],
      registers: [this.register],
    })

    this.documentProcessingErrors = new client.Counter({
      name: 'document_processing_errors_total',
      help: 'Total number of document processing errors',
      labelNames: ['document_type', 'error_type'],
      registers: [this.register],
    })

    this.activeConnections = new client.Gauge({
      name: 'database_active_connections',
      help: 'Number of active database connections',
      registers: [this.register],
    })

    this.circuitBreakerState = new client.Gauge({
      name: 'circuit_breaker_state',
      help: 'Circuit breaker state (0=CLOSED, 1=OPEN, 2=HALF_OPEN)',
      labelNames: ['service'],
      registers: [this.register],
    })

    this.logger.log('Metrics service initialized', 'MetricsService')
  }

  getRegistry(): client.Registry {
    return this.register
  }

  getMetrics(): Promise<string> {
    return this.register.metrics()
  }

  recordDocumentProcessing(
    documentType: string,
    status: 'success' | 'error',
    duration: number
  ): void {
    const labels = { document_type: documentType, status }

    this.documentProcessingDuration.observe(labels, duration)
    this.documentProcessingTotal.inc(labels)
  }

  recordDocumentProcessingError(documentType: string, errorType: string): void {
    const labels = { document_type: documentType, error_type: errorType }

    this.documentProcessingErrors.inc(labels)
  }

  setActiveConnections(count: number): void {
    this.activeConnections.set(count)
  }

  setCircuitBreakerState(service: string, state: number): void {
    this.circuitBreakerState.set({ service }, state)
  }

  incrementCounter(name: string, labels: Record<string, string> = {}): void {
    const counter = new client.Counter({
      name,
      help: `Custom counter: ${name}`,
      labelNames: Object.keys(labels),
      registers: [this.register],
    })

    counter.inc(labels)
  }

  setGauge(
    name: string,
    value: number,
    labels: Record<string, string> = {}
  ): void {
    const gauge = new client.Gauge({
      name,
      help: `Custom gauge: ${name}`,
      labelNames: Object.keys(labels),
      registers: [this.register],
    })

    gauge.set(labels, value)
  }

  observeHistogram(
    name: string,
    value: number,
    labels: Record<string, string> = {}
  ): void {
    const histogram = new client.Histogram({
      name,
      help: `Custom histogram: ${name}`,
      labelNames: Object.keys(labels),
      registers: [this.register],
    })

    histogram.observe(labels, value)
  }
}
