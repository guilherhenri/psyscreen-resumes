import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm'

@Entity('resumes')
@Index('idx_resume_url', ['url'])
@Index('idx_resume_created_at', ['createdAt'])
export class Resume {
  @PrimaryGeneratedColumn('uuid')
  id: string

  @Column({ type: 'varchar', length: 500 })
  originalName: string

  @Column({ type: 'varchar' })
  url: string

  @Column({ name: 'extracted_text', type: 'text' })
  extractedText: string

  @CreateDateColumn({
    name: 'created_at',
  })
  createdAt: Date
}
