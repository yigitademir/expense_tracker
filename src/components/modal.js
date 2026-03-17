// ─── Modal Bileşeni ───

const overlay = () => document.getElementById('modal-overlay');
const container = () => document.getElementById('modal-container');

export function openModal(title, bodyHTML, onSubmit, submitLabel = 'Kaydet', submitClass = 'btn-primary') {
    const o = overlay();
    const c = container();

    c.innerHTML = `
    <div class="modal-header">
      <h3 class="modal-title">${title}</h3>
      <button class="modal-close" id="modal-close-btn">&times;</button>
    </div>
    <div class="modal-body">${bodyHTML}</div>
    <div class="modal-footer">
      <button class="btn btn-ghost" id="modal-cancel-btn">İptal</button>
      <button class="btn ${submitClass}" id="modal-submit-btn">${submitLabel}</button>
    </div>
  `;

    o.classList.remove('hidden');

    // Close handlers
    const close = () => {
        o.classList.add('hidden');
        c.innerHTML = '';
    };

    document.getElementById('modal-close-btn').addEventListener('click', close);
    document.getElementById('modal-cancel-btn').addEventListener('click', close);
    o.addEventListener('click', (e) => {
        if (e.target === o) close();
    });

    // Submit handler
    document.getElementById('modal-submit-btn').addEventListener('click', () => {
        if (onSubmit) onSubmit(close);
    });

    // Focus first input
    setTimeout(() => {
        const firstInput = c.querySelector('.form-input, .form-select');
        if (firstInput) firstInput.focus();
    }, 100);

    // Enter key submit
    c.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') {
            e.preventDefault();
            if (onSubmit) onSubmit(close);
        }
    });
}

export function closeModal() {
    overlay().classList.add('hidden');
    container().innerHTML = '';
}
