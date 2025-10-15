import React, { useState, useEffect } from 'react';
import './Dashboard.css';
import axios from 'axios';
import { format } from 'date-fns';
import { 
  PieChart, 
  Pie, 
  Cell, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line
} from 'recharts';

const Dashboard = ({ selectedMonth, categories }) => {
  const [stats, setStats] = useState({
    totalExpenses: 0,
    expenseCount: 0,
    topCategory: null
  });
  const [categoryData, setCategoryData] = useState([]);
  const [monthlyData, setMonthlyData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch dashboard data
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const month = selectedMonth.getMonth() + 1;
        const year = selectedMonth.getFullYear();

        // Fetch expenses for the selected month
        const expensesResponse = await axios.get(`/expenses?month=${month}&year=${year}`);
        const expenses = expensesResponse.data;

        // Fetch category summary
        const categoriesResponse = await axios.get(`/summary/categories?month=${month}&year=${year}`);
        const categoryStats = categoriesResponse.data;

        // Fetch monthly data for the year
        const monthlyResponse = await axios.get(`/summary/monthly?year=${year}`);
        const monthlyStats = monthlyResponse.data;

        // Calculate stats
        const totalExpenses = expenses.reduce((sum, exp) => sum + parseFloat(exp.amount), 0);
        const expenseCount = expenses.length;
        const topCategory = categoryStats.find(cat => cat.total_amount && cat.total_amount > 0);

        setStats({
          totalExpenses,
          expenseCount,
          topCategory
        });

        // Prepare category data for pie chart (only categories with expenses)
        const categoryChartData = categoryStats
          .filter(cat => cat.total_amount && cat.total_amount > 0)
          .map(cat => ({
            name: cat.category_name,
            value: parseFloat(cat.total_amount),
            color: cat.category_color,
            count: cat.expense_count
          }));
        setCategoryData(categoryChartData);

        // Prepare monthly data for bar chart
        const monthlyChartData = Array.from({ length: 12 }, (_, i) => {
          const monthData = monthlyStats.find(m => m.month === i + 1);
          return {
            month: format(new Date(year, i, 1), 'MMM'),
            amount: monthData ? parseFloat(monthData.total_amount) : 0,
            count: monthData ? monthData.expense_count : 0
          };
        });
        setMonthlyData(monthlyChartData);

      } catch (err) {
        console.error('Error fetching dashboard data:', err);
        setError('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [selectedMonth]);

  // Custom tooltip for pie chart
  const PieTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0];
      return (
        <div style={{
          backgroundColor: 'white',
          padding: '0.75rem',
          border: '1px solid #e2e8f0',
          borderRadius: '0.5rem',
          boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
        }}>
          <p style={{ fontWeight: '600', marginBottom: '0.25rem' }}>
            {data.payload.name}
          </p>
          <p style={{ color: '#dc2626', fontWeight: '500' }}>
            Amount: Rs.{data.value.toFixed(2)}
          </p>
          <p style={{ color: '#64748b', fontSize: '0.875rem' }}>
            {data.payload.count} expenses
          </p>
        </div>
      );
    }
    return null;
  };

  // Custom tooltip for bar chart
  const BarTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div style={{
          backgroundColor: 'white',
          padding: '0.75rem',
          border: '1px solid #e2e8f0',
          borderRadius: '0.5rem',
          boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
        }}>
          <p style={{ fontWeight: '600', marginBottom: '0.25rem' }}>
            {label}
          </p>
          <p style={{ color: '#dc2626', fontWeight: '500' }}>
            Total: Rs.{payload[0].value.toFixed(2)}
          </p>
          <p style={{ color: '#64748b', fontSize: '0.875rem' }}>
            {payload[0].payload.count} expenses
          </p>
        </div>
      );
    }
    return null;
  };

  if (loading) {
    return (
      <div className="card">
        <div className="loading">
          <span className="loading-spinner"></span>
          Loading dashboard...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card">
        <div className="error-container">
          <h3>❌ Error</h3>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-bg">
      {/* Dashboard Header */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">
          <h2 className="card-title">
            📊 Dashboard - {format(selectedMonth, 'MMMM yyyy')}
          </h2>
          <p className="card-description">
            Overview of your expenses for {format(selectedMonth, 'MMMM yyyy')}
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">💰</div>
          <div className="stat-value">Rs.{stats.totalExpenses.toFixed(2)}</div>
          <div className="stat-label">Total Expenses</div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">📊</div>
          <div className="stat-value">{stats.expenseCount}</div>
          <div className="stat-label">Total Transactions</div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">🏷️</div>
          <div className="stat-value">
            {stats.topCategory ? stats.topCategory.category_name : 'N/A'}
          </div>
          <div className="stat-label">Top Category</div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="charts-section">
        <div className="grid grid-cols-1 lg:grid-cols-2">
          {/* Category Breakdown - Pie Chart */}
          <div className="chart-container">
            <h3 className="chart-title">
              Expenses by Category - {format(selectedMonth, 'MMM yyyy')}
            </h3>
            {categoryData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<PieTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-state" style={{ height: '300px' }}>
                <div className="empty-state-icon">📊</div>
                <p>No expenses to display</p>
              </div>
            )}
          </div>

          {/* Monthly Trend - Bar Chart */}
          <div className="chart-container">
            <h3 className="chart-title">
              Monthly Expenses - {selectedMonth.getFullYear()}
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip content={<BarTooltip />} />
                <Bar dataKey="amount" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Yearly Trend - Line Chart */}
        <div className="chart-container" style={{ marginTop: '1.5rem' }}>
          <h3 className="chart-title">
            Spending Trend - {selectedMonth.getFullYear()}
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip content={<BarTooltip />} />
              <Line 
                type="monotone" 
                dataKey="amount" 
                stroke="#10b981" 
                strokeWidth={3}
                dot={{ fill: '#10b981', strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Category Table */}
        {categoryData.length > 0 && (
          <div className="chart-container" style={{ marginTop: '1.5rem' }}>
            <h3 className="chart-title">Category Breakdown</h3>
            <div style={{ overflowX: 'auto' }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th style={{ textAlign: 'center' }}>Transactions</th>
                    <th style={{ textAlign: 'right' }}>Amount</th>
                    <th style={{ textAlign: 'right' }}>% of Total</th>
                  </tr>
                </thead>
                <tbody>
                  {categoryData
                    .sort((a, b) => b.value - a.value)
                    .map(category => (
                    <tr key={category.name}>
                      <td>
                        <span 
                          className="category-badge" 
                          style={{ backgroundColor: category.color }}
                        >
                          <span className="category-dot" style={{ backgroundColor: 'white' }}></span>
                          {category.name}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center', fontFamily: 'monospace' }}>
                        {category.count}
                      </td>
                      <td className="amount" style={{ textAlign: 'right', fontFamily: 'monospace' }}>
                        Rs.{category.value.toFixed(2)}
                      </td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: '500' }}>
                        {((category.value / stats.totalExpenses) * 100).toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Quick Insights */}
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div className="card-header">
          <h3 className="card-title">💡 Quick Insights</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          <div style={{ padding: '1rem', textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>
              {stats.expenseCount > 0 ? '📈' : '📉'}
            </div>
            <p style={{ fontSize: '0.875rem', color: '#64748b' }}>
              {stats.expenseCount > 0 
                ? `You made ${stats.expenseCount} transactions this month`
                : 'No expenses recorded this month'
              }
            </p>
          </div>
          
          <div style={{ padding: '1rem', textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>
              {stats.totalExpenses > 1000 ? '💸' : '💚'}
            </div>
            <p style={{ fontSize: '0.875rem', color: '#64748b' }}>
              Total spending: Rs.{stats.totalExpenses.toFixed(2)}
            </p>
          </div>
          
          <div style={{ padding: '1rem', textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>
              {stats.topCategory ? '🎯' : '🏷️'}
            </div>
            <p style={{ fontSize: '0.875rem', color: '#64748b' }}>
              {stats.topCategory 
                ? `Most spending in ${stats.topCategory.category_name}`
                : 'Add expenses to see top category'
              }
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;