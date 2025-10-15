import React, { useState, useEffect } from 'react';
import { format, parseISO } from 'date-fns';

const EditExpenseModal = ({ expense, categories, onSave, onClose, loading }) => {
  const [formData, setFormData] = useState({
    amount: '',
    description: '',
    category_id: '',
    expense_date: ''
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (expense) {
      setFormData({
        amount: expense.amount.toString(),
        description: expense.description || '',
        category_id: expense.category_id?.toString() || '',
        expense_date: format(parseISO(expense.expense_date), 'yyyy-MM-dd')
      });
    }
  }, [expense]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear error for this field
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      newErrors.amount = 'Amount must be greater than 0';
    }

    if (!formData.category_id) {
      newErrors.category_id = 'Please select a category';
    }

    if (!formData.expense_date) {
      newErrors.expense_date = 'Please select a date';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    const expenseData = {
      amount: parseFloat(formData.amount),
      description: formData.description.trim(),
      category_id: parseInt(formData.category_id),
      expense_date: formData.expense_date
    };

    const result = await onSave(expenseData);
    if (result.success) {
      onClose();
    }
  };

  const selectedCategory = categories.find(cat => cat.id === parseInt(formData.category_id));

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">Edit Expense</h3>
          <button className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="edit-amount" className="form-label">
                Amount *
              </label>
              <input
                type="number"
                id="edit-amount"
                name="amount"
                className={`form-input ${errors.amount ? 'error' : ''}`}
                value={formData.amount}
                onChange={handleChange}
                placeholder="0.00"
                step="0.01"
                min="0"
                style={errors.amount ? { borderColor: '#dc2626' } : {}}
              />
              {errors.amount && (
                <span style={{ color: '#dc2626', fontSize: '0.75rem', marginTop: '0.25rem' }}>
                  {errors.amount}
                </span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="edit-expense_date" className="form-label">
                Date *
              </label>
              <input
                type="date"
                id="edit-expense_date"
                name="expense_date"
                className={`form-input ${errors.expense_date ? 'error' : ''}`}
                value={formData.expense_date}
                onChange={handleChange}
                style={errors.expense_date ? { borderColor: '#dc2626' } : {}}
              />
              {errors.expense_date && (
                <span style={{ color: '#dc2626', fontSize: '0.75rem', marginTop: '0.25rem' }}>
                  {errors.expense_date}
                </span>
              )}
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="edit-category_id" className="form-label">
              Category *
            </label>
            <select
              id="edit-category_id"
              name="category_id"
              className={`form-select ${errors.category_id ? 'error' : ''}`}
              value={formData.category_id}
              onChange={handleChange}
              style={errors.category_id ? { borderColor: '#dc2626' } : {}}
            >
              <option value="">Select a category</option>
              {categories.map(category => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            {errors.category_id && (
              <span style={{ color: '#dc2626', fontSize: '0.75rem', marginTop: '0.25rem' }}>
                {errors.category_id}
              </span>
            )}
            {selectedCategory && (
              <div style={{ marginTop: '0.5rem' }}>
                <span 
                  className="category-badge" 
                  style={{ backgroundColor: selectedCategory.color }}
                >
                  <span className="category-dot" style={{ backgroundColor: 'white' }}></span>
                  {selectedCategory.name}
                </span>
              </div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="edit-description" className="form-label">
              Description
            </label>
            <textarea
              id="edit-description"
              name="description"
              className="form-textarea"
              value={formData.description}
              onChange={handleChange}
              placeholder="Optional description for this expense"
              rows="3"
            />
          </div>
        </form>

        <div className="modal-footer">
          <button 
            type="button"
            className="btn btn-outline" 
            onClick={onClose}
            disabled={loading}
          >
            Cancel
          </button>
          <button 
            type="submit"
            className="btn btn-primary" 
            onClick={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <>
                <span className="loading-spinner"></span>
                Saving...
              </>
            ) : (
              'Save Changes'
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditExpenseModal;