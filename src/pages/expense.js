// ─── Gider Sayfası ───
import {
  getRecords,
  getCategories,
  addRecord,
  updateRecord,
  deleteRecord,
  getCategoryBreakdown,
  getFixedExpenses,
  addFixedExpense,
  updateFixedExpense,
  deleteFixedExpense
} from '../store.js';
import { formatCurrency, formatDate, getPrimaryCurrency, convertCurrency, COLORS } from '../utils.js';
import { openModal } from '../components/modal.js';
import { createDoughnutChart } from '../components/chart.js';

function currencySelector(id = 'modal-currency', selectedCurrency = null) {
  const pc = getPrimaryCurrency();
  const selected = selectedCurrency || pc;
  return `
    <div class="form-group">
      <label class="form-label">Para Birimi</label>
      <select class="form-select" id="${id}">
        <option value="CHF" ${selected === 'CHF' ? 'selected' : ''}>🇨🇭 CHF — İsviçre Frangı</option>
        <option value="TRY" ${selected === 'TRY' ? 'selected' : ''}>🇹🇷 TRY — Türk Lirası</option>
      </select>
    </div>
  `;
}

export function renderExpense(container) {
  const monthlyRecords = getRecords('expense').sort((a, b) => new Date(b.date) - new Date(a.date));
  const fixedRecords = getFixedExpenses().sort((a, b) => new Date(b.createdAt || b.startDate || 0) - new Date(a.createdAt || a.startDate || 0));
  const categories = getCategories('expense');
  const pc = getPrimaryCurrency();

  const monthlyTotal = monthlyRecords.reduce((sum, r) => {
    const amt = parseFloat(r.amount) || 0;
    return sum + convertCurrency(amt, r.currency || pc, pc);
  }, 0);

  const fixedTotal = fixedRecords
    .filter(r => r.active !== false)
    .reduce((sum, r) => {
      const amt = parseFloat(r.amount) || 0;
      return sum + convertCurrency(amt, r.currency || pc, pc);
    }, 0);

  const projectedMonthlyTotal = monthlyTotal + fixedTotal;

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h2 class="page-title">💸 Gider</h2>
        <p class="page-subtitle">
          Bu ay girilen: <strong style="color: var(--color-expense)">${formatCurrency(monthlyTotal, pc)}</strong>
          · Sabit gider: <strong style="color: var(--color-expense)">${formatCurrency(fixedTotal, pc)}</strong>
          · Aylık toplam: <strong style="color: var(--color-expense)">${formatCurrency(projectedMonthlyTotal, pc)}</strong>
        </p>
      </div>
      <div class="header-actions">
        <button class="btn btn-secondary" id="add-fixed-expense-btn">+ Sabit Gider</button>
        <button class="btn btn-expense" id="add-expense-btn">+ Yeni Gider</button>
      </div>
    </div>

    <div class="records-section" style="margin-bottom: 20px;">
      <div class="records-header">
        <div class="records-title">Sabit Giderler (${fixedRecords.length})</div>
      </div>
      <div class="record-list">
        ${fixedRecords.length === 0 ? `
          <div class="empty-state">
            <div class="empty-state-icon">🏠</div>
            <div class="empty-state-text">Henüz sabit gider yok</div>
            <div class="empty-state-sub">Kira, fitness, fatura gibi aylık tekrar eden giderleri ekleyin</div>
          </div>
        ` : fixedRecords.map(r => {
    const cat = categories.find(c => c.id === r.categoryId);
    const cur = r.currency || pc;
    const flag = cur === 'CHF' ? '🇨🇭' : '🇹🇷';
    const statusLabel = r.active === false ? 'Pasif' : 'Aktif';
    const startText = r.startDate ? formatDate(r.startDate) : '-';

    return `
            <div class="record-item">
              <div class="record-icon expense">${cat ? cat.icon : '📌'}</div>
              <div class="record-info">
                <div class="record-name">${r.description || 'Sabit Gider'} <span class="record-tag">Sabit</span></div>
                <div class="record-category">${cat ? cat.name : 'Kategori yok'} · ${flag} ${cur} · Başlangıç: ${startText} · ${statusLabel}</div>
              </div>
              <div class="record-amount expense">-${formatCurrency(r.amount, cur)}</div>
              <div class="record-actions visible-actions">
                <button class="record-edit edit-fixed-btn" data-id="${r.id}" data-tooltip="Düzenle">✏️</button>
                <button class="record-delete delete-fixed-btn" data-id="${r.id}" data-tooltip="Sil">🗑️</button>
              </div>
            </div>
          `;
  }).join('')}
      </div>
    </div>

    ${monthlyRecords.length > 0 || fixedRecords.length > 0 ? `
    <div class="charts-grid" style="margin-bottom: 20px;">
      <div class="card chart-card">
        <div class="chart-title">Gider Dağılımı (Sabit + Normal)</div>
        <div class="chart-wrapper" style="height: 220px;">
          <canvas id="chart-expense-page-breakdown"></canvas>
        </div>
        <div id="expense-page-legend" class="legend-list"></div>
      </div>
    </div>
    ` : ''}

    <div class="records-section">
      <div class="records-header">
        <div class="records-title">Aylık Gider Kayıtları (${monthlyRecords.length})</div>
      </div>
      <div class="record-list">
        ${monthlyRecords.length === 0 ? `
          <div class="empty-state">
            <div class="empty-state-icon">💸</div>
            <div class="empty-state-text">Henüz gider kaydı yok</div>
            <div class="empty-state-sub">Başlamak için "Yeni Gider" butonuna tıklayın</div>
          </div>
        ` : monthlyRecords.map(r => {
    const cat = categories.find(c => c.id === r.categoryId);
    const cur = r.currency || pc;
    const flag = cur === 'CHF' ? '🇨🇭' : '🇹🇷';
    return `
            <div class="record-item">
              <div class="record-icon expense">${cat ? cat.icon : '💸'}</div>
              <div class="record-info">
                <div class="record-name">${r.description || 'Gider'}</div>
                <div class="record-category">${cat ? cat.name : 'Kategori yok'} · ${flag} ${cur}</div>
              </div>
              <div class="record-date">${formatDate(r.date)}</div>
              <div class="record-amount expense">-${formatCurrency(r.amount, cur)}</div>
              <div class="record-actions visible-actions">
                <button class="record-edit edit-record-btn" data-id="${r.id}" data-tooltip="Düzenle">✏️</button>
                <button class="record-delete delete-record-btn" data-id="${r.id}" data-tooltip="Sil">🗑️</button>
              </div>
            </div>
          `;
  }).join('')}
      </div>
    </div>
  `;

  if (monthlyRecords.length > 0 || fixedRecords.length > 0) renderExpenseChart();

  document.getElementById('add-expense-btn').addEventListener('click', () => showAddExpenseModal(container));
  document.getElementById('add-fixed-expense-btn').addEventListener('click', () => showAddFixedExpenseModal(container));

  document.querySelectorAll('.edit-record-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const record = monthlyRecords.find(r => r.id === btn.dataset.id);
      if (record) showEditExpenseModal(container, record);
    });
  });

  document.querySelectorAll('.delete-record-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      showDeleteModal('gider kaydı', () => {
        deleteRecord('expense', btn.dataset.id);
        renderExpense(container);
      });
    });
  });

  document.querySelectorAll('.edit-fixed-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const record = fixedRecords.find(r => r.id === btn.dataset.id);
      if (record) showEditFixedExpenseModal(container, record);
    });
  });

  document.querySelectorAll('.delete-fixed-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      showDeleteModal('sabit gider', () => {
        deleteFixedExpense(btn.dataset.id);
        renderExpense(container);
      });
    });
  });
}

function renderExpenseChart() {
  const breakdown = getCategoryBreakdown('expense').filter(c => c.total > 0);
  if (breakdown.length === 0) return;
  const pc = getPrimaryCurrency();

  createDoughnutChart('chart-expense-page-breakdown',
    breakdown.map(c => c.name),
    breakdown.map(c => c.total),
    COLORS.chartPalette.slice(0, breakdown.length)
  );

  const legendEl = document.getElementById('expense-page-legend');
  if (legendEl) {
    legendEl.innerHTML = breakdown.map((c, i) => `
      <div class="legend-item">
        <span class="legend-dot" style="background: ${COLORS.chartPalette[i]}"></span>
        <span class="legend-name">${c.icon} ${c.name}</span>
        <span class="legend-value">${formatCurrency(c.total, pc)}</span>
      </div>
    `).join('');
  }
}

function expenseFormBody({ categories, today, record = null, modalPrefix = 'modal' }) {
  const value = record || {};
  return `
    <div class="form-group">
      <label class="form-label">Kategori</label>
      <select class="form-select" id="${modalPrefix}-category">
        ${categories.map(c => `<option value="${c.id}" ${value.categoryId === c.id ? 'selected' : ''}>${c.icon} ${c.name}</option>`).join('')}
      </select>
    </div>
    ${currencySelector(`${modalPrefix}-currency`, value.currency)}
    <div class="form-row">
      <div class="form-group">
        <label class="form-label">Tutar</label>
        <input type="number" class="form-input" id="${modalPrefix}-amount" placeholder="0.00" step="0.01" min="0" value="${value.amount || ''}" />
      </div>
      <div class="form-group">
        <label class="form-label">Tarih</label>
        <input type="date" class="form-input" id="${modalPrefix}-date" value="${value.date || today}" />
      </div>
    </div>
    <div class="form-group">
      <label class="form-label">Açıklama</label>
      <input type="text" class="form-input" id="${modalPrefix}-desc" placeholder="Gider açıklaması..." value="${value.description || ''}" />
    </div>
  `;
}

function showAddExpenseModal(container) {
  const categories = getCategories('expense');
  const today = new Date().toISOString().split('T')[0];
  const body = expenseFormBody({ categories, today });

  openModal('💸 Yeni Gider Ekle', body, (close) => {
    const amount = parseFloat(document.getElementById('modal-amount').value);
    const categoryId = document.getElementById('modal-category').value;
    const currency = document.getElementById('modal-currency').value;
    const date = document.getElementById('modal-date').value;
    const description = document.getElementById('modal-desc').value.trim();

    if (!amount || amount <= 0) { alert('Geçerli bir tutar girin'); return; }
    if (!date) { alert('Tarih seçin'); return; }

    addRecord('expense', { amount, categoryId, currency, date, description });
    close();
    renderExpense(container);
  }, 'Kaydet', 'btn-expense');
}

function showEditExpenseModal(container, record) {
  const categories = getCategories('expense');
  const today = new Date().toISOString().split('T')[0];
  const body = expenseFormBody({ categories, today, record });

  openModal('✏️ Gider Düzenle', body, (close) => {
    const amount = parseFloat(document.getElementById('modal-amount').value);
    const categoryId = document.getElementById('modal-category').value;
    const currency = document.getElementById('modal-currency').value;
    const date = document.getElementById('modal-date').value;
    const description = document.getElementById('modal-desc').value.trim();

    if (!amount || amount <= 0) { alert('Geçerli bir tutar girin'); return; }
    if (!date) { alert('Tarih seçin'); return; }

    updateRecord('expense', record.id, { amount, categoryId, currency, date, description });
    close();
    renderExpense(container);
  }, 'Güncelle', 'btn-expense');
}

function showAddFixedExpenseModal(container) {
  const categories = getCategories('expense');
  const today = new Date().toISOString().split('T')[0];

  const body = `
    <div class="form-group">
      <label class="form-label">Kategori</label>
      <select class="form-select" id="fixed-category">
        ${categories.map(c => `<option value="${c.id}">${c.icon} ${c.name}</option>`).join('')}
      </select>
    </div>
    ${currencySelector('fixed-currency')}
    <div class="form-row">
      <div class="form-group">
        <label class="form-label">Aylık Tutar</label>
        <input type="number" class="form-input" id="fixed-amount" placeholder="0.00" step="0.01" min="0" />
      </div>
      <div class="form-group">
        <label class="form-label">Başlangıç Tarihi</label>
        <input type="date" class="form-input" id="fixed-start" value="${today}" />
      </div>
    </div>
    <div class="form-group">
      <label class="form-label">Açıklama</label>
      <input type="text" class="form-input" id="fixed-desc" placeholder="Kira, fitness, fatura..." />
    </div>
  `;

  openModal('🏠 Sabit Gider Ekle', body, (close) => {
    const amount = parseFloat(document.getElementById('fixed-amount').value);
    const categoryId = document.getElementById('fixed-category').value;
    const currency = document.getElementById('fixed-currency').value;
    const startDate = document.getElementById('fixed-start').value;
    const description = document.getElementById('fixed-desc').value.trim();

    if (!amount || amount <= 0) { alert('Geçerli bir tutar girin'); return; }

    addFixedExpense({ amount, categoryId, currency, startDate, description, active: true });
    close();
    renderExpense(container);
  }, 'Kaydet', 'btn-expense');
}

function showEditFixedExpenseModal(container, record) {
  const categories = getCategories('expense');
  const body = `
    <div class="form-group">
      <label class="form-label">Kategori</label>
      <select class="form-select" id="fixed-category">
        ${categories.map(c => `<option value="${c.id}" ${record.categoryId === c.id ? 'selected' : ''}>${c.icon} ${c.name}</option>`).join('')}
      </select>
    </div>
    ${currencySelector('fixed-currency', record.currency)}
    <div class="form-row">
      <div class="form-group">
        <label class="form-label">Aylık Tutar</label>
        <input type="number" class="form-input" id="fixed-amount" placeholder="0.00" step="0.01" min="0" value="${record.amount || ''}" />
      </div>
      <div class="form-group">
        <label class="form-label">Başlangıç Tarihi</label>
        <input type="date" class="form-input" id="fixed-start" value="${record.startDate || ''}" />
      </div>
    </div>
    <div class="form-group">
      <label class="form-label">Durum</label>
      <select class="form-select" id="fixed-active">
        <option value="true" ${record.active !== false ? 'selected' : ''}>Aktif</option>
        <option value="false" ${record.active === false ? 'selected' : ''}>Pasif</option>
      </select>
    </div>
    <div class="form-group">
      <label class="form-label">Açıklama</label>
      <input type="text" class="form-input" id="fixed-desc" placeholder="Kira, fitness, fatura..." value="${record.description || ''}" />
    </div>
  `;

  openModal('✏️ Sabit Gider Düzenle', body, (close) => {
    const amount = parseFloat(document.getElementById('fixed-amount').value);
    const categoryId = document.getElementById('fixed-category').value;
    const currency = document.getElementById('fixed-currency').value;
    const startDate = document.getElementById('fixed-start').value;
    const active = document.getElementById('fixed-active').value === 'true';
    const description = document.getElementById('fixed-desc').value.trim();

    if (!amount || amount <= 0) { alert('Geçerli bir tutar girin'); return; }

    updateFixedExpense(record.id, { amount, categoryId, currency, startDate, active, description });
    close();
    renderExpense(container);
  }, 'Güncelle', 'btn-expense');
}

function showDeleteModal(label, onConfirm) {
  openModal(
    '🗑️ Silme Onayı',
    `<p style="color: var(--text-secondary);">Bu ${label} kalıcı olarak silinecek. Devam etmek istiyor musunuz?</p>`,
    (close) => {
      onConfirm();
      close();
    },
    'Sil',
    'btn-danger'
  );
}
