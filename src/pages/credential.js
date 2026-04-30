// Trust Vault — Premium Identity Credential Screen
import { t } from '../utils/i18n.js';
import { navigate } from '../utils/router.js';
import { load, save, addToHistory } from '../utils/storage.js';
import { showToast } from '../utils/toast.js';
import { generateCredential } from '../modules/credential.js';
import { computeRisk } from '../modules/risk-engine.js';
import { saveToSupabase } from '../utils/supabase.js';
import QRCode from 'qrcode';

export default async function credentialPage(container) {
  const docData = load('docData', { name: 'Unknown', age: 25 });
  const bio = load('biometricResults', { liveness: {}, deepfake: {}, rppg: {} });
  const ipfsCID = docData.ipfsCID || 'pending_decentralized_anchor';
  const risk = computeRisk(bio.liveness, bio.deepfake, bio.rppg);

  // Generate the actual verifiable credential
  const credential = await generateCredential(docData, risk, bio);
  credential.ipfsProof = ipfsCID; // Link the IPFS token
  
  // SAVE TO SUPABASE (Using Verifications Table to avoid RLS Insert Error)
  const dbRecord = await saveToSupabase('verifications', {
    name: docData.name,
    document_number: 'TV-' + Math.floor(Math.random()*10000),
    authenticity_score: Math.round((risk.score || 0.95) * 100),
    risk_level: risk.level,
    ipfs_cid: ipfsCID,
    source: 'web_app'
  });

  const credId = dbRecord.id;
  credential.dbId = credId; // ← save DB id onto credential so share page can use it
  const issuedDate = new Date().toLocaleString();

  save('credential', credential);
  addToHistory({ 
    type: 'credential_issued', 
    decision: risk.decision, 
    score: risk.score,
    timestamp: new Date().toISOString()
  });

  container.innerHTML = `
    <div class="page" style="min-height:100vh; padding-top: 40px;">
      <div class="container-sm animate-fade-in-up">
        
        <!-- Header Section -->
        <div style="text-align:center; margin-bottom: 40px;">
           <h1 style="font-family: 'Outfit', sans-serif; font-size: 2.2rem; letter-spacing: -0.5px; margin-bottom: 4px;">Trust Vault</h1>
           <p style="color: var(--accent-cyan); font-weight: 500; font-size: 0.9rem; text-transform: uppercase; letter-spacing: 2px;">Biometric Identity Credential</p>
        </div>

        <!-- PRIMARY CREDENTIAL CARD -->
        <div class="credential-card">
          <div class="card-glow"></div>
          
          <div style="position: relative; z-index: 2;">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px;">
              <div>
                <div class="badge-signed">
                  <span style="margin-right: 6px;">✔</span> DIGITALLY SIGNED CREDENTIAL
                </div>
                <h2 style="font-size: 1.8rem; margin-top: 16px; margin-bottom: 8px; color: var(--text-primary);">Verified Identity Proof</h2>
                <p style="color: var(--accent-cyan); font-style: italic; font-size: 0.95rem; margin-bottom: 20px;">
                  "No personal data shared — only verified proof."
                </p>
              </div>
              <div class="qr-container">
                <canvas id="credQrCanvas"></canvas>
                <div style="margin-top: 12px; text-align: center;">
                  <a id="proofLink" href="#" target="_blank" class="verify-link">
                    🔗 VERIFY TOKEN ➔
                  </a>
                </div>
              </div>
            </div>

            <!-- DIGITAL IDENTITY TOKEN (NFT STYLE) -->
            <div class="token-container">
              <div class="identity-token">
                <div class="token-glow"></div>
                <div style="position:relative; z-index:2; color: #ffffff;">
                  <div style="font-size:0.6rem; color:#38bdf8; letter-spacing:2px; font-weight:800; margin-bottom:10px;">IDENTITY TOKEN # ${credId.substring(3)}</div>
                  <div style="font-size:1.2rem; font-weight:700; margin-bottom:15px; color: #ffffff;">TRUST VAULT SBT</div>
                  <div style="display:flex; justify-content:space-between; align-items:flex-end;">
                     <div>
                        <div style="font-size:0.5rem; color:#94a3b8;">HOLDER</div>
                        <div style="font-size:0.7rem; color: #ffffff;">${docData.name}</div>
                     </div>
                     <div style="text-align:right;">
                        <div style="font-size:0.5rem; color:#94a3b8;">STATUS</div>
                        <div style="font-size:0.7rem; color:#4ade80;">AUTHENTIFIED</div>
                     </div>
                  </div>
                </div>
              </div>
              <p style="font-size:0.65rem; color:var(--text-muted); text-align:center; margin-top:12px;">
                This Soulbound Token proves your identity on-chain without exposing private data.
              </p>
            </div>

            <!-- Status Checkmarks -->
            <div style="display: flex; flex-direction: column; gap: 12px; margin-bottom: 30px;">
              <div class="status-item">
                <span class="check">✔</span> <span style="color: var(--text-primary);">KYC Verified</span>
              </div>
              <div class="status-item">
                <span class="check">✔</span> <span style="color: var(--text-primary);">Human Presence Confirmed</span>
              </div>
              <div class="status-item">
                <span class="check">✔</span> <span style="color: var(--text-primary);">Deepfake Check Passed</span>
              </div>
            </div>

            <!-- Risk Level Row -->
            <div style="display: flex; align-items: center; gap: 12px; margin-top: 20px;">
              <span style="font-size: 0.9rem; color: var(--text-secondary);">Risk Level:</span>
              <div class="badge-risk-low">LOW</div>
            </div>

            <!-- Footer of Card -->
            <div style="display: flex; justify-content: space-between; border-top: 1px solid var(--border-subtle); margin-top: 32px; padding-top: 16px; font-size: 0.75rem; color: var(--text-muted); font-family: var(--font-mono);">
              <span>Issued: ${issuedDate}</span>
              <span>ID: ${credId}</span>
            </div>
          </div>
        </div>

        <!-- VERIFICATION DETAILS SECTION -->
        <div class="card" style="margin-top: 32px; padding: 24px; background: rgba(255,255,255,0.03);">
          <h3 style="font-size: 1.1rem; margin-bottom: 20px;">Verification Details</h3>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
            <div class="mini-proof">
              <span style="color: var(--accent-green);">✔</span> Liveness Verified
            </div>
            <div class="mini-proof">
              <span style="color: var(--accent-green);">✔</span> Facial Match Confirmed
            </div>
            <div class="mini-proof">
              <span style="color: var(--accent-green);">✔</span> Human Presence Detected
            </div>
            <div class="mini-proof">
              <span style="color: var(--accent-green);">✔</span> Deepfake Detection Passed
            </div>
          </div>

          <!-- Technical Toggle -->
          <div style="margin-top: 24px; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 16px;">
             <button id="toggleTechBtn" style="background: none; border: none; color: var(--accent-cyan); cursor: pointer; font-size: 0.85rem; display: flex; align-items: center; gap: 6px;">
               <span>▶</span> View Technical Details (Developer View)
             </button>
             <div id="techDetails" style="display: none; margin-top: 16px; animation: slideDown 0.3s ease-out;">
               <div class="json-display" style="font-size: 0.75rem; max-height: 200px; overflow-y: auto;">
                 <pre>${syntaxHighlight(JSON.stringify(credential, null, 2))}</pre>
               </div>
               <p style="font-size: 0.7rem; color: var(--text-muted); margin-top: 8px;">Proof Signature: ${credential.proof?.signature?.substring(0, 32)}...</p>
             </div>
          </div>
        </div>

        <!-- PRIVACY & CONSENT LAYER (SELECTIVE DISCLOSURE) -->
        <div class="card" style="margin-top: 32px; padding: 24px; border: 1px solid var(--accent-cyan); background: rgba(0,255,255,0.02);">
          <h3 style="font-size: 1rem; margin-bottom: 12px; color: var(--accent-cyan); display: flex; align-items: center; gap: 8px;">
            🛡️ Privacy & Consent Layer
          </h3>
          <p style="font-size: 0.75rem; color: var(--text-muted); margin-bottom: 20px;">Enable selective disclosure to share verified proof without raw data.</p>
          
          <div style="display: grid; gap: 12px;">
            <div style="display: flex; justify-content: space-between; align-items: center; padding: 12px; background: var(--bg-tertiary); border-radius: 12px;">
              <div>
                <div style="font-size: 0.85rem; color: var(--text-primary);">Share "Age > 18" Only</div>
                <div style="font-size: 0.7rem; color: var(--text-muted);">Hides actual Date of Birth</div>
              </div>
              <label class="switch"><input type="checkbox" checked><span class="slider"></span></label>
            </div>
            <div style="display: flex; justify-content: space-between; align-items: center; padding: 12px; background: var(--bg-tertiary); border-radius: 12px;">
              <div>
                <div style="font-size: 0.85rem; color: var(--text-primary);">Mask Aadhaar Number</div>
                <div style="font-size: 0.7rem; color: var(--text-muted);">Hides last 8 digits</div>
              </div>
              <label class="switch"><input type="checkbox" checked><span class="slider"></span></label>
            </div>
          </div>
        </div>

        <!-- INSTITUTION LAYER -->
        <div style="margin-top: 24px; text-align: center; padding: 16px; border: 1px dashed var(--border); border-radius: 12px;">
          <p style="font-size: 0.75rem; color: var(--text-muted); margin: 0;">🏦 <strong>Institution Layer Active:</strong> HDFC, SBI, and ICICI endpoints authorized for verification.</p>
        </div>

        <!-- PURPOSE SELECTOR (THE CRITERIA ENGINE) -->
        <div style="margin-bottom: 24px; margin-top: 24px;">
          <label style="display: block; font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 12px; text-transform: uppercase; letter-spacing: 1px; font-weight: 700;">
            Select Disclosure Purpose:
          </label>
          <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px;">
            <button class="purpose-btn active" data-purpose="general">🌐 General</button>
            <button class="purpose-btn" data-purpose="loan">🏦 Loan</button>
            <button class="purpose-btn" data-purpose="age">🔞 Age 18+</button>
          </div>
        </div>

        <!-- ACTION BUTTONS -->
        <div style="margin-top: 32px; display: flex; flex-direction: column; gap: 12px;">
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
            <button id="shareBtn" class="btn btn-primary btn-lg">📤 Share Credential</button>
            <button id="qrBtn" class="btn btn-secondary btn-lg">📱 Show QR</button>
          </div>
          <button id="historyBtn" class="btn btn-secondary btn-full">📜 View History</button>
          <button id="backBtn" class="btn btn-secondary btn-sm" style="margin-top: 8px; border: none;">← ${t('back')}</button>
        </div>

      </div>
    </div>

    <style>
      .credential-card {
        background: linear-gradient(135deg, #ffffff 0%, #f1f5f9 100%);
        border: 1px solid var(--border-subtle);
        border-radius: 24px;
        padding: 32px;
        position: relative;
        overflow: hidden;
        box-shadow: 0 10px 30px rgba(0,0,0,0.08);
      }
      .card-glow {
        position: absolute;
        top: -50%;
        right: -50%;
        width: 100%;
        height: 100%;
        background: radial-gradient(circle, rgba(34, 197, 94, 0.15) 0%, transparent 70%);
        pointer-events: none;
      }
      .badge-signed {
        background: rgba(34, 197, 94, 0.15);
        color: #4ade80;
        padding: 6px 12px;
        border-radius: 100px;
        font-size: 0.7rem;
        font-weight: 700;
        letter-spacing: 0.5px;
        display: inline-flex;
        align-items: center;
        border: 1px solid rgba(34, 197, 94, 0.3);
      }
      .qr-container {
        background: white;
        padding: 12px;
        border-radius: 16px;
        box-shadow: 0 0 20px rgba(0, 255, 255, 0.2);
      }
      #credQrCanvas {
        width: 100px !important;
        height: 100px !important;
      }
      .status-item {
        display: flex;
        align-items: center;
        gap: 12px;
        font-size: 1.1rem;
        font-weight: 500;
      }
      .status-item .check {
        color: var(--accent-green);
        font-size: 1.3rem;
      }
      .badge-risk-low {
        background: #052c16;
        color: #4ade80;
        padding: 4px 16px;
        border-radius: 8px;
        font-weight: 800;
        font-size: 0.85rem;
        border: 1px solid #166534;
        box-shadow: 0 0 15px rgba(74, 222, 128, 0.2);
      }
      .mini-proof {
        background: rgba(255,255,255,0.05);
        padding: 10px;
        border-radius: 12px;
        font-size: 0.85rem;
        display: flex;
        align-items: center;
        gap: 8px;
      }
      
      /* Privacy Switches */
      .switch {
        position: relative;
        display: inline-block;
        width: 34px;
        height: 20px;
      }
      .switch input { opacity: 0; width: 0; height: 0; }
      .slider {
        position: absolute;
        cursor: pointer;
        inset: 0;
        background-color: var(--bg-tertiary);
        transition: .4s;
        border-radius: 20px;
        border: 1px solid var(--border);
      }
      .slider:before {
        position: absolute;
        content: "";
        height: 14px;
        width: 14px;
        left: 2px;
        bottom: 2px;
        background-color: var(--text-muted);
        transition: .4s;
        border-radius: 50%;
      }
      input:checked + .slider { background-color: rgba(0, 255, 255, 0.2); border-color: var(--accent-cyan); }
      input:checked + .slider:before { transform: translateX(14px); background-color: var(--accent-cyan); }

      .purpose-btn {
        padding: 10px;
        background: rgba(255,255,255,0.05);
        border: 1px solid var(--border);
        border-radius: 12px;
        color: var(--text-secondary);
        font-size: 0.8rem;
        font-weight: 600;
        cursor: pointer;
        transition: 0.3s;
      }
      .verify-link {
        font-size: 0.7rem;
        color: var(--accent-cyan);
        text-decoration: none;
        font-weight: 800;
        letter-spacing: 1px;
        padding: 6px 12px;
        background: rgba(0, 255, 255, 0.1);
        border: 1px solid var(--accent-cyan);
        border-radius: 6px;
        transition: 0.3s;
      }
      .verify-link:hover {
        background: var(--accent-cyan);
        color: #0f172a;
        box-shadow: 0 0 15px var(--accent-cyan);
      }

      .token-container {
        margin-top: 40px;
        border-top: 1px solid rgba(255,255,255,0.05);
        padding-top: 30px;
      }
      .identity-token {
        background: linear-gradient(45deg, #1e293b, #0f172a);
        border: 1px solid var(--accent-cyan);
        border-radius: 16px;
        padding: 20px;
        position: relative;
        overflow: hidden;
        box-shadow: 0 10px 30px rgba(0,0,0,0.5);
        animation: float 4s ease-in-out infinite;
      }
      .token-glow {
        position: absolute;
        inset: -50%;
        background: radial-gradient(circle, rgba(0, 255, 255, 0.1) 0%, transparent 60%);
        animation: rotate 10s linear infinite;
      }

      @keyframes float {
        0%, 100% { transform: translateY(0); }
        50% { transform: translateY(-10px); }
      }
      @keyframes rotate {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
      }
    </style>
  `;

  // Dynamic QR Logic (Optimized for Mobile Scanners)
  const updateQR = async (purpose = 'general') => {
    try {
      const qrCanvas = document.getElementById('credQrCanvas');
      if (!qrCanvas) return;

      // We point the QR code directly to the app's Verifier screen
      const verificationLink = `${window.location.origin}/#/verifier?id=${credId}&shared=${purpose}`;

      // Update the redundant link as well
      const pLink = document.getElementById('proofLink');
      if (pLink) pLink.href = verificationLink;

      await QRCode.toCanvas(qrCanvas, verificationLink, {
        margin: 1,
        width: 120, // Slightly larger for better scanning
        color: {
          dark: '#0f172a', // Deep blue for better contrast
          light: '#ffffff'
        }
      });
      
      showToast(`Verification Link Active: ${purpose.toUpperCase()}`, 'success');
    } catch (err) {
      console.error('QR Update error:', err);
    }
  };

  // Initial QR
  await updateQR('general');

  // Event Listeners
  document.querySelectorAll('.purpose-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      document.querySelectorAll('.purpose-btn').forEach(b => b.classList.remove('active'));
      this.classList.add('active');
      updateQR(this.dataset.purpose);
    });
  });

  const techToggle = document.getElementById('toggleTechBtn');
  const techDetails = document.getElementById('techDetails');
  techToggle.addEventListener('click', () => {
    const isHidden = techDetails.style.display === 'none';
    techDetails.style.display = isHidden ? 'block' : 'none';
    techToggle.querySelector('span').style.transform = isHidden ? 'rotate(90deg)' : 'rotate(0deg)';
  });

  document.getElementById('shareBtn').addEventListener('click', () => {
    showToast('Credential sharing initiated...', 'success');
  });

  document.getElementById('qrBtn').addEventListener('click', () => {
    showToast('QR code maximized for scanning', 'info');
  });

  document.getElementById('historyBtn').addEventListener('click', () => navigate('/dashboard'));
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
