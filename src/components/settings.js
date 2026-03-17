// ─── Ayarlar: Kategori & Para Birimi Yönetimi ───
import { getCategories, addCategory, removeCategory, renameCategory } from '../store.js';
import {
  TYPE_LABELS,
  getPrimaryCurrency, setPrimaryCurrency,
  getExchangeRate, setExchangeRate,
  getCurrencyInfo
} from '../utils.js';

const TYPES = ['income', 'expense', 'investment', 'debt'];

const TYPE_ICONS = {
  income: '💰',
  expense: '💸',
  investment: '📈',
  debt: '🏦'
};

export function renderSettings(container, onCurrencyChange) {
  const pc = getPrimaryCurrency();
  const rate = getExchangeRate();

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h2 class="page-title">⚙️ Ayarlar</h2>
        <p class="page-subtitle">Para birimi ve kategori yönetimi</p>
      </div>
    </div>

    <!-- Para Birimi Ayarları -->
    <div class="card" style="margin-bottom: 28px; padding: 28px;">
      <div class="settings-section-title">💱 Para Birimi Ayarları</div>
      <div class="form-row" style="margin-top: 16px;">
        <div class="form-group">
          <label class="form-label">Ana Para Birimi</label>
          <select class="form-select" id="settings-primary-currency">
            <option value="CHF" ${pc === 'CHF' ? 'selected' : ''}>🇨🇭 CHF — İsviçre Frangı</option>
            <option value="TRY" ${pc === 'TRY' ? 'selected' : ''}>🇹🇷 TRY — Türk Lirası</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Döviz Kuru (1 CHF = ? TRY)</label>
          <input type="number" class="form-input" id="settings-exchange-rate"
                 value="${rate}" step="0.01" min="0.01" />
        </div>
      </div>
      <div style="display: flex; align-items: center; gap: 12px; margin-top: 12px;">
        <button class="btn btn-primary btn-sm" id="save-currency-btn">Kaydet</button>
        <span id="currency-save-msg" style="color: var(--color-income); font-size: 0.8rem; display: none;">✓ Kaydedildi!</span>
      </div>
      <p style="color: var(--text-muted); font-size: 0.78rem; margin-top: 12px;">
        💡 Tüm tutarlar ana para biriminize çevrilir. Her kayıt orijinal para biriminde saklanır.
      </p>
    </div>

    <!-- Kategori Ayarları -->
    <div id="settings-content"></div>
  `;

  renderAllSections();
  bindCurrencyEvents(container, onCurrencyChange);
}

function bindCurrencyEvents(container, onCurrencyChange) {
  const saveBtn = document.getElementById('save-currency-btn');
  if (saveBtn) {
    saveBtn.addEventListener('click', () => {
      const newPrimary = document.getElementById('settings-primary-currency').value;
      const newRate = parseFloat(document.getElementById('settings-exchange-rate').value);

      if (!newRate || newRate <= 0) {
        alert('Geçerli bir döviz kuru girin');
        return;
      }

      setPrimaryCurrency(newPrimary);
      setExchangeRate(newRate);

      const msg = document.getElementById('currency-save-msg');
      if (msg) {
        msg.style.display = 'inline';
        setTimeout(() => { msg.style.display = 'none'; }, 2000);
      }

      // Callback to refresh current page if needed
      if (onCurrencyChange) onCurrencyChange();
    });
  }
}

function renderAllSections() {
  const content = document.getElementById('settings-content');
  if (!content) return;

  content.innerHTML = TYPES.map(type => {
    const categories = getCategories(type);
    return `
      <div class="settings-section">
        <div class="settings-section-title">
          <span>${TYPE_ICONS[type]}</span> ${TYPE_LABELS[type]} Kategorileri
        </div>
        <div class="category-list" id="cat-list-${type}">
          ${categories.map(cat => `
            <div class="category-item" data-id="${cat.id}" data-type="${type}">
              <span class="category-item-icon">${cat.icon}</span>
              <span class="category-item-name" id="cat-name-${cat.id}">${cat.name}</span>
              <div class="category-item-actions">
                <button class="category-action-btn rename-cat-btn"
                        data-id="${cat.id}" data-type="${type}" data-tooltip="Yeniden Adlandır">
                  ✏️
                </button>
                <button class="category-action-btn delete delete-cat-btn"
                        data-id="${cat.id}" data-type="${type}" data-tooltip="Sil">
                  🗑️
                </button>
              </div>
            </div>
          `).join('')}
        </div>
        <div class="add-category-row">
          <input type="text" class="form-input" id="new-cat-input-${type}"
                 placeholder="Yeni kategori adı..." />
          <button class="btn btn-sm btn-ghost add-cat-btn" data-type="${type}">+ Ekle</button>
        </div>
      </div>
    `;
  }).join('');

  bindSettingsEvents();
}

function bindSettingsEvents() {
  document.querySelectorAll('.add-cat-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const type = btn.dataset.type;
      const input = document.getElementById(`new-cat-input-${type}`);
      const name = input.value.trim();
      if (!name) return;
      addCategory(type, name);
      input.value = '';
      renderAllSections();
    });
  });

  TYPES.forEach(type => {
    const input = document.getElementById(`new-cat-input-${type}`);
    if (input) {
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          const name = input.value.trim();
          if (!name) return;
          addCategory(type, name);
          input.value = '';
          renderAllSections();
        }
      });
    }
  });

  document.querySelectorAll('.delete-cat-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const { id, type } = btn.dataset;
      if (confirm('Bu kategoriyi silmek istediğinize emin misiniz?')) {
        removeCategory(type, id);
        renderAllSections();
      }
    });
  });

  document.querySelectorAll('.rename-cat-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const { id, type } = btn.dataset;
      const nameEl = document.getElementById(`cat-name-${id}`);
      const currentName = nameEl.textContent;

      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'form-input';
      input.value = currentName;
      input.style.cssText = 'padding: 4px 8px; font-size: 0.85rem; width: auto; flex: 1;';
      nameEl.replaceWith(input);
      input.focus();
      input.select();

      const save = () => {
        const newName = input.value.trim();
        if (newName && newName !== currentName) {
          renameCategory(type, id, newName);
        }
        renderAllSections();
      };

      input.addEventListener('blur', save);
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') save();
        if (e.key === 'Escape') renderAllSections();
      });
    });
  });
}
