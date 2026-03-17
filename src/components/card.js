// ─── Özet Kart Bileşeni ───

/**
 * Bir özet kart HTML'i döner
 * @param {object} opts
 * @param {string} opts.icon
 * @param {string} opts.label
 * @param {string} opts.value
 * @param {string} opts.type — income | expense | investment | debt | net
 * @param {string} [opts.change]
 */
export function createSummaryCard({ icon, label, value, type, change }) {
    const valueClass = type || '';
    return `
    <div class="card summary-card ${type}">
      <div class="summary-icon">${icon}</div>
      <div class="summary-label">${label}</div>
      <div class="summary-value ${valueClass}">${value}</div>
      ${change ? `<div class="summary-change">${change}</div>` : ''}
    </div>
  `;
}
