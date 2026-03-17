// ─── Veri Modeli & localStorage Yönetimi ───
import { toPrimary, getPrimaryCurrency } from './utils.js';

const STORAGE_KEYS = {
    income: 'butce_income',
    expense: 'butce_expense',
    fixedExpense: 'butce_fixed_expense',
    investment: 'butce_investment',
    debt: 'butce_debt',
    categories: 'butce_categories',
    settings: 'butce_settings'
};

const DEFAULT_CATEGORIES = {
    income: [
        { id: 'salary', name: 'Maaş', icon: '💼' },
        { id: 'freelance', name: 'Freelance / Ek İş', icon: '💻' },
        { id: 'rental', name: 'Kira Geliri', icon: '🏠' },
        { id: 'dividend', name: 'Faiz / Temettü', icon: '📊' },
        { id: 'gift', name: 'Hediye / Diğer', icon: '🎁' }
    ],
    expense: [
        { id: 'housing', name: 'Konut', icon: '🏠' },
        { id: 'bills', name: 'Faturalar', icon: '📄' },
        { id: 'grocery', name: 'Market / Gıda', icon: '🛒' },
        { id: 'transport', name: 'Ulaşım', icon: '🚗' },
        { id: 'health', name: 'Sağlık', icon: '🏥' },
        { id: 'education', name: 'Eğitim', icon: '📚' },
        { id: 'entertainment', name: 'Eğlence', icon: '🎬' },
        { id: 'clothing', name: 'Giyim', icon: '👕' },
        { id: 'subscriptions', name: 'Abonelikler', icon: '📱' },
        { id: 'other_expense', name: 'Diğer', icon: '📦' }
    ],
    investment: [
        { id: 'stock', name: 'Hisse Senedi', icon: '📈' },
        { id: 'fund', name: 'Fon (BYF / Yatırım Fonu)', icon: '🏛️' },
        { id: 'gold', name: 'Altın', icon: '🥇' },
        { id: 'forex', name: 'Döviz', icon: '💱' },
        { id: 'crypto', name: 'Kripto', icon: '₿' },
        { id: 'realestate', name: 'Gayrimenkul', icon: '🏗️' },
        { id: 'other_invest', name: 'Diğer', icon: '📦' }
    ],
    debt: [
        { id: 'credit_card', name: 'Kredi Kartı', icon: '💳' },
        { id: 'personal_loan', name: 'İhtiyaç Kredisi', icon: '🏦' },
        { id: 'mortgage', name: 'Konut Kredisi', icon: '🏠' },
        { id: 'car_loan', name: 'Taşıt Kredisi', icon: '🚗' },
        { id: 'student_loan', name: 'Öğrenci Kredisi', icon: '🎓' },
        { id: 'personal_debt', name: 'Kişisel Borç', icon: '🤝' },
        { id: 'other_debt', name: 'Diğer', icon: '📦' }
    ]
};

// ─── Kategori Yönetimi ───

export function getCategories(type) {
    const stored = localStorage.getItem(STORAGE_KEYS.categories);
    if (stored) {
        const all = JSON.parse(stored);
        if (all[type]) return all[type];
    }
    return DEFAULT_CATEGORIES[type] || [];
}

export function getAllCategories() {
    const stored = localStorage.getItem(STORAGE_KEYS.categories);
    if (stored) return JSON.parse(stored);
    return { ...DEFAULT_CATEGORIES };
}

function saveAllCategories(categories) {
    localStorage.setItem(STORAGE_KEYS.categories, JSON.stringify(categories));
}

export function initCategories() {
    const stored = localStorage.getItem(STORAGE_KEYS.categories);
    if (!stored) {
        saveAllCategories({ ...DEFAULT_CATEGORIES });
    }
}

export function addCategory(type, name, icon = '📌') {
    const all = getAllCategories();
    const id = 'custom_' + Date.now();
    all[type].push({ id, name, icon });
    saveAllCategories(all);
    return id;
}

export function removeCategory(type, categoryId) {
    const all = getAllCategories();
    all[type] = all[type].filter(c => c.id !== categoryId);
    saveAllCategories(all);
}

export function renameCategory(type, categoryId, newName) {
    const all = getAllCategories();
    const cat = all[type].find(c => c.id === categoryId);
    if (cat) cat.name = newName;
    saveAllCategories(all);
}

export function updateCategoryIcon(type, categoryId, newIcon) {
    const all = getAllCategories();
    const cat = all[type].find(c => c.id === categoryId);
    if (cat) cat.icon = newIcon;
    saveAllCategories(all);
}

// ─── Kayıt (Record) CRUD ───

export function getRecords(type) {
    const data = localStorage.getItem(STORAGE_KEYS[type]);
    return data ? JSON.parse(data) : [];
}

function saveRecords(type, records) {
    localStorage.setItem(STORAGE_KEYS[type], JSON.stringify(records));
}

export function addRecord(type, record) {
    const records = getRecords(type);
    const newRecord = {
        id: 'rec_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
        createdAt: new Date().toISOString(),
        currency: record.currency || getPrimaryCurrency(),
        ...record
    };
    records.push(newRecord);
    saveRecords(type, records);
    return newRecord;
}

