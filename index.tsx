import React, { useState, useEffect, useMemo } from 'react';
import { createRoot } from 'react-dom/client';

// --- TYPES & CONSTANTS ---

type Category = 'Food' | 'Transport' | 'Shopping' | 'Bills' | 'Groceries' | 'Entertainment' | 'Health' | 'Travel' | 'Others';
type PaymentMethod = 'UPI' | 'Cash' | 'Debit Card' | 'Credit Card' | 'Cheque' | 'Bank Transfer';

interface Expense {
  id: string;
  amount: number;
  category: Category;
  description: string;
  date: string;
  paymentMethod: PaymentMethod;
  isReceivable: boolean;
  receivableFrom?: string;
}

const CATEGORIES: { name: Category; icon: string; color: string }[] = [
  { name: 'Food', icon: '🍔', color: '#FF6384' },
  { name: 'Transport', icon: '🚗', color: '#36A2EB' },
  { name: 'Shopping', icon: '🛍️', color: '#FFCE56' },
  { name: 'Bills', icon: '🧾', color: '#4BC0C0' },
  { name: 'Groceries', icon: '🛒', color: '#8E44AD' },
  { name: 'Entertainment', icon: '🎬', color: '#F39C12' },
  { name: 'Health', icon: '💊', color: '#E74C3C' },
  { name: 'Travel', icon: '✈️', color: '#3498DB' },
  { name: 'Others', icon: '📦', color: '#95A5A6' },
];

const PAYMENT_METHODS: { name: PaymentMethod; icon: string }[] = [
    { name: 'UPI', icon: '📲' },
    { name: 'Cash', icon: '💵' },
    { name: 'Debit Card', icon: '💳' },
    { name: 'Credit Card', icon: '💳' },
    { name: 'Cheque', icon: '📄' },
    { name: 'Bank Transfer', icon: '🏦' },
];

const PRESET_AMOUNTS = [50, 100, 200, 500];

// --- HELPER FUNCTIONS ---

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

const formatDate = (dateString: string) => {
    // Correctly parse YYYY-MM-DD as a local date
    const parts = dateString.split('-').map(Number);
    const date = new Date(parts[0], parts[1] - 1, parts[2]);
    return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
    });
};


// --- UI COMPONENTS ---

const PieChart = ({ data }: { data: { label: string; value: number; color: string }[] }) => {
  const total = data.reduce((acc, item) => acc + item.value, 0);
  if (total === 0) {
      return <div className="pie-chart-empty">No expenses for this period.</div>;
  }
  let cumulative = 0;
  const segments = data.map(item => {
    const percentage = item.value / total;
    const startAngle = (cumulative / total) * 360;
    cumulative += item.value;
    const endAngle = (cumulative / total) * 360;
    return { ...item, percentage, startAngle, endAngle };
  });

  return (
    <svg viewBox="0 0 100 100" className="pie-chart">
      {segments.map(seg => {
        const x1 = 50 + 50 * Math.cos(Math.PI * 2 * seg.startAngle / 360);
        const y1 = 50 + 50 * Math.sin(Math.PI * 2 * seg.startAngle / 360);
        const x2 = 50 + 50 * Math.cos(Math.PI * 2 * seg.endAngle / 360);
        const y2 = 50 + 50 * Math.sin(Math.PI * 2 * seg.endAngle / 360);
        const largeArcFlag = seg.percentage > 0.5 ? 1 : 0;
        const pathData = `M 50,50 L ${x1},${y1} A 50,50 0 ${largeArcFlag} 1 ${x2},${y2} Z`;
        return <path key={seg.label} d={pathData} fill={seg.color} />;
      })}
    </svg>
  );
};


