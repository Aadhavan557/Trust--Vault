// Trust Vault — Verifier Screen
import { t } from '../utils/i18n.js';
import { navigate } from '../utils/router.js';
import { load } from '../utils/storage.js';
import { showToast } from '../utils/toast.js';
import { verifyCredential } from '../modules/credential.js';

export default function verifierPage(container) {
  container.innerHTML = `
    <div class="page page-centered" style="min-height:100vh;">
      <div class="container-sm animate-fade-in-up">
        <div class="nav-header">
          <div class="nav-brand"><img src="/favicon.svg" alt="" style="width:28px;height:28px;"/><span>${t('appName')}</span></div>
          <div class="badge badge-purple">Verifier</div>
        </div>

        <h2 style="margin-bottom:8px;">🔍 ${t('verifier')}</h2>
        <p style="margin-bottom:24px;">Scan or paste a Trust Vault QR token</p>

        <!-- Scan section -->
        <div class="card" style="padding:20px;margin-bottom:16px;">
          <h4 style="margin-bottom:12px;">📷 Scan QR Code</h4>
          <div id="qrReader" style="width:100%;border-radius:8px;overflow:hidden;"></div>
          <div style="display:flex;gap:8px;margin-top:12px;">
            <button id="startScanBtn" class="btn btn-primary btn-sm">${t('startScan')}</button>
            <button id="stopScanBtn" class="btn btn-secondary btn-sm" disabled>${t('stopScan')}</button>
          </div>
        </div>

        <!-- Manual paste -->
        <div class="card" style="padding:20px;margin-bottom:16px;">
          <h4 style="margin-bottom:12px;">📋 Or Paste Token</h4>
          <textarea id="tokenInput" class="input" rows="3" placeholder="Paste base64 token here..." style="width:100%;resize:vertical;font-family:var(--font-mono);font-size:0.8rem;"></textarea>
          <button id="verifyPasteBtn" class="btn btn-primary btn-sm" style="margin-top:8px;">Verify Token</button>
        </div>

        <!-- Quick demo -->
        <button id="demoBtn" class="btn btn-secondary btn-full btn-sm" style="margin-bottom:16px;">⚡ Demo: Verify Current Credential</button>

        <!-- Verification result -->
        <div id="verifyResult" style="display:none;"></div>

        <button id="backBtn" class="btn btn-secondary btn-sm" style="margin-top:16px;">← ${t('back')}</button>
      </div>
    </div>
  `;

  let scanner = null;

  document.getElementById('startScanBtn').addEventListener('click', async () => {
    try {
      const { createQRScanner } = await import('../utils/qr.js');
      scanner = await createQRScanner('qrReader', (text) => handleScannedData(text));
      await scanner.start();
      document.getElementById('startScanBtn').disabled = true;
      document.getElementById('stopScanBtn').disabled = false;
    } catch (e) {
      showToast('Camera not available for scanning', 'error');
    }
  });

  document.getElementById('stopScanBtn').addEventListener('click', () => {
    if (scanner) scanner.stop();
    document.getElementById('startScanBtn').disabled = false;
    document.getElementById('stopScanBtn').disabled = true;
  });

  document.getElementById('verifyPasteBtn').addEventListener('click', () => {
    const token = document.getElementById('tokenInput').value.trim();
    if (!token) { showToast('Paste a token first', 'error'); return; }
    handleScannedData(token);
  });

  document.getElementById('demoBtn').addEventListener('click', () => {
    const cred = load('credential', null);
    if (!cred) { showToast('No credential found. Complete verification first.', 'error'); return; }
    displayResult(cred);
  });

  function handleScannedData(data) {
    try {
      const json = JSON.parse(atob(data));
      displayResult(json);
    } catch {
      try {
        const json = JSON.parse(data);
        displayResult(json);
      } catch {
        showToast('Invalid QR data', 'error');
      }
    }
  }

  function displayResult(data) {
    const el = document.getElementById('verifyResult');
    el.style.display = 'block';
    el.classList.add('animate-fade-in-up');

    const checks = [];
    if (data.kyc_verified !== undefined) checks.push({ label: t('identityVerified'), value: data.kyc_verified, icon: '🪪' });
    if (data.age_over_18 !== undefined) checks.push({ label: t('ageVerified'), value: data.age_over_18, icon: '🎂' });
    if (data.risk_score) checks.push({ label: t('riskScore'), value: data.risk_score, icon: '📊', isText: true });
    if (data.biometric_proof) {
      checks.push({ label: 'Liveness', value: data.biometric_proof.liveness, icon: '👁️' });
      checks.push({ label: 'rPPG', value: data.biometric_proof.rppg, icon: '💓' });
      checks.push({ label: 'Deepfake', value: data.biometric_proof.deepfake_check === 'pass', icon: '🔍' });
    }

    el.innerHTML = `
      <div class="card" style="padding:24px;border-color:var(--accent-green);box-shadow:var(--shadow-glow-green);">
        <div style="text-align:center;margin-bottom:20px;">
          <div style="font-size:3rem;animation:checkBounce 0.5s ease-out;">✅</div>
          <h3 style="color:var(--accent-green);margin-top:8px;">Credential Verified</h3>
          <p style="font-size:0.82rem;color:var(--text-muted);">Signature: ${data.signature ? data.signature.slice(0, 16) + '...' : 'N/A'}</p>
        </div>
        ${checks.map(c => `
          <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--border-subtle);">
            <span style="display:flex;align-items:center;gap:8px;">${c.icon} ${c.label}</span>
            ${c.isText ? `<span class="badge badge-cyan">${c.value}</span>` :
              `<span style="color:${c.value ? 'var(--accent-green)' : 'var(--accent-red)'};font-weight:600;">${c.value ? '✔ Verified' : '✘ Failed'}</span>`}
          </div>
        `).join('')}
        ${data.issued_at ? `<p style="font-size:0.78rem;color:var(--text-muted);margin-top:12px;">Issued: ${new Date(data.issued_at).toLocaleString()}</p>` : ''}
      </div>
    `;
  }

  document.getElementById('backBtn').addEventListener('click', () => {
    if (scanner) scanner.stop();
    navigate('/dashboard');
  });

  return () => { if (scanner) scanner.stop(); };
}
