# Handlers - Padrões e Convenções

## 🎯 **Propósito dos Handlers**

Handlers são **responsáveis por consumir eventos Kafka** e orquestrar use cases do domínio. Eles representam a camada de **integração assíncrona** do microsserviço.

## 📋 **Estrutura Padrão**

### **1. Imports**

```typescript
import { Controller } from '@nestjs/common'
import { MessagePattern, Payload } from '@nestjs/microservices'

// Use Cases do domínio
import { UseCaseName } from '@/domain/application/use-cases/use-case'
import { DomainError } from '@/domain/application/use-cases/errors/domain-error'
```

### **2. Interfaces Locais**

```typescript
// Evento de entrada (integration event)
interface EventName {
  field1: string
  field2: number
}

// Resposta de sucesso
type SuccessResponse = {
  success: true
  data: {
    // dados relevantes
  }
}

// Resposta de erro
type ErrorResponse = {
  success: false
  error: {
    code: 'ERROR_CODE' | 'UNEXPECTED_ERROR'
    message: string
  }
}

// Tipo unificado de resposta
type HandlerResponse = SuccessResponse | ErrorResponse
```

### **3. Classe Handler**

```typescript
@Controller()
export class EventNameHandler {
  constructor(private readonly useCase: UseCaseName) {}

  @MessagePattern('kafka.topic.name')
  async handle(@Payload() event: EventName): Promise<HandlerResponse> {
    // Implementação
  }
}
```

## 🔄 **Fluxo de Execução**

### **1. Receber Evento**

- Extrair dados do payload
- Validar estrutura básica

### **2. Executar Use Case**

- Chamar use case com dados do evento
- Aguardar resultado (Either pattern)

### **3. Tratar Resultado**

- **Success**: Retornar `success: true` com dados
- **Error**: Mapear error domain → error code

### **4. Retornar Resposta**

- Formato padronizado success/error
- Códigos de erro consistentes

## 🎯 **Padrão de Tratamento de Erros**

### **Mapeamento de Errors**

```typescript
if (result.isLeft()) {
  const domainError = result.value

  let code: ErrorResponse['error']['code']
  const message = domainError.message

  switch (domainError.constructor) {
    case SpecificDomainError:
      code = 'SPECIFIC_ERROR_CODE'
      break
    case AnotherDomainError:
      code = 'ANOTHER_ERROR_CODE'
      break
    default:
      code = 'UNEXPECTED_ERROR'
  }

  return {
    success: false,
    error: { code, message },
  }
}
```

### **Códigos de Erro**

- **Domain Errors**: Mapeados 1:1 com códigos específicos
- **Unexpected**: `UNEXPECTED_ERROR` para casos não tratados
- **Formato**: `UPPER_SNAKE_CASE`

## 📝 **Nomenclatura**

### **Handlers**

- **Nome**: `{Evento}EventHandler`
- **Arquivo**: `{evento}-event.handler.ts`
- **Tópico**: `'entity.action'` (ex: `'document.uploaded'`)

### **Eventos**

- **Nome**: `{Entity}{Action}Event`
- **Interface**: Local no handler
- **Payload**: Dados relevantes para o use case

### **Respostas**

- **Success**: `{Evento}EventHandlerResponse`
- **Error**: `{Evento}EventHandlerErrorResponse`
- **Unified**: `{Evento}EventHandlerResponse`

## 🔧 **Injeção de Dependência**

### **Use Cases**

```typescript
constructor(
  private readonly useCase: UseCaseName,
  private readonly anotherUseCase: AnotherUseCase
) {}
```

### **Repositórios e Serviços**

```typescript
constructor(
  private readonly documentsRepository: DocumentsRepository,
  private readonly storageService: Uploader
) {}
```

## 📋 **Checklist de Novos Handlers**

