-- Drippy Fit Engine Phase 1
-- Manual MySQL migration for phpMyAdmin.
-- Do not run automatically. Review before execution.

SET @current_schema = DATABASE();

SET @fit_type_exists = (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = @current_schema
    AND TABLE_NAME = 'products'
    AND COLUMN_NAME = 'fit_type'
);

SET @add_fit_type_sql = IF(
  @fit_type_exists = 0,
  'ALTER TABLE products ADD COLUMN fit_type VARCHAR(50) NULL AFTER season',
  'SELECT ''products.fit_type already exists'' AS message'
);

PREPARE add_fit_type_stmt FROM @add_fit_type_sql;
EXECUTE add_fit_type_stmt;
DEALLOCATE PREPARE add_fit_type_stmt;

SET @product_kind_exists = (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = @current_schema
    AND TABLE_NAME = 'products'
    AND COLUMN_NAME = 'product_kind'
);

SET @add_product_kind_sql = IF(
  @product_kind_exists = 0,
  'ALTER TABLE products ADD COLUMN product_kind VARCHAR(50) NULL AFTER fit_type',
  'SELECT ''products.product_kind already exists'' AS message'
);

PREPARE add_product_kind_stmt FROM @add_product_kind_sql;
EXECUTE add_product_kind_stmt;
DEALLOCATE PREPARE add_product_kind_stmt;

CREATE TABLE IF NOT EXISTS product_size_chart_rows (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  product_id INT(11) NOT NULL,
  size_label VARCHAR(50) NOT NULL,
  chest_cm DECIMAL(6,2) NULL,
  waist_cm DECIMAL(6,2) NULL,
  hip_cm DECIMAL(6,2) NULL,
  shoulder_cm DECIMAL(6,2) NULL,
  sleeve_cm DECIMAL(6,2) NULL,
  length_cm DECIMAL(6,2) NULL,
  inseam_cm DECIMAL(6,2) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_product_size_chart_rows_product_id (product_id),
  INDEX idx_product_size_chart_rows_size_label (size_label),
  CONSTRAINT fk_product_size_chart_rows_product
    FOREIGN KEY (product_id)
    REFERENCES products(id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
