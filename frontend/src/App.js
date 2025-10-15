import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { format } from 'date-fns';
import ExpenseForm from './components/ExpenseForm';
import ExpenseList from './components/ExpenseList';
import Dashboard from './components/Dashboard';
import CategoryManager from './components/CategoryManager';
import FloatingMonthSelector from './components/FloatingMonthSelector';
import './App.css';

// Default API base URL; can be overridden by REACT_APP_API_URL
axios.defaults.baseURL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [expenses, setExpenses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState(new Date());
  const [apiBase, setApiBase] = useState(axios.defaults.baseURL || null);
  const [lastAddedExpenseId, setLastAddedExpenseId] = useState(null);

  // Debug activeTab changes
  useEffect(() => {
    console.log('Active tab changed to:', activeTab);
  }, [activeTab]);
  
  // Background: detect a reachable API base if env not set, but do not block UI
  useEffect(() => {
    if (process.env.REACT_APP_API_URL) return; // Respect explicit config
    let cancelled = false;
    const tryDetect = async () => {
      const candidates = [
        'http://localhost:5000/api',
        'http://localhost:5001/api',
        'http://localhost:5002/api',
        'http://localhost:5003/api'
      ];
      const withTimeout = (p, ms = 1500) => Promise.race([
        p,
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))
      ]);
      for (const base of candidates) {
        try {
          const res = await withTimeout(fetch(`${base}/health`, { method: 'GET' }));
          if (!cancelled && res.ok && base !== axios.defaults.baseURL) {
            axios.defaults.baseURL = base;
            setApiBase(base);
            // Refresh data with the new base
            fetchCategories();
            fetchExpenses();
            break;
          }
        } catch (_) {
          // continue
        }
      }
    };
    tryDetect();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fetch categories
  const fetchCategories = async () => {
    try {
      const response = await axios.get('/categories');
      setCategories(response.data);
    } catch (err) {
      console.error('Error fetching categories:', err);
      setError('Failed to load categories');
    }
  };

  // Fetch expenses
  const fetchExpenses = async () => {
    try {
      setLoading(true);
      const month = selectedMonth.getMonth() + 1;
      const year = selectedMonth.getFullYear();
      
      const response = await axios.get(`/expenses?month=${month}&year=${year}`);
      setExpenses(response.data);
    } catch (err) {
      console.error('Error fetching expenses:', err);
      setError('Failed to load expenses');
    } finally {
      setLoading(false);
    }
  };

  // Add new expense
  const handleAddExpense = async (expenseData) => {
    try {
      console.log('Sending expense data:', expenseData);
      console.log('API Base URL:', axios.defaults.baseURL);
      
      const response = await axios.post('/expenses', expenseData);
      console.log('App: Add expense response:', response.status);
      if (response.status === 201) {
        await fetchExpenses(); // Refresh the list
        const newId = response.data?.id;
        if (newId) setLastAddedExpenseId(newId);
        // Do NOT switch tab automatically; stay on Add Expense
        return { success: true, message: 'Expense added successfully!', id: newId };
      }
    } catch (err) {
      console.error('Error adding expense:', err);
      console.error('Error details:', {
        message: err.message,
        status: err.response?.status,
        data: err.response?.data,
        config: err.config
      });
      return { 
        success: false, 
        message: err.response?.data?.error || 'Failed to add expense' 
      };
    }
    // Fallback return in case response status is not 201
    return { success: false, message: 'Unexpected response from server' };
  };

  // Update expense
  const handleUpdateExpense = async (id, expenseData) => {
    try {
      console.log('App: Updating expense:', id, expenseData);
      const response = await axios.put(`/expenses/${id}`, expenseData);
      console.log('App: Update response:', response.status);
      if (response.status === 200) {
        await fetchExpenses(); // Refresh the list
        return { success: true, message: 'Expense updated successfully!' };
      }
    } catch (err) {
      console.error('Error updating expense:', err);
      return { 
        success: false, 
        message: err.response?.data?.error || 'Failed to update expense' 
      };
    }
    // Fallback return in case response status is not 200
    return { success: false, message: 'Unexpected response from server' };
  };

  // Delete expense
  const handleDeleteExpense = async (id) => {
    try {
      console.log('App: Deleting expense:', id);
      const response = await axios.delete(`/expenses/${id}`);
      console.log('App: Delete response:', response.status);
      if (response.status === 200) {
        await fetchExpenses(); // Refresh the list
        return { success: true, message: 'Expense deleted successfully!' };
      }
    } catch (err) {
      console.error('Error deleting expense:', err);
      return { 
        success: false, 
        message: err.response?.data?.error || 'Failed to delete expense' 
      };
    }
    // Fallback return in case response status is not 200
    return { success: false, message: 'Unexpected response from server' };
  };

  // Add new category
  const handleAddCategory = async (categoryData) => {
    try {
      const response = await axios.post('/categories', categoryData);
      if (response.status === 201) {
        const newId = response.data?.id;
        // Optimistic insert so user sees it immediately
        setCategories(prev => ([
          ...prev,
          {
            id: newId,
            name: categoryData.name,
            color: categoryData.color || '#3B82F6',
            created_at: new Date().toISOString()
          }
        ]));
        // Background refresh to stay authoritative (don't block UI)
        fetchCategories();
        return { success: true, message: 'Category added successfully!', id: newId };
      }
    } catch (err) {
      console.error('Error adding category:', err);
      return { 
        success: false, 
        message: err.response?.data?.error || 'Failed to add category' 
      };
    }
  };

  // Update category
  const handleUpdateCategory = async (id, categoryData) => {
    try {
      const response = await axios.put(`/categories/${id}`, categoryData);
      if (response.status === 200) {
        // Update categories optimistically
        setCategories(prev => prev.map(cat => 
          cat.id === id 
            ? { ...cat, name: categoryData.name, color: categoryData.color }
            : cat
        ));
        // Background refresh to stay authoritative
        fetchCategories();
        return { success: true, message: 'Category updated successfully!' };
      }
    } catch (err) {
      console.error('Error updating category:', err);
      return { 
        success: false, 
        message: err.response?.data?.error || 'Failed to update category' 
      };
    }
  };

  // Delete category
  const handleDeleteCategory = async (id) => {
    try {
      const response = await axios.delete(`/categories/${id}`);
      if (response.status === 200) {
        // Remove category optimistically
        setCategories(prev => prev.filter(cat => cat.id !== id));
        // Background refresh to stay authoritative
        fetchCategories();
        return { success: true, message: 'Category deleted successfully!' };
      }
    } catch (err) {
      console.error('Error deleting category:', err);
      return { 
        success: false, 
        message: err.response?.data?.error || 'Failed to delete category' 
      };
    }
  };

  const renderActiveTabContent = () => {
    console.log('Rendering content for activeTab:', activeTab);
    
    switch(activeTab) {
      case 'dashboard':
        return (
          <Dashboard 
            selectedMonth={selectedMonth}
            categories={categories}
          />
        );
      case 'add':
        return (
          <ExpenseForm
            categories={categories}
            onAddExpense={handleAddExpense}
            selectedMonth={selectedMonth}
          />
        );
      case 'list':
        return (
          <ExpenseList
            expenses={expenses}
            categories={categories}
            loading={loading}
            selectedMonth={selectedMonth}
            highlightExpenseId={lastAddedExpenseId}
            onUpdateExpense={handleUpdateExpense}
            onDeleteExpense={handleDeleteExpense}
            onMonthChange={setSelectedMonth}
          />
        );
      case 'categories':
        return (
          <CategoryManager
            categories={categories}
            onAddCategory={handleAddCategory}
            onUpdateCategory={handleUpdateCategory}
            onDeleteCategory={handleDeleteCategory}
            selectedMonth={selectedMonth}
          />
        );
      default:
        return <div>Unknown tab: {activeTab}</div>;
    }
  };

  // Load initial data
  useEffect(() => {
    Promise.all([fetchCategories(), fetchExpenses()]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedMonth]);
  const tabs = [
    { id: 'dashboard', name: 'Dashboard', icon: '📊' },
    { id: 'add', name: 'Add Expense', icon: '➕' },
    { id: 'list', name: 'Expense List', icon: '📝' },
    { id: 'categories', name: 'Categories', icon: '🏷️' }
  ];

  if (error && loading) {
    return (
      <div className="app">
        <div className="error-container">
          <h2>❌ Error</h2>
          <p>{error}</p>
          <button onClick={() => window.location.reload()}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>💰 Expense Tracker</h1>
        <div className="month-selector">
          <label htmlFor="month-select">Viewing: </label>
          <input
            id="month-select"
            type="month"
            value={format(selectedMonth, 'yyyy-MM')}
            onChange={(e) => setSelectedMonth(new Date(e.target.value + '-01'))}
          />
        </div>
      </header>

      <div className="header-divider"></div>

      <nav className="app-nav">
        {tabs.map(tab => (
          <button
            key={tab.id}
            type="button"
            className={`nav-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              console.log('Tab clicked:', tab.id, 'Current activeTab:', activeTab);
              setActiveTab(tab.id);
            }}
            style={{ 
              pointerEvents: 'auto',
              position: 'relative',
              zIndex: 10
            }}
          >
            <span className="nav-icon">{tab.icon}</span>
            <span className="nav-text">{tab.name}</span>
          </button>
        ))}
      </nav>

      <main className="app-main">
        {renderActiveTabContent()}
      </main>

      <footer className="app-footer">
        <p>&copy; 2025 Expense Tracker App. All rights reserved. [Sanduni Nethmini]</p>
      </footer>

      {/* Floating Month Selector - Always Accessible */}
      <FloatingMonthSelector
        selectedMonth={selectedMonth}
        onMonthChange={setSelectedMonth}
        isVisible={true}
      />
    </div>
  );
}

export default App;