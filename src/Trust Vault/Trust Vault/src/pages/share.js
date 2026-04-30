// Trust Vault — Share Credential + QR Page
import { t } from '../utils/i18n.js';
import { navigate } from '../utils/router.js';
import { load, addToHistory } from '../utils/storage.js';
import { showToast } from '../utils/toast.js';
import { selectClaims } from '../modules/credential.js';
import { generateQRDataURL } from '../utils/qr.js';

export default function sharePage(container) {
  const credential = load('credential', null);
  if (!credential) { navigate('/landing'); return; }

  const claims = [
    { key: 'kyc_verified', label: 'KYC Verified', checked: true },
    { key: 'age_over_18', label: 'Age Over 18', checked: true },
    { key: 'risk_score', label: 'Risk Score', checked: false },
    { key: 'biometric_proof', label: 'Biometric Proof', checked: false },
  ];

  container.innerHTML = `
    <div class="page page-centered" style="min-height:100vh;">
      <div class="container-sm animate-fade-in-up">
        <div class="nav-header">
          <div class="nav-brand"><img src="/favicon.svg" alt="" style="width:28px;height:28px;"/><span>${t('appName')}</span></div>
        </div>

        <h2 style="margin-bottom:8px;">🔗 ${t('share')}</h2>
        <p style="margin-bottom:24px;">${t('selectClaims')}</p>

        <!-- Simulated request -->
        <div class="card" style="padding:16px;margin-bottom:20px;border-color:var(--accent-purple);background:var(--accent-purple-dim);">
          <p style="font-size:0.82rem;color:var(--accent-purple);font-weight:600;">📨 Incoming Request</p>
          <p style="font-size:0.78rem;color:var(--text-secondary);margin-top:4px;font-family:var(--font-mono);">["kyc_verified", "age_over_18"]</p>
        </div>

        <!-- Claim selection -->
        <div class="card" style="padding:20px;margin-bottom:24px;">
          <h4 style="margin-bottom:16px;">Select Claims to Share</h4>
          ${claims.map(c => `
            <label style="display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid var(--border-subtle);cursor:pointer;">
              <input type="checkbox" class="claim-check" value="${c.key}" ${c.checked ? 'checked' : ''}
                style="width:20px;height:20px;accent-color:var(--accent-cyan);" />
              <span style="flex:1;font-size:0.95rem;">${c.label}</span>
              <span class="badge badge-cyan" style="font-size:0.7rem;">${c.key}</span>
            </label>
          `).join('')}
        </div>

        <button id="generateQrBtn" class="btn btn-primary btn-full btn-lg">📱 ${t('generateQr')}</button>

        <!-- QR Output -->
        <div id="qrOutput" style="display:none;text-align:center;margin-top:24px;">
          <div class="card" style="padding:24px;">
            <h4 style="margin-bottom:16px;">Scan this QR Code</h4>
            <div class="qr-container" style="margin:0 auto;">
              <img id="qrImage" alt="QR Code" />
            </div>
            <p style="font-size:0.78rem;color:var(--text-muted);margin-top:16px;">Contains only selected claims + SHA-256 signature</p>
            <div class="json-display" style="margin-top:16px;text-align:left;max-height:200px;overflow-y:auto;">
              <pre id="sharedJson" style="margin:0;white-space:pre-wrap;font-size:0.78rem;"></pre>
            </div>
          </div>
        </div>

        <div style="display:flex;gap:12px;margin-top:20px;">
          <button id="backBtn" class="btn btn-secondary btn-sm">← ${t('back')}</button>
          <button id="verifierBtn" class="btn btn-secondary btn-sm">🔍 Go to Verifier</button>
        </div>
      </div>
    </div>
  `;

  document.getElementById('generateQrBtn').addEventListener('click', async () => {
    const checked = Array.from(document.querySelectorAll('.claim-check:checked')).map(c => c.value);
    if (checked.length === 0) { showToast('Select at least one claim', 'error'); return; }

    const shared = selectClaims(credential, checked);
    const qrData = btoa(JSON.stringify(shared));

    try {
      const qrUrl = await generateQRDataURL(qrData);
      document.getElementById('qrImage').src = qrUrl;
      document.getElementById('sharedJson').textContent = JSON.stringify(shared, null, 2);
      document.getElementById('qrOutput').style.display = 'block';
      document.getElementById('qrOutput').classList.add('animate-fade-in-up');
      addToHistory({ type: 'credential_shared', claims: checked });
      showToast('QR generated!', 'success');
    } catch (e) {
      showToast('QR generation failed', 'error');
    }
  });

  document.getElementById('backBtn').addEventListener('click', () => navigate('/dashboard'));
  document.getElementById('verifierBtn').addEventListener('click', () => navigate('/verifier'));
}
