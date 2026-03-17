// ─── Borçlar Sayfası ───
import { getRecords, getCategories, addRecord, deleteRecord, getCategoryBreakdown, getTotalByType } from '../store.js';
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

export function renderDebt(container) {
  const records = getRecords('debt').sort((a, b) => new Date(b.date) - new Date(a.date));
  const categories = getCategories('debt');
  const pc = getPrimaryCurrency();
  const total = records.reduce((sum, r) => {
    const amt = parseFloat(r.amount) || 0;
    return sum + convertCurrency(amt, r.currency || pc, pc);
  }, 0);

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h2 class="page-title">🏦 Borçlar</h2>
        <p class="page-subtitle">Toplam Borç: <strong style="color: var(--color-debt)">${formatCurrency(total, pc)}</strong></p>
      </div>
      <button class="btn btn-debt" id="add-debt-btn">+ Yeni Borç</button>
    </div>

    ${records.length > 0 ? `
    <div class="card" style="margin-bottom: 20px;">
      <div class="chart-title">⚡ Borç / Gelir Oranı</div>
      ${(() => {
        const totalIncome = getTotalByType('income');
        const ratio = totalIncome > 0 ? (total / totalIncome * 100) : 0;
        const barColor = ratio > 50 ? '#ef4444' : ratio > 30 ? '#f59e0b' : '#10b981';
        return `
          <p style="color: var(--text-secondary); font-size: 0.85rem; margin-bottom: 8px;">
            Borç/Gelir: <strong style="color: ${barColor};">${ratio.toFixed(1)}%</strong>
            <span style="color: var(--text-muted);">(Düşük = daha iyi)</span>
          </p>
          <div class="fi-meter-bar">
            <div class="fi-meter-fill" style="width: ${Math.min(100, ratio)}%; background: linear-gradient(90deg, ${barColor}, ${barColor}aa);"></div>
          </div>
          <div class="fi-meter-label">
            <span>0%</span>
            <span style="color: ${barColor};">Mevcut: ${ratio.toFixed(0)}%</span>
            <span>100%</span>
          </div>
        `;
      })()}
    </div>

    <div class="charts-grid" style="margin-bottom: 20px;">
      <div class="card chart-card">
        <div class="chart-title">Borç Dağılımı</div>
        <div class="chart-wrapper" style="height: 220px;">
          <canvas id="chart-debt-breakdown"></canvas>
        </div>
        <div id="debt-legend" class="legend-list"></div>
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
            <div class="empty-state-icon">🏦</div>
            <div class="empty-state-text">Henüz borç kaydı yok</div>
            <div class="empty-state-sub">Borç takibine başlamak için "Yeni Borç" butonuna tıklayın</div>
          </div>
        ` : records.map(r => {
        const cat = categories.find(c => c.id === r.categoryId);
        const cur = r.currency || pc;
        const flag = cur === 'CHF' ? '🇨🇭' : '🇹🇷';
        return `
            <div class="record-item">
              <div class="record-icon debt">${cat ? cat.icon : '🏦'}</div>
              <div class="record-info">
                <div class="record-name">${r.description || 'Borç'}</div>
                <div class="record-category">${cat ? cat.name : 'Kategori yok'} · ${flag} ${cur}</div>
              </div>
              <div class="record-date">${formatDate(r.date)}</div>
              <div class="record-amount debt">${formatCurrency(r.amount, cur)}</div>
              <div class="record-actions">
                <button class="record-delete delete-record-btn" data-id="${r.id}" data-tooltip="Sil">🗑️</button>
              </div>
            </div>
          `;
      }).join('')}
      </div>
    </div>
  `;

  if (records.length > 0) renderDebtChart();

  document.getElementById('add-debt-btn').addEventListener('click', () => showAddModal(container));
  document.querySelectorAll('.delete-record-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (confirm('Bu kaydı silmek istediğinize emin misiniz?')) {
        deleteRecord('debt', btn.dataset.id);
        renderDebt(container);
      }
    });
  });
}

function renderDebtChart() {
  const breakdown = getCategoryBreakdown('debt').filter(c => c.total > 0);
  if (breakdown.length === 0) return;
  const pc = getPrimaryCurrency();

  createDoughnutChart('chart-debt-breakdown',
    breakdown.map(c => c.name),
    breakdown.map(c => c.total),
    COLORS.chartPalette.slice(0, breakdown.length)
  );

  const legendEl = document.getElementById('debt-legend');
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
  const categories = getCategories('debt');
  const today = new Date().toISOString().split('T')[0];

  const body = `
    <div class="form-group">
      <label class="form-label">Borç Türü</label>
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
      <input type="text" class="form-input" id="modal-desc" placeholder="Borç açıklaması..." />
    </div>
  `;

  openModal('🏦 Yeni Borç Ekle', body, (close) => {
    const amount = parseFloat(document.getElementById('modal-amount').value);
    const categoryId = document.getElementById('modal-category').value;
    const currency = document.getElementById('modal-currency').value;
    const date = document.getElementById('modal-date').value;
    const description = document.getElementById('modal-desc').value.trim();

    if (!amount || amount <= 0) { alert('Geçerli bir tutar girin'); return; }
    if (!date) { alert('Tarih seçin'); return; }

    addRecord('debt', { amount, categoryId, currency, date, description });
    close();
    renderDebt(container);
  }, 'Kaydet', 'btn-debt');
}
