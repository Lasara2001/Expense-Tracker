import React, { useState } from 'react';
import { format } from 'date-fns';

const FloatingMonthSelector = ({ selectedMonth, onMonthChange, isVisible = true }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!isVisible) return null;

  const handleMonthChange = (e) => {
    const newMonth = new Date(e.target.value + '-01');
    onMonthChange(newMonth);
    setIsExpanded(false);
  };

  const getPreviousMonth = () => {
    const prevMonth = new Date(selectedMonth);
    prevMonth.setMonth(prevMonth.getMonth() - 1);
    return prevMonth;
  };

  const getNextMonth = () => {
    const nextMonth = new Date(selectedMonth);
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    return nextMonth;
  };

  return (
    <div 
      className="floating-month-selector"
      style={{
        position: 'fixed',
        bottom: '2rem',
        right: '2rem',
        zIndex: 1000,
        display: 'flex',
        flexDirection: 'column',
        gap: '0.5rem',
        alignItems: 'flex-end'
      }}
    >
      {/* Quick Navigation Buttons */}
      {isExpanded && (
        <div 
          className="quick-nav"
          style={{
            display: 'flex',
            gap: '0.5rem',
            marginBottom: '0.5rem',
            animation: 'slideUp 0.2s ease-out'
          }}
        >
          <button
            onClick={() => onMonthChange(getPreviousMonth())}
            style={{
              background: 'rgba(59, 130, 246, 0.9)',
              color: 'white',
              border: 'none',
              borderRadius: '50%',
              width: '40px',
              height: '40px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              fontSize: '1.2rem',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
              transition: 'all 0.2s ease',
              backdropFilter: 'blur(10px)'
            }}
            title="Previous Month"
          >
            ←
          </button>
          <button
            onClick={() => onMonthChange(getNextMonth())}
            style={{
              background: 'rgba(59, 130, 246, 0.9)',
              color: 'white',
              border: 'none',
              borderRadius: '50%',
              width: '40px',
              height: '40px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              fontSize: '1.2rem',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
              transition: 'all 0.2s ease',
              backdropFilter: 'blur(10px)'
            }}
            title="Next Month"
          >
            →
          </button>
        </div>
      )}

      {/* Month Selector Input */}
      {isExpanded && (
        <div style={{
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(15px)',
          borderRadius: '12px',
          padding: '1rem',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
          border: '1px solid rgba(255, 255, 255, 0.2)',
          minWidth: '200px',
          animation: 'slideUp 0.2s ease-out'
        }}>
          <label style={{
            display: 'block',
            fontSize: '0.875rem',
            fontWeight: '600',
            color: '#374151',
            marginBottom: '0.5rem'
          }}>
            Select Month:
          </label>
          <input
            type="month"
            value={format(selectedMonth, 'yyyy-MM')}
            onChange={handleMonthChange}
            style={{
              width: '100%',
              padding: '0.75rem',
              border: '2px solid #e5e7eb',
              borderRadius: '8px',
              fontSize: '0.875rem',
              background: 'white',
              cursor: 'pointer',
              transition: 'border-color 0.2s ease'
            }}
          />
        </div>
      )}

      {/* Floating Action Button */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          border: 'none',
          borderRadius: '50%',
          width: '56px',
          height: '56px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          fontSize: '1.5rem',
          boxShadow: '0 8px 25px rgba(102, 126, 234, 0.3)',
          transition: 'all 0.3s ease',
          backdropFilter: 'blur(10px)',
          position: 'relative',
          transform: isExpanded ? 'rotate(45deg)' : 'rotate(0deg)'
        }}
        title="Change Month"
      >
        {isExpanded ? '✕' : '📅'}
      </button>

      {/* Current Month Display */}
      <div style={{
        background: 'rgba(255, 255, 255, 0.9)',
        backdropFilter: 'blur(10px)',
        padding: '0.5rem 1rem',
        borderRadius: '20px',
        fontSize: '0.75rem',
        fontWeight: '600',
        color: '#374151',
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
        border: '1px solid rgba(255, 255, 255, 0.3)',
        whiteSpace: 'nowrap'
      }}>
        {format(selectedMonth, 'MMM yyyy')}
      </div>
    </div>
  );
};

export default FloatingMonthSelector;
