// State variables
let transactions = [];
let currentCurrency = localStorage.getItem('currency') || 'USD';
let currentTheme = localStorage.getItem('theme') || 'light';

// DOM Elements
const currencySelectEl = document.getElementById('currency-select');
const themeToggleBtn = document.getElementById('theme-toggle');
const balanceEl = document.getElementById('balance-amount');
const incomeEl = document.getElementById('income-amount');
const expenseEl = document.getElementById('expense-amount');
const transactionListEl = document.getElementById('transaction-list');
const form = document.getElementById('transaction-form');
const typeEl = document.getElementById('type');
const dateEl = document.getElementById('date');
const categoryEl = document.getElementById('category');
const amountEl = document.getElementById('amount');
const descriptionEl = document.getElementById('description');
const editIndexEl = document.getElementById('edit-index');
const submitBtn = document.getElementById('submit-btn');
const cancelEditBtn = document.getElementById('cancel-edit-btn');
const filterCategoryEl = document.getElementById('filter-category');

// Currency Formatter
const formatCurrency = (amount) => {
    let locale = 'en-US';
    if (currentCurrency === 'EUR') locale = 'de-DE';
    if (currentCurrency === 'GBP') locale = 'en-GB';
    if (currentCurrency === 'INR') locale = 'en-IN';
    if (currentCurrency === 'JPY') locale = 'ja-JP';
    if (currentCurrency === 'CAD') locale = 'en-CA';
    if (currentCurrency === 'AUD') locale = 'en-AU';

    return new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: currentCurrency
    }).format(amount);
};

// Initialize App
const init = () => {
    // Set default date to today
    dateEl.valueAsDate = new Date();

    if (currencySelectEl) {
        currencySelectEl.value = currentCurrency;
    }

    applyTheme(currentTheme);

    const storedTransactions = localStorage.getItem('transactions');
    if (storedTransactions) {
        transactions = JSON.parse(storedTransactions);
    }

    updateUI();
};

// Update UI (Cards and List)
const updateUI = () => {
    updateSummaryCards();
    renderTransactions();
};

// Update Summary Cards
const updateSummaryCards = () => {
    const amounts = transactions.map(t => ({ type: t.type, amount: t.amount }));
    
    const totalIncome = amounts
        .filter(item => item.type === 'income')
        .reduce((acc, item) => (acc += item.amount), 0);
        
    const totalExpense = amounts
        .filter(item => item.type === 'expense')
        .reduce((acc, item) => (acc += item.amount), 0);
        
    const balance = totalIncome - totalExpense;

    balanceEl.innerText = formatCurrency(balance);
    incomeEl.innerText = formatCurrency(totalIncome);
    expenseEl.innerText = formatCurrency(totalExpense);
};

// Render Transactions to DOM
const renderTransactions = () => {
    transactionListEl.innerHTML = '';
    
    const filterValue = filterCategoryEl.value;
    
    let filteredTransactions = transactions;
    if (filterValue !== 'All') {
        filteredTransactions = transactions.filter(t => t.category === filterValue);
    }
    
    // Sort by date (descending)
    filteredTransactions.sort((a, b) => new Date(b.date) - new Date(a.date));

    if (filteredTransactions.length === 0) {
        transactionListEl.innerHTML = '<li class="empty-state">No transactions found.</li>';
        return;
    }

    filteredTransactions.forEach((transaction) => {
        const sign = transaction.type === 'income' ? '+' : '-';
        const item = document.createElement('li');
        
        item.classList.add('transaction-item', transaction.type);
        
        item.innerHTML = `
            <div class="transaction-info">
                <div class="transaction-header">
                    <span class="transaction-category">${transaction.category}</span>
                    <span class="transaction-date">${new Date(transaction.date).toLocaleDateString()}</span>
                </div>
                <div class="transaction-details">
                    <span class="transaction-description">${transaction.description}</span>
                    <span class="transaction-amount">${sign}${formatCurrency(transaction.amount)}</span>
                </div>
            </div>
            <div class="transaction-actions">
                <button class="action-btn edit-btn" onclick="editTransaction('${transaction.id}')"><i class="fas fa-edit"></i></button>
                <button class="action-btn delete-btn" onclick="deleteTransaction('${transaction.id}')"><i class="fas fa-trash"></i></button>
            </div>
        `;
        
        transactionListEl.appendChild(item);
    });
};

