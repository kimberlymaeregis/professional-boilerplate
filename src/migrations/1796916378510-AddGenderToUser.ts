import { MigrationInterface, QueryRunner } from "typeorm";

export class AddGenderToUser1796916378510 implements MigrationInterface {
    name = 'AddGenderToUser1796916378510'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`users\` ADD \`gender\` varchar(30) NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`users\` DROP COLUMN \`gender\``);
    }

}
