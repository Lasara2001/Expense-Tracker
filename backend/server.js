import express from 'express';
import http from 'http';
import cors from 'cors';
import { log } from 'node:console';
import db, { dbReady } from './db.js';
import Joi from 'joi';
import dotenv from 'dotenv';
dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Validation schemas
const expenseSchema = Joi.object({
  amount: Joi.number().positive().required(),
  description: Joi.string().allow('').max(255),
  category_id: Joi.number().integer().positive().required(),
  expense_date: Joi.date().required()
});

const categorySchema = Joi.object({
  name: Joi.string().required().max(100),
  color: Joi.string().pattern(/^#[0-9A-F]{6}$/i).default('#3B82F6')
});

// Routes

// Get all categories
app.get('/api/categories', (req, res) => {
  if (usingInMemoryStorage) {
    console.log('Using in-memory storage for categories');
    return res.json(categories);
  }
  
  const query = 'SELECT * FROM categories ORDER BY name';
  
  db.query(query, (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(results);
  });
});

// Create new category
app.post('/api/categories', (req, res) => {
  const { error, value } = categorySchema.validate(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  const { name, color } = value;
  
  if (usingInMemoryStorage) {
    console.log('Creating category in memory:', { name, color });
    
    // Check for duplicate name
    if (categories.find(cat => cat.name.toLowerCase() === name.toLowerCase())) {
      return res.status(400).json({ error: 'Category already exists' });
    }
    
    const newCategory = {
      id: nextCategoryId++,
      name,
      color: color || '#3B82F6',
      created_at: new Date().toISOString()
    };
    
    categories.push(newCategory);
    return res.status(201).json({
      id: newCategory.id,
      name,
      color,
      message: 'Category created successfully'
    });
  }
  
  const query = 'INSERT INTO categories (name, color) VALUES (?, ?)';
  
  db.query(query, [name, color], (err, result) => {
    if (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(400).json({ error: 'Category already exists' });
      }
      const details = { code: err.code, message: err.sqlMessage || err.message };
      console.error('Create category error:', details);
      return res.status(500).json({ error: 'Database error', details });
    }
    
    res.status(201).json({
      id: result.insertId,
      name,
      color,
      message: 'Category created successfully'
    });
  });
});

// Update category
app.put('/api/categories/:id', (req, res) => {
  const { error, value } = categorySchema.validate(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  const categoryId = req.params.id;
  const { name, color } = value;
  
  const query = 'UPDATE categories SET name = ?, color = ? WHERE id = ?';
  
  db.query(query, [name, color, categoryId], (err, result) => {
    if (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(400).json({ error: 'Category name already exists' });
      }
      console.error('Update category error:', err);
      return res.status(500).json({ error: 'Database error' });
    }
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Category not found' });
    }
    
    res.json({ message: 'Category updated successfully' });
  });
});

// Delete category
app.delete('/api/categories/:id', (req, res) => {
  const categoryId = req.params.id;
  
  // First check if category has expenses
  const checkQuery = 'SELECT COUNT(*) as count FROM expenses WHERE category_id = ?';
  
  db.query(checkQuery, [categoryId], (err, results) => {
    if (err) {
      console.error('Check category expenses error:', err);
      return res.status(500).json({ error: 'Database error' });
    }
    
    const expenseCount = results[0].count;
    if (expenseCount > 0) {
      return res.status(400).json({ 
        error: `Cannot delete category. It has ${expenseCount} expense(s) associated with it.` 
      });
    }
    
    // Delete category if no expenses are associated
    const deleteQuery = 'DELETE FROM categories WHERE id = ?';
    
    db.query(deleteQuery, [categoryId], (err, result) => {
      if (err) {
        console.error('Delete category error:', err);
        return res.status(500).json({ error: 'Database error' });
      }
      
      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Category not found' });
      }
      
      res.json({ message: 'Category deleted successfully' });
    });
  });
});