const AddExpenseModal = ({ onClose, onAddExpense }: { onClose: () => void; onAddExpense: (expense: Omit<Expense, 'id'>) => void; }) => {
  const [amount, setAmount] = useState<number | ''>('');
  const [category, setCategory] = useState<Category>('Others');
  const [description, setDescription] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [isReceivable, setIsReceivable] = useState(false);
  const [receivableFrom, setReceivableFrom] = useState('');
  const [isClosing, setIsClosing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (typeof amount !== 'number' || amount <= 0) {
      setError('Please enter a valid amount.');
      return;
    }

    if (isReceivable && !receivableFrom.trim()) {
      setError("Please enter the name of the person who owes you.");
      return;
    }
    
    setError(null);
    onAddExpense({ amount, category, description, paymentMethod, date, isReceivable, receivableFrom: receivableFrom.trim() });
  };

  const handleClose = () => {
    setIsClosing(true);
    setTimeout(() => {
        onClose();
    }, 300);
  };

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div className={`modal-content ${isClosing ? 'closing' : ''}`} onClick={e => e.stopPropagation()}>
        <h2>Add Transaction</h2>
        <form onSubmit={handleSubmit}>
          <input
            type="number"
            placeholder="₹0.00"
            value={amount}
            onChange={e => {
              setAmount(e.target.value === '' ? '' : parseFloat(e.target.value));
              setError(null);
            }}
            className="amount-input"
            autoFocus
          />
          <div className="preset-amounts">
            {PRESET_AMOUNTS.map(pAmount => (
              <button type="button" key={pAmount} onClick={() => setAmount(a => (typeof a === 'number' ? a : 0) + pAmount)}>
                +{formatCurrency(pAmount)}
              </button>
            ))}
          </div>

          <div className="receivable-toggle">
              <label htmlFor="receivable-checkbox">To be received back?</label>
              <input 
                id="receivable-checkbox"
                type="checkbox" 
                className="toggle-switch"
                checked={isReceivable}
                onChange={(e) => setIsReceivable(e.target.checked)}
              />
          </div>

          {isReceivable && (
            <input
              type="text"
              placeholder="Owed by (Person's Name)"
              value={receivableFrom}
              onChange={e => {
                setReceivableFrom(e.target.value);
                setError(null);
              }}
              className="description-input"
            />
          )}

          <p>Category</p>
          <div className="category-selector">
            {CATEGORIES.map(cat => (
              <button
                type="button"
                key={cat.name}
                className={`category-btn ${category === cat.name ? 'selected' : ''}`}
                onClick={() => setCategory(cat.name)}
                disabled={isReceivable}
              >
                <span className="category-icon">{cat.icon}</span>
                {cat.name}
              </button>
            ))}
          </div>
           <p>Payment Method</p>
          <div className="payment-method-selector">
            {PAYMENT_METHODS.map(method => (
              <button
                type="button"
                key={method.name}
                className={`category-btn ${paymentMethod === method.name ? 'selected' : ''}`}
                onClick={() => setPaymentMethod(method.name)}
              >
                <span className="category-icon">{method.icon}</span>
                {method.name}
              </button>
            ))}
          </div>
          <input
            type="text"
            placeholder="Description (optional)"
            value={description}
            onChange={e => setDescription(e.target.value)}
            className="description-input"
          />
          <input
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            className="date-input"
          />
          
          {error && <div className="error-message">{error}</div>}

          <div className="modal-actions">
            <button type="submit" className="submit-btn">{isReceivable ? 'Add Receivable' : 'Add Expense'}</button>
          </div>
        </form>
      </div>
    </div>
  );
};

const ConfirmationModal = ({ onConfirm, onCancel, message }: { onConfirm: () => void, onCancel: () => void, message: string }) => {
  return (
    <div className="modal-overlay">
      <div className="modal-content confirmation-modal">
        <p>{message}</p>
        <div className="modal-actions">
          <button onClick={onCancel} className="cancel-btn">Cancel</button>
          <button onClick={onConfirm} className="confirm-delete-btn">Confirm Delete</button>
        </div>
      </div>
    </div>
  );
};

// --- MAIN APP COMPONENT ---

