// ─── Dashboard Sayfası ───
import { getFinancialSummary, getMonthlyTrend, getCategoryBreakdown } from '../store.js';
import { formatCurrency, formatDual, getPrimaryCurrency, getExchangeRate, COLORS } from '../utils.js';
import { createSummaryCard } from '../components/card.js';
import { createBarChart, createDoughnutChart } from '../components/chart.js';

export function renderDashboard(container) {
  const s = getFinancialSummary();
  const pc = getPrimaryCurrency();
  const rate = getExchangeRate();
  const otherCur = pc === 'CHF' ? 'TRY' : 'CHF';

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h2 class="page-title">📊 Dashboard</h2>
        <p class="page-subtitle">Finansal durumunun genel özeti
          <span class="currency-badge">${pc === 'CHF' ? '🇨🇭' : '🇹🇷'} ${pc}</span>
          <span style="color: var(--text-muted); font-size: 0.8rem; margin-left: 8px;">
            1 CHF = ${rate.toFixed(2)} ₺
          </span>
        </p>
      </div>
    </div>

    <!-- Özet Kartlar -->
    <div class="summary-grid">
      ${createSummaryCard({
    icon: '💰', label: 'Toplam Gelir', type: 'income',
    value: formatCurrency(s.totalIncome, pc),
    change: formatCurrency(s.totalIncome * (pc === 'CHF' ? rate : 1 / rate), otherCur)
  })}
      ${createSummaryCard({
    icon: '💸', label: 'Toplam Gider', type: 'expense',
    value: formatCurrency(s.totalExpense, pc),
    change: formatCurrency(s.totalExpense * (pc === 'CHF' ? rate : 1 / rate), otherCur)
  })}
      ${createSummaryCard({
    icon: '📈', label: 'Yatırımlar', type: 'investment',
    value: formatCurrency(s.totalInvestment, pc),
    change: formatCurrency(s.totalInvestment * (pc === 'CHF' ? rate : 1 / rate), otherCur)
  })}
      ${createSummaryCard({
    icon: '🏦', label: 'Borçlar', type: 'debt',
    value: formatCurrency(s.totalDebt, pc),
    change: formatCurrency(s.totalDebt * (pc === 'CHF' ? rate : 1 / rate), otherCur)
  })}
      ${createSummaryCard({
    icon: '💎', label: 'Net Değer', type: 'net',
    value: formatCurrency(s.netWorth, pc),
    change: (s.netWorth >= 0 ? '↑ ' : '↓ ') + formatCurrency(Math.abs(s.netWorth) * (pc === 'CHF' ? rate : 1 / rate), otherCur)
  })}
    </div>

    <!-- Finansal Özgürlük Barı -->
    <div class="card fi-meter">
      <div class="chart-title">🚀 Finansal Özgürlük Oranı</div>
      <p style="color: var(--text-secondary); font-size: 0.85rem; margin-bottom: 8px;">
        Tasarruf oranınız: <strong style="color: var(--color-accent);">${Math.max(0, s.savingsRate).toFixed(1)}%</strong>
        <span style="color: var(--text-muted);">(Bu ay gelirden ne kadar biriktirdiğiniz)</span>
      </p>
      <div class="fi-meter-bar">
        <div class="fi-meter-fill" style="width: ${Math.min(100, Math.max(0, s.savingsRate))}%"></div>
      </div>
      <div class="fi-meter-label">
        <span>0%</span>
        <span>Hedef: 50%</span>
        <span>100%</span>
      </div>
      <p style="color: var(--text-muted); font-size: 0.8rem; margin-top: 10px;">
        Bu ay sabit gider: <strong>${formatCurrency(s.monthlyFixedExpense || 0, pc)}</strong>
        · Toplam aylık gider (sabit dahil): <strong>${formatCurrency(s.monthlyExpenseWithFixed || s.monthlyExpense, pc)}</strong>
      </p>
    </div>

    <!-- Grafikler -->
    <div class="charts-grid" style="margin-top: 20px;">
      <div class="card chart-card">
        <div class="chart-title">📊 Aylık Gelir vs Gider (Son 6 Ay) — ${pc}</div>
        <div class="chart-wrapper">
          <canvas id="chart-monthly-trend"></canvas>
        </div>
      </div>
      <div class="card chart-card">
        <div class="chart-title">🍩 Gider Dağılımı — ${pc}</div>
        <div class="chart-wrapper" style="height: 240px;">
          <canvas id="chart-expense-breakdown"></canvas>
        </div>
        <div id="expense-legend" class="legend-list"></div>
      </div>
    </div>
  `;

  renderMonthlyTrendChart();
  renderExpenseBreakdownChart();
}

function renderMonthlyTrendChart() {
  const trend = getMonthlyTrend(6);
  const labels = trend.map(t => t.label);
  const pc = getPrimaryCurrency();

  createBarChart('chart-monthly-trend', labels, [
    {
      label: 'Gelir (' + pc + ')',
      data: trend.map(t => t.income),
      backgroundColor: 'rgba(16, 185, 129, 0.7)',
      borderColor: '#10b981',
      borderWidth: 1,
      borderRadius: 6,
      borderSkipped: false
    },
    {
      label: 'Gider (' + pc + ')',
      data: trend.map(t => t.expense),
      backgroundColor: 'rgba(239, 68, 68, 0.7)',
      borderColor: '#ef4444',
      borderWidth: 1,
      borderRadius: 6,
      borderSkipped: false
    }
  ]);
}

function renderExpenseBreakdownChart() {
  const breakdown = getCategoryBreakdown('expense').filter(c => c.total > 0);
  const pc = getPrimaryCurrency();

  if (breakdown.length === 0) {
    const legendEl = document.getElementById('expense-legend');
    if (legendEl) legendEl.innerHTML = '<p style="color: var(--text-muted); text-align: center; font-size: 0.85rem; padding: 20px;">Henüz gider kaydı yok</p>';
    return;
  }

  const labels = breakdown.map(c => c.name);
  const data = breakdown.map(c => c.total);
  const colors = COLORS.chartPalette.slice(0, breakdown.length);

  createDoughnutChart('chart-expense-breakdown', labels, data, colors);

  const legendEl = document.getElementById('expense-legend');
  if (legendEl) {
    legendEl.innerHTML = breakdown.map((c, i) => `
      <div class="legend-item">
        <span class="legend-dot" style="background: ${colors[i]}"></span>
        <span class="legend-name">${c.icon} ${c.name}</span>
        <span class="legend-value">${formatCurrency(c.total, pc)}</span>
      </div>
    `).join('');
  }
}
