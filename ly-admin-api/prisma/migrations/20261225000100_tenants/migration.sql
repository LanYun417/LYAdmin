-- DropForeignKey
ALTER TABLE `sys_dict_item` DROP FOREIGN KEY `sys_dict_item_dict_type_fkey`;

-- DropForeignKey
ALTER TABLE `sys_user_role` DROP FOREIGN KEY `sys_user_role_user_id_fkey`;

-- DropForeignKey
ALTER TABLE `sys_user_role` DROP FOREIGN KEY `sys_user_role_role_id_fkey`;

-- DropForeignKey
ALTER TABLE `sys_role_menu` DROP FOREIGN KEY `sys_role_menu_role_id_fkey`;

-- DropForeignKey
ALTER TABLE `sys_role_dept` DROP FOREIGN KEY `sys_role_dept_role_id_fkey`;

-- DropForeignKey
ALTER TABLE `sys_role_dept` DROP FOREIGN KEY `sys_role_dept_dept_id_fkey`;

-- DropForeignKey
ALTER TABLE `sys_user_menu` DROP FOREIGN KEY `sys_user_menu_user_id_fkey`;

-- DropIndex
DROP INDEX `sys_dict_type_dict_type_key` ON `sys_dict_type`;

-- DropIndex
DROP INDEX `sys_config_config_key_key` ON `sys_config`;

-- DropIndex
DROP INDEX `sys_user_username_key` ON `sys_user`;

-- DropIndex
DROP INDEX `sys_role_role_code_key` ON `sys_role`;

