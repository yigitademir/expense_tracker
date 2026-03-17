// ─── Yatırım Sayfası ───
import { getRecords, getCategories, addRecord, deleteRecord, getCategoryBreakdown } from '../store.js';
import { formatCurrency, formatDate, getPrimaryCurrency, convertCurrency, COLORS } from '../utils.js';
import { openModal } from '../components/modal.js';
import { createDoughnutChart } from '../components/chart.js';

function currencySelector(id = 'modal-currency') {
  const pc = getPrimaryCurrency();
  return `
    <div class="form-group">
      <label class="form-label">Para Birimi</label>
      <select class="form-select" id="${id}">
        <option value="CHF" ${pc === 'CHF' ? 'selected' : ''}>🇨🇭 CHF — İsviçre Frangı</option>
        <option value="TRY" ${pc === 'TRY' ? 'selected' : ''}>🇹🇷 TRY — Türk Lirası</option>
      </select>
    </div>
  `;
}

export function renderInvestment(container) {
  const records = getRecords('investment').sort((a, b) => new Date(b.date) - new Date(a.date));
  const categories = getCategories('investment');
  const pc = getPrimaryCurrency();
  const total = records.reduce((sum, r) => {
    const amt = parseFloat(r.amount) || 0;
    return sum + convertCurrency(amt, r.currency || pc, pc);
  }, 0);

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h2 class="page-title">📈 Yatırımlar</h2>
        <p class="page-subtitle">Portföy Değeri: <strong style="color: var(--color-investment)">${formatCurrency(total, pc)}</strong></p>
      </div>
      <button class="btn btn-investment" id="add-investment-btn">+ Yeni Yatırım</button>
    </div>

    ${records.length > 0 ? `
    <div class="charts-grid" style="margin-bottom: 20px;">
      <div class="card chart-card">
        <div class="chart-title">Portföy Dağılımı</div>
        <div class="chart-wrapper" style="height: 220px;">
          <canvas id="chart-invest-breakdown"></canvas>
        </div>
        <div id="invest-legend" class="legend-list"></div>
      </div>
    </div>
    ` : ''}

    <div class="records-section">
      <div class="records-header">
        <div class="records-title">Kayıtlar (${records.length})</div>
      </div>
      <div class="record-list">
        ${records.length === 0 ? `
          <div class="empty-state">
            <div class="empty-state-icon">📈</div>
            <div class="empty-state-text">Henüz yatırım kaydı yok</div>
            <div class="empty-state-sub">Başlamak için "Yeni Yatırım" butonuna tıklayın</div>
          </div>
        ` : records.map(r => {
    const cat = categories.find(c => c.id === r.categoryId);
    const cur = r.currency || pc;
    const flag = cur === 'CHF' ? '🇨🇭' : '🇹🇷';
    return `
            <div class="record-item">
              <div class="record-icon investment">${cat ? cat.icon : '📈'}</div>
              <div class="record-info">
                <div class="record-name">${r.description || 'Yatırım'}</div>
                <div class="record-category">${cat ? cat.name : 'Kategori yok'} · ${flag} ${cur}</div>
              </div>
              <div class="record-date">${formatDate(r.date)}</div>
              <div class="record-amount investment">${formatCurrency(r.amount, cur)}</div>
              <div class="record-actions">
                <button class="record-delete delete-record-btn" data-id="${r.id}" data-tooltip="Sil">🗑️</button>
              </div>
            </div>
          `;
  }).join('')}
      </div>
    </div>
  `;

  if (records.length > 0) renderInvestChart();

  document.getElementById('add-investment-btn').addEventListener('click', () => showAddModal(container));
  document.querySelectorAll('.delete-record-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (confirm('Bu kaydı silmek istediğinize emin misiniz?')) {
        deleteRecord('investment', btn.dataset.id);
        renderInvestment(container);
      }
    });
  });
}

function renderInvestChart() {
  const breakdown = getCategoryBreakdown('investment').filter(c => c.total > 0);
  if (breakdown.length === 0) return;
  const pc = getPrimaryCurrency();

  createDoughnutChart('chart-invest-breakdown',
    breakdown.map(c => c.name),
    breakdown.map(c => c.total),
    COLORS.chartPalette.slice(0, breakdown.length)
  );

  const legendEl = document.getElementById('invest-legend');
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

function showAddModal(container) {
  const categories = getCategories('investment');
  const today = new Date().toISOString().split('T')[0];

  const body = `
    <div class="form-group">
      <label class="form-label">Yatırım Türü</label>
      <select class="form-select" id="modal-category">
        ${categories.map(c => `<option value="${c.id}">${c.icon} ${c.name}</option>`).join('')}
      </select>
    </div>
    ${currencySelector()}
    <div class="form-row">
      <div class="form-group">
        <label class="form-label">Tutar</label>
        <input type="number" class="form-input" id="modal-amount" placeholder="0.00" step="0.01" min="0" />
      </div>
      <div class="form-group">
        <label class="form-label">Tarih</label>
        <input type="date" class="form-input" id="modal-date" value="${today}" />
      </div>
    </div>
    <div class="form-group">
      <label class="form-label">Açıklama</label>
      <input type="text" class="form-input" id="modal-desc" placeholder="Yatırım açıklaması..." />
    </div>
  `;

  openModal('📈 Yeni Yatırım Ekle', body, (close) => {
    const amount = parseFloat(document.getElementById('modal-amount').value);
    const categoryId = document.getElementById('modal-category').value;
    const currency = document.getElementById('modal-currency').value;
    const date = document.getElementById('modal-date').value;
    const description = document.getElementById('modal-desc').value.trim();

    if (!amount || amount <= 0) { alert('Geçerli bir tutar girin'); return; }
    if (!date) { alert('Tarih seçin'); return; }

    addRecord('investment', { amount, categoryId, currency, date, description });
    close();
    renderInvestment(container);
  }, 'Kaydet', 'btn-investment');
}
