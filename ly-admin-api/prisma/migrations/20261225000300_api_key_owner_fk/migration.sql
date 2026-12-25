-- 对齐 ApiKey.user 关联。通过 db push 建过外键的开发库无需重复添加。
-- 保留原有密钥，若有找不到所属用户的历史记录则由 MySQL 拒绝添加约束。
SET @api_key_owner_ddl = IF(
    EXISTS (
        SELECT 1 FROM information_schema.KEY_COLUMN_USAGE
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'sys_api_key' AND COLUMN_NAME = 'user_id'
          AND REFERENCED_TABLE_SCHEMA = DATABASE() AND REFERENCED_TABLE_NAME = 'sys_user'
          AND REFERENCED_COLUMN_NAME = 'id'
    ),
    'SELECT 1',
    'ALTER TABLE `sys_api_key` ADD CONSTRAINT `sys_api_key_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `sys_user`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE'
);
PREPARE api_key_owner_stmt FROM @api_key_owner_ddl;
EXECUTE api_key_owner_stmt;
DEALLOCATE PREPARE api_key_owner_stmt;
