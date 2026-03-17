// ─── Chart.js Wrapper ───
import {
    Chart,
    ArcElement,
    BarElement,
    LineElement,
    PointElement,
    BarController,
    LineController,
    DoughnutController,
    CategoryScale,
    LinearScale,
    Tooltip,
    Legend,
    Filler
} from 'chart.js';

// Register components
Chart.register(
    ArcElement,
    BarElement,
    LineElement,
    PointElement,
    BarController,
    LineController,
    DoughnutController,
    CategoryScale,
    LinearScale,
    Tooltip,
    Legend,
    Filler
);

// Chart.js global defaults
Chart.defaults.color = '#9ca3af';
Chart.defaults.font.family = "'Inter', sans-serif";
Chart.defaults.plugins.legend.display = false;
Chart.defaults.plugins.tooltip.backgroundColor = 'rgba(17, 24, 39, 0.95)';
Chart.defaults.plugins.tooltip.borderColor = 'rgba(75, 85, 99, 0.3)';
Chart.defaults.plugins.tooltip.borderWidth = 1;
Chart.defaults.plugins.tooltip.padding = 12;
Chart.defaults.plugins.tooltip.cornerRadius = 8;
Chart.defaults.plugins.tooltip.titleFont = { weight: '600' };

// Track active charts
const chartInstances = {};

/**
 * Bir bar chart oluştur
 */
export function createBarChart(canvasId, labels, datasets) {
    destroyChart(canvasId);
    const ctx = document.getElementById(canvasId);
    if (!ctx) return null;

    chartInstances[canvasId] = new Chart(ctx, {
        type: 'bar',
        data: { labels, datasets },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: {
                    grid: { color: 'rgba(75, 85, 99, 0.15)' },
                    border: { display: false },
                    ticks: { font: { size: 11 } }
                },
                y: {
                    grid: { color: 'rgba(75, 85, 99, 0.15)' },
                    border: { display: false },
                    ticks: {
                        font: { size: 11 },
                        callback: (v) => v >= 1000 ? (v / 1000) + 'K' : v
                    }
                }
            },
            plugins: {
                tooltip: {
                    callbacks: {
                        label: (ctx) => {
                            return ctx.dataset.label + ': ' +
                                new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(ctx.parsed.y);
                        }
                    }
                }
            }
        }
    });

    return chartInstances[canvasId];
}

/**
 * Bir doughnut chart oluştur
 */
export function createDoughnutChart(canvasId, labels, data, colors) {
    destroyChart(canvasId);
    const ctx = document.getElementById(canvasId);
    if (!ctx) return null;

    chartInstances[canvasId] = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels,
            datasets: [{
                data,
                backgroundColor: colors,
                borderColor: 'rgba(10, 14, 26, 0.8)',
                borderWidth: 3,
                hoverBorderWidth: 0,
                hoverOffset: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '65%',
            plugins: {
                tooltip: {
                    callbacks: {
                        label: (ctx) => {
                            const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
                            const pct = total > 0 ? Math.round(ctx.parsed / total * 100) : 0;
                            return ctx.label + ': ' +
                                new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(ctx.parsed) +
                                ' (' + pct + '%)';
                        }
                    }
                }
            }
        }
    });

    return chartInstances[canvasId];
}

/**
 * Bir line chart oluştur
 */
export function createLineChart(canvasId, labels, datasets) {
    destroyChart(canvasId);
    const ctx = document.getElementById(canvasId);
    if (!ctx) return null;

    chartInstances[canvasId] = new Chart(ctx, {
        type: 'line',
        data: { labels, datasets },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: {
                    grid: { display: false },
                    border: { display: false },
                    ticks: { font: { size: 11 } }
                },
                y: {
                    grid: { color: 'rgba(75, 85, 99, 0.15)' },
                    border: { display: false },
                    ticks: {
                        font: { size: 11 },
                        callback: (v) => v >= 1000 ? (v / 1000) + 'K' : v
                    }
                }
            },
            elements: {
                point: { radius: 4, hoverRadius: 6, borderWidth: 2 },
                line: { tension: 0.35, borderWidth: 2.5 }
            },
            plugins: {
                tooltip: {
                    callbacks: {
                        label: (ctx) => {
                            return ctx.dataset.label + ': ' +
                                new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(ctx.parsed.y);
                        }
                    }
                }
            }
        }
    });

    return chartInstances[canvasId];
}

function destroyChart(canvasId) {
    if (chartInstances[canvasId]) {
        chartInstances[canvasId].destroy();
        delete chartInstances[canvasId];
    }
}

export function destroyAllCharts() {
    Object.keys(chartInstances).forEach(destroyChart);
}
