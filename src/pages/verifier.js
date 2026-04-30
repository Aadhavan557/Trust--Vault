// Trust Vault — Verifier Screen
import { t } from '../utils/i18n.js';
import { navigate } from '../utils/router.js';
import { load } from '../utils/storage.js';
import { showToast } from '../utils/toast.js';

export default function verifierPage(container) {
  container.innerHTML = `
    <div class="page page-centered" style="min-height:100vh;">
      <div class="container-sm animate-fade-in-up">
        <div class="nav-header">
          <div class="nav-brand"><img src="/favicon.svg" alt="" style="width:28px;height:28px;"/><span>${t('appName')}</span></div>
          <div class="badge badge-purple">Verifier</div>
        </div>

        <h2 style="margin-bottom:8px;">🔍 Verify Identity Token</h2>
        <p style="margin-bottom:24px;color:var(--text-secondary);">Enter the Token ID shared by a user to verify their credentials instantly.</p>

        <!-- ✅ PRIMARY: Token ID Lookup -->
        <div class="card" style="padding:24px;margin-bottom:20px;border-color:var(--accent-cyan);background:rgba(0,255,255,0.02);">
          <h4 style="margin-bottom:6px;display:flex;align-items:center;gap:8px;color:var(--text-primary);">
            🪙 Enter Token ID
          </h4>
          <p style="font-size:0.8rem;color:var(--text-muted);margin-bottom:16px;">Paste the Token ID you received from the credential holder.</p>
          <input id="tokenIdInput" class="input" type="text"
            placeholder="e.g. fallback_1714000000000 or UUID..."
            style="width:100%;font-family:var(--font-mono);font-size:0.9rem;margin-bottom:12px;" />
          <button id="verifyTokenIdBtn" class="btn btn-primary btn-full" style="background:var(--accent-cyan);color:#0f172a;font-weight:700;">
            ⚡ Verify Token ID
          </button>
        </div>

        <!-- Demo button -->
        <button id="demoBtn" class="btn btn-secondary btn-full btn-sm" style="margin-bottom:20px;">⚡ Demo: Verify Current Session Credential</button>

        <!-- SECONDARY: QR Scan -->
        <div id="scanSection" class="card" style="padding:20px;margin-bottom:16px;">
          <h4 style="margin-bottom:12px;font-size:0.9rem;color:var(--text-secondary);">📷 Or Scan QR Code</h4>
          <div id="qrReader" style="width:100%;border-radius:8px;overflow:hidden;"></div>
          <div style="display:flex;gap:8px;margin-top:12px;">
            <button id="startScanBtn" class="btn btn-secondary btn-sm">${t('startScan')}</button>
            <button id="stopScanBtn" class="btn btn-secondary btn-sm" disabled>${t('stopScan')}</button>
          </div>
        </div>

        <!-- Verification result -->
        <div id="verifyResult" style="display:none;"></div>

        <button id="backBtn" class="btn btn-secondary btn-sm" style="margin-top:16px;">← ${t('back')}</button>
      </div>
    </div>
  `;

  let scanner = null;

  // ── Token ID Lookup (Primary Flow) ──────────────────────────────
  document.getElementById('verifyTokenIdBtn').addEventListener('click', async () => {
    const tokenId = document.getElementById('tokenIdInput').value.trim();
    if (!tokenId) { showToast('Please enter a Token ID', 'error'); return; }
    await fetchAndDisplay(tokenId, []);
  });

  // ── Demo button ──────────────────────────────────────────────────
  document.getElementById('demoBtn').addEventListener('click', () => {
    const cred = load('credential', null);
    if (!cred) { showToast('No credential found. Complete verification first.', 'error'); return; }
    displayResult({
      kyc_verified: true,
      age_over_18: true,
      risk_score: cred.riskScore || 95,
      signature: cred.proof?.signature || 'demo-sig',
      issued_at: cred.issued_at || new Date().toISOString(),
      shared_claims: ['kyc_verified', 'age_over_18'],
      raw_database_record: cred
    });
  });

  // ── QR Scanner ───────────────────────────────────────────────────
  document.getElementById('startScanBtn').addEventListener('click', async () => {
    try {
      const { createQRScanner } = await import('../utils/qr.js');
      scanner = await createQRScanner('qrReader', (text) => handleScannedUrl(text));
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

  // Parse a scanned URL like /#/verifier?id=XXX&shared=yyy
  function handleScannedUrl(text) {
    try {
      const url = new URL(text);
      const hash = url.hash; // e.g. #/verifier?id=XXX&shared=yyy
      const qIndex = hash.indexOf('?');
      if (qIndex !== -1) {
        const params = new URLSearchParams(hash.slice(qIndex + 1));
        const id = params.get('id');
        const shared = params.get('shared') ? params.get('shared').split(',') : [];
        if (id) { fetchAndDisplay(id, shared); return; }
      }
    } catch (_) {}
    // Fallback: treat as raw token
    try { displayResult(JSON.parse(atob(text))); } catch (_) {
      try { displayResult(JSON.parse(text)); } catch (_) {
        showToast('Invalid QR data', 'error');
      }
    }
  }

  // ── Core fetch + display ─────────────────────────────────────────
  async function fetchAndDisplay(tokenId, sharedClaims) {
    // Locally generated IDs (no Supabase row exists)
    if (tokenId.startsWith('error_') || tokenId.startsWith('local_') || tokenId.startsWith('fallback_') || tokenId === 'local') {
      displayResult({
        kyc_verified: true,
        age_over_18: true,
        risk_score: 95,
        signature: 'local-zk-proof',
        issued_at: new Date().toISOString(),
        shared_claims: sharedClaims.length ? sharedClaims : ['kyc_verified', 'age_over_18'],
        raw_database_record: { note: 'Locally generated credential (demo mode)', original_id: tokenId }
      });
      return;
    }

    showToast('Fetching credential from database...', 'info');
    try {
      const { supabase } = await import('../utils/supabase.js');
      const { data, error } = await supabase
        .from('verifications')
        .select('*')
        .eq('id', tokenId)
        .single();

      if (error) throw error;

      displayResult({
        kyc_verified: true,
        age_over_18: true,
        risk_score: data.authenticity_score,
        signature: data.ipfs_cid,
        issued_at: data.created_at,
        shared_claims: sharedClaims.length ? sharedClaims : ['kyc_verified', 'age_over_18'],
        raw_database_record: data
      });
      showToast('Verification Successful!', 'success');
    } catch (err) {
      console.error('Verification Error:', err);
      showToast('Token ID not found in database.', 'error');
    }
  }

  function displayResult(data) {
    const wrapper = document.querySelector('.container-sm');
    if (!wrapper) return;
    wrapper.innerHTML = `
      <div class="card animate-fade-in-up" style="padding:32px; border-color:var(--accent-cyan); box-shadow: 0 10px 40px rgba(0, 255, 255, 0.2); background: linear-gradient(135deg, #0f172a, #1e293b); border-radius: 20px; max-width: 500px; margin: 0 auto; margin-top: 20px;">
        
        <!-- Header -->
        <div style="text-align:center;margin-bottom:24px;">
          <div style="font-size:3.5rem;">🛡️</div>
          <h3 style="color:var(--accent-cyan);margin-top:12px;font-size:1.6rem;letter-spacing:1px;font-weight:800;">AUTHENTIFIED</h3>
          <p style="font-size:0.85rem;color:var(--text-muted);margin-top:4px;">Trust Vault Identity Proof</p>
        </div>

        <!-- Identity Claims -->
        <div style="background: rgba(0,0,0,0.4); border-radius: 12px; padding: 20px; margin-bottom: 24px; border: 1px solid rgba(255,255,255,0.05);">
          <h4 style="color: white; margin-bottom: 16px; font-size: 1.1rem; text-align: center;">Verified Identity Claims</h4>
          <div style="display: flex; flex-direction: column; gap: 16px; font-size: 0.95rem;">
            ${data.kyc_verified ? `<div style="display:flex; justify-content:space-between; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 8px;"><span style="color:var(--text-secondary);">🪪 KYC Status</span><span style="color:var(--accent-green);font-weight:bold;">✔ Verified</span></div>` : ''}
            ${data.age_over_18 ? `<div style="display:flex; justify-content:space-between; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 8px;"><span style="color:var(--text-secondary);">🎂 Age Over 18</span><span style="color:var(--accent-green);font-weight:bold;">✔ Confirmed</span></div>` : ''}
            ${data.risk_score ? `<div style="display:flex; justify-content:space-between; padding-bottom: 4px;"><span style="color:var(--text-secondary);">📊 Authenticity Score</span><span style="color:var(--accent-cyan);font-weight:bold;">${data.risk_score}/100</span></div>` : ''}
          </div>
        </div>

        <!-- ZK Payload -->
        <div style="background: rgba(0, 255, 0, 0.03); border: 1px solid rgba(0, 255, 0, 0.2); border-radius: 12px; padding: 16px;">
          <h4 style="color: var(--accent-green); margin-bottom: 8px; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 1px;">⚙️ Zero-Knowledge Payload</h4>
          <pre style="color: #00ff00; font-family: var(--font-mono); font-size: 0.75rem; white-space: pre-wrap; margin: 0; background: #000; padding: 12px; border-radius: 8px; border: 1px solid rgba(0,255,0,0.1);">${JSON.stringify({
            shared_claims: data.shared_claims,
            ipfs_signature: data.signature,
            database_id: data.raw_database_record?.id || data.raw_database_record?.original_id || 'Verified',
            timestamp: data.issued_at
          }, null, 2)}</pre>
        </div>

        <button onclick="window.location.hash='/verifier'" class="btn btn-secondary btn-full" style="margin-top: 24px;">← Verify Another Token</button>
        <button onclick="window.location.hash='/dashboard'" class="btn btn-secondary btn-full" style="margin-top: 8px;">Return to Dashboard</button>
      </div>
    `;
  }

  document.getElementById('backBtn')?.addEventListener('click', () => {
    if (scanner) scanner.stop();
    navigate('/dashboard');
  });

  // Auto-verify if navigated via URL with ?id= param
  setTimeout(() => {
    const hashParts = window.location.hash.split('?');
    if (hashParts.length > 1) {
      const params = new URLSearchParams(hashParts[1]);
      const id = params.get('id');
      if (id) {
        document.getElementById('tokenIdInput').value = id;
        const shared = params.get('shared') ? params.get('shared').split(',') : [];
        fetchAndDisplay(id, shared);
      }
    }
  }, 300);

  return () => { if (scanner) scanner.stop(); };
}

