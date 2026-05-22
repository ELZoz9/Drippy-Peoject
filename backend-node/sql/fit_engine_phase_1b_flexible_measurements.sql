-- Drippy Fit Engine Phase 1B
-- Flexible product size chart measurements.
-- Manual MySQL migration for phpMyAdmin.
-- Do not run automatically. Review before execution.

CREATE TABLE IF NOT EXISTS product_size_chart_measurements (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  size_chart_row_id BIGINT UNSIGNED NOT NULL,
  measurement_key VARCHAR(80) NOT NULL,
  measurement_label VARCHAR(120) NOT NULL,
  value_cm DECIMAL(6,2) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_product_size_chart_measurements_row_id (size_chart_row_id),
  INDEX idx_product_size_chart_measurements_key (measurement_key),
  CONSTRAINT fk_product_size_chart_measurements_row
    FOREIGN KEY (size_chart_row_id)
    REFERENCES product_size_chart_rows(id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