-- AlterTable
ALTER TABLE `sys_dict_type` ADD COLUMN `tenant_id` BIGINT NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `sys_dict_item` ADD COLUMN `tenant_id` BIGINT NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `sys_config` ADD COLUMN `tenant_id` BIGINT NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `sys_export_task` ADD COLUMN `tenant_id` BIGINT NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `sys_file` ADD COLUMN `tenant_id` BIGINT NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `sys_login_log` ADD COLUMN `tenant_id` BIGINT NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `sys_operation_log` ADD COLUMN `tenant_id` BIGINT NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `sys_http_log` ADD COLUMN `tenant_id` BIGINT NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `sys_notice` ADD COLUMN `tenant_id` BIGINT NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `sys_user_mfa` ADD COLUMN `tenant_id` BIGINT NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `sys_user` ADD COLUMN `tenant_id` BIGINT NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `sys_role` ADD COLUMN `tenant_id` BIGINT NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `sys_dept` ADD COLUMN `tenant_id` BIGINT NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `sys_user_role` ADD COLUMN `tenant_id` BIGINT NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `sys_role_menu` ADD COLUMN `tenant_id` BIGINT NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `sys_role_dept` ADD COLUMN `tenant_id` BIGINT NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `sys_user_menu` ADD COLUMN `tenant_id` BIGINT NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `sys_task_log` ADD COLUMN `tenant_id` BIGINT NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `sys_user_profile` ADD COLUMN `tenant_id` BIGINT NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE `sys_tenant_setting` (
    `id` INTEGER NOT NULL,
    `enabled` BOOLEAN NOT NULL DEFAULT false,
    `version` INTEGER NOT NULL DEFAULT 1,
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sys_tenant` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `code` VARCHAR(32) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `enabled` BOOLEAN NOT NULL DEFAULT true,
    `version` INTEGER NOT NULL DEFAULT 1,
    `expires_at` DATETIME(3) NULL,
    `user_limit` INTEGER NOT NULL DEFAULT 500,
    `features` VARCHAR(255) NOT NULL,
    `admin_name` VARCHAR(50) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `sys_tenant_code_key`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `sys_dict_type_tenant_id_dict_type_key` ON `sys_dict_type`(`tenant_id`, `dict_type`);

-- CreateIndex
CREATE INDEX `sys_dict_item_tenant_id_idx` ON `sys_dict_item`(`tenant_id`);

-- CreateIndex
CREATE UNIQUE INDEX `sys_config_tenant_id_config_key_key` ON `sys_config`(`tenant_id`, `config_key`);

-- CreateIndex
CREATE INDEX `sys_export_task_tenant_id_idx` ON `sys_export_task`(`tenant_id`);

-- CreateIndex
CREATE INDEX `sys_file_tenant_id_idx` ON `sys_file`(`tenant_id`);

-- CreateIndex
CREATE INDEX `sys_login_log_tenant_id_login_at_id_idx` ON `sys_login_log`(`tenant_id`, `login_at`, `id`);

-- CreateIndex
CREATE INDEX `sys_operation_log_tenant_id_created_at_id_idx` ON `sys_operation_log`(`tenant_id`, `created_at`, `id`);

-- CreateIndex
CREATE INDEX `sys_http_log_tenant_id_time_id_idx` ON `sys_http_log`(`tenant_id`, `time`, `id`);

-- CreateIndex
CREATE INDEX `sys_notice_tenant_id_idx` ON `sys_notice`(`tenant_id`);

-- CreateIndex
CREATE INDEX `sys_user_mfa_tenant_id_idx` ON `sys_user_mfa`(`tenant_id`);

-- CreateIndex
CREATE UNIQUE INDEX `sys_user_tenant_id_username_key` ON `sys_user`(`tenant_id`, `username`);

-- CreateIndex
CREATE UNIQUE INDEX `sys_user_tenant_id_id_key` ON `sys_user`(`tenant_id`, `id`);

-- CreateIndex
CREATE UNIQUE INDEX `sys_role_tenant_id_role_code_key` ON `sys_role`(`tenant_id`, `role_code`);

-- CreateIndex
CREATE UNIQUE INDEX `sys_role_tenant_id_id_key` ON `sys_role`(`tenant_id`, `id`);

-- CreateIndex
CREATE INDEX `sys_dept_tenant_id_idx` ON `sys_dept`(`tenant_id`);

-- CreateIndex
CREATE UNIQUE INDEX `sys_dept_tenant_id_id_key` ON `sys_dept`(`tenant_id`, `id`);

-- CreateIndex
CREATE INDEX `sys_user_role_tenant_id_idx` ON `sys_user_role`(`tenant_id`);

-- CreateIndex
CREATE INDEX `sys_role_menu_tenant_id_idx` ON `sys_role_menu`(`tenant_id`);

-- CreateIndex
CREATE INDEX `sys_role_dept_tenant_id_idx` ON `sys_role_dept`(`tenant_id`);

-- CreateIndex
CREATE INDEX `sys_user_menu_tenant_id_idx` ON `sys_user_menu`(`tenant_id`);

-- CreateIndex
CREATE INDEX `sys_task_log_tenant_id_started_at_id_idx` ON `sys_task_log`(`tenant_id`, `started_at`, `id`);

-- CreateIndex
CREATE INDEX `sys_user_profile_tenant_id_idx` ON `sys_user_profile`(`tenant_id`);

-- AddForeignKey
ALTER TABLE `sys_dict_item` ADD CONSTRAINT `sys_dict_item_tenant_id_dict_type_fkey` FOREIGN KEY (`tenant_id`, `dict_type`) REFERENCES `sys_dict_type`(`tenant_id`, `dict_type`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sys_user_role` ADD CONSTRAINT `sys_user_role_tenant_id_user_id_fkey` FOREIGN KEY (`tenant_id`, `user_id`) REFERENCES `sys_user`(`tenant_id`, `id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sys_user_role` ADD CONSTRAINT `sys_user_role_tenant_id_role_id_fkey` FOREIGN KEY (`tenant_id`, `role_id`) REFERENCES `sys_role`(`tenant_id`, `id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sys_role_menu` ADD CONSTRAINT `sys_role_menu_tenant_id_role_id_fkey` FOREIGN KEY (`tenant_id`, `role_id`) REFERENCES `sys_role`(`tenant_id`, `id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sys_role_dept` ADD CONSTRAINT `sys_role_dept_tenant_id_role_id_fkey` FOREIGN KEY (`tenant_id`, `role_id`) REFERENCES `sys_role`(`tenant_id`, `id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sys_role_dept` ADD CONSTRAINT `sys_role_dept_tenant_id_dept_id_fkey` FOREIGN KEY (`tenant_id`, `dept_id`) REFERENCES `sys_dept`(`tenant_id`, `id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sys_user_menu` ADD CONSTRAINT `sys_user_menu_tenant_id_user_id_fkey` FOREIGN KEY (`tenant_id`, `user_id`) REFERENCES `sys_user`(`tenant_id`, `id`) ON DELETE RESTRICT ON UPDATE CASCADE;
