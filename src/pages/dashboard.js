// Trust Vault — Wallet Dashboard
import { t } from '../utils/i18n.js';
import { navigate } from '../utils/router.js';
import { load } from '../utils/storage.js';

export default function dashboardPage(container) {
  const credential = load('credential', null);
  const history = load('history', []);
  const docData = load('docData', {});
  const bio = load('biometricResults', {});

  if (!credential) { navigate('/landing'); return; }

  const scoreColor = credential.risk_score === 'low' ? 'var(--accent-green)' :
                     credential.risk_score === 'medium' ? 'var(--accent-amber)' : 'var(--accent-red)';
  const scoreNum = credential.risk_score === 'low' ? 92 : credential.risk_score === 'medium' ? 65 : 30;
  const circumference = 2 * Math.PI * 54;
  const dashOffset = circumference - (scoreNum / 100) * circumference;

  container.innerHTML = `
    <div class="page" style="min-height:100vh;">
      <div class="container animate-fade-in-up">
        <div class="nav-header">
          <div class="nav-brand"><img src="/favicon.svg" alt="" style="width:28px;height:28px;"/><span>${t('appName')}</span></div>
          <div class="badge badge-green">● Active</div>
        </div>

        <h2 style="margin-bottom:24px;">💼 ${t('dashboard')}</h2>

        <!-- Top cards -->
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px;margin-bottom:24px;">
          <!-- KYC Status -->
          <div class="card" style="text-align:center;padding:24px;">
            <p style="font-size:0.8rem;color:var(--text-muted);text-transform:uppercase;margin-bottom:8px;">${t('kycStatus')}</p>
            <div style="font-size:2rem;margin-bottom:4px;">${credential.kyc_verified ? '✅' : '❌'}</div>
            <p style="font-weight:600;color:${credential.kyc_verified ? 'var(--accent-green)' : 'var(--accent-red)'};">
              ${credential.kyc_verified ? t('verified') : t('notVerified')}
            </p>
          </div>

          <!-- Risk Score Gauge -->
          <div class="card" style="text-align:center;padding:24px;display:flex;flex-direction:column;align-items:center;">
            <p style="font-size:0.8rem;color:var(--text-muted);text-transform:uppercase;margin-bottom:12px;">${t('riskScore')}</p>
            <div class="gauge-container">
              <svg width="140" height="140">
                <circle cx="70" cy="70" r="54" fill="none" stroke="var(--bg-tertiary)" stroke-width="10" />
                <circle cx="70" cy="70" r="54" fill="none" stroke="${scoreColor}" stroke-width="10"
                  stroke-dasharray="${circumference}" stroke-dashoffset="${dashOffset}"
                  stroke-linecap="round" style="transition:stroke-dashoffset 1.5s ease;" />
              </svg>
              <div class="gauge-text">
                <span class="gauge-value" style="color:${scoreColor};">${scoreNum}</span>
                <span class="gauge-label">${credential.risk_score}</span>
              </div>
            </div>
          </div>

          <!-- Last Updated -->
          <div class="card" style="text-align:center;padding:24px;">
            <p style="font-size:0.8rem;color:var(--text-muted);text-transform:uppercase;margin-bottom:8px;">${t('lastUpdated')}</p>
            <div style="font-size:2rem;margin-bottom:4px;">🕐</div>
            <p style="font-weight:500;font-size:0.85rem;font-family:var(--font-mono);">
              ${new Date(credential.issued_at).toLocaleDateString()}<br/>
              ${new Date(credential.issued_at).toLocaleTimeString()}
            </p>
          </div>
        </div>

        <!-- Biometric proof -->
        <div class="card" style="padding:20px;margin-bottom:24px;">
          <h4 style="margin-bottom:12px;">🔬 Biometric Proof</h4>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;">
            ${proofCard('👁️', 'Liveness', credential.biometric_proof.liveness)}
            ${proofCard('💓', 'rPPG Pulse', credential.biometric_proof.rppg)}
            ${proofCard('🔍', 'Deepfake', credential.biometric_proof.deepfake_check === 'pass')}
          </div>
        </div>

        <!-- Action buttons -->
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-bottom:24px;">
          <button class="btn btn-primary" id="showQrBtn">📱 ${t('showQr')}</button>
          <button class="btn btn-secondary" id="shareBtn">🔗 ${t('shareIdentity')}</button>
          <button class="btn btn-secondary" id="historyBtn">📜 ${t('viewHistory')}</button>
          <button class="btn btn-secondary" id="guardianBtn">🛡️ ${t('guardian')}</button>
          <button class="btn btn-secondary" id="verifierBtn">🔍 ${t('verifier')}</button>
        </div>

        <!-- History -->
        <div id="historySection" style="display:none;">
          <div class="card" style="padding:20px;">
            <h4 style="margin-bottom:12px;">📜 Verification History</h4>
            ${history.length === 0 ? '<p style="color:var(--text-muted);font-size:0.85rem;">No history yet</p>' :
              history.slice(0, 10).map(h => `
                <div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--border-subtle);font-size:0.85rem;">
                  <span>${h.type.replace(/_/g, ' ')}</span>
                  <span style="color:var(--text-muted);font-family:var(--font-mono);">${new Date(h.timestamp).toLocaleString()}</span>
                </div>
              `).join('')}
          </div>
        </div>

        <button id="backBtn" class="btn btn-secondary btn-sm" style="margin-top:20px;">← Start Over</button>
      </div>
    </div>
  `;

  document.getElementById('showQrBtn').addEventListener('click', () => navigate('/share'));
  document.getElementById('shareBtn').addEventListener('click', () => navigate('/share'));
  document.getElementById('guardianBtn').addEventListener('click', () => navigate('/guardian'));
  document.getElementById('verifierBtn').addEventListener('click', () => navigate('/verifier'));
  document.getElementById('historyBtn').addEventListener('click', () => {
    const s = document.getElementById('historySection');
    s.style.display = s.style.display === 'none' ? 'block' : 'none';
  });
  document.getElementById('backBtn').addEventListener('click', () => navigate('/landing'));
}

function proofCard(icon, label, passed) {
  return `
    <div style="text-align:center;padding:12px;background:${passed ? 'var(--accent-green-dim)' : 'var(--accent-red-dim)'};border-radius:var(--radius-md);">
      <div style="font-size:1.5rem;">${icon}</div>
      <p style="font-size:0.78rem;margin-top:4px;font-weight:600;color:${passed ? 'var(--accent-green)' : 'var(--accent-red)'};">${label}</p>
      <p style="font-size:0.75rem;color:${passed ? 'var(--accent-green)' : 'var(--accent-red)'};">${passed ? '✔ Pass' : '✘ Fail'}</p>
    </div>
  `;
}
