-- CreateTable
CREATE TABLE `sys_entity_history` (
    `tenant_id` BIGINT NOT NULL DEFAULT 0,
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `entity_type` VARCHAR(64) NOT NULL,
    `entity_id` VARCHAR(64) NOT NULL,
    `action` VARCHAR(64) NOT NULL,
    `changes` JSON NULL,
    `operator` VARCHAR(50) NULL,
    `trace_id` VARCHAR(64) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `sys_entity_history_tenant_id_entity_type_entity_id_created_a_idx`(`tenant_id`, `entity_type`, `entity_id`, `created_at`),
    INDEX `sys_entity_history_tenant_id_created_at_id_idx`(`tenant_id`, `created_at`, `id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sys_feature_flag` (
    `tenant_id` BIGINT NOT NULL DEFAULT 0,
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `flag_key` VARCHAR(64) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `description` VARCHAR(500) NULL,
    `enabled` TINYINT NOT NULL DEFAULT 0,
    `updated_by` VARCHAR(50) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `sys_feature_flag_tenant_id_flag_key_key`(`tenant_id`, `flag_key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sys_task_config` (
    `tenant_id` BIGINT NOT NULL DEFAULT 0,
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `task_name` VARCHAR(64) NOT NULL,
    `cron` VARCHAR(64) NOT NULL,
    `enabled` TINYINT NOT NULL DEFAULT 1,
    `max_retries` INTEGER NOT NULL DEFAULT 0,
    `updated_by` VARCHAR(50) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `sys_task_config_tenant_id_task_name_key`(`tenant_id`, `task_name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