// Add or Update Transaction
const addTransaction = (e) => {
    e.preventDefault();

    if (amountEl.value.trim() === '' || dateEl.value.trim() === '') {
        alert('Please fill out amount and date');
        return;
    }

    const newTransaction = {
        id: editIndexEl.value !== '-1' ? editIndexEl.value : generateID(),
        type: typeEl.value,
        date: dateEl.value,
        category: categoryEl.value,
        amount: +amountEl.value,
        description: descriptionEl.value.trim()
    };

    if (editIndexEl.value !== '-1') {
        // Editing existing
        const index = transactions.findIndex(t => t.id === editIndexEl.value);
        if (index !== -1) {
            transactions[index] = newTransaction;
        }
        resetForm();
    } else {
        // Adding new
        transactions.push(newTransaction);
    }

    updateLocalStorage();
    updateUI();
    form.reset();
    dateEl.valueAsDate = new Date(); // Reset date to today after submit
    
    // trigger change to re-populate categories based on the default Type (expense)
    typeEl.dispatchEvent(new Event('change'));
};

// Generate Random ID
const generateID = () => {
    return Math.floor(Math.random() * 100000000).toString();
};

// Delete Transaction
const deleteTransaction = (id) => {
    if(confirm('Are you sure you want to delete this transaction?')) {
        transactions = transactions.filter(transaction => transaction.id !== id);
        updateLocalStorage();
        updateUI();
        
        // If we delete the transaction we are currently editing, reset the form
        if (editIndexEl.value === id) {
            resetForm();
            form.reset();
            dateEl.valueAsDate = new Date();
            typeEl.dispatchEvent(new Event('change'));
        }
    }
};

// Edit Transaction
const editTransaction = (id) => {
    const transaction = transactions.find(t => t.id === id);
    if (!transaction) return;

    typeEl.value = transaction.type;
    // Trigger change event to populate correct categories before setting the value
    typeEl.dispatchEvent(new Event('change'));
    
    dateEl.value = transaction.date;
    categoryEl.value = transaction.category;
    amountEl.value = transaction.amount;
    descriptionEl.value = transaction.description;
    
    editIndexEl.value = transaction.id;
    
    submitBtn.innerText = 'Update Transaction';
    cancelEditBtn.classList.remove('hidden');
    
    // Scroll to form
    document.querySelector('.add-transaction').scrollIntoView({ behavior: 'smooth' });
};

// Reset Form State
const resetForm = () => {
    editIndexEl.value = '-1';
    submitBtn.innerText = 'Add Transaction';
    cancelEditBtn.classList.add('hidden');
};

// Update Local Storage
const updateLocalStorage = () => {
    localStorage.setItem('transactions', JSON.stringify(transactions));
};

// Event Listeners
form.addEventListener('submit', addTransaction);

cancelEditBtn.addEventListener('click', () => {
    resetForm();
    form.reset();
    dateEl.valueAsDate = new Date();
    typeEl.dispatchEvent(new Event('change'));
});

filterCategoryEl.addEventListener('change', renderTransactions);

// Change categories based on Income/Expense type
typeEl.addEventListener('change', (e) => {
    const type = e.target.value;
    categoryEl.innerHTML = '';
    
    let options = [];
    if (type === 'income') {
        options = ['Salary', 'Freelance', 'Investments', 'Gifts', 'Other'];
    } else {
        options = ['Food', 'Transportation', 'Utilities', 'Entertainment', 'Shopping', 'Health', 'Other'];
    }
    
    options.forEach(opt => {
        const optionEl = document.createElement('option');
        optionEl.value = opt;
        optionEl.innerText = opt;
        categoryEl.appendChild(optionEl);
    });
});

// Trigger initial category load based on default select value
typeEl.dispatchEvent(new Event('change'));

if (currencySelectEl) {
    currencySelectEl.addEventListener('change', (e) => {
        currentCurrency = e.target.value;
        localStorage.setItem('currency', currentCurrency);
        updateUI();
    });
}

// Theme Logic
const applyTheme = (theme) => {
    document.documentElement.setAttribute('data-theme', theme);
    const icon = themeToggleBtn.querySelector('i');
    if (theme === 'dark') {
        icon.classList.remove('fa-moon');
        icon.classList.add('fa-sun');
    } else {
        icon.classList.remove('fa-sun');
        icon.classList.add('fa-moon');
    }
};

if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
        currentTheme = currentTheme === 'light' ? 'dark' : 'light';
        localStorage.setItem('theme', currentTheme);
        applyTheme(currentTheme);
    });
}

// Initialize
init();
