import mysql from 'mysql2';

const MYSQL_HOST = 'localhost';
const MYSQL_USER = 'root';
const MYSQL_PASSWORD = '';
const DB_NAME = 'expense_tracker';

// Ensure DB and tables exist before using the pool
export const dbReady = new Promise((resolve) => {
    const initial = mysql.createConnection({
        host: MYSQL_HOST,
        user: MYSQL_USER,
        password: MYSQL_PASSWORD,
        multipleStatements: true
    });

    const setupSQL = `
        CREATE DATABASE IF NOT EXISTS ${DB_NAME};
        USE ${DB_NAME};
        DROP TABLE IF EXISTS categories;
        CREATE TABLE categories (
            id INT PRIMARY KEY AUTO_INCREMENT,
            name VARCHAR(100) NOT NULL UNIQUE,
            color VARCHAR(7) DEFAULT '#3B82F6',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        DROP TABLE IF EXISTS expenses;
        CREATE TABLE expenses (
            id INT PRIMARY KEY AUTO_INCREMENT,
            amount DECIMAL(10,2) NOT NULL,
            description TEXT,
            category_id INT,
            expense_date DATE NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
            INDEX idx_expense_date (expense_date),
            INDEX idx_category_id (category_id)
        );
        INSERT INTO categories (name, color) VALUES 
            ('Food & Dining', '#EF4444'),
            ('Transportation', '#3B82F6'),
            ('Shopping', '#10B981'),
            ('Entertainment', '#F59E0B'),
            ('Bills & Utilities', '#8B5CF6'),
            ('Healthcare', '#EC4899'),
            ('Education', '#06B6D4'),
            ('Travel', '#84CC16'),
            ('Other', '#6B7280'),
            ('Gas', '#F59E0B');
    `;

    initial.query(setupSQL, (err) => {
        if (err) {
            console.error('Database setup error:', err);
        } else {
            console.log('Database and tables ensured');
        }
        initial.end();
        resolve();
    });
});

// App connection pool
const db = mysql.createPool({
    host: MYSQL_HOST,
    user: MYSQL_USER,
    password: MYSQL_PASSWORD,
    database: DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    multipleStatements: true
});

export default db;