const App = () => {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newestExpenseId, setNewestExpenseId] = useState<string | null>(null);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);

  // Load expenses from localStorage on initial render
  useEffect(() => {
    try {
      const storedExpenses = localStorage.getItem('paisaTrackerExpenses');
      if (storedExpenses) {
        setExpenses(JSON.parse(storedExpenses));
      }
    } catch (error) {
      console.error("Failed to load expenses from localStorage:", error);
    }
  }, []);

  // Save expenses to localStorage whenever they change
  useEffect(() => {
    try {
      localStorage.setItem('paisaTrackerExpenses', JSON.stringify(expenses));
    } catch (error) {
      console.error("Failed to save expenses to localStorage:", error);
    }
  }, [expenses]);

  const handleAddExpense = (newExpenseData: Omit<Expense, 'id'>) => {
    const newExpense: Expense = {
      ...newExpenseData,
      id: new Date().toISOString() + Math.random(),
    };
    setNewestExpenseId(newExpense.id);
    setExpenses(prev => [newExpense, ...prev].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
    setIsModalOpen(false);
  };
  
  const handleConfirmDelete = () => {
    if (expenseToDelete) {
        setExpenses(prev => prev.filter(expense => expense.id !== expenseToDelete.id));
        setExpenseToDelete(null);
    }
  };


  const changeMonth = (offset: number) => {
    setCurrentMonth(prev => {
        const newMonth = new Date(prev);
        newMonth.setMonth(newMonth.getMonth() + offset);
        return newMonth;
    });
  };
  
  const filteredExpenses = useMemo(() => {
    return expenses.filter(expense => {
        // FIX: Treat date string as local to avoid timezone issues.
        // '2024-10-26' can be interpreted as UTC midnight, which might be the previous day in local time zones.
        const parts = expense.date.split('-').map(Number);
        const expenseDate = new Date(parts[0], parts[1] - 1, parts[2]);
        
        return expenseDate.getFullYear() === currentMonth.getFullYear() &&
               expenseDate.getMonth() === currentMonth.getMonth();
    });
  }, [expenses, currentMonth]);
  
  const totalSpent = useMemo(() => filteredExpenses.filter(e => !e.isReceivable).reduce((sum, e) => sum + e.amount, 0), [filteredExpenses]);
  
  const categoryTotals = useMemo(() => {
    const totals = new Map<Category, number>();
    for (const category of CATEGORIES) {
        totals.set(category.name, 0);
    }
    for (const expense of filteredExpenses.filter(e => !e.isReceivable)) {
        totals.set(expense.category, (totals.get(expense.category) ?? 0) + expense.amount);
    }
    return Array.from(totals.entries())
      .map(([name, value]) => ({
        label: name,
        value,
        color: CATEGORIES.find(c => c.name === name)?.color ?? '#ccc',
      }))
      .filter(item => item.value > 0);
  }, [filteredExpenses]);

  const outstandingReceivables = useMemo(() => {
    // Note: Receivables are shown across all months, not just the filtered one.
    const receivables = expenses.filter(e => e.isReceivable);
    const totals = new Map<string, number>();
    for (const item of receivables) {
        if (item.receivableFrom) {
            totals.set(item.receivableFrom, (totals.get(item.receivableFrom) ?? 0) + item.amount);
        }
    }
    return Array.from(totals.entries()).map(([name, amount]) => ({name, amount}));
  }, [expenses]);

  return (
    <>
      <style>{`
        :root {
          --primary-color: #4A90E2;
          --secondary-color: #50E3C2;
          --background-color: #f0f2f5;
          --card-background: #ffffff;
          --text-primary: #333;
          --text-secondary: #777;
          --border-radius: 12px;
          --box-shadow: 0 4px 12px rgba(0,0,0,0.08);
          --color-green: #28a745;
          --color-red: #dc3545;
        }
        .app-container {
          max-width: 800px;
          margin: 0 auto;
          padding: 1rem;
          display: flex;
          flex-direction: column;
          gap: 1.5rem;
        }
        header {
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 1rem 0;
          flex-wrap: wrap;
          gap: 1.5rem;
        }
        @media (min-width: 768px) {
            header {
                justify-content: space-between;
                flex-wrap: nowrap;
            }
        }
        header h1 {
          font-size: 1.8rem;
          font-weight: 600;
          color: var(--primary-color);
          margin: 0;
        }
        .month-navigator {
            display: flex;
            align-items: center;
            gap: 0.5rem;
            background: var(--card-background);
            padding: 0.5rem 1rem;
            border-radius: var(--border-radius);
            box-shadow: var(--box-shadow);
        }
        .month-navigator button {
            background: none;
            border: none;
            font-size: 1.5rem;
            cursor: pointer;
            color: var(--primary-color);
            padding: 0 0.5rem;
        }
        .month-navigator span {
            font-weight: 600;
            font-size: 1rem;
            color: var(--text-primary);
            width: 130px;
            text-align: center;
        }
        main {
            display: flex;
            flex-direction: column;
            gap: 1.5rem;
        }
        .card {
          background-color: var(--card-background);
          border-radius: var(--border-radius);
          padding: 1.5rem;
          box-shadow: var(--box-shadow);
        }
        .dashboard-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
          gap: 1.5rem;
        }
        .summary-card h3 {
          margin: 0 0 0.5rem;
          font-size: 1rem;
          color: var(--text-secondary);
          font-weight: 500;
        }
        .summary-card .amount {
          font-size: 2.2rem;
          font-weight: 700;
          color: var(--primary-color);
        }
        .receivables-list {
            list-style: none;
            padding: 0;
            margin: 0;
            max-height: 150px;
            overflow-y: auto;
        }
        .receivables-list li {
            display: flex;
            justify-content: space-between;
            padding: 0.5rem 0;
            border-bottom: 1px solid #eee;
        }
        .receivables-list li:last-child { border-bottom: none; }
        .receivables-list .name { font-weight: 500; }
        .receivables-list .amount { font-weight: 600; color: var(--color-green); }
        .chart-container { display: flex; flex-direction: column; align-items: center; gap: 1rem; }
        .pie-chart { width: 150px; height: 150px; }
        .pie-chart-empty { display: flex; align-items: center; justify-content: center; height: 150px; color: var(--text-secondary); text-align: center; }
        .legend { display: flex; flex-wrap: wrap; justify-content: center; gap: 1rem; list-style: none; padding: 0; margin: 0; }
        .legend li { display: flex; align-items: center; font-size: 0.9rem; }
        .legend .color-box { width: 12px; height: 12px; border-radius: 3px; margin-right: 8px; }
        .recent-transactions h3 { margin: 0 0 1rem; }
        .transaction-list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 1rem; }
        .transaction-item { display: flex; justify-content: space-between; align-items: center; padding: 0.5rem; border-radius: 8px; border-left: 4px solid transparent; }
        .transaction-item.new-item { animation: flash 1s ease-out; }
        .transaction-item.receivable { border-left-color: var(--color-green); background-color: #f0fff4; }
        .transaction-item:not(.receivable) { border-left-color: var(--color-red); }
        @keyframes flash {
            0% { background-color: #e7f1ff; }
            70% { background-color: #e7f1ff; }
            100% { background-color: transparent; }
        }
        .transaction-item .info { display: flex; align-items: center; gap: 1rem; flex-grow: 1; }
        .transaction-item .icon { font-size: 1.5rem; padding: 0.5rem; border-radius: 8px; background-color: var(--background-color); }
        .transaction-item .details { display: flex; flex-direction: column; }
        .transaction-item .category { font-weight: 600; }
        .transaction-item .description { font-size: 0.8rem; color: var(--text-secondary); font-style: italic; }
        .transaction-item .date { font-size: 0.8rem; color: var(--text-secondary); }
        .transaction-item .actions { display: flex; align-items: center; gap: 0.5rem; }
        .transaction-item .amount { font-weight: 600; font-size: 1.1rem; }
        .transaction-item .amount.expense { color: var(--color-red); }
        .transaction-item .amount.receivable { color: var(--color-green); }
        .transaction-item .amount.expense::before { content: '-'; margin-right: 2px; }
        .transaction-item .amount.receivable::before { content: '+'; margin-right: 2px; }
        .delete-btn { background: none; border: none; cursor: pointer; color: var(--text-secondary); font-size: 1rem; padding: 0.5rem; border-radius: 50%; }
        .delete-btn:hover { background-color: #f1f1f1; color: var(--color-red); }
        .empty-state { padding: 2rem 1rem; text-align: center; color: var(--text-secondary); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.5rem; min-height: 150px; }
        .empty-state-icon { font-size: 2.5rem; line-height: 1; margin-bottom: 0.5rem; opacity: 0.7; }
        .empty-state h4 { margin: 0; font-size: 1.1rem; font-weight: 600; color: var(--text-primary); }
        .empty-state p { margin: 0; max-width: 250px; }
        .fab { position: fixed; bottom: 2rem; right: 2rem; width: 60px; height: 60px; border-radius: 50%; background-color: var(--primary-color); color: white; border: none; font-size: 2.5rem; display: flex; justify-content: center; align-items: center; box-shadow: 0 8px 16px rgba(0,0,0,0.2); cursor: pointer; transition: transform 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275), background-color 0.2s ease-in-out; }
        .fab:hover { transform: scale(1.1) rotate(90deg); background-color: #367cce; }

        /* Modal Styles */
        .modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.6); display: flex; justify-content: center; align-items: center; z-index: 1000; }
        .modal-content { background: var(--card-background); padding: 2rem; border-radius: var(--border-radius); width: 90%; max-width: 450px; animation: slideUp 0.3s ease-out forwards; max-height: 90vh; overflow-y: auto; }
        .modal-content.closing { animation: slideDown 0.3s ease-in forwards; }
        @media (max-width: 480px) {
          .modal-content { padding: 1.5rem 1rem; }
          .category-btn { padding: 0.5rem 0.2rem; font-size: 0.7rem; }
          .category-icon { font-size: 1.1rem; }
          .month-navigator span { width: auto; }
        }
        @keyframes slideUp { from { transform: translateY(30px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        @keyframes slideDown { from { transform: translateY(0); opacity: 1; } to { transform: translateY(30px); opacity: 0; } }
        .modal-content h2 { margin-top: 0; text-align: center; }
        .modal-content form { display: flex; flex-direction: column; gap: 1rem; }
        .modal-content p { margin: 0.5rem 0 0.5rem; font-weight: 500; color: var(--text-secondary); font-size: 0.9rem; }
        .amount-input, .description-input, .date-input { width: 100%; padding: 0.8rem; border: 1px solid #ddd; border-radius: 8px; font-size: 1rem; box-sizing: border-box; font-family: 'Poppins', sans-serif; }
        .amount-input { font-size: 1.8rem; text-align: center; font-weight: bold; }
        .preset-amounts { display: flex; gap: 0.5rem; flex-wrap: wrap; }
        .preset-amounts button { flex: 1 1 0; padding: 0.6rem 0.2rem; background: #e9ecef; border: 1px solid #ced4da; border-radius: 8px; cursor: pointer; color: var(--text-primary); font-weight: 500; font-size: 0.8rem; }
        .category-selector, .payment-method-selector { display: grid; grid-template-columns: repeat(auto-fill, minmax(80px, 1fr)); gap: 0.5rem; }
        .category-btn { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.25rem; padding: 0.6rem 0.5rem; background: transparent; border: 1px solid #ddd; border-radius: 8px; cursor: pointer; transition: all 0.2s; color: var(--text-primary); font-weight: 500; font-size: 0.75rem; text-align: center; min-height: 60px; }
        .category-btn.selected { border-color: var(--primary-color); background-color: #e7f1ff; }
        .category-btn:disabled { background-color: #f8f9fa; cursor: not-allowed; opacity: 0.6; }
        .category-icon { font-size: 1.3rem; margin-bottom: 0.1rem; }
        .receivable-toggle { display: flex; align-items: center; justify-content: space-between; padding: 0.8rem; background: #f8f9fa; border-radius: 8px; margin: 0.5rem 0; }
        .receivable-toggle label { font-weight: 500; color: var(--text-primary); }
        .toggle-switch { position: relative; display: inline-block; width: 50px; height: 28px; cursor: pointer; -webkit-appearance: none; appearance: none; background-color: #ccc; border-radius: 28px; transition: background-color 0.3s; }
        .toggle-switch:checked { background-color: var(--primary-color); }
        .toggle-switch::before { content: ""; position: absolute; top: 4px; left: 4px; width: 20px; height: 20px; background-color: white; border-radius: 50%; transition: transform 0.3s; }
        .toggle-switch:checked::before { transform: translateX(22px); }
        .modal-actions { display: flex; gap: 1rem; align-items: center; margin-top: 1rem; }
        .submit-btn { flex-grow: 1; padding: 0.8rem 1.5rem; background-color: var(--primary-color); color: white; border: none; border-radius: 8px; font-size: 1rem; cursor: pointer; }
        .confirmation-modal { max-width: 350px; }
        .confirmation-modal p { text-align: center; font-size: 1.1rem; margin-bottom: 1.5rem; }
        .cancel-btn, .confirm-delete-btn { flex: 1; padding: 0.8rem; border-radius: 8px; font-size: 1rem; cursor: pointer; font-weight: 600; }
        .cancel-btn { background-color: #eee; border: 1px solid #ddd; color: var(--text-primary); }
        .confirm-delete-btn { background-color: var(--color-red); border: none; color: white; }
        .error-message {
          color: var(--color-red);
          background-color: #fdeaea;
          border: 1px solid var(--color-red);
          border-radius: 8px;
          padding: 0.8rem;
          text-align: center;
          font-size: 0.9rem;
          font-weight: 500;
        }
      `}</style>
      <div className="app-container">
        <header>
          <h1>Paisa Tracker</h1>
          <div className="month-navigator">
            <button onClick={() => changeMonth(-1)} aria-label="Previous month">&lt;</button>
            <span>{currentMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}</span>
            <button onClick={() => changeMonth(1)} aria-label="Next month">&gt;</button>
          </div>
        </header>

        <main>
          <div className="dashboard-grid">
            <div className="card summary-card">
              <h3>Total Spent (This Month)</h3>
              <p className="amount">{formatCurrency(totalSpent)}</p>
            </div>
            {outstandingReceivables.length > 0 && (
              <div className="card summary-card">
                <h3>Outstanding Receivables</h3>
                <ul className="receivables-list">
                    {outstandingReceivables.map(item => (
                        <li key={item.name}>
                            <span className="name">{item.name}</span>
                            <span className="amount">{formatCurrency(item.amount)}</span>
                        </li>
                    ))}
                </ul>
              </div>
            )}
            <div className="card chart-container">
              <PieChart data={categoryTotals} />
              <ul className="legend">
                {categoryTotals.map(item => (
                  <li key={item.label}>
                    <span className="color-box" style={{ backgroundColor: item.color }}></span>
                    {item.label}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="card recent-transactions">
            <h3>Recent Transactions</h3>
            {filteredExpenses.length > 0 ? (
                <ul className="transaction-list">
                {filteredExpenses.map(expense => {
                  const category = CATEGORIES.find(c => c.name === expense.category);
                  return (
                    <li 
                      key={expense.id} 
                      className={`transaction-item ${newestExpenseId === expense.id ? 'new-item' : ''} ${expense.isReceivable ? 'receivable' : ''}`}
                      onAnimationEnd={() => {
                        if (newestExpenseId === expense.id) {
                            setNewestExpenseId(null);
                        }
                      }}
                    >
                      <div className="info">
                        <div className="icon">{expense.isReceivable ? '📥' : category?.icon}</div>
                        <div className="details">
                          <span className="category">{expense.isReceivable ? `Owed by: ${expense.receivableFrom}` : expense.category}</span>
                          {expense.description && <span className="description">{expense.description}</span>}
                          <span className="date">
                            {formatDate(expense.date)} &bull; {expense.paymentMethod}
                          </span>
                        </div>
                      </div>
                      <div className="actions">
                        <div className={`amount ${expense.isReceivable ? 'receivable' : 'expense'}`}>{formatCurrency(expense.amount)}</div>
                        <button className="delete-btn" onClick={() => setExpenseToDelete(expense)} aria-label="Delete transaction">
                            🗑️
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
                <div className="empty-state">
                  <div className="empty-state-icon">📝</div>
                  <h4>No Transactions Recorded</h4>
                  <p>Tap the '+' button below to add your first expense or receivable for this month.</p>
                </div>
            )}
          </div>
        </main>

        <button className="fab" onClick={() => setIsModalOpen(true)} aria-label="Add new transaction">
          +
        </button>

        {isModalOpen && <AddExpenseModal onClose={() => setIsModalOpen(false)} onAddExpense={handleAddExpense} />}
        {expenseToDelete && (
            <ConfirmationModal
                message="Are you sure you want to permanently delete this transaction?"
                onConfirm={handleConfirmDelete}
                onCancel={() => setExpenseToDelete(null)}
            />
        )}
      </div>
    </>
  );
};

const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(<App />);
}
