# Bootstrap e Configuração da Aplicação

## 📁 **Arquivos de Bootstrap**

### **app.module.ts**
Módulo raiz da aplicação que orquestra todos os módulos de infraestrutura.

### **main.ts**
Ponto de entrada que configura e inicializa o microsserviço Kafka.

## 🏗️ **Padrões de Configuração**

### **AppModule - Módulo Raiz**

```typescript
import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'

import { envSchema } from './env/env'
import { HandlersModule } from './handlers/handlers.module'

@Module({
  imports: [
    ConfigModule.forRoot({
      validate: (env) => envSchema.parse(env),
      isGlobal: true,
    }),
    HandlersModule,
  ],
})
export class AppModule {}
```

#### ✅ **Regras do AppModule**

1. **Importar apenas HandlersModule**
   - Outros módulos (Database, Storage, etc) são importados via HandlersModule
   - Evita acoplamento direto no módulo raiz

2. **ConfigModule Global**
   - `isGlobal: true` para acesso em toda aplicação
   - `validate` com schema Zod para garantir tipos

3. **Imports ordenados**
   - NestJS modules primeiro
   - Módulos locais depois

### **Main.ts - Bootstrap**

```typescript
import { NestFactory } from '@nestjs/core'
import {
  type KafkaOptions,
  MicroserviceOptions,
  Transport,
} from '@nestjs/microservices'

import { AppModule } from './app.module'

async function bootstrap() {
  const kafkaBroker = process.env.KAFKA_BROKER ?? 'localhost:9092'

  const kafkaOptions: KafkaOptions = {
    transport: Transport.KAFKA,
    options: {
      client: {
        clientId: 'documents',
        brokers: [kafkaBroker],
      },
      consumer: {
        groupId: 'documents-consumer',
      },
    },
  }

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    AppModule,
    kafkaOptions
  )

  await app.listen()
}

bootstrap()
```

#### ✅ **Regras do Main.ts**

1. **Variáveis de Ambiente**
   - Usar `??` para defaults
   - Configurar broker via environment

2. **KafkaOptions Tipado**
   - Extrair configuração para variável tipada
   - `clientId` e `groupId` descritivos

3. **Imports Tipados**
   - Importar `type KafkaOptions` para tipagem
   - Manter imports organizados

4. **Sem Console Logs**
   - Evitar logs diretos no bootstrap
   - Usar logging do NestJS quando necessário

## 🔄 **Fluxo de Inicialização**

```
main.ts → AppModule → ConfigModule → HandlersModule → Demais Módulos
```

### **Ordem de Resolução**

1. **ConfigModule** - Validação de ambiente
2. **HandlersModule** - Importa dependências
3. **DatabaseModule** - Conexão PostgreSQL
4. **StorageModule** - Cliente Supabase
5. **ExtractionModule** - Text extractor
6. **Handlers** - Registrados como controllers

## 📋 **Checklist de Bootstrap**

- [ ] **AppModule** importa apenas `HandlersModule`
- [ ] **ConfigModule** com `isGlobal: true`
- [ ] **Schema validation** no ConfigModule
- [ ] **Main.ts** com `KafkaOptions` tipado
- [ ] **Environment variables** com defaults `??`
- [ ] **Imports ordenados** corretamente
- [ ] **Sem console logs** no bootstrap
- [ ] **clientId** e **groupId** descritivos

## 🚫 **NÃO FAZER**

- ❌ Importar módulos de infra diretamente no AppModule
- ❌ Usar `||` para defaults (preferir `??`)
-] Esquecer tipagem do KafkaOptions
-] Adicionar console logs no bootstrap
-] Misturar lógica de negócio no main.ts

## ✅ **FAZER SEMPRE**

- ✅ Delegar imports para HandlersModule
- ✅ Usar `??` para valores default
- ✅ Tipar KafkaOptions com `type`
- ✅ Extrair configuração para variável
- ✅ Manter bootstrap limpo e focado

## 🎯 **Exemplo Completo**

### **Estrutura de Módulos**
```
AppModule (raiz)
├── ConfigModule (global)
└── HandlersModule
    ├── DatabaseModule
    ├── StorageModule
    ├── ExtractionModule
    └── Controllers (Event Handlers)
```

### **Configuração Kafka**
- **clientId**: Identificação do produtor
- **groupId**: Grupo do consumidor
- **brokers**: Array de servidores Kafka
- **transport**: Transport.KAFKA

---

## 🔧 **Variáveis de Ambiente Necessárias**

```bash
# Database
DATABASE_HOST=localhost
DATABASE_USER=documents
DATABASE_PASSWORD=documents123
DATABASE_NAME=documents
DATABASE_PORT=5452

# Kafka
KAFKA_BROKER=localhost:9092

# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
SUPABASE_BUCKET_NAME=documents
```

## 🚀 **Inicialização**

```bash
# Development
pnpm start:dev

# Production
pnpm build && pnpm start:prod
```

O microsserviço estará pronto para consumir eventos Kafka e processar documentos.
