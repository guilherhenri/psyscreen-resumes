import { MigrationInterface, QueryRunner } from 'typeorm'

export class AddDocumentIndexes1769804611830 implements MigrationInterface {
  name = 'AddDocumentIndexes1769804611830'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE INDEX "idx_document_created_at" ON "documents" ("created_at") `
    )
    await queryRunner.query(
      `CREATE INDEX "idx_document_url" ON "documents" ("url") `
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."idx_document_url"`)
    await queryRunner.query(`DROP INDEX "public"."idx_document_created_at"`)
  }
}
