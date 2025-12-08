
-- ---------------------------------------------------------
-- SMARTCART — CLEAN NORMALIZED SCHEMA (FULL SQL FILE)
-- ---------------------------------------------------------



-- ---------------------------------------------------------
-- 1. USERS (admins + buyers unified)
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  role ENUM('admin','buyer') NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(100) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- 2. CATEGORIES
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- 3. PRODUCTS
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  created_by INT,
  category_id INT,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  stock INT NOT NULL DEFAULT 0,
  image_url VARCHAR(500),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- 4. ORDERS
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  buyer_id INT NOT NULL,
  status ENUM('pending','approved','delivered','cancelled') DEFAULT 'pending',
  total DECIMAL(12,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (buyer_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- 5. ORDER ITEMS (pivot many-to-many)
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  product_id INT NOT NULL,
  quantity INT NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- 6. REVIEWS
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS reviews (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  product_id INT NOT NULL,
  rating TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- 7. LOGIN SESSIONS
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS logins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  login_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- 8. BEST SELLERS VIEW
-- ---------------------------------------------------------
CREATE OR REPLACE VIEW best_sellers AS
SELECT
  p.id AS product_id,
  p.name,
  SUM(oi.quantity) AS total_sold,
  SUM(oi.quantity * oi.unit_price) AS revenue
FROM orders o
JOIN order_items oi ON oi.order_id = o.id
JOIN products p ON p.id = oi.product_id
WHERE o.status IN ('approved', 'delivered')
GROUP BY p.id, p.name
ORDER BY total_sold DESC;


-- ---------------------------------------------------------
-- 9. TRIGGERS
-- ---------------------------------------------------------

DELIMITER $$

-- Trigger 1: Check Stock Availability Before Order
DROP TRIGGER IF EXISTS trg_check_stock;
CREATE TRIGGER trg_check_stock
BEFORE INSERT ON order_items
FOR EACH ROW
BEGIN
    DECLARE available_stock INT;
    
    SELECT stock INTO available_stock
    FROM products
    WHERE id = NEW.product_id;
    
    IF available_stock < NEW.quantity THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Insufficient stock for this product';
    END IF;
END$$

-- Trigger 2: Reduce Stock After Order
DROP TRIGGER IF EXISTS trg_reduce_stock;
CREATE TRIGGER trg_reduce_stock
AFTER INSERT ON order_items
FOR EACH ROW
BEGIN
    UPDATE products
    SET stock = stock - NEW.quantity
    WHERE id = NEW.product_id;
END$$

-- Trigger 3: Prevent Self-Review (REMOVED REQUEST)
-- DROP TRIGGER IF EXISTS trg_prevent_self_review;
-- Code removed as per user request

-- ---------------------------------------------------------
-- 10. STORED PROCEDURES
-- ---------------------------------------------------------

-- Procedure 1: Get Product Recommendations (Based on last purchase category)
DROP PROCEDURE IF EXISTS sp_get_recommendations;
CREATE PROCEDURE sp_get_recommendations(IN uid INT)
BEGIN
    DECLARE last_cat_id INT;
    
    -- Get category of last purchased product
    SELECT p.category_id INTO last_cat_id
    FROM orders o
    JOIN order_items oi ON o.id = oi.order_id
    JOIN products p ON oi.product_id = p.id
    WHERE o.buyer_id = uid
    ORDER BY o.created_at DESC
    LIMIT 1;
    
    -- If no history, random products
    IF last_cat_id IS NULL THEN
        SELECT * FROM products ORDER BY RAND() LIMIT 3;
    ELSE
        -- Products from same category, excluding nothing for simplicity
        SELECT * FROM products 
        WHERE category_id = last_cat_id
        ORDER BY RAND()
        LIMIT 3;
    END IF;
END$$

-- Procedure 2: Get User Order Summary
DROP PROCEDURE IF EXISTS sp_get_user_summary;
CREATE PROCEDURE sp_get_user_summary(IN uid INT)
BEGIN
    SELECT 
        COUNT(id) AS total_orders,
        COALESCE(SUM(total), 0) AS total_spent
    FROM orders
    WHERE buyer_id = uid AND status != 'cancelled';
END$$

DELIMITER ;

-- ---------------------------------------------------------
-- END OF FILE
-- ---------------------------------------------------------
