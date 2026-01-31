<div align="center">

# PsyScreen Documents Microservice

Event-driven documents processing microservice built with NestJS, Kafka, and Supabase for psychological screening systems.

</div>

<p align="center">
  <img src="https://img.shields.io/badge/NestJS-E0234E?style=for-the-badge&logo=nestjs&logoColor=white" alt="NestJS"/>
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript"/>
  <img src="https://img.shields.io/badge/Kafka-231F20?style=for-the-badge&logo=apache-kafka&logoColor=white" alt="Kafka"/>
  <img src="https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL"/>
  <img src="https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase"/>
  <img src="https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker"/>
</p>

## Getting Started

Follow these instructions to get the project up and running on your local machine.

### Prerequisites

- **pnpm** (recommended) or npm/yarn
- **Docker** and **Docker Compose** for running dependencies
- **Node.js 22+**
- **PostgreSQL 17+**

### Installation & Running

All commands should be executed from the **root directory** of the project.

**1. Clone the Repository**

```bash
git clone https://github.com/guilherhenri/psyscreen-documents.git
cd psyscreen-documents
```

**2. Set Up Environment Variables**

Copy the example file or create a `.env` file in the root directory:

```bash
cp .env.example .env
```

Or create manually with the following variables:

```env
NODE_ENV=development
DATABASE_HOST=localhost
DATABASE_USER=documents
DATABASE_PASSWORD=documents123
DATABASE_NAME=documents
DATABASE_PORT=5452
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
SUPABASE_BUCKET_NAME=documents
KAFKAJS_NO_PARTITIONER_WARNING=1
KAFKA_BROKER=localhost:9092

# Logging Configuration
LOG_LEVEL=info
OTEL_ENABLED=false
OTEL_SERVICE_NAME=documents-service
OTEL_SERVICE_VERSION=1.0.0
```

> **Note:** Get Supabase credentials from your Supabase project dashboard.

**3. Start Dependencies (PostgreSQL)**

```bash
docker compose -f docker-compose.yml up -d
```

**4. Install Dependencies & Run Migrations**

```bash
pnpm install
pnpm migration:run:dev
```

**5. Start the Microservice**

```bash
pnpm start:dev
```

🎉 **All done!** The microservice is now listening to Kafka topics and ready to process document events.

---

## Docker Deployment

**Pull the image:**

```bash
docker pull guilherhenri/psyscreen-documents:latest
```

**Run the container:**

```bash
docker run -d \
  -e DATABASE_HOST=your-db-host \
  -e DATABASE_USER=documents \
  -e DATABASE_PASSWORD=your-password \
  -e DATABASE_NAME=documents \
  -e DATABASE_PORT=5432 \
  -e SUPABASE_URL=your-supabase-url \
  -e SUPABASE_ANON_KEY=your-supabase-anon-key \
  -e SUPABASE_SERVICE_KEY=your-supabase-service-key \
  -e SUPABASE_BUCKET=your-bucket-name \
  -e KAFKA_BROKER=kafka:9092 \
  guilherhenri/psyscreen-documents:latest
```

**Run migrations:**

```bash
docker exec -it documents-service pnpm migration:run:prod
```

---

## Kafka Topics

The service listens to the following Kafka topics:

| Topic                 | Handler                               | Description                |
| --------------------- | ------------------------------------- | -------------------------- |
| `document.uploaded`   | `document-uploaded-event.handler`     | Process uploaded documents |
| `confirm.upload`      | `confirm-upload-command.handler`      | Confirm document uploads   |
| `generate.signed.url` | `generate-signed-url-command.handler` | Generate presigned URLs    |

**Consumer Group:** `documents-consumer`

---

## Document Processing Flow

```
1. Client requests presigned URL → Gateway → Documents Service
2. Client uploads directly to Supabase Storage
3. Gateway publishes confirm.upload event
4. Documents Service extracts text using office-text-extractor
5. Text and metadata stored in PostgreSQL
```

---

## Tests

There are two types of tests:

- **Unit tests** → Domain logic and use cases (10 tests)
- **Integration tests** → Kafka handlers with real database and Supabase (24 tests)

**Total Coverage**: 34 tests passing

### Available test scripts

```bash
# Run all unit tests
pnpm test

# Run tests in watch mode
pnpm test:watch

# Run integration tests
pnpm test:integration

# Generate coverage report
pnpm test:cov
```

---

## Technical Decisions

### Architecture

**Clean Architecture + DDD**  
The project follows Clean Architecture principles with Domain-Driven Design patterns:

- **Domain Layer**: Entities (business logic) and domain events
- **Application Layer**: Use cases and repository interfaces
- **Infrastructure Layer**: Framework-specific implementations (NestJS, TypeORM, Kafka, Supabase)

This separation ensures:

- Business logic is framework-agnostic
- Easy testing with in-memory repositories
- Flexibility to swap implementations

**Event-Driven with Kafka**  
Chose Kafka over HTTP REST for decoupled communication between microservices. This provides:

- Asynchronous processing
- Scalability and fault tolerance
- Event sourcing capabilities for audit trails

### Storage

**Supabase with Presigned URLs**  
Using Supabase Storage with presigned URLs provides:

- Direct uploads from clients (no backend bottleneck)
- Secure temporary URLs (15-minute expiration)
- Automatic file validation and processing
- Scalable storage solution

### Text Processing

**Office Text Extractor**  
Specialized library for extracting text from:

