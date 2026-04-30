// Trust Vault — Credential Generation Page
import { t } from '../utils/i18n.js';
import { navigate } from '../utils/router.js';
import { load, save, addToHistory } from '../utils/storage.js';
import { showToast } from '../utils/toast.js';
import { generateCredential } from '../modules/credential.js';
import { computeRisk } from '../modules/risk-engine.js';

export default async function credentialPage(container) {
  const docData = load('docData', { name: 'Unknown', age: 25 });
  const bio = load('biometricResults', {});
  const risk = computeRisk(bio.liveness, bio.deepfake, bio.rppg);

  const credential = await generateCredential(docData, risk, bio);
  save('credential', credential);
  addToHistory({ type: 'credential_generated', decision: risk.decision, score: risk.score });

  const jsonHtml = syntaxHighlight(JSON.stringify(credential, null, 2));

  container.innerHTML = `
    <div class="page page-centered" style="min-height:100vh;">
      <div class="container-sm animate-fade-in-up">
        <div class="nav-header">
          <div class="nav-brand"><img src="/favicon.svg" alt="" style="width:28px;height:28px;"/><span>${t('appName')}</span></div>
          <div class="badge badge-green">Step 5/5</div>
        </div>

        <div style="text-align:center;margin-bottom:24px;">
          <div style="font-size:3rem;margin-bottom:12px;animation:checkBounce 0.6s ease-out;">🎫</div>
          <h2>${t('credential')}</h2>
          <p style="margin-top:4px;">Your verifiable identity credential</p>
        </div>

        <div class="card" style="padding:24px;margin-bottom:24px;">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;">
            <h4>Trust Vault Credential</h4>
            <div class="badge badge-green">Signed ✔</div>
          </div>
          <div class="json-display"><pre style="margin:0;white-space:pre-wrap;">${jsonHtml}</pre></div>
        </div>

        <div class="card" style="padding:16px;margin-bottom:24px;border-color:var(--accent-green);background:var(--accent-green-dim);">
          <div style="display:flex;align-items:center;gap:10px;">
            <span style="font-size:1.3rem;">🔐</span>
            <div>
              <p style="font-size:0.85rem;color:var(--accent-green);font-weight:600;">Privacy Protected</p>
              <p style="font-size:0.78rem;color:var(--text-secondary);">No raw biometrics or document images stored. Only SHA-256 hashed proof.</p>
            </div>
          </div>
        </div>

        <button id="saveBtn" class="btn btn-primary btn-full btn-lg">💼 ${t('saveWallet')}</button>
        <button id="backBtn" class="btn btn-secondary btn-sm" style="margin-top:16px;">← ${t('back')}</button>
      </div>
    </div>
  `;

  document.getElementById('saveBtn').addEventListener('click', () => {
    save('walletActive', true);
    showToast('Credential saved to wallet!', 'success');
    setTimeout(() => navigate('/dashboard'), 800);
  });
  document.getElementById('backBtn').addEventListener('click', () => navigate('/result'));
}

function syntaxHighlight(json) {
  return json.replace(/("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g, (match) => {
    let cls = 'json-number';
    if (/^"/.test(match)) {
      cls = /:$/.test(match) ? 'json-key' : 'json-string';
    } else if (/true|false/.test(match)) {
      cls = 'json-bool';
    }
    return `<span class="${cls}">${match}</span>`;
  });
}
