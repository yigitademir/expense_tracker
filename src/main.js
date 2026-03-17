// ─── BütçeM — Ana Giriş Noktası ───
import { initCategories } from './store.js';
import { initCurrencySettings } from './utils.js';
import { destroyAllCharts } from './components/chart.js';
import { renderDashboard } from './pages/dashboard.js';
import { renderIncome } from './pages/income.js';
import { renderExpense } from './pages/expense.js';
import { renderInvestment } from './pages/investment.js';
import { renderDebt } from './pages/debt.js';
import { renderSettings } from './components/settings.js';

// ─── Sayfa Renderers ───
const PAGES = {
    dashboard: renderDashboard,
    income: renderIncome,
    expense: renderExpense,
    investment: renderInvestment,
    debt: renderDebt,
    settings: (container) => renderSettings(container, () => {
        // Ayarlarda para birimi değiştirildiğinde mevcut sayfayı yenile
        // (settings sayfasındayız, bir şey yapmaya gerek yok)
    })
};

let currentPage = 'dashboard';

// ─── Uygulama Başlatma ───
function init() {
    // Varsayılan ayarları yükle
    initCategories();
    initCurrencySettings();

    // Sidebar navigasyonu
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const page = item.dataset.page;
            if (page) navigateTo(page);
        });
    });

    // Mobil menü
    const menuToggle = document.getElementById('menu-toggle');
    const sidebar = document.getElementById('sidebar');

    if (menuToggle) {
        menuToggle.addEventListener('click', () => {
            sidebar.classList.toggle('open');
            toggleBackdrop(sidebar.classList.contains('open'));
        });
    }

    // İlk sayfa yükle
    navigateTo('dashboard');
}

// ─── Sayfa Yönlendirme ───
function navigateTo(page) {
    if (!PAGES[page]) return;

    // Destroy existing charts before switching
    destroyAllCharts();

    currentPage = page;

    // Active nav item güncelle
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.toggle('active', item.dataset.page === page);
    });

    // Sayfa içeriğini render et
    const container = document.getElementById('page-container');
    container.innerHTML = '';

    // Add fresh animation
    container.style.animation = 'none';
    container.offsetHeight; // reflow
    container.style.animation = '';

    PAGES[page](container);

    // Mobil: sidebar kapat
    const sidebar = document.getElementById('sidebar');
    if (sidebar.classList.contains('open')) {
        sidebar.classList.remove('open');
        toggleBackdrop(false);
    }
}

// ─── Mobil Backdrop ───
function toggleBackdrop(show) {
    let backdrop = document.querySelector('.sidebar-backdrop');
    if (show) {
        if (!backdrop) {
            backdrop = document.createElement('div');
            backdrop.className = 'sidebar-backdrop visible';
            backdrop.addEventListener('click', () => {
                document.getElementById('sidebar').classList.remove('open');
                toggleBackdrop(false);
            });
            document.getElementById('app').appendChild(backdrop);
        } else {
            backdrop.classList.add('visible');
        }
    } else if (backdrop) {
        backdrop.classList.remove('visible');
    }
}

// ─── Keyboard Shortcut (Escape modal kapat) ───
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        const overlay = document.getElementById('modal-overlay');
        if (!overlay.classList.contains('hidden')) {
            overlay.classList.add('hidden');
            document.getElementById('modal-container').innerHTML = '';
        }
    }
});

// GO!
document.addEventListener('DOMContentLoaded', init);