- PDF documents
- Microsoft Word files (.docx)
- Focus on resume/CV processing

### Database

**TypeORM + PostgreSQL 17**  
TypeORM provides:

- Type-safe database operations
- Automatic migrations
- Repository pattern implementation

**Available Migrations:**

- `1768847768556-create-documents-table.ts` - Initial documents table
- `1769804611830-add-document-indexes.ts` - Performance indexes

**Migration Strategy**  
All schema changes are versioned and tracked via TypeORM migrations, ensuring consistent deployments across environments.

### Error Handling

**Either Pattern**  
Using functional programming Either monad for:

- Explicit error handling without exceptions
- Type-safe error propagation
- Better testability and debugging
- Consistent error responses

### Why TypeScript?

TypeScript provides:

- Type safety for domain entities and DTOs
- Better IDE support and refactoring
- Prevents runtime errors in Kafka message handling
- Industry standard for production NestJS applications

---

## Project Structure

```
src/
├── core/              # Shared kernel (entities, events, Either monad)
├── domain/
│   ├── application/   # Use cases and interfaces
│   └── enterprise/    # Domain entities
└── infra/             # Framework implementations
    ├── database/      # TypeORM entities, repositories and migrations
    ├── env/           # Environment validation with Zod
    ├── extraction/    # Text extraction service
    ├── handlers/      # Kafka message handlers
    ├── health/        # Health check endpoints
    └── storage/       # Supabase storage implementation
```

---

## Available Scripts

### Development

```json
{
  "start:dev": "Start development server with hot-reload",
  "start:debug": "Start with Node.js debugger attached",
  "migration:generate": "Generate migration from entity changes",
  "migration:run:dev": "Apply pending migrations (development)",
  "migration:revert:dev": "Rollback last migration (development)",
  "migration:show:dev": "Show all migrations and their status"
}
```

### Production

```json
{
  "build": "Build application for production",
  "start:prod": "Start production server",
  "migration:run:prod": "Apply pending migrations (production)",
  "migration:revert:prod": "Rollback last migration (production)",
  "migration:show:prod": "Show all migrations and their status"
}
```

### Testing & Quality

```json
{
  "test": "Run unit tests (10 tests)",
  "test:watch": "Run tests in watch mode",
  "test:integration": "Run integration tests (24 tests)",
  "test:cov": "Generate test coverage report",
  "test:debug": "Run tests with Node.js debugger",
  "check": "Type-check without emitting files",
  "lint": "Fix linting issues automatically",
  "format": "Format code with Prettier"
}
```

### Usage Examples

```bash
# Development workflow
pnpm start:dev
pnpm migration:generate src/infra/database/migrations/add-documents-table
pnpm migration:run:dev

# Production deployment (Docker)
docker exec -it documents-service pnpm migration:run:prod
docker exec -it documents-service pnpm start:prod

# Testing
pnpm test:cov
pnpm test:integration
```

---

## Environment Variables

| Variable                         | Required | Default           | Description                   |
| -------------------------------- | -------- | ----------------- | ----------------------------- |
| `NODE_ENV`                       | Yes      | development       | Application environment       |
| `DATABASE_HOST`                  | Yes      | -                 | PostgreSQL host               |
| `DATABASE_USER`                  | Yes      | -                 | Database user                 |
| `DATABASE_PASSWORD`              | Yes      | -                 | Database password             |
| `DATABASE_NAME`                  | Yes      | -                 | Database name                 |
| `DATABASE_PORT`                  | Yes      | -                 | Database port                 |
| `DATABASE_SCHEMA`                | No       | public            | Database schema               |
| `SUPABASE_URL`                   | Yes      | -                 | Supabase project URL          |
| `SUPABASE_ANON_KEY`              | Yes      | -                 | Supabase anonymous key        |
| `SUPABASE_SERVICE_ROLE_KEY`      | Yes      | -                 | Supabase service role key     |
| `SUPABASE_BUCKET_NAME`           | No       | documents         | Supabase bucket name          |
| `KAFKA_BROKER`                   | No       | localhost:9092    | Kafka broker address          |
| `KAFKAJS_NO_PARTITIONER_WARNING` | No       | 1                 | Suppress KafkaJS warnings     |
| `LOG_LEVEL`                      | No       | info              | Application log level         |
| `OTEL_ENABLED`                   | No       | false             | Enable OpenTelemetry tracing  |
| `OTEL_SERVICE_NAME`              | No       | documents-service | OpenTelemetry service name    |
| `OTEL_SERVICE_VERSION`           | No       | 1.0.0             | OpenTelemetry service version |

---

## Docker Image

**Docker Hub:** `guilherhenri/psyscreen-documents`

The image is built with multi-stage builds for optimized size and security:

- **Builder**: Installs dependencies and builds TypeScript
- **Migrator**: Lightweight image for database migrations
- **Runner**: Production image with health checks
- Base: Node.js 22 Alpine
- Production dependencies only
- Built-in health checks for Kafka connectivity

---

## CI/CD Pipeline

**GitHub Actions** workflow provides:

- **Automated Testing**: Unit and integration tests on every push
- **Docker Builds**: Multi-stage builds with caching
- **Automatic Deployment**: Images pushed to Docker Hub on main branch
- **Environment Isolation**: Separate test database for integration tests

**Pipeline Triggers:**

- Push to `main` branch → Full CI/CD pipeline
- Pull requests → Tests only

---

## License

This project is licensed under the MIT License - see the `LICENSE` file for details.
