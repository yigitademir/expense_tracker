// ─── Yardımcı Fonksiyonlar ───

// ─── Para Birimi Sistemi ───

const CURRENCIES = {
    CHF: { code: 'CHF', symbol: 'CHF', locale: 'de-CH', name: 'İsviçre Frangı', flag: '🇨🇭' },
    TRY: { code: 'TRY', symbol: '₺', locale: 'tr-TR', name: 'Türk Lirası', flag: '🇹🇷' }
};

const STORAGE_KEY_CURRENCY = 'butce_currency_settings';

// Varsayılan kur (CHF → TRY) — kullanıcı güncelleyebilir
const DEFAULT_RATE = 36.50;

function getCurrencySettings() {
    const stored = localStorage.getItem(STORAGE_KEY_CURRENCY);
    if (stored) return JSON.parse(stored);
    return {
        primary: 'CHF',
        exchangeRate: DEFAULT_RATE, // 1 CHF = X TRY
        lastUpdated: null
    };
}

function saveCurrencySettings(settings) {
    localStorage.setItem(STORAGE_KEY_CURRENCY, JSON.stringify(settings));
}

export function initCurrencySettings() {
    if (!localStorage.getItem(STORAGE_KEY_CURRENCY)) {
        saveCurrencySettings({
            primary: 'CHF',
            exchangeRate: DEFAULT_RATE,
            lastUpdated: null
        });
    }
}

export function getPrimaryCurrency() {
    return getCurrencySettings().primary;
}

export function setPrimaryCurrency(code) {
    const s = getCurrencySettings();
    s.primary = code;
    saveCurrencySettings(s);
}

export function getExchangeRate() {
    return getCurrencySettings().exchangeRate;
}

export function setExchangeRate(rate) {
    const s = getCurrencySettings();
    s.exchangeRate = rate;
    s.lastUpdated = new Date().toISOString();
    saveCurrencySettings(s);
}

export function getCurrencyInfo(code) {
    return CURRENCIES[code] || CURRENCIES.CHF;
}

export function getAllCurrencies() {
    return CURRENCIES;
}

/**
 * Bir tutarı kaynak para biriminden hedef para birimine çevirir
 */
export function convertCurrency(amount, fromCurrency, toCurrency) {
    if (fromCurrency === toCurrency) return amount;
    const rate = getExchangeRate(); // 1 CHF = X TRY
    if (fromCurrency === 'CHF' && toCurrency === 'TRY') {
        return amount * rate;
    }
    if (fromCurrency === 'TRY' && toCurrency === 'CHF') {
        return amount / rate;
    }
    return amount;
}

/**
 * Tutarı birincil para birimine çevirir
 */
export function toPrimary(amount, fromCurrency) {
    return convertCurrency(amount, fromCurrency, getPrimaryCurrency());
}

/**
 * Para formatı — belirtilen para birimine göre
 */
export function formatCurrency(amount, currencyCode) {
    const code = currencyCode || getPrimaryCurrency();
    const info = getCurrencyInfo(code);
    return new Intl.NumberFormat(info.locale, {
        style: 'currency',
        currency: info.code,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(amount);
}

/**
 * Tutarı birincil para birimine çevirip formatla
 */
export function formatAsPrimary(amount, fromCurrency) {
    const primary = getPrimaryCurrency();
    const converted = convertCurrency(amount, fromCurrency || primary, primary);
    return formatCurrency(converted, primary);
}

/**
 * İki para biriminde göster: "CHF 1,500.00  (₺54,750.00)"
 */
export function formatDual(amount, originalCurrency) {
    const primary = getPrimaryCurrency();
    const secondary = primary === 'CHF' ? 'TRY' : 'CHF';
    const primaryAmount = convertCurrency(amount, originalCurrency, primary);
    const secondaryAmount = convertCurrency(amount, originalCurrency, secondary);
    return {
        primary: formatCurrency(primaryAmount, primary),
        secondary: formatCurrency(secondaryAmount, secondary),
        primaryAmount,
        secondaryAmount
    };
}

/**
 * Kısa para formatı (K, M)
 */
export function formatCurrencyShort(amount, currencyCode) {
    const code = currencyCode || getPrimaryCurrency();
    const sym = code === 'CHF' ? 'CHF ' : '₺';
    if (Math.abs(amount) >= 1_000_000) {
        return sym + (amount / 1_000_000).toFixed(1) + 'M';
    }
    if (Math.abs(amount) >= 1_000) {
        return sym + (amount / 1_000).toFixed(1) + 'K';
    }
    return formatCurrency(amount, code);
}

/**
 * Tarih formatı — gg.aa.yyyy
 */
export function formatDate(dateStr) {
    const d = new Date(dateStr);
    return d.toLocaleDateString('tr-TR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
}

/**
 * Tarih formatı — kısa
 */
export function formatDateShort(dateStr) {
    const d = new Date(dateStr);
    return d.toLocaleDateString('tr-TR', {
        day: 'numeric',
        month: 'short'
    });
}

/**
 * Relative zaman
 */
export function timeAgo(dateStr) {
    const now = new Date();
    const d = new Date(dateStr);
    const diff = Math.floor((now - d) / 1000);

    if (diff < 60) return 'Az önce';
    if (diff < 3600) return Math.floor(diff / 60) + ' dk önce';
    if (diff < 86400) return Math.floor(diff / 3600) + ' saat önce';
    if (diff < 2592000) return Math.floor(diff / 86400) + ' gün önce';
    return formatDate(dateStr);
}

/**
 * Bugünün tarihini yyyy-mm-dd formatında
 */
export function todayISO() {
    return new Date().toISOString().split('T')[0];
}

/**
 * Yüzde hesaplama
 */
export function percentage(part, total) {
    if (total === 0) return 0;
    return Math.round((part / total) * 100);
}

/**
 * Renk paleti
 */
export const COLORS = {
    income: '#10b981',
    expense: '#ef4444',
    investment: '#3b82f6',
    debt: '#f59e0b',
    incomeGradient: ['#10b981', '#059669'],
    expenseGradient: ['#ef4444', '#dc2626'],
    investmentGradient: ['#3b82f6', '#2563eb'],
    debtGradient: ['#f59e0b', '#d97706'],
    chartPalette: [
        '#10b981', '#3b82f6', '#f59e0b', '#ef4444',
        '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16',
        '#f97316', '#6366f1'
    ]
};

/**
 * Sayfa tipine göre label
 */
export const TYPE_LABELS = {
    income: 'Gelir',
    expense: 'Gider',
    investment: 'Yatırım',
    debt: 'Borç'
};

/**
 * UUID üretici
 */
export function uid() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}
