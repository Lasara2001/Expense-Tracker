import React, { useState, useRef, useEffect } from 'react';
import { format } from 'date-fns';

// Helpers to derive dynamic backgrounds from the selected color
const hexToRgb = (hex) => {
  let h = hex.replace('#', '');
  if (h.length === 3) {
    h = h.split('').map((c) => c + c).join('');
  }
  const bigint = parseInt(h, 16);
  return {
    r: (bigint >> 16) & 255,
    g: (bigint >> 8) & 255,
    b: bigint & 255,
  };
};

const withAlpha = (hex, alpha) => {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

const CategoryManager = ({ categories, onAddCategory, onUpdateCategory, onDeleteCategory, selectedMonth }) => {
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [newCategory, setNewCategory] = useState({ name: '', color: '#3B82F6' });
  const [editCategory, setEditCategory] = useState({ name: '', color: '#3B82F6' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });
  const nameInputRef = useRef(null);
  const editNameInputRef = useRef(null);

  useEffect(() => {
    if (isAddingCategory && nameInputRef.current) {
      nameInputRef.current.focus();
    }
    if (editingCategory && editNameInputRef.current) {
      editNameInputRef.current.focus();
    }
  }, [isAddingCategory, editingCategory]);

  const predefinedColors = [
    '#EF4444', // Red
    '#F97316', // Orange
    '#F59E0B', // Amber
    '#EAB308', // Yellow
    '#84CC16', // Lime
    '#22C55E', // Green
    '#10B981', // Emerald
    '#06B6D4', // Cyan
    '#0EA5E9', // Sky
    '#3B82F6', // Blue
    '#6366F1', // Indigo
    '#8B5CF6', // Violet
    '#A855F7', // Purple
    '#D946EF', // Fuchsia
    '#EC4899', // Pink
    '#F43F5E', // Rose
    '#64748B', // Slate
    '#6B7280', // Gray
  ];

  const handleAddCategory = async (e) => {
    e.preventDefault();
    
    if (!newCategory.name.trim()) {
      setMessage({ text: 'Please enter a category name', type: 'error' });
      return;
    }

    // Check if category already exists
    const existingCategory = categories.find(
      cat => cat.name.toLowerCase() === newCategory.name.trim().toLowerCase()
    );
    if (existingCategory) {
      setMessage({ text: 'Category already exists', type: 'error' });
      return;
    }

    setIsSubmitting(true);
    setMessage({ text: '', type: '' });

    const result = await onAddCategory({
      name: newCategory.name.trim(),
      color: newCategory.color
    });

    if (result.success) {
      setMessage({ text: result.message, type: 'success' });
      // Reset name only, keep color so user can add multiple quickly
      setNewCategory({ name: '', color: newCategory.color });
      if (nameInputRef.current) nameInputRef.current.focus();
    } else {
      setMessage({ text: result.message, type: 'error' });
    }

    setIsSubmitting(false);

    // Clear message after 3 seconds
    setTimeout(() => {
      setMessage({ text: '', type: '' });
    }, 3000);
  };

  const handleCancel = () => {
    setIsAddingCategory(false);
    setNewCategory({ name: '', color: '#3B82F6' });
    setMessage({ text: '', type: '' });
  };

  const handleEditCategory = (category) => {
    setEditingCategory(category.id);
    setEditCategory({ name: category.name, color: category.color });
    setIsAddingCategory(false);
  };

  const handleUpdateCategory = async (e) => {
    e.preventDefault();
    
    if (!editCategory.name.trim()) {
      setMessage({ text: 'Please enter a category name', type: 'error' });
      return;
    }

    // Check if category name already exists (excluding current category)
    const existingCategory = categories.find(
      cat => cat.name.toLowerCase() === editCategory.name.trim().toLowerCase() && cat.id !== editingCategory
    );
    if (existingCategory) {
      setMessage({ text: 'Category name already exists', type: 'error' });
      return;
    }

    setIsSubmitting(true);
    setMessage({ text: '', type: '' });

    const result = await onUpdateCategory(editingCategory, {
      name: editCategory.name.trim(),
      color: editCategory.color
    });

    if (result.success) {
      setMessage({ text: result.message, type: 'success' });
      setEditingCategory(null);
      setEditCategory({ name: '', color: '#3B82F6' });
    } else {
      setMessage({ text: result.message, type: 'error' });
    }

    setIsSubmitting(false);

    // Clear message after 3 seconds
    setTimeout(() => {
      setMessage({ text: '', type: '' });
    }, 3000);
  };

  const handleDeleteCategory = async (categoryId) => {
    if (!window.confirm('Are you sure you want to delete this category? This action cannot be undone.')) {
      return;
    }

    setIsSubmitting(true);
    setMessage({ text: '', type: '' });

    const result = await onDeleteCategory(categoryId);

    if (result.success) {
      setMessage({ text: result.message, type: 'success' });
    } else {
      setMessage({ text: result.message, type: 'error' });
    }

    setIsSubmitting(false);

    // Clear message after 3 seconds
    setTimeout(() => {
      setMessage({ text: '', type: '' });
    }, 3000);
  };

  const handleCancelEdit = () => {
    setEditingCategory(null);
    setEditCategory({ name: '', color: '#3B82F6' });
  };

  const getCategoryStats = (categoryId) => {
    // This would ideally come from props or API call
    // For now, we'll show placeholder data
    return {
      expenseCount: '—',
      totalAmount: '—'
    };
  };

  return (
    <div className="card">
      <div className="card-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h2 className="card-title">Expense Categories</h2>
            <p className="card-description">
              Manage your expense categories for better organization{selectedMonth ? ` (${format(selectedMonth, 'MMMM yyyy')})` : ''}
            </p>
          </div>
          <button 
            className="btn btn-primary"
            onClick={() => setIsAddingCategory(true)}
            disabled={isAddingCategory}
          >
            ➕ Add Category
          </button>
        </div>
      </div>

      {message.text && (
        <div className={`alert alert-${message.type}`}>
          {message.text}
        </div>
      )}

      {/* Add Category Form */}
      {isAddingCategory && (
        <div style={{
          position: 'relative',
          padding: '1.5rem',
          background: '#ffffff',
          borderRadius: '0.75rem',
          border: '2px solid #e5e7eb',
          boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
          marginBottom: '1.5rem',
          overflow: 'hidden'
        }}>
          <h3 style={{ fontSize: '1.125rem', fontWeight: '600', marginBottom: '1rem', color: '#374151' }}>
            Add New Category
          </h3>
          
          <form onSubmit={handleAddCategory}>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="category-name" className="form-label">
                  Category Name *
                </label>
                <input
                  type="text"
                  id="category-name"
                  className="form-input"
                  ref={nameInputRef}
                  value={newCategory.name}
                  onChange={(e) => setNewCategory(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g., Groceries, Gas, Entertainment"
                  maxLength={100}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="category-color" className="form-label">
                  Color
                </label>
                <input
                  type="color"
                  id="category-color"
                  className="form-input"
                  value={newCategory.color}
                  onChange={(e) => setNewCategory(prev => ({ ...prev, color: e.target.value }))}
                  style={{ height: '2.5rem', cursor: 'pointer' }}
                />
              </div>
            </div>

            {/* Color Picker */}
            <div className="form-group">
              <label className="form-label">Quick Colors</label>
              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(auto-fit, minmax(2.5rem, 1fr))', 
                gap: '0.5rem',
                marginTop: '0.5rem'
              }}>
                {predefinedColors.map(color => (
                  <button
                    key={color}
                    type="button"
                    style={{
                      width: '2.5rem',
                      height: '2.5rem',
                      backgroundColor: color,
                      border: newCategory.color === color ? '3px solid #22c55e' : '2px solid #e5e7eb',
                      boxShadow: newCategory.color === color ? '0 2px 8px rgba(34,197,94,0.15)' : 'none',
                      borderRadius: '0.5rem',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      outline: 'none',
                    }}
                    onClick={() => setNewCategory(prev => ({ ...prev, color }))}
                    title={color}
                  />
                ))}
              </div>
            </div>

            {/* Preview */}
            <div className="form-group">
              <label className="form-label">Preview</label>
              <div style={{ marginTop: '0.5rem' }}>
                <span 
                  style={{ 
                    backgroundColor: newCategory.color,
                    color: 'white',
                    padding: '0.375rem 0.75rem',
                    borderRadius: '9999px',
                    fontSize: '0.75rem',
                    fontWeight: '500',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}
                >
                  <span style={{ 
                    backgroundColor: 'white', 
                    width: '0.5rem', 
                    height: '0.5rem', 
                    borderRadius: '50%',
                    display: 'inline-block'
                  }}></span>
                  {newCategory.name || 'Category Name'}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
              <button 
                type="button" 
                className="btn btn-outline"
                onClick={handleCancel}
                disabled={isSubmitting}
                style={{ minWidth: '120px' }}
              >
                Cancel
              </button>
              {(newCategory.name.trim() && newCategory.color) && (
                <button 
                  type="submit" 
                  className="btn btn-success"
                  disabled={isSubmitting}
                  style={{ minWidth: '120px', marginLeft: 'auto' }}
                >
                  {isSubmitting ? (
                    <>
                      <span className="loading-spinner"></span>
                      Adding...
                    </>
                  ) : (
                    'Add Category'
                  )}
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {/* Categories Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
        {categories.length === 0 ? (
          <div className="empty-state" style={{ gridColumn: '1 / -1' }}>
            <div className="empty-state-icon">🏷️</div>
            <h3>No categories yet</h3>
            <p>Add your first category to start organizing expenses</p>
          </div>
        ) : (
          categories.map(category => {
            const stats = getCategoryStats(category.id);
            const isEditing = editingCategory === category.id;
            
            if (isEditing) {
              return (
                <div 
                  key={category.id}
                  className="stat-card"
                  style={{ textAlign: 'left', border: '2px solid #3B82F6' }}
                >
                  <form onSubmit={handleUpdateCategory}>
                    <div style={{ marginBottom: '1rem' }}>
                      <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>
                        Category Name *
                      </label>
                      <input
                        ref={editNameInputRef}
                        type="text"
                        className="form-input"
                        value={editCategory.name}
                        onChange={(e) => setEditCategory(prev => ({ ...prev, name: e.target.value }))}
                        style={{ width: '100%', marginBottom: '0.5rem' }}
                        required
                      />
                    </div>
                    
                    <div style={{ marginBottom: '1rem' }}>
                      <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>
                        Color
                      </label>
                      <div style={{ 
                        display: 'grid', 
                        gridTemplateColumns: 'repeat(auto-fit, minmax(1.5rem, 1fr))', 
                        gap: '0.25rem',
                        marginBottom: '0.5rem'
                      }}>
                        {predefinedColors.slice(0, 8).map(color => (
                          <button
                            key={color}
                            type="button"
                            style={{
                              width: '1.5rem',
                              height: '1.5rem',
                              backgroundColor: color,
                              border: editCategory.color === color ? '2px solid #22c55e' : '1px solid #e5e7eb',
                              borderRadius: '0.25rem',
                              cursor: 'pointer'
                            }}
                            onClick={() => setEditCategory(prev => ({ ...prev, color }))}
                          />
                        ))}
                      </div>
                    </div>

                    <div style={{ marginBottom: '1rem' }}>
                      <span 
                        style={{ 
                          backgroundColor: editCategory.color,
                          color: 'white',
                          padding: '0.25rem 0.5rem',
                          borderRadius: '9999px',
                          fontSize: '0.75rem',
                          fontWeight: '500',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem'
                        }}
                      >
                        <span style={{ 
                          backgroundColor: 'white', 
                          width: '0.375rem', 
                          height: '0.375rem', 
                          borderRadius: '50%'
                        }}></span>
                        {editCategory.name || 'Category Name'}
                      </span>
                    </div>

                    <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                      <button 
                        type="button" 
                        className="btn btn-outline"
                        onClick={handleCancelEdit}
                        disabled={isSubmitting}
                        style={{ fontSize: '0.75rem', padding: '0.5rem' }}
                      >
                        Cancel
                      </button>
                      <button 
                        type="submit" 
                        className="btn btn-success"
                        disabled={isSubmitting}
                        style={{ fontSize: '0.75rem', padding: '0.5rem' }}
                      >
                        {isSubmitting ? 'Saving...' : 'Save'}
                      </button>
                    </div>
                  </form>
                </div>
              );
            }
            
            return (
              <div 
                key={category.id}
                className="stat-card"
                style={{ textAlign: 'left' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                  <span 
                    className="category-badge" 
                    style={{ backgroundColor: category.color }}
                  >
                    <span className="category-dot" style={{ backgroundColor: 'white' }}></span>
                    {category.name}
                  </span>
                  
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      onClick={() => handleEditCategory(category)}
                      style={{
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '1rem',
                        padding: '0.25rem',
                        borderRadius: '0.25rem',
                        color: '#6B7280',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                      title="Edit category"
                    >
                      ✏️
                    </button>
                    <button
                      onClick={() => handleDeleteCategory(category.id)}
                      style={{
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '1rem',
                        padding: '0.25rem',
                        borderRadius: '0.25rem',
                        color: '#DC2626',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                      title="Delete category"
                    >
                      🗑️
                    </button>
                  </div>
                </div>

                <div style={{ fontSize: '0.875rem', color: '#64748b' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Total:</span>
                    <span style={{ fontWeight: '500', color: '#dc2626' }}>${stats.totalAmount}</span>
                  </div>
                </div>

                <div style={{ 
                  marginTop: '0.75rem', 
                  paddingTop: '0.75rem', 
                  borderTop: '1px solid #e5e7eb',
                  fontSize: '0.75rem',
                  color: '#9ca3af'
                }}>
                  Created {new Date(category.created_at).toLocaleDateString()}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Category Guidelines */}
      <div style={{ 
        marginTop: '2rem', 
        padding: '1.5rem', 
        backgroundColor: '#f0f9ff', 
        borderRadius: '0.75rem',
        border: '1px solid #0ea5e9'
      }}>
        <h3 style={{ 
          fontSize: '1.125rem', 
          fontWeight: '600', 
          marginBottom: '1rem', 
          color: '#0c4a6e',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          💡 Category Tips
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2">
          <div>
            <h4 style={{ fontWeight: '500', marginBottom: '0.5rem', color: '#374151' }}>
              Recommended Categories:
            </h4>
            <ul style={{ 
              fontSize: '0.875rem', 
              color: '#64748b', 
              lineHeight: '1.6', 
              paddingLeft: '1.25rem',
              margin: 0
            }}>
              <li>Food & Dining (meals, groceries)</li>
              <li>Transportation (gas, public transit)</li>
              <li>Bills & Utilities (rent, electricity)</li>
              <li>Entertainment (movies, games)</li>
              <li>Shopping (clothes, electronics)</li>
              <li>Healthcare (medical, pharmacy)</li>
            </ul>
          </div>
          
          <div>
            <h4 style={{ fontWeight: '500', marginBottom: '0.5rem', color: '#374151' }}>
              Best Practices:
            </h4>
            <ul style={{ 
              fontSize: '0.875rem', 
              color: '#64748b', 
              lineHeight: '1.6', 
              paddingLeft: '1.25rem',
              margin: 0
            }}>
              <li>Keep categories broad but meaningful</li>
              <li>Use distinct colors for easy identification</li>
              <li>Limit to 8-12 categories for clarity</li>
              <li>Create an "Other" category for misc items</li>
              <li>Review and organize categories monthly</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Statistics Summary */}
      {categories.length > 0 && (
        <div style={{ marginTop: '1.5rem' }}>
          <div className="grid grid-cols-1 sm:grid-cols-3">
            <div className="stat-card">
              <div className="stat-value">{categories.length}</div>
              <div className="stat-label">Total Categories</div>
            </div>
            
            <div className="stat-card">
              <div className="stat-value">
                {categories.filter(cat => cat.color).length}
              </div>
              <div className="stat-label">With Custom Colors</div>
            </div>
            
            <div className="stat-card">
              <div className="stat-value">
                {new Date().toLocaleDateString()}
              </div>
              <div className="stat-label">Last Updated</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CategoryManager;