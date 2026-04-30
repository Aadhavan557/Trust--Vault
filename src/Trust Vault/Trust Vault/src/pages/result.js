// Trust Vault — Risk Result Page
import { t } from '../utils/i18n.js';
import { navigate } from '../utils/router.js';
import { load } from '../utils/storage.js';
import { computeRisk } from '../modules/risk-engine.js';

export default function resultPage(container) {
  const bio = load('biometricResults', {});
  const risk = computeRisk(bio.liveness, bio.deepfake, bio.rppg);

  const colors = { SAFE: 'var(--accent-green)', REVIEW: 'var(--accent-amber)', BLOCK: 'var(--accent-red)' };
  const icons = { SAFE: '🛡️', REVIEW: '⚠️', BLOCK: '🚫' };
  const color = colors[risk.decision];

  container.innerHTML = `
    <div class="page page-centered" style="min-height:100vh;">
      <div class="container-sm animate-fade-in-up">
        <div class="nav-header">
          <div class="nav-brand"><img src="/favicon.svg" alt="" style="width:28px;height:28px;"/><span>${t('appName')}</span></div>
          <div class="badge badge-cyan">Step 4/5</div>
        </div>

        <div style="text-align:center;margin-bottom:32px;">
          <div style="width:120px;height:120px;border-radius:50%;border:4px solid ${color};display:flex;align-items:center;justify-content:center;margin:0 auto 20px;font-size:3rem;box-shadow:0 0 40px ${color}40;animation:checkBounce 0.6s ease-out;">
            ${icons[risk.decision]}
          </div>
          <h1 style="color:${color};margin-bottom:4px;">${risk.decision}</h1>
          <p>Trust Score: <span style="font-weight:700;color:${color};font-family:var(--font-mono);">${risk.score}/100</span></p>
        </div>

        <div class="card" style="padding:24px;margin-bottom:24px;">
          <h4 style="margin-bottom:16px;">Verification Details</h4>
          ${risk.reasons.map(r => `
            <div style="display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid var(--border-subtle);">
              <span style="font-size:1.3rem;">${r.icon}</span>
              <span style="flex:1;font-size:0.95rem;">${r.text}</span>
              <span class="badge badge-${r.status === 'pass' ? 'green' : r.status === 'warn' ? 'amber' : 'red'}">${r.status}</span>
            </div>
          `).join('')}
        </div>

        ${risk.decision !== 'BLOCK' ? `
          <button id="continueBtn" class="btn btn-primary btn-full btn-lg">${t('continue')} → Generate Credential</button>
        ` : `
          <button id="retryBtn" class="btn btn-danger btn-full btn-lg">🔄 Retry Verification</button>
        `}
        <button id="backBtn" class="btn btn-secondary btn-sm" style="margin-top:16px;">← ${t('back')}</button>
      </div>
    </div>
  `;

  document.getElementById('continueBtn')?.addEventListener('click', () => navigate('/credential'));
  document.getElementById('retryBtn')?.addEventListener('click', () => navigate('/biometric'));
  document.getElementById('backBtn').addEventListener('click', () => navigate('/biometric'));
}
