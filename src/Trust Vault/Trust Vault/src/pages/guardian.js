// Trust Vault — Guardian Mode Page
import { t } from '../utils/i18n.js';
import { navigate } from '../utils/router.js';
import { showToast } from '../utils/toast.js';
import { getGuardians, addGuardian, removeGuardian, triggerAlert } from '../modules/guardian.js';

export default function guardianPage(container) {
  render();

  function render() {
    const guardians = getGuardians();
    container.innerHTML = `
      <div class="page" style="min-height:100vh;">
        <div class="container-sm animate-fade-in-up">
          <div class="nav-header">
            <div class="nav-brand"><img src="/favicon.svg" alt="" style="width:28px;height:28px;"/><span>${t('appName')}</span></div>
            <div class="badge badge-purple">Guardian</div>
          </div>

          <h2 style="margin-bottom:8px;">🛡️ ${t('guardian')}</h2>
          <p style="margin-bottom:24px;">Add trusted contacts who get alerted during suspicious activity</p>

          <!-- Add form -->
          <div class="card" style="padding:20px;margin-bottom:24px;">
            <h4 style="margin-bottom:16px;">${t('addGuardian')}</h4>
            <div class="input-group" style="margin-bottom:12px;">
              <label>${t('guardianName')}</label>
              <input class="input" id="gName" placeholder="e.g., Mom, Dad, Friend" />
            </div>
            <div class="input-group" style="margin-bottom:16px;">
              <label>${t('guardianPhone')}</label>
              <input class="input" id="gPhone" type="tel" placeholder="+91 9876543210" />
            </div>
            <button id="addBtn" class="btn btn-primary btn-full">${t('addGuardian')}</button>
          </div>

          <!-- Guardian list -->
          <div class="card" style="padding:20px;margin-bottom:24px;">
            <h4 style="margin-bottom:16px;">Trusted Contacts (${guardians.length})</h4>
            ${guardians.length === 0 ? '<p style="color:var(--text-muted);font-size:0.85rem;">No guardians added yet</p>' :
              guardians.map(g => `
                <div class="guardian-item" style="display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid var(--border-subtle);">
                  <div style="width:40px;height:40px;border-radius:50%;background:var(--accent-purple-dim);display:flex;align-items:center;justify-content:center;font-size:1.1rem;">👤</div>
                  <div style="flex:1;">
                    <p style="font-weight:600;font-size:0.95rem;">${g.name}</p>
                    <p style="font-size:0.8rem;color:var(--text-muted);font-family:var(--font-mono);">${g.phone}</p>
                  </div>
                  <button class="btn btn-secondary btn-sm alert-btn" data-id="${g.id}">🚨 Alert</button>
                  <button class="btn btn-sm remove-btn" data-id="${g.id}" style="background:var(--accent-red-dim);color:var(--accent-red);border:none;padding:8px 12px;">✕</button>
                </div>
              `).join('')}
          </div>

          <!-- Simulated alert -->
          <div class="card" style="padding:20px;margin-bottom:24px;border-color:var(--accent-amber);display:none;" id="alertCard">
            <div style="display:flex;align-items:center;gap:12px;">
              <div style="font-size:2rem;animation:shieldPulse 1s infinite;">🚨</div>
              <div>
                <h4 style="color:var(--accent-amber);">${t('alertTriggered')}</h4>
                <p id="alertMsg" style="font-size:0.85rem;color:var(--text-secondary);"></p>
                <p id="alertTime" style="font-size:0.78rem;color:var(--text-muted);font-family:var(--font-mono);"></p>
              </div>
            </div>
          </div>

          <button id="backBtn" class="btn btn-secondary btn-sm">← ${t('back')}</button>
        </div>
      </div>
    `;

    document.getElementById('addBtn').addEventListener('click', () => {
      const name = document.getElementById('gName').value.trim();
      const phone = document.getElementById('gPhone').value.trim();
      if (!name || !phone) { showToast('Fill in both fields', 'error'); return; }
      addGuardian(name, phone);
      showToast(`${name} added as guardian`, 'success');
      render();
    });

    document.querySelectorAll('.remove-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        removeGuardian(Number(btn.dataset.id));
        showToast('Guardian removed', 'info');
        render();
      });
    });

    document.querySelectorAll('.alert-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const guardians = getGuardians();
        const g = guardians.find(x => x.id === Number(btn.dataset.id));
        if (!g) return;
        btn.disabled = true;
        btn.textContent = 'Sending...';
        const result = await triggerAlert(g);
        const alertCard = document.getElementById('alertCard');
        alertCard.style.display = 'block';
        alertCard.classList.add('animate-fade-in-up');
        document.getElementById('alertMsg').textContent = `Alert sent to ${result.to} (${result.phone})`;
        document.getElementById('alertTime').textContent = new Date(result.timestamp).toLocaleString();
        btn.textContent = '✅ Sent';
        showToast(`Alert sent to ${result.to}!`, 'warning');
      });
    });

    document.getElementById('backBtn').addEventListener('click', () => navigate('/dashboard'));
  }
}
