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
            <div class="qr-container" style="margin:0 auto; background: white; padding: 12px; border-radius: 16px; width: fit-content;">
              <img id="qrImage" alt="QR Code" style="width:150px; height:150px;" />
            </div>
            <div style="margin-top: 16px;">
               <a id="proofLinkShare" href="#" target="_blank" style="font-size: 0.8rem; color: var(--accent-cyan); text-decoration: none; font-weight: bold; background: rgba(0, 255, 255, 0.1); padding: 8px 16px; border-radius: 8px; border: 1px solid var(--accent-cyan);">
                 🔗 VERIFY TOKEN ➔
               </a>
            </div>

            <!-- DIGITAL IDENTITY TOKEN (NFT STYLE) -->
            <div style="margin-top: 32px; border-top: 1px solid rgba(255,255,255,0.05); padding-top: 24px;">
              <div style="background: linear-gradient(45deg, #1e293b, #0f172a); border: 1px solid var(--accent-cyan); border-radius: 16px; padding: 20px; box-shadow: 0 10px 30px rgba(0,0,0,0.5);">
                <div style="font-size:0.6rem; color:var(--accent-cyan); letter-spacing:2px; font-weight:800; margin-bottom:10px;">IDENTITY TOKEN #${credential?.id?.substring(0,8)}</div>
                <div style="font-size:1.2rem; font-weight:700; margin-bottom:15px;">TRUST VAULT SBT</div>
                <div style="display:flex; justify-content:space-between; align-items:flex-end;">
                   <div>
                      <div style="font-size:0.5rem; color:var(--text-muted);">DISCLOSURE</div>
                      <div id="sharedClaimsList" style="font-size:0.7rem;"></div>
                   </div>
                   <div style="text-align:right;">
                      <div style="font-size:0.5rem; color:var(--text-muted);">STATUS</div>
                      <div style="font-size:0.7rem; color:var(--accent-green);">AUTHENTIFIED</div>
                   </div>
                </div>
              </div>
            </div>

          </div>
        </div>

        <div style="display:flex;gap:12px;margin-top:20px;">
          <button id="backBtn" class="btn btn-secondary btn-sm">← Go Back</button>
        </div>
      </div>
    </div>
  `;

  document.getElementById('generateQrBtn').addEventListener('click', async () => {
    const checked = Array.from(document.querySelectorAll('.claim-check:checked')).map(c => c.value);
    if (checked.length === 0) { showToast('Select at least one claim', 'error'); return; }

    const shared = selectClaims(credential, checked);
    const ipfsCID = credential.ipfsProof || 'QmFallback';
    const dbId = credential.id || 'local';
    
    // Create the clickable verification link pointing to your app's Verifier Page
    const purpose = checked.join(',');
    const verificationLink = `${window.location.origin}/#/verifier?id=${dbId}&shared=${purpose}`;

    try {
      const qrUrl = await generateQRDataURL(verificationLink);
      document.getElementById('qrImage').src = qrUrl;
      document.getElementById('proofLinkShare').href = verificationLink;
      document.getElementById('sharedClaimsList').textContent = checked.join(', ').replace(/_/g, ' ').toUpperCase();
      
      document.getElementById('qrOutput').style.display = 'block';
      document.getElementById('qrOutput').classList.add('animate-fade-in-up');
      addToHistory({ type: 'credential_shared', claims: checked });
      showToast('Token Link Generated!', 'success');
    } catch (e) {
      showToast('QR generation failed', 'error');
    }
  });

  document.getElementById('backBtn').addEventListener('click', () => navigate('/dashboard'));
  document.getElementById('verifierBtn').addEventListener('click', () => navigate('/verifier'));
}
