import React, { useState } from 'react';
import './ExpenseList.css';
import { format, parseISO } from 'date-fns';
import EditExpenseModal from './EditExpenseModal';

const ExpenseList = ({ 
  expenses, 
  categories, 
  loading, 
  onUpdateExpense, 
  onDeleteExpense, 
  selectedMonth,
  highlightExpenseId,
  onMonthChange
}) => {
  const [editingExpense, setEditingExpense] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);
  const [message, setMessage] = useState({ text: '', type: '' });
  const [sortBy, setSortBy] = useState('date');
  const [sortOrder, setSortOrder] = useState('desc');
  const [monthChanging, setMonthChanging] = useState(false);

  const handleMonthChange = (newMonth) => {
    if (onMonthChange) {
      setMonthChanging(true);
      onMonthChange(newMonth);
      // Reset the changing state after a short delay
      setTimeout(() => setMonthChanging(false), 500);
    }
  };

  const handleEdit = (expense) => {
    setEditingExpense(expense);
  };

  const handleSaveEdit = async (expenseData) => {
    setActionLoading(editingExpense.id);
    const result = await onUpdateExpense(editingExpense.id, expenseData);
    
    console.log('ExpenseList: Update expense result:', result);
    
    if (result.success) {
      setMessage({ 
        text: `✅ ${result.message} Expense updated to Rs. ${expenseData.amount}`, 
        type: 'success' 
      });
      console.log('ExpenseList: Success message set for update');
      setEditingExpense(null);
    } else {
      setMessage({ text: result.message, type: 'error' });
      console.log('ExpenseList: Error message set for update:', result.message);
    }
    
    setActionLoading(null);
    
    // Clear message after 5 seconds for success, 3 for error
    setTimeout(() => {
      setMessage({ text: '', type: '' });
    }, result.success ? 5000 : 3000);

    return result;
  };

  const handleDelete = async (expense) => {
    setDeleteConfirm(expense);
  };

  const confirmDelete = async () => {
    if (!deleteConfirm) return;
    
    setActionLoading(deleteConfirm.id);
    const result = await onDeleteExpense(deleteConfirm.id);
    
    console.log('ExpenseList: Delete expense result:', result);
    
    if (result.success) {
      setMessage({ 
        text: `🗑️ ${result.message} Expense of Rs. ${deleteConfirm.amount} removed`, 
        type: 'success' 
      });
      console.log('ExpenseList: Success message set for delete');
    } else {
      setMessage({ text: result.message, type: 'error' });
      console.log('ExpenseList: Error message set for delete:', result.message);
    }
    
    setDeleteConfirm(null);
    setActionLoading(null);

    // Clear message after 5 seconds for success, 3 for error
    setTimeout(() => {
      setMessage({ text: '', type: '' });
    }, result.success ? 5000 : 3000);
  };

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  const sortedExpenses = [...expenses].sort((a, b) => {
    let aValue, bValue;
    
    switch (sortBy) {
      case 'amount':
        aValue = parseFloat(a.amount);
        bValue = parseFloat(b.amount);
        break;
      case 'category':
        aValue = a.category_name || '';
        bValue = b.category_name || '';
        break;
      case 'date':
      default:
        aValue = new Date(a.expense_date);
        bValue = new Date(b.expense_date);
        break;
    }
    
    if (sortOrder === 'asc') {
      return aValue > bValue ? 1 : -1;
    } else {
      return aValue < bValue ? 1 : -1;
    }
  });

  const totalAmount = expenses.reduce((sum, expense) => sum + parseFloat(expense.amount), 0);

  if (loading) {
    return (
      <div className="expense-list-bg">
        <div className="card expense-list-card">
          <div className="loading">
            <span className="loading-spinner"></span>
            Loading expenses...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="expense-list-bg">
      <div className="card expense-list-card">
        <div className="card-header">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h2 className="card-title">
                Expense List - {format(selectedMonth, 'MMMM yyyy')}
              </h2>
              <p className="card-description">
                {expenses.length} expenses • Total: <span style={{ fontWeight: '600', color: '#dc2626' }}>Rs.{totalAmount.toFixed(2)}</span>
              </p>
            </div>
            
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
              {/* Month Selector */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <label style={{ fontSize: '0.875rem', color: '#64748b', fontWeight: '500' }}>
                  Select Month:
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="month"
                    value={format(selectedMonth, 'yyyy-MM')}
                    onChange={(e) => handleMonthChange(new Date(e.target.value + '-01'))}
                    className="form-input"
                    style={{ 
                      padding: '0.5rem',
                      fontSize: '0.875rem',
                      minWidth: '150px',
                      background: monthChanging ? 'rgba(59, 130, 246, 0.1)' : 'rgba(255, 255, 255, 0.9)',
                      border: '2px solid #e5e7eb',
                      borderRadius: '0.5rem',
                      transition: 'background-color 0.3s ease'
                    }}
                  />
                  {monthChanging && (
                    <div style={{
                      position: 'absolute',
                      right: '0.5rem',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      fontSize: '0.75rem',
                      color: '#3B82F6'
                    }}>
                      📅
                    </div>
                  )}
                </div>
              </div>
              
              {/* Sort Controls */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <label style={{ fontSize: '0.875rem', color: '#64748b', fontWeight: '500' }}>
                  Sort by:
                </label>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <select 
                    className="form-select"
                    style={{ padding: '0.5rem', fontSize: '0.875rem', minWidth: '120px' }}
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                  >
                    <option value="date">Date</option>
                    <option value="amount">Amount</option>
                    <option value="category">Category</option>
                  </select>
                  <button 
                    className="btn btn-sm btn-outline"
                    onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                    style={{ padding: '0.5rem 0.75rem' }}
                  >
                    {sortOrder === 'asc' ? '↑' : '↓'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

      {message.text && (
        <div className={`alert alert-${message.type}`}>
          {message.text}
        </div>
      )}

      {expenses.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📝</div>
          <h3>No expenses yet</h3>
          <p>Add your first expense to start tracking your spending</p>
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table className="table">
            <thead>
              <tr>
                <th 
                  style={{ cursor: 'pointer' }} 
                  onClick={() => handleSort('date')}
                >
                  Date {sortBy === 'date' && (sortOrder === 'asc' ? '↑' : '↓')}
                </th>
                <th>Category</th>
                <th>Description</th>
                  <th 
                    style={{ cursor: 'pointer', textAlign: 'right' }}
                    onClick={() => handleSort('amount')}
                  >
                    Amount (Rs.) {sortBy === 'amount' && (sortOrder === 'asc' ? '↑' : '↓')}
                  </th>
                <th style={{ textAlign: 'center' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {sortedExpenses.map(expense => (
                <tr 
                  key={expense.id}
                  id={expense.id === highlightExpenseId ? 'new-expense-row' : undefined}
                  style={expense.id === highlightExpenseId ? {
                    animation: 'pulse-highlight 2.5s ease-in-out',
                    backgroundColor: '#f0fdf4'
                  } : {}}
                >
                  <td style={{ fontFamily: 'monospace' }}>
                    {format(parseISO(expense.expense_date), 'MMM dd, yyyy')}
                  </td>
                  <td>
                    {expense.category_name ? (
                      <span 
                        className="category-badge" 
                        style={{ backgroundColor: expense.category_color }}
                      >
                        <span className="category-dot" style={{ backgroundColor: 'white' }}></span>
                        {expense.category_name}
                      </span>
                    ) : (
                      <span style={{ color: '#9ca3af', fontStyle: 'italic' }}>
                        No Category
                      </span>
                    )}
                  </td>
                  <td>
                    {expense.description ? (
                      <span>{expense.description}</span>
                    ) : (
                      <span style={{ color: '#9ca3af', fontStyle: 'italic' }}>
                        No description
                      </span>
                    )}
                  </td>
                  <td className="amount" style={{ textAlign: 'right', fontFamily: 'monospace' }}>
                    Rs.{parseFloat(expense.amount).toFixed(2)}
                  </td>
                  <td>
                    <div className="actions" style={{ justifyContent: 'center' }}>
                      <button
                        className="btn btn-sm btn-outline"
                        onClick={() => handleEdit(expense)}
                        disabled={actionLoading === expense.id}
                      >
                        ✏️ Edit
                      </button>
                      <button
                        className="btn btn-sm btn-danger"
                        onClick={() => handleDelete(expense)}
                        disabled={actionLoading === expense.id}
                      >
                        {actionLoading === expense.id ? '...' : '🗑️ Delete'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Edit Modal */}
      {editingExpense && (
        <EditExpenseModal
          expense={editingExpense}
          categories={categories}
          onSave={handleSaveEdit}
          onClose={() => setEditingExpense(null)}
          loading={actionLoading === editingExpense.id}
        />
      )}
      {/* Inline keyframes for highlight animation */}
      {highlightExpenseId && (
        <style>{`
          @keyframes pulse-highlight {
            0% { background-color: #dcfce7; }
            50% { background-color: #bbf7d0; }
            100% { background-color: #f0fdf4; }
          }
        `}</style>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Delete Expense</h3>
              <button 
                className="modal-close" 
                onClick={() => setDeleteConfirm(null)}
              >
                ×
              </button>
            </div>
            
            <div>
              <p style={{ marginBottom: '1rem' }}>
                Are you sure you want to delete this expense?
              </p>
              <div style={{ 
                padding: '1rem', 
                backgroundColor: '#f8fafc', 
                borderRadius: '0.5rem', 
                border: '1px solid #e2e8f0' 
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <strong>Amount:</strong>
                  <span style={{ color: '#dc2626', fontWeight: '600' }}>
                    Rs.{parseFloat(deleteConfirm.amount).toFixed(2)}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <strong>Date:</strong>
                  <span>{format(parseISO(deleteConfirm.expense_date), 'MMM dd, yyyy')}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <strong>Category:</strong>
                  <span>{deleteConfirm.category_name || 'No Category'}</span>
                </div>
                {deleteConfirm.description && (
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <strong>Description:</strong>
                    <span>{deleteConfirm.description}</span>
                  </div>
                )}
              </div>
              <p style={{ 
                marginTop: '1rem', 
                fontSize: '0.875rem', 
                color: '#dc2626', 
                fontWeight: '500' 
              }}>
                This action cannot be undone.
              </p>
            </div>
            
            <div className="modal-footer">
              <button 
                className="btn btn-outline" 
                onClick={() => setDeleteConfirm(null)}
                disabled={actionLoading === deleteConfirm.id}
              >
                Cancel
              </button>
              <button 
                className="btn btn-danger" 
                onClick={confirmDelete}
                disabled={actionLoading === deleteConfirm.id}
              >
                {actionLoading === deleteConfirm.id ? (
                  <>
                    <span className="loading-spinner"></span>
                    Deleting...
                  </>
                ) : (
                  'Delete Expense'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
};

export default ExpenseList;