export function updateRecord(type, id, updates) {
    const records = getRecords(type);
    const idx = records.findIndex(r => r.id === id);
    if (idx !== -1) {
        records[idx] = { ...records[idx], ...updates };
        saveRecords(type, records);
        return records[idx];
    }
    return null;
}

export function deleteRecord(type, id) {
    const records = getRecords(type);
    saveRecords(type, records.filter(r => r.id !== id));
}

// ─── Sabit Giderler ───

export function getFixedExpenses() {
    return getRecords('fixedExpense');
}

export function addFixedExpense(record) {
    return addRecord('fixedExpense', {
        active: true,
        startDate: record.startDate || new Date().toISOString().split('T')[0],
        ...record
    });
}

export function updateFixedExpense(id, updates) {
    return updateRecord('fixedExpense', id, updates);
}

export function deleteFixedExpense(id) {
    deleteRecord('fixedExpense', id);
}

function isFixedExpenseActiveForMonth(record, year, month) {
    if (record.active === false) return false;
    if (!record.startDate) return true;

    const start = new Date(record.startDate);
    if (Number.isNaN(start.getTime())) return true;

    const startMonth = new Date(start.getFullYear(), start.getMonth(), 1).getTime();
    const targetMonth = new Date(year, month, 1).getTime();
    return startMonth <= targetMonth;
}

export function getMonthlyFixedExpenseTotal(year, month) {
    const pc = getPrimaryCurrency();
    return getFixedExpenses()
        .filter(r => isFixedExpenseActiveForMonth(r, year, month))
        .reduce((sum, r) => {
            const amt = parseFloat(r.amount) || 0;
            return sum + toPrimary(amt, r.currency || pc);
        }, 0);
}

// ─── Toplu İstatistik Hesapları ───

export function getTotalByType(type) {
    return getRecords(type).reduce((sum, r) => {
        const amt = parseFloat(r.amount) || 0;
        return sum + toPrimary(amt, r.currency || getPrimaryCurrency());
    }, 0);
}

export function getTotalByCategory(type, categoryId) {
    return getRecords(type)
        .filter(r => r.categoryId === categoryId)
        .reduce((sum, r) => {
            const amt = parseFloat(r.amount) || 0;
            return sum + toPrimary(amt, r.currency || getPrimaryCurrency());
        }, 0);
}

export function getMonthlyRecords(type, year, month) {
    return getRecords(type).filter(r => {
        const d = new Date(r.date);
        return d.getFullYear() === year && d.getMonth() === month;
    });
}

export function getMonthlyTotal(type, year, month) {
    return getMonthlyRecords(type, year, month)
        .reduce((sum, r) => {
            const amt = parseFloat(r.amount) || 0;
            return sum + toPrimary(amt, r.currency || getPrimaryCurrency());
        }, 0);
}

export function getCategoryBreakdown(type) {
    const records = getRecords(type);
    const categories = getCategories(type);
    const allRecords = (
        type === 'expense'
            ? [...records, ...getFixedExpenses().filter(r => r.active !== false)]
            : records
    );

    return categories.map(cat => ({
        ...cat,
        total: allRecords
            .filter(r => r.categoryId === cat.id)
            .reduce((sum, r) => {
                const amt = parseFloat(r.amount) || 0;
                return sum + toPrimary(amt, r.currency || getPrimaryCurrency());
            }, 0)
    }));
}

// ─── Net Değer Hesabı ───

export function getNetWorth() {
    const totalIncome = getTotalByType('income');
    const totalExpense = getTotalByType('expense');
    const totalInvestment = getTotalByType('investment');
    const totalDebt = getTotalByType('debt');
    return (totalIncome - totalExpense) + totalInvestment - totalDebt;
}

export function getFinancialSummary() {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const monthlyFixedExpense = getMonthlyFixedExpenseTotal(year, month);
    const monthlyExpense = getMonthlyTotal('expense', year, month);
    const monthlyExpenseWithFixed = monthlyExpense + monthlyFixedExpense;

    return {
        totalIncome: getTotalByType('income'),
        totalExpense: getTotalByType('expense'),
        totalInvestment: getTotalByType('investment'),
        totalDebt: getTotalByType('debt'),
        monthlyIncome: getMonthlyTotal('income', year, month),
        monthlyExpense,
        monthlyFixedExpense,
        monthlyExpenseWithFixed,
        netWorth: getNetWorth(),
        savingsRate: (() => {
            const inc = getMonthlyTotal('income', year, month);
            const exp = monthlyExpenseWithFixed;
            return inc > 0 ? ((inc - exp) / inc * 100) : 0;
        })()
    };
}

// ─── Aylık Trend Verisi (Son 6 Ay) ───

export function getMonthlyTrend(months = 6) {
    const result = [];
    const now = new Date();
    for (let i = months - 1; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const year = d.getFullYear();
        const month = d.getMonth();
        result.push({
            label: d.toLocaleDateString('tr-TR', { month: 'short', year: '2-digit' }),
            income: getMonthlyTotal('income', year, month),
            expense: getMonthlyTotal('expense', year, month) + getMonthlyFixedExpenseTotal(year, month)
        });
    }
    return result;
}
