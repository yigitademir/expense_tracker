// ─── Gelir Sayfası ───
import { getRecords, getCategories, addRecord, updateRecord, deleteRecord, getCategoryBreakdown } from '../store.js';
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

export function renderIncome(container) {
  const records = getRecords('income').sort((a, b) => new Date(b.date) - new Date(a.date));
  const categories = getCategories('income');
  const pc = getPrimaryCurrency();
  const total = records.reduce((sum, r) => {
    const amt = parseFloat(r.amount) || 0;
    return sum + convertCurrency(amt, r.currency || pc, pc);
  }, 0);

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h2 class="page-title">💰 Gelir</h2>
        <p class="page-subtitle">Toplam: <strong style="color: var(--color-income)">${formatCurrency(total, pc)}</strong></p>
      </div>
      <button class="btn btn-income" id="add-income-btn">+ Yeni Gelir</button>
    </div>

    ${records.length > 0 ? `
    <div class="charts-grid" style="margin-bottom: 20px;">
      <div class="card chart-card">
        <div class="chart-title">Gelir Dağılımı</div>
        <div class="chart-wrapper" style="height: 220px;">
          <canvas id="chart-income-breakdown"></canvas>
        </div>
        <div id="income-legend" class="legend-list"></div>
      </div>
    </div>
    ` : ''}

    <div class="records-section">
      <div class="records-header">
        <div class="records-title">Kayıtlar (${records.length})</div>
      </div>
      <div class="record-list" id="income-record-list">
        ${records.length === 0 ? `
          <div class="empty-state">
            <div class="empty-state-icon">💰</div>
            <div class="empty-state-text">Henüz gelir kaydı yok</div>
            <div class="empty-state-sub">Başlamak için "Yeni Gelir" butonuna tıklayın</div>
          </div>
        ` : records.map(r => {
    const cat = categories.find(c => c.id === r.categoryId);
    const cur = r.currency || pc;
    const flag = cur === 'CHF' ? '🇨🇭' : '🇹🇷';
    return `
            <div class="record-item">
              <div class="record-icon income">${cat ? cat.icon : '💰'}</div>
              <div class="record-info">
                <div class="record-name">${r.description || 'Gelir'}</div>
                <div class="record-category">${cat ? cat.name : 'Kategori yok'} · ${flag} ${cur}</div>
              </div>
              <div class="record-date">${formatDate(r.date)}</div>
              <div class="record-amount income">+${formatCurrency(r.amount, cur)}</div>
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

  if (records.length > 0) renderIncomeChart();

  document.getElementById('add-income-btn').addEventListener('click', () => showAddModal(container));

  document.querySelectorAll('.edit-record-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const record = records.find(r => r.id === btn.dataset.id);
      if (record) showEditModal(container, record);
    });
  });

  document.querySelectorAll('.delete-record-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      showDeleteModal(() => {
        deleteRecord('income', btn.dataset.id);
        renderIncome(container);
      });
    });
  });
}

function renderIncomeChart() {
  const breakdown = getCategoryBreakdown('income').filter(c => c.total > 0);
  if (breakdown.length === 0) return;
  const pc = getPrimaryCurrency();

  createDoughnutChart('chart-income-breakdown',
    breakdown.map(c => c.name),
    breakdown.map(c => c.total),
    COLORS.chartPalette.slice(0, breakdown.length)
  );

  const legendEl = document.getElementById('income-legend');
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

function incomeFormBody(categories, today, record = null) {
  const value = record || {};
  return `
    <div class="form-group">
      <label class="form-label">Kategori</label>
      <select class="form-select" id="modal-category">
        ${categories.map(c => `<option value="${c.id}" ${value.categoryId === c.id ? 'selected' : ''}>${c.icon} ${c.name}</option>`).join('')}
      </select>
    </div>
    ${currencySelector('modal-currency', value.currency)}
    <div class="form-row">
      <div class="form-group">
        <label class="form-label">Tutar</label>
        <input type="number" class="form-input" id="modal-amount" placeholder="0.00" step="0.01" min="0" value="${value.amount || ''}" />
      </div>
      <div class="form-group">
        <label class="form-label">Tarih</label>
        <input type="date" class="form-input" id="modal-date" value="${value.date || today}" />
      </div>
    </div>
    <div class="form-group">
      <label class="form-label">Açıklama</label>
      <input type="text" class="form-input" id="modal-desc" placeholder="Gelir açıklaması..." value="${value.description || ''}" />
    </div>
  `;
}

function showAddModal(container) {
  const categories = getCategories('income');
  const today = new Date().toISOString().split('T')[0];
  const body = incomeFormBody(categories, today);

  openModal('💰 Yeni Gelir Ekle', body, (close) => {
    const amount = parseFloat(document.getElementById('modal-amount').value);
    const categoryId = document.getElementById('modal-category').value;
    const currency = document.getElementById('modal-currency').value;
    const date = document.getElementById('modal-date').value;
    const description = document.getElementById('modal-desc').value.trim();

    if (!amount || amount <= 0) { alert('Geçerli bir tutar girin'); return; }
    if (!date) { alert('Tarih seçin'); return; }

    addRecord('income', { amount, categoryId, currency, date, description });
    close();
    renderIncome(container);
  }, 'Kaydet', 'btn-income');
}

function showEditModal(container, record) {
  const categories = getCategories('income');
  const today = new Date().toISOString().split('T')[0];
  const body = incomeFormBody(categories, today, record);

  openModal('✏️ Gelir Düzenle', body, (close) => {
    const amount = parseFloat(document.getElementById('modal-amount').value);
    const categoryId = document.getElementById('modal-category').value;
    const currency = document.getElementById('modal-currency').value;
    const date = document.getElementById('modal-date').value;
    const description = document.getElementById('modal-desc').value.trim();

    if (!amount || amount <= 0) { alert('Geçerli bir tutar girin'); return; }
    if (!date) { alert('Tarih seçin'); return; }

    updateRecord('income', record.id, { amount, categoryId, currency, date, description });
    close();
    renderIncome(container);
  }, 'Güncelle', 'btn-income');
}

function showDeleteModal(onConfirm) {
  openModal(
    '🗑️ Silme Onayı',
    '<p style="color: var(--text-secondary);">Bu gelir kaydı kalıcı olarak silinecek. Devam etmek istiyor musunuz?</p>',
    (close) => {
      onConfirm();
      close();
    },
    'Sil',
    'btn-danger'
  );
}
