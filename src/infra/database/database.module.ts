import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { DataSource, type DataSourceOptions } from 'typeorm'

import { DocumentsRepository } from '@/domain/application/repositories/documents-repository'

import { getDataSourceOptions } from './data-source'
import { TypeOrmDocumentsRepository } from './repositories/typeorm-documents-repository'
import { TypeOrmService } from './typeorm.service'

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: (): DataSourceOptions => getDataSourceOptions(),
      dataSourceFactory: async (options: DataSourceOptions) => {
        const dataSource = new DataSource(options)

        return await dataSource.initialize()
      },
    }),
  ],
  providers: [
    TypeOrmService,
    {
      provide: DocumentsRepository,
      useClass: TypeOrmDocumentsRepository,
    },
  ],
  exports: [TypeOrmService, DocumentsRepository],
})
export class DatabaseModule {}
