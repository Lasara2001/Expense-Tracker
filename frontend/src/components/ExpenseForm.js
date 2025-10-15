import React, { useState, useEffect, useRef } from 'react';
import { format } from 'date-fns';

const ExpenseForm = ({ categories, onAddExpense, selectedMonth }) => {
  const [formData, setFormData] = useState({
    amount: '',
    description: '',
    category_id: '',
    expense_date: format(new Date(), 'yyyy-MM-dd')
  });
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  // Removed preselect logic to allow free category selection

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  // No longer call onCategoryPick; allow user to select any category
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.amount || !formData.category_id || !formData.expense_date) {
      setMessage({
        text: 'Please fill in all required fields',
        type: 'error'
      });
      return;
    }

    setIsSubmitting(true);
    setMessage({ text: '', type: '' });

    const expenseData = {
      amount: parseFloat(formData.amount),
      description: formData.description.trim(),
      category_id: parseInt(formData.category_id),
      expense_date: formData.expense_date
    };

    const result = await onAddExpense(expenseData);
    
    console.log('ExpenseForm: Add expense result:', result);
    
    if (result.success) {
      setMessage({ 
        text: `✨ ${result.message} Expense of Rs. ${expenseData.amount} added successfully!`, 
        type: 'success' 
      });
      console.log('ExpenseForm: Success message set');
      // Reset form
      setFormData({
        amount: '',
        description: '',
        category_id: '',
        expense_date: format(new Date(), 'yyyy-MM-dd')
      });
    } else {
      setMessage({ text: result.message, type: 'error' });
      console.log('ExpenseForm: Error message set:', result.message);
    }

    setIsSubmitting(false);

    // Clear message after 5 seconds (increased from 3 for success messages)
    setTimeout(() => {
      setMessage({ text: '', type: '' });
    }, 5000);
  };

  const selectedCategory = categories.find(cat => cat.id === parseInt(formData.category_id));

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">Add New Expense</h2>
        <p className="card-description">
          Track your daily expenses for {selectedMonth ? format(selectedMonth, 'MMMM yyyy') : 'the current period'}
        </p>
      </div>

      {message.text && (
        <div className={`alert alert-${message.type}`}>
          {message.text}
        </div>
      )}

      <form className="form" onSubmit={handleSubmit}>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="amount" className="form-label">
              Amount * <span style={{color: '#dc2626'}}>Rs.</span>
            </label>
            <input
              type="number"
              id="amount"
              name="amount"
              className="form-input"
              value={formData.amount}
              onChange={handleChange}
              placeholder="0.00"
              step="0.01"
              min="0"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="expense_date" className="form-label">
              Date *
            </label>
            <input
              type="date"
              id="expense_date"
              name="expense_date"
              className="form-input"
              value={formData.expense_date}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="category_id" className="form-label">
            Category *
          </label>
          {categories.length === 0 ? (
            <div className="alert alert-warning" style={{marginBottom: '0.5rem'}}>
              No categories available. Please add a category first.
            </div>
          ) : (
            <>
              <select
                id="category_id"
                name="category_id"
                className="form-select"
                value={formData.category_id}
                onChange={handleChange}
                required
              >
                <option value="">Select a category</option>
                {categories.map(category => (
                  <option key={category.id} value={String(category.id)}>
                    {category.name}
                  </option>
                ))}
              </select>
              {selectedCategory && (
                <div className="mt-2" style={{ marginTop: '0.5rem' }}>
                  <span 
                    className="category-badge" 
                    style={{ backgroundColor: selectedCategory.color }}
                  >
                    <span className="category-dot" style={{ backgroundColor: 'white' }}></span>
                    {selectedCategory.name}
                  </span>
                </div>
              )}
            </>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="description" className="form-label">
            Description
          </label>
          <textarea
            id="description"
            name="description"
            className="form-textarea"
            value={formData.description}
            onChange={handleChange}
            placeholder="Optional description for this expense"
            rows="3"
          />
        </div>

        <div className="form-group">
          <button 
            type="submit" 
            className="btn btn-primary"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <span className="loading-spinner"></span>
                Adding Expense...
              </>
            ) : (
              <>
                ➕ Add Expense
              </>
            )}
          </button>
        </div>
      </form>

      <div className="card-footer" style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid #e2e8f0' }}>
        <h3 style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '0.75rem', color: '#374151' }}>
          💡 Quick Tips
        </h3>
        <ul style={{ fontSize: '0.875rem', color: '#64748b', lineHeight: '1.6', paddingLeft: '1.25rem' }}>
          <li>Use clear descriptions to track your spending patterns</li>
          <li>Categorize expenses properly for better reports</li>
          <li>Add expenses regularly for accurate tracking</li>
        </ul>
      </div>
    </div>
  );
};

export default ExpenseForm;