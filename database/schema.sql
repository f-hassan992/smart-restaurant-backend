-- Smart Restaurant database schema (MySQL 8)
-- Running this file again resets all tables and data.
USE smart_restaurant;
DROP TABLE IF EXISTS events;
DROP TABLE IF EXISTS reservations;
DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS restaurant_tables;
DROP TABLE IF EXISTS menu_items;
DROP TABLE IF EXISTS users;
-- Customers and admins
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('customer', 'admin') NOT NULL DEFAULT 'customer',
    phone VARCHAR(30) NULL,
    dietary VARCHAR(50) NOT NULL DEFAULT '',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
-- Dishes (ingredients and dietary are JSON arrays, like in the React app)
CREATE TABLE menu_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    category VARCHAR(50) NOT NULL,
    description TEXT NULL,
    ingredients JSON NOT NULL,
    price DECIMAL(8, 2) NOT NULL CHECK (price > 0),
    dietary JSON NOT NULL,
    available BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
-- One order per customer
CREATE TABLE orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    order_type ENUM('delivery', 'pickup') NOT NULL,
    status ENUM('Received', 'Preparing', 'Ready', 'Delivered') NOT NULL DEFAULT 'Received',
    customer_name VARCHAR(100) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    address VARCHAR(255) NULL,
    total DECIMAL(10, 2) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) AUTO_INCREMENT = 1001;
-- Dishes inside an order (name and price are copied, so old orders never change)
CREATE TABLE order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    menu_item_id INT NULL,
    item_name VARCHAR(100) NOT NULL,
    unit_price DECIMAL(8, 2) NOT NULL,
    quantity INT NOT NULL CHECK (quantity > 0),
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (menu_item_id) REFERENCES menu_items(id) ON DELETE
    SET NULL
);
-- Physical tables in the restaurant
CREATE TABLE restaurant_tables (
    id INT AUTO_INCREMENT PRIMARY KEY,
    table_number INT NOT NULL UNIQUE,
    capacity INT NOT NULL CHECK (capacity > 0)
);
CREATE TABLE reservations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    table_id INT NOT NULL,
    reservation_date DATE NOT NULL,
    reservation_time TIME NOT NULL,
    guests INT NOT NULL CHECK (
        guests BETWEEN 1 AND 12
    ),
    type VARCHAR(50) NOT NULL DEFAULT 'Regular',
    status ENUM('Pending', 'Approved', 'Cancelled') NOT NULL DEFAULT 'Pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (table_id) REFERENCES restaurant_tables(id)
) AUTO_INCREMENT = 501;
-- Special events (birthday, corporate, ...)
CREATE TABLE events (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    event_type VARCHAR(50) NOT NULL,
    event_date DATE NOT NULL,
    event_time TIME NOT NULL,
    guests INT NOT NULL CHECK (guests > 0),
    menu_selection TEXT NULL,
    requirements TEXT NULL,
    status ENUM('Pending', 'Approved', 'Cancelled') NOT NULL DEFAULT 'Pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
-- Sample data
INSERT INTO restaurant_tables (table_number, capacity)
VALUES (1, 2),
    (2, 2),
    (3, 4),
    (4, 4),
    (5, 4),
    (6, 6),
    (7, 6),
    (8, 10);
INSERT INTO menu_items (
        name,
        category,
        description,
        ingredients,
        price,
        dietary,
        available
    )
VALUES (
        'Garden Salad',
        'Starters',
        'Fresh seasonal greens with olive oil dressing.',
        '["Lettuce", "Tomato", "Cucumber", "Olive oil"]',
        7.99,
        '["Vegetarian", "Vegan", "Gluten-Free"]',
        TRUE
    ),
    (
        'Tomato Soup',
        'Starters',
        'Creamy roasted tomato soup.',
        '["Tomato", "Basil", "Cream"]',
        6.50,
        '["Vegetarian"]',
        TRUE
    ),
    (
        'Chicken Alfredo',
        'Mains',
        'Fettuccine in a creamy parmesan sauce with grilled chicken.',
        '["Chicken", "Fettuccine", "Cream", "Parmesan"]',
        18.99,
        '[]',
        TRUE
    ),
    (
        'Vegetable Pasta',
        'Mains',
        'Pasta tossed with roasted seasonal vegetables.',
        '["Pasta", "Zucchini", "Bell pepper", "Olive oil"]',
        15.99,
        '["Vegetarian"]',
        TRUE
    ),
    (
        'Margherita Pizza',
        'Mains',
        'Classic pizza with mozzarella and basil.',
        '["Dough", "Tomato", "Mozzarella", "Basil"]',
        14.99,
        '["Vegetarian"]',
        TRUE
    ),
    (
        'Chocolate Lava Cake',
        'Desserts',
        'Warm chocolate cake with a molten center.',
        '["Chocolate", "Flour", "Eggs", "Butter"]',
        8.99,
        '["Vegetarian"]',
        TRUE
    ),
    (
        'Fresh Lemonade',
        'Beverages',
        'House-made lemonade.',
        '["Lemon", "Water", "Sugar"]',
        3.99,
        '["Vegan", "Gluten-Free"]',
        TRUE
    );