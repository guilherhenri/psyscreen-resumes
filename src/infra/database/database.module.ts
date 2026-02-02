import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { DataSource, type DataSourceOptions } from 'typeorm'

import { ResumesRepository } from '@/domain/application/repositories/resumes-repository'

import { getDataSourceOptions } from './data-source'
import { TypeOrmResumesRepository } from './repositories/typeorm-resumes-repository'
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
      provide: ResumesRepository,
      useClass: TypeOrmResumesRepository,
    },
  ],
  exports: [TypeOrmService, ResumesRepository],
})
export class DatabaseModule {}