// Get all expenses with category info
app.get('/api/expenses', (req, res) => {
  if (usingInMemoryStorage) {
    console.log('Using in-memory storage for expenses');
    const { month, year, category_id } = req.query;
    
    let filteredExpenses = expenses.map(expense => {
      const category = categories.find(cat => cat.id === expense.category_id);
      return {
        ...expense,
        category_name: category ? category.name : 'Unknown',
        category_color: category ? category.color : '#CCCCCC'
      };
    });
    
    if (month && year) {
      filteredExpenses = filteredExpenses.filter(expense => {
        const expenseDate = new Date(expense.expense_date);
        return expenseDate.getMonth() + 1 === parseInt(month) && 
               expenseDate.getFullYear() === parseInt(year);
      });
    }
    
    if (category_id) {
      filteredExpenses = filteredExpenses.filter(expense => 
        expense.category_id === parseInt(category_id)
      );
    }
    
    // Sort by date DESC
    filteredExpenses.sort((a, b) => new Date(b.expense_date) - new Date(a.expense_date));
    
    return res.json(filteredExpenses);
  }
  
  const { month, year, category_id } = req.query;
  let query = `
    SELECT e.*, c.name as category_name, c.color as category_color 
    FROM expenses e 
    LEFT JOIN categories c ON e.category_id = c.id
  `;
  const conditions = [];
  const params = [];
  if (month && year) {
    conditions.push('MONTH(e.expense_date) = ? AND YEAR(e.expense_date) = ?');
    params.push(month, year);
  }
  if (category_id) {
    conditions.push('e.category_id = ?');
    params.push(category_id);
  }
  if (conditions.length > 0) {
    query += ' WHERE ' + conditions.join(' AND ');
  }
  query += ' ORDER BY e.expense_date DESC, e.created_at DESC';
  db.query(query, params, (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(results);
  });
});

// Create expense
app.post('/api/expenses', (req, res) => {
  const { error, value } = expenseSchema.validate(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  const { amount, description, category_id, expense_date } = value;
  
  if (usingInMemoryStorage) {
    console.log('Creating expense in memory:', { amount, description, category_id, expense_date });
    
    const newExpense = {
      id: nextExpenseId++,
      amount: parseFloat(amount),
      description: description || '',
      category_id: parseInt(category_id),
      expense_date,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    
    expenses.push(newExpense);
    
    return res.status(201).json({
      id: newExpense.id,
      amount,
      description,
      category_id,
      expense_date,
      message: 'Expense created successfully'
    });
  }
  
  const query = 'INSERT INTO expenses (amount, description, category_id, expense_date) VALUES (?, ?, ?, ?)';

  db.query(query, [amount, description, category_id, expense_date], (err, result) => {
    if (err) {
      console.error('Create expense error:', { code: err.code, message: err.sqlMessage || err.message });
      return res.status(500).json({ error: 'Database error' });
    }
    res.status(201).json({
      id: result.insertId,
      amount,
      description,
      category_id,
      expense_date,
      message: 'Expense created successfully'
    });
  });
});

// Update expense
app.put('/api/expenses/:id', (req, res) => {
  const { error, value } = expenseSchema.validate(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }

  const expenseId = req.params.id;
  const { amount, description, category_id, expense_date } = value;
  
  const query = 'UPDATE expenses SET amount = ?, description = ?, category_id = ?, expense_date = ? WHERE id = ?';
  
  db.query(query, [amount, description, category_id, expense_date, expenseId], (err, result) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Database error' });
    }
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Expense not found' });
    }
    
    res.json({ message: 'Expense updated successfully' });
  });
});

// Delete expense
app.delete('/api/expenses/:id', (req, res) => {
  const expenseId = req.params.id;
  const query = 'DELETE FROM expenses WHERE id = ?';
  
  db.query(query, [expenseId], (err, result) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Database error' });
    }
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Expense not found' });
    }
    
    res.json({ message: 'Expense deleted successfully' });
  });
});

// Get monthly summary
app.get('/api/summary/monthly', (req, res) => {
  if (usingInMemoryStorage) {
    console.log('Using in-memory storage for monthly summary');
    const { year } = req.query;
    const currentYear = parseInt(year) || new Date().getFullYear();
    
    const monthlyStats = [];
    
    for (let month = 1; month <= 12; month++) {
      const monthExpenses = expenses.filter(expense => {
        const expenseDate = new Date(expense.expense_date);
        return expenseDate.getMonth() + 1 === month && 
               expenseDate.getFullYear() === currentYear;
      });
      
      const total = monthExpenses.reduce((sum, e) => sum + e.amount, 0);
      
      monthlyStats.push({
        month,
        month_name: new Date(currentYear, month - 1).toLocaleString('default', { month: 'long' }),
        total_amount: total,
        expense_count: monthExpenses.length
      });
    }
    
    return res.json(monthlyStats);
  }
  
  const { year } = req.query;
  const currentYear = year || new Date().getFullYear();
  
  const query = `
    SELECT 
      MONTH(expense_date) as month,
      MONTHNAME(expense_date) as month_name,
      SUM(amount) as total_amount,
      COUNT(*) as expense_count
    FROM expenses 
    WHERE YEAR(expense_date) = ?
    GROUP BY MONTH(expense_date), MONTHNAME(expense_date)
    ORDER BY month
  `;
  
  db.query(query, [currentYear], (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(results);
  });
});