- [ ] **Imports** corretos e ordenados
- [ ] **Interfaces** locais para eventos e respostas
- [ ] **@Controller() decorator**
- [ ] **@MessagePattern()** com tópico correto
- [ ] **Payload typing** no método handle
- [ ] **Either pattern** para tratamento de resultado
- [ ] **Error mapping** com switch/case
- [ ] **Resposta padronizada** success/error
- [ ] **Nomenclatura**: `{Evento}EventHandler`
- [ ] **Arquivo**: `{evento}-event.handler.ts`

## 🚫 **NÃO FAZER**

- ❌ Usar `@nestjs/common` decorators incorretos
- Esquecer `@Payload()` decorator
- ❌ Retornar respostas não padronizadas
- ❌ Tratar errors sem mapeamento de códigos
- ❌ Misturar lógica de negócio no handler
- ❌ Usar interfaces de contratos externos (ainda)

## ✅ **FAZER SEMPRE**

- ✅ Seguir estrutura padrão de imports
- ✅ Definir interfaces locais para eventos
- ✅ Usar Either pattern para resultados
- ✅ Mapear domain errors → error codes
- ✅ Retornar formato success/error consistente
- ✅ Manter handlers focados em orquestração
- ✅ Usar injeção de dependência para use cases

## 🎯 **Exemplo Completo**

```typescript
import { Controller } from '@nestjs/common'
import { MessagePattern, Payload } from '@nestjs/microservices'

import { ProcessDocument } from '@/domain/application/use-cases/process-document'
import { InvalidDocumentError } from '@/domain/application/use-cases/errors/invalid-document'

interface DocumentUploadedEvent {
  fileId: string
  originalName: string
  mimeType: string
}

type ProcessDocumentResponse = {
  success: true
  data: {
    documentId: string
  }
}

type ProcessDocumentErrorResponse = {
  success: false
  error: {
    code: 'INVALID_DOCUMENT' | 'UNEXPECTED_ERROR'
    message: string
  }
}

type DocumentUploadedEventHandlerResponse =
  | ProcessDocumentResponse
  | ProcessDocumentErrorResponse

@Controller()
export class DocumentUploadedEventHandler {
  constructor(private readonly processDocument: ProcessDocument) {}

  @MessagePattern('document.uploaded')
  async handle(
    @Payload() event: DocumentUploadedEvent
  ): Promise<DocumentUploadedEventHandlerResponse> {
    const { fileId, originalName, mimeType } = event

    const result = await this.processDocument.execute({
      fileId,
      originalName,
      mimeType,
    })

    if (result.isLeft()) {
      const domainError = result.value

      let code: ProcessDocumentErrorResponse['error']['code']
      const message = domainError.message

      switch (domainError.constructor) {
        case InvalidDocumentError:
          code = 'INVALID_DOCUMENT'
          break
        default:
          code = 'UNEXPECTED_ERROR'
      }

      return {
        success: false,
        error: { code, message },
      }
    }

    const { document } = result.value

    return {
      success: true,
      data: {
        documentId: document.id.toString(),
      },
    }
  }
}
```

---

## 🔄 **Integração com Módulos**

Os handlers devem ser registrados no módulo principal da aplicação:

```typescript
@Module({
  imports: [
    // Módulos de infraestrutura
    StorageModule,
    DatabaseModule,
    // Módulos de use cases
    UseCasesModule,
  ],
  controllers: [
    DocumentUploadedEventHandler,
    // Outros handlers
  ],
})
export class ApplicationModule {}
```

## 📊 **Monitoramento e Logging**

Handlers devem incluir logging básico para monitoramento:

```typescript
import { Logger } from '@nestjs/common'

@Controller()
export class DocumentUploadedEventHandler {
  private readonly logger = new Logger(DocumentUploadedEventHandler.name)

  async handle(event: DocumentUploadedEvent) {
    this.logger.log(`Processing document upload: ${event.fileId}`)

    // ... lógica

    this.logger.log(`Document processed successfully: ${documentId}`)
  }
}
```
