import { MigrationInterface, QueryRunner } from "typeorm";

export class AddUserRole1796122054481 implements MigrationInterface {
    name = 'AddUserRole1796122054481'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`users\` ADD \`role\` enum ('User', 'Admin') NOT NULL DEFAULT 'User'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`users\` DROP COLUMN \`role\``);
    }

}
