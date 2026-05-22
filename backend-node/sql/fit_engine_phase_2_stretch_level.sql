-- Drippy Fit Engine Phase 2
-- Add product stretch level support.
-- Manual MySQL migration for phpMyAdmin.
-- Do not run automatically. Review before execution.

SET @current_schema = DATABASE();

SET @stretch_level_exists = (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = @current_schema
    AND TABLE_NAME = 'products'
    AND COLUMN_NAME = 'stretch_level'
);

SET @add_stretch_level_sql = IF(
  @stretch_level_exists = 0,
  'ALTER TABLE products ADD COLUMN stretch_level VARCHAR(20) NULL AFTER product_kind',
  'SELECT ''products.stretch_level already exists'' AS message'
);

PREPARE add_stretch_level_stmt FROM @add_stretch_level_sql;
EXECUTE add_stretch_level_stmt;
DEALLOCATE PREPARE add_stretch_level_stmt;
