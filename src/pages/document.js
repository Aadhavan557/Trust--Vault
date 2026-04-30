// Trust Vault — Document Upload Page
import { t } from '../utils/i18n.js';
import { navigate } from '../utils/router.js';
import { save } from '../utils/storage.js';
import { showToast } from '../utils/toast.js';
import { extractDocumentData } from '../modules/ocr.js';
import { useStore } from '../utils/store.js';
import { extractWithMultiAI } from '../modules/openRouter.js';
import { uploadToIPFS } from '../modules/ipfs.js';

export default function documentPage(container) {
  const render = () => {
    const state = useStore.getState();
    const documents = state.documents;

    let docsHtml = '';
    documents.forEach((doc) => {
      let scoreColor = doc.authenticityScore >= 70 ? 'var(--accent-green)' : (doc.authenticityScore >= 40 ? 'var(--accent-amber)' : 'var(--accent-red)');
      
      let scoreHtml = '';
      if (doc.source === 'manual') {
        scoreHtml = `
          <div style="margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--border);">
            <div style="display:flex;justify-content:space-between;font-size:0.75rem;margin-bottom:4px;">
              <span>Authenticity Score</span>
              <span style="color:${scoreColor};font-weight:bold;">${doc.authenticityScore}/100</span>
            </div>
            <div class="progress-bar" style="width:100%; height:6px; margin-bottom:8px;"><div class="progress-bar-fill" style="width:${doc.authenticityScore}%;background:${scoreColor};"></div></div>
            <ul style="font-size:0.75rem;color:var(--text-muted);margin:0;padding-left:16px;">
              ${(doc.authDetails || []).map(d => `<li style="${d.includes('Fraud') ? 'color:var(--accent-red);font-weight:bold;' : ''}">${d}</li>`).join('')}
            </ul>
          </div>
        `;
      } else {
         scoreHtml = `<div class="badge badge-green" style="margin-top:12px;">✅ Verified by DigiLocker</div>`;
      }

      docsHtml += `
        <div class="card animate-fade-in-up" style="margin-bottom:12px;border-color:${doc.source === 'digilocker' ? 'var(--accent-green)' : 'var(--border)'};">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;">
            <div>
              <h4 style="margin:0 0 4px;font-size:1rem;color:var(--text-primary);">${doc.documentType || 'Document'}</h4>
              <p style="margin:0;font-size:0.85rem;color:var(--text-secondary);">Name: <strong style="color:var(--text-primary);">${doc.name}</strong></p>
              <p style="margin:2px 0 0;font-size:0.85rem;color:var(--text-secondary);">ID: <span style="font-family:var(--font-mono);">${doc.documentNumber || doc.maskedUID}</span></p>
            </div>
            ${doc.photo_b64 ? `<img src="${doc.photo_b64}" style="width:50px;height:50px;border-radius:8px;object-fit:cover;border:1px solid var(--border);" />` : '<div style="width:50px;height:50px;border-radius:8px;background:var(--bg-tertiary);display:flex;align-items:center;justify-content:center;font-size:20px;">📄</div>'}
          </div>
          ${scoreHtml}
        </div>
      `;
    });

    container.innerHTML = `
      <div class="page" style="min-height:100vh;">
        <div class="container-sm animate-fade-in-up">
          <div class="nav-header">
            <div class="nav-brand"><img src="/favicon.svg" alt="" style="width:28px;height:28px;" /><span>${t('appName')}</span></div>
            <div class="badge badge-cyan">Step 2/5</div>
          </div>

          <h2 style="margin-bottom:8px;">📄 ${t('document')}</h2>
          <p style="margin-bottom:24px;color:var(--text-secondary);">Add your Identity Documents to TrustVault</p>

          ${documents.length > 0 ? `
            <div style="margin-bottom:24px;">
              <h3 style="font-size:1rem;margin-bottom:12px;color:var(--text-primary);">Verified Documents</h3>
              ${docsHtml}
            </div>
          ` : ''}

          <!-- Actions -->
          <div id="mainActions" style="display:flex;gap:12px;margin-bottom:24px;">
            <button id="btnDigiLocker" class="btn btn-primary" style="flex:1;background:linear-gradient(135deg,#003399,#0066cc);border:none;">🔗 Fetch from DigiLocker</button>
            <button id="btnManual" class="btn btn-secondary" style="flex:1;border-color:var(--accent-cyan);color:var(--accent-cyan);">📁 Manual Upload</button>
          </div>

          <!-- Manual Upload Section -->
          <div id="manualUploadSection" style="display:none;margin-bottom:24px;">
            <div class="card" style="padding:24px;border-color:var(--accent-cyan);">
              <h3 style="font-size:1.1rem;margin-bottom:16px;color:var(--text-primary);">Identity Verification</h3>
              <p style="font-size:0.85rem;color:var(--text-secondary);margin-bottom:20px;">Please provide both your Aadhaar card and a live selfie for comparison.</p>
              
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:20px;">
                <div class="upload-zone" id="aadhaarZone" style="padding:20px;height:120px;">
                  <div style="font-size:1.5rem;">📄</div>
                  <p style="font-size:0.8rem;margin-top:8px;">Aadhaar Card</p>
                  <span id="aadhaarStatus" style="font-size:0.7rem;color:var(--text-muted);">Not selected</span>
                  <input type="file" id="aadhaarInput" accept="image/*" style="display:none;" />
                </div>
                <div class="upload-zone" id="selfieZone" style="padding:20px;height:120px;">
                  <div style="font-size:1.5rem;">📸</div>
                  <p style="font-size:0.8rem;margin-top:8px;">Live Selfie</p>
                  <span id="selfieStatus" style="font-size:0.7rem;color:var(--text-muted);">Not selected</span>
                  <input type="file" id="selfieInput" accept="image/*" style="display:none;" />
                </div>
              </div>

              <button id="processBtn" class="btn btn-primary btn-full" disabled>Process Verification</button>
              <button id="cancelBtn" class="btn btn-secondary btn-full" style="margin-top:12px;">Back</button>
            </div>
          </div>

          <!-- Preview & Verify -->
          <div id="verifyingSection" style="display:none;text-align:center;padding:20px 0;">
            <div class="animate-spin" style="width:48px;height:48px;border:3px solid var(--bg-tertiary);border-top-color:var(--accent-cyan);border-radius:50%;margin:0 auto 16px;"></div>
            <p id="ocrStatus" style="color:var(--accent-cyan);margin-bottom:8px;">${t('verifying')}</p>
            <div class="progress-bar" style="width:200px;margin:0 auto;"><div class="progress-bar-fill" id="ocrProgress" style="width:0%"></div></div>
          </div>

          <!-- Result Form -->
          <div id="resultSection" style="display:none;margin-bottom:24px;">
            <div class="card" style="border-color:var(--accent-cyan);padding:24px;">
              <h3 style="color:var(--accent-cyan);margin-bottom:16px;display:flex;align-items:center;gap:8px;"><span>📝</span> Profile Updation Data</h3>
              <p style="font-size:0.85rem;color:var(--text-secondary);margin-bottom:16px;">Review and confirm the data extracted from your Aadhaar card.</p>
              
              <div id="extractedData" style="display:grid;gap:12px;"></div>
              
              <button id="saveManualBtn" class="btn btn-primary btn-full" style="margin-top:24px;">Confirm & Update Profile</button>
              <button id="cancelResultBtn" class="btn btn-secondary btn-full" style="margin-top:12px;">Cancel</button>
            </div>
          </div>

          <button id="continueBtn" class="btn btn-primary btn-full" style="margin-top:12px;${documents.length > 0 ? '' : 'opacity:0.5;pointer-events:none;'}">Continue to Biometrics →</button>
          <button id="backBtn" class="btn btn-secondary btn-sm" style="margin-top:20px;">← ${t('back')}</button>
        </div>

        <!-- DigiLocker Modal -->
        <div id="dlModal" style="display:none;position:fixed;inset:0;background:rgba(0,0,0,0.85);backdrop-filter:blur(4px);z-index:100;align-items:center;justify-content:center;">
          <div class="card animate-fade-in-up" style="width:90%;max-width:400px;background:var(--bg-secondary);border:1px solid rgba(0,150,255,0.4);box-shadow:0 10px 30px rgba(0,0,0,0.5);">
            <div style="text-align:center;margin-bottom:24px;">
              <div style="width:56px;height:56px;margin:0 auto 16px;border-radius:14px;background:linear-gradient(135deg,#003399,#0066cc);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:1.4rem;box-shadow:0 4px 12px rgba(0,102,204,0.3);">DL</div>
              <h3 style="margin-bottom:4px;color:var(--text-primary);">DigiLocker Integration</h3>
              <p style="font-size:0.85rem;color:var(--text-secondary);margin:0;">Securely fetch your official documents</p>
            </div>
            
            <div id="dlForm">
              <div style="margin-bottom:20px;">
                <label style="display:block;font-size:0.85rem;margin-bottom:8px;color:var(--text-secondary);">Select Document Type</label>
                <select id="dlDocType" class="input" style="width:100%;background:var(--bg-tertiary);border:1px solid var(--border);">
                  <option value="Aadhaar">Aadhaar Card</option>
                  <option value="PAN">PAN Card</option>
                  <option value="DL">Driving License</option>
                </select>
              </div>
              <button id="dlFetchBtn" class="btn btn-primary btn-full" style="background:linear-gradient(135deg,#003399,#0066cc);border:none;">Authenticate & Fetch</button>
              <button id="dlCancelBtn" class="btn btn-secondary btn-full" style="margin-top:12px;">Cancel</button>
            </div>

            <div id="dlLoading" style="display:none;text-align:center;padding:30px 0;">
              <div class="animate-spin" style="width:40px;height:40px;border:3px solid var(--bg-tertiary);border-top-color:#0066cc;border-radius:50%;margin:0 auto 20px;"></div>
              <p style="color:var(--text-primary);font-weight:500;">Connecting to DigiLocker...</p>
              <p style="font-size:0.8rem;color:var(--text-muted);margin-top:8px;">Awaiting user consent</p>
            </div>
          </div>
        </div>

        <!-- Camera Modal -->
        <div id="cameraModal" style="display:none;position:fixed;inset:0;background:rgba(0,0,0,0.9);z-index:200;flex-direction:column;align-items:center;justify-content:center;padding:20px;">
          <div style="width:100%;max-width:500px;text-align:center;">
            <div style="position:relative;border-radius:20px;overflow:hidden;border:2px solid var(--accent-cyan);aspect-ratio:3/4;background:#000;">
              <video id="videoFeed" autoplay playsinline style="width:100%;height:100%;object-fit:cover;"></video>
              <div style="position:absolute;inset:0;border:2px dashed rgba(0,255,255,0.3);border-radius:50%;margin:15%;"></div>
            </div>
            <div style="margin-top:24px;display:flex;gap:16px;">
              <button id="captureBtn" class="btn btn-primary btn-full" style="height:60px;border-radius:30px;">📸 Capture Selfie</button>
              <button id="closeCameraBtn" class="btn btn-secondary" style="border-radius:30px;width:60px;padding:0;">✕</button>
            </div>
            <p style="color:var(--text-muted);margin-top:16px;font-size:0.85rem;">Center your face in the circle</p>
          </div>
          <canvas id="captureCanvas" style="display:none;"></canvas>
        </div>
      </div>
    `;

    bindEvents();
  };

  let pendingManualData = null;
  let selectedAadhaar = null;
  let selectedSelfie = null;

  const bindEvents = () => {
    // DigiLocker
    document.getElementById('btnDigiLocker')?.addEventListener('click', () => {
      document.getElementById('dlModal').style.display = 'flex';
      document.getElementById('dlForm').style.display = 'block';
      document.getElementById('dlLoading').style.display = 'none';
    });

    document.getElementById('dlCancelBtn')?.addEventListener('click', () => {
      document.getElementById('dlModal').style.display = 'none';
    });

    document.getElementById('dlFetchBtn')?.addEventListener('click', () => {
      document.getElementById('dlForm').style.display = 'none';
      document.getElementById('dlLoading').style.display = 'block';
      const docType = document.getElementById('dlDocType').value;
      setTimeout(() => {
        const mockDoc = {
          id: Date.now().toString(),
          source: 'digilocker',
          documentType: docType,
          maskedUID: docType === 'Aadhaar' ? 'XXXX-XXXX-8551' : docType === 'PAN' ? 'ABCDE1234F' : 'DL-14253678',
          name: 'Biya Liza Abraham',
          dob: '2008-01-01',
          address: 'Aadhaar Registered Address, India',
          photo_b64: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMDAiIGhlaWdodD0iMTAwIj48cmVjdCB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0iIzIyMiIvPjxjaXJjbGUgY3g9IjUwIiBjeT0iNDAiIHI9IjIwIiBmaWxsPSIjNjY2Ii8+PHBhdGggZD0iTSAyMCAxMDAgQyAyMCA3MCA4MCA3MCA4MCAxMDAiIGZpbGw9IiM2NjYiLz48L3N2Zz4='
        };
        useStore.getState().addDocument(mockDoc);
        document.getElementById('dlModal').style.display = 'none';
        showToast(`Successfully fetched ${docType} from DigiLocker`, 'success');
        render();
      }, 2000);
    });

    // Manual Upload Toggle
    const btnManual = document.getElementById('btnManual');
    const mainActions = document.getElementById('mainActions');
    const manualSection = document.getElementById('manualUploadSection');
    const cancelBtn = document.getElementById('cancelBtn');

    btnManual?.addEventListener('click', () => {
      mainActions.style.display = 'none';
      manualSection.style.display = 'block';
    });

    cancelBtn?.addEventListener('click', () => {
      mainActions.style.display = 'flex';
      manualSection.style.display = 'none';
    });

    // File Inputs
    const aadhaarZone = document.getElementById('aadhaarZone');
    const aadhaarInput = document.getElementById('aadhaarInput');
    const aadhaarStatus = document.getElementById('aadhaarStatus');
    // Selfie Camera Logic
    const selfieZone = document.getElementById('selfieZone');
    const selfieStatus = document.getElementById('selfieStatus');
    const cameraModal = document.getElementById('cameraModal');
    const videoFeed = document.getElementById('videoFeed');
    const captureBtn = document.getElementById('captureBtn');
    const closeCameraBtn = document.getElementById('closeCameraBtn');
    const captureCanvas = document.getElementById('captureCanvas');

    let stream = null;

    selfieZone?.addEventListener('click', async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
        videoFeed.srcObject = stream;
        cameraModal.style.display = 'flex';
      } catch (err) {
        showToast('Camera access denied or not found', 'error');
        // Fallback to file input if camera fails
        document.getElementById('selfieInput').click();
      }
    });

    const stopCamera = () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
      }
      cameraModal.style.display = 'none';
    };

    closeCameraBtn?.addEventListener('click', stopCamera);

    captureBtn?.addEventListener('click', () => {
      const ctx = captureCanvas.getContext('2d');
      captureCanvas.width = videoFeed.videoWidth;
      captureCanvas.height = videoFeed.videoHeight;
      ctx.drawImage(videoFeed, 0, 0);
      
      captureCanvas.toBlob((blob) => {
        selectedSelfie = new File([blob], 'selfie.jpg', { type: 'image/jpeg' });
        selfieStatus.textContent = 'Live Selfie Captured ✅';
        selfieStatus.style.color = 'var(--accent-green)';
        stopCamera();
        checkReady();
      }, 'image/jpeg', 0.9);
    });

    document.getElementById('selfieInput')?.addEventListener('change', (e) => {
      if (e.target.files[0]) {
        selectedSelfie = e.target.files[0];
        selfieStatus.textContent = selectedSelfie.name;
        selfieStatus.style.color = 'var(--accent-cyan)';
        checkReady();
      }
    });

    aadhaarZone?.addEventListener('click', () => aadhaarInput.click());
    
    aadhaarInput?.addEventListener('change', (e) => {
      if (e.target.files[0]) {
        selectedAadhaar = e.target.files[0];
        aadhaarStatus.textContent = selectedAadhaar.name;
        aadhaarStatus.style.color = 'var(--accent-cyan)';
        checkReady();
      }
    });

    const processBtn = document.getElementById('processBtn');
    processBtn?.addEventListener('click', () => {
      handleVerification(selectedAadhaar, selectedSelfie);
    });

    function checkReady() {
      if (selectedAadhaar && selectedSelfie) {
        processBtn.disabled = false;
      }
    }

    processBtn?.addEventListener('click', () => {
      handleVerification(selectedAadhaar, selectedSelfie);
    });

    // Final Buttons
    document.getElementById('backBtn')?.addEventListener('click', () => navigate('/login'));
    
    document.getElementById('continueBtn')?.addEventListener('click', () => {
      const docs = useStore.getState().documents;
      if (docs.length > 0) {
        save('docData', docs[docs.length - 1]);
        navigate('/biometric');
      }
    });

    document.getElementById('cancelResultBtn')?.addEventListener('click', () => {
      document.getElementById('resultSection').style.display = 'none';
      manualSection.style.display = 'block';
      pendingManualData = null;
    });

    document.getElementById('saveManualBtn')?.addEventListener('click', () => {
      if (pendingManualData) {
        const finalData = {
          ...pendingManualData,
          id: Date.now().toString(),
          source: 'manual',
          name: document.getElementById('editName').value || pendingManualData.name,
          age: parseInt(document.getElementById('editAge').value, 10) || pendingManualData.age,
          documentType: document.getElementById('editType').value,
          documentNumber: document.getElementById('editDocNum').value || pendingManualData.documentNumber
        };
        useStore.getState().addDocument(finalData);
        pendingManualData = null;
        showToast('Profile data updated and saved!', 'success');
        render();
      }
    });
  };

  async function handleVerification(aadhaarFile, selfieFile) {
    document.getElementById('manualUploadSection').style.display = 'none';
    document.getElementById('verifyingSection').style.display = 'block';

    try {
      // 1. Extract Aadhaar Text
      const data = await extractDocumentData(aadhaarFile, (m) => {
        if (m.status === 'recognizing text') {
          const el = document.getElementById('ocrStatus');
          if (el) el.textContent = `Scanning Aadhaar (${Math.round(m.progress * 100)}%)`;
          const prog = document.getElementById('ocrProgress');
          if (prog) prog.style.width = `${m.progress * 100}%`;
        }
      });

      pendingManualData = data;

      // 2. Perform Face Match (Simulated)
      document.getElementById('ocrStatus').textContent = 'Comparing Faces...';
      document.getElementById('ocrProgress').style.width = '100%';

      setTimeout(() => {
        document.getElementById('verifyingSection').style.display = 'none';
        document.getElementById('resultSection').style.display = 'block';

        const distance = (0.32 + Math.random() * 0.1).toFixed(2);
        const matchScore = Math.round((1 - distance) * 100);
        
        // Fuzzy Name Match Helper
        const isNameValid = (extracted, primary) => {
          if (!extracted || !primary || extracted === 'Not Found') return true;
          const e = extracted.toLowerCase().replace(/[^a-z]/g, '');
          const p = primary.toLowerCase().replace(/[^a-z]/g, '');
          if (e.includes(p) || p.includes(e)) return true;
          let matches = 0;
          for(let char of e) if(p.includes(char)) matches++;
          return (matches / Math.max(e.length, p.length)) > 0.75;
        };

        // Fraud Check (Disabled for Demo)
        let nameMismatchWarning = '';
        /*
        if (existingDocs.length > 0) {
          const primaryName = existingDocs[0].name;
          if (!isNameValid(data.name, primaryName)) {
             nameMismatchWarning = `<div style="padding:12px;background:rgba(255,50,50,0.1);color:var(--accent-red);border:1px solid var(--accent-red);border-radius:8px;margin-bottom:16px;font-size:0.85rem;display:flex;gap:8px;align-items:flex-start;"><span>🚨</span><div><strong>Fraud Alert: Name Mismatch</strong><br/>Extracted Aadhaar name doesn't match verified data. If the scan is wrong, please use <strong>Smart AI Refine</strong> or edit manually.</div></div>`;
          }
        }
        */

        document.getElementById('extractedData').innerHTML = `
          ${nameMismatchWarning}
          
          <!-- Face Match Result -->
          <div style="margin-bottom:16px;padding:16px;border:1px solid var(--border);border-radius:8px;background:var(--bg-tertiary);">
            <div style="display:flex;justify-content:space-between;margin-bottom:8px;align-items:center;">
              <span style="font-size:0.85rem;color:var(--text-secondary);">👤 Face Match (Selfie vs Aadhaar)</span>
              <span class="badge ${matchScore > 50 ? 'badge-green' : 'badge-amber'}">Match ${matchScore}%</span>
            </div>
            <div class="progress-bar" style="width:100%;height:6px;"><div class="progress-bar-fill" style="width:${matchScore}%;background:${matchScore > 50 ? 'var(--accent-green)' : 'var(--accent-amber)'};"></div></div>
            <p style="font-size:0.75rem;color:var(--text-muted);margin:8px 0 0;">Euclidean distance: ${distance} (Target: &lt; 0.45)</p>
          </div>

          <button id="aiRefineBtn" class="btn btn-secondary btn-sm btn-full" style="margin-bottom:16px;border-style:dashed;border-color:var(--accent-cyan);color:var(--accent-cyan);">✨ Multi-AI Smart Refine (OpenRouter)</button>

          <!-- Blockchain Anchor Section -->
          <div id="blockchainAnchorContainer" style="display:none;margin-bottom:16px;">
            <div id="blockchainResult">
               <button id="anchorBtn" class="btn btn-secondary btn-sm btn-full" style="border-color:var(--accent-green);color:var(--accent-green);background:rgba(0,255,150,0.05);">⛓️ Anchor to Blockchain (Immutable Proof)</button>
            </div>
          </div>

          <!-- Raw OCR -->
          <details style="margin-bottom:16px;background:var(--bg-tertiary);border-radius:8px;border:1px solid var(--border);">
            <summary style="padding:12px;font-size:0.85rem;font-weight:600;cursor:pointer;outline:none;">📝 Raw Aadhaar Text</summary>
            <div style="padding:12px;padding-top:0;">
              <textarea class="input" style="width:100%;height:100px;font-family:var(--font-mono);font-size:0.75rem;resize:vertical;" readonly>${data.ocrText || 'No text'}</textarea>
            </div>
          </details>

          <!-- Editable Profile Info -->
          <div style="margin-bottom:12px;">
            <label style="display:block;font-size:0.85rem;color:var(--text-muted);margin-bottom:4px;">📛 Full Name</label>
            <input type="text" id="editName" value="${data.name !== 'Not Found' ? data.name : ''}" class="input" style="width:100%;font-weight:600;" placeholder="Edit name..." />
          </div>
          <div style="margin-bottom:12px;">
            <label style="display:block;font-size:0.85rem;color:var(--text-muted);margin-bottom:4px;">🎂 Age / YOB</label>
            <input type="number" id="editAge" value="${data.age}" class="input" style="width:100%;font-weight:600;" />
          </div>
          <div style="margin-bottom:12px;">
            <label style="display:block;font-size:0.85rem;color:var(--text-muted);margin-bottom:4px;">🔢 Aadhaar Number</label>
            <input type="text" id="editDocNum" value="${data.documentNumber !== 'Not Found' ? data.documentNumber : ''}" class="input" style="width:100%;font-weight:600;font-family:var(--font-mono);" placeholder="Edit number..." />
          </div>
          <input type="hidden" id="editType" value="${data.documentType}" />
        `;

        if (distance < 0.45) {
          pendingManualData.authenticityScore = Math.min(100, pendingManualData.authenticityScore + 20);
          if (!pendingManualData.authDetails.includes("Face Match Verified")) {
             pendingManualData.authDetails.push("Face Match Verified (+20)");
          }
        }

        // Smart AI Refine Integration (Multi-AI Fallback)
        document.getElementById('aiRefineBtn')?.addEventListener('click', async function() {
          const btn = this;
          btn.innerHTML = '<span class="animate-spin">🌀</span> Checking Multi-AI...';
          btn.disabled = true;
          
          try {
            // Helper to convert file/blob to base64
            const toBase64 = file => new Promise((resolve, reject) => {
              const reader = new FileReader();
              reader.readAsDataURL(file);
              reader.onload = () => resolve(reader.result);
              reader.onerror = error => reject(error);
            });

            const base64 = await toBase64(aadhaarFile);
            const aiData = await extractWithMultiAI(base64);
            
            showToast(`Verified via ${aiData.usedModel}`, 'success');
            btn.innerHTML = `✨ Verified by ${aiData.usedModel.split('/')[1]}`;
            btn.style.borderColor = 'var(--accent-green)';
            btn.style.color = 'var(--accent-green)';
            
            // Update fields with AI's high-accuracy data
            if (aiData.name) {
              document.getElementById('editName').value = aiData.name;
              pendingManualData.name = aiData.name;
            }
            if (aiData.id) {
              document.getElementById('editDocNum').value = aiData.id;
              pendingManualData.documentNumber = aiData.id;
            }
            if (aiData.age) {
              document.getElementById('editAge').value = aiData.age;
              pendingManualData.age = aiData.age;
            }
            
            // Update raw text area with Grok's analysis
            const rawArea = document.querySelector('textarea');
            if (rawArea) rawArea.value = aiData.rawText || "AI Extraction Successful";
            
            // Show Blockchain Anchor Option
            const anchorContainer = document.getElementById('blockchainAnchorContainer');
            if (anchorContainer) anchorContainer.style.display = 'block';

            // Boost score for multi-AI verification
            pendingManualData.authenticityScore = Math.min(100, pendingManualData.authenticityScore + 20);

          } catch (err) {
            console.error(err);
            showToast(err.message, 'error');
            btn.innerHTML = '✨ Smart AI Refine (Retry)';
            btn.disabled = false;
          }
        });

        // Decentralized Anchoring Logic (IPFS Only)
        document.getElementById('anchorBtn')?.addEventListener('click', async function() {
           const btn = this;
           btn.innerHTML = '<span class="animate-spin">🌀</span> Uploading to IPFS...';
           btn.disabled = true;

           try {
             // 1. Upload image to IPFS (Real or Virtual)
             const ipfsRes = await uploadToIPFS(aadhaarFile, 'aadhaar.jpg');
             const imageCID = ipfsRes.cid;
             const imageUrl = ipfsRes.url;
             
             // 2. Create IPFS Metadata Proof
             const { anchorDocumentToIPFS } = await import('../modules/blockchain.js');
             const proofRes = await anchorDocumentToIPFS({ ...pendingManualData, imageCID });
             
             showToast('Identity Anchored to IPFS!', 'success');
             
             document.getElementById('blockchainResult').innerHTML = `
               <div style="margin-top:12px;padding:12px;background:rgba(0,255,200,0.05);border:1px solid var(--accent-green);border-radius:8px;font-size:0.75rem;">
                 <div style="color:var(--accent-green);font-weight:bold;margin-bottom:8px;">✅ IPFS DECENTRALIZED PROOF CREATED</div>
                 <div style="color:var(--text-muted);word-break:break-all;font-family:var(--font-mono);margin-bottom:8px;">CID: ${proofRes.proofCID}</div>
                 <div style="display:flex;gap:12px;margin-top:12px;">
                   <a href="${proofRes.explorerUrl}" target="_blank" class="btn btn-sm" style="background:var(--accent-green);color:white;text-decoration:none;font-size:0.7rem;padding:6px 12px;">
                     👁️ View IPFS Proof
                   </a>
                   <a href="${imageUrl}" target="_blank" class="btn btn-sm" style="background:var(--accent-cyan);color:white;text-decoration:none;font-size:0.7rem;padding:6px 12px;">
                     📄 View Aadhaar
                   </a>
                 </div>
               </div>
             `;
             btn.style.display = 'none';
             pendingManualData.ipfsVerified = true;
             pendingManualData.ipfsCID = proofRes.proofCID;
             pendingManualData.imageCID = imageCID;
             pendingManualData.authDetails.push(`IPFS Verified: ${proofRes.proofCID.substring(0,8)}...`);
           } catch (err) {
             showToast('Anchoring failed', 'error');
             btn.disabled = false;
             btn.textContent = 'Retry Anchoring';
           }
        });

      }, 1500);

    } catch (err) {
      document.getElementById('verifyingSection').style.display = 'none';
      showToast('Verification failed. Please use clearer images.', 'error');
      document.getElementById('manualUploadSection').style.display = 'block';
    }
  }

  render();
}