// Get category-wise summary
app.get('/api/summary/categories', (req, res) => {
  if (usingInMemoryStorage) {
    console.log('Using in-memory storage for category summary');
    const { month, year } = req.query;
    
    let filteredExpenses = expenses;
    
    if (month && year) {
      filteredExpenses = expenses.filter(expense => {
        const expenseDate = new Date(expense.expense_date);
        return expenseDate.getMonth() + 1 === parseInt(month) && 
               expenseDate.getFullYear() === parseInt(year);
      });
    }
    
    const categoryStats = categories.map(category => {
      const categoryExpenses = filteredExpenses.filter(e => e.category_id === category.id);
      const total = categoryExpenses.reduce((sum, e) => sum + e.amount, 0);
      
      return {
        category_name: category.name,
        category_color: category.color,
        total_amount: total,
        expense_count: categoryExpenses.length
      };
    }).filter(stat => stat.total_amount > 0)
      .sort((a, b) => b.total_amount - a.total_amount);
    
    return res.json(categoryStats);
  }
  
  const { month, year } = req.query;
  let query = `
    SELECT 
      c.name as category_name,
      c.color as category_color,
      SUM(e.amount) as total_amount,
      COUNT(e.id) as expense_count
    FROM categories c
    LEFT JOIN expenses e ON c.id = e.category_id
  `;
  const conditions = [];
  const params = [];
  if (month && year) {
    conditions.push('MONTH(e.expense_date) = ? AND YEAR(e.expense_date) = ?');
    params.push(month, year);
  }
  if (conditions.length > 0) {
    query += ' WHERE ' + conditions.join(' AND ');
  }
  query += ' GROUP BY c.id, c.name, c.color ORDER BY total_amount DESC';
  db.query(query, params, (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(results);
  });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Expense Tracker API is running' });
});

// DB connectivity quick check
app.get('/api/health/db', (req, res) => {
  db.query('SELECT 1 as ok', (err, rows) => {
    if (err) return res.status(500).json({ status: 'ERROR', error: err.code || err.message });
    res.json({ status: 'OK', db: rows[0].ok });
  });
});

// Default homepage route
app.get('/', (req, res) => {
  res.send('Expense Tracker API is running');
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

const DEFAULT_PORT = parseInt(process.env.PORT, 10) || 5000;

// In-memory storage fallback
let usingInMemoryStorage = false;
let categories = [];
let expenses = [];
let nextCategoryId = 1;
let nextExpenseId = 1;

function setupInMemoryStorage() {
  usingInMemoryStorage = true;
  console.log('Setting up in-memory storage...');
  
  // Initialize with some default categories
  categories = [
    { id: 1, name: 'Food & Dining', color: '#EF4444', created_at: new Date().toISOString() },
    { id: 2, name: 'Transportation', color: '#3B82F6', created_at: new Date().toISOString() },
    { id: 3, name: 'Shopping', color: '#10B981', created_at: new Date().toISOString() },
    { id: 4, name: 'Entertainment', color: '#F59E0B', created_at: new Date().toISOString() },
    { id: 5, name: 'Bills & Utilities', color: '#8B5CF6', created_at: new Date().toISOString() }
  ];
  
  expenses = [
    { id: 1, amount: 25.50, description: 'Lunch', category_id: 1, expense_date: '2025-09-10', created_at: new Date().toISOString() },
    { id: 2, amount: 40.00, description: 'Gas', category_id: 2, expense_date: '2025-09-11', created_at: new Date().toISOString() },
    { id: 3, amount: 120.00, description: 'Groceries', category_id: 3, expense_date: '2025-09-09', created_at: new Date().toISOString() }
  ];
  
  nextCategoryId = 6;
  nextExpenseId = 4;
}

function startServer(port) {
  const server = http.createServer(app);
  server.on('error', (err) => {
    if (err && err.code === 'EADDRINUSE') {
      console.warn(`Port ${port} in use, trying ${port + 1}...`);
      startServer(port + 1);
    } else {
      console.error('Server error:', err);
      process.exit(1);
    }
  });
  server.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
  });
}

// Start server with fallback handling
dbReady.then(() => {
  console.log('Database is ready. Starting server...');
  startServer(DEFAULT_PORT);
}).catch((err) => {
  console.error('Database initialization failed:', err.message);
  console.log('Starting server with in-memory storage fallback...');
  
  // Switch to in-memory storage
  setupInMemoryStorage();
  startServer(DEFAULT_PORT);
});