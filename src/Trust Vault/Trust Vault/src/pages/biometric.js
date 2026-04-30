// Trust Vault — Triple Shield Biometric Verification Page
import { t } from '../utils/i18n.js';
import { navigate } from '../utils/router.js';
import { save, load } from '../utils/storage.js';
import { showToast } from '../utils/toast.js';
import { LivenessDetector } from '../modules/liveness.js';
import { DeepfakeDetector } from '../modules/deepfake.js';
import { RPPGDetector } from '../modules/rppg.js';

let faceLandmarker = null;
let stream = null;
let animId = null;
let running = false;

async function initMediaPipe() {
  const vision = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs');
  const { FaceLandmarker, FilesetResolver } = vision;
  const filesetResolver = await FilesetResolver.forVisionTasks(
    'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
  );
  faceLandmarker = await FaceLandmarker.createFromOptions(filesetResolver, {
    baseOptions: {
      modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
      delegate: 'GPU'
    },
    runningMode: 'VIDEO',
    numFaces: 1,
    outputFaceBlendshapes: false,
    outputFacialTransformationMatrixes: false
  });
}

export default function biometricPage(container) {
  const liveness = new LivenessDetector();
  const deepfake = new DeepfakeDetector();
  const rppg = new RPPGDetector();

  container.innerHTML = `
    <div class="page" style="min-height:100vh;">
      <div class="container animate-fade-in-up">
        <div class="nav-header">
          <div class="nav-brand"><img src="/favicon.svg" alt="" style="width:28px;height:28px;" /><span>${t('appName')}</span></div>
          <div class="badge badge-purple">Step 3/5</div>
        </div>
        <h2 style="margin-bottom:4px;">🔴 ${t('tripleShield')}</h2>
        <p style="margin-bottom:24px;">${t('pleaseBlinkMove')}</p>

        <div style="display:grid;grid-template-columns:1fr 320px;gap:24px;align-items:start;" id="bioGrid">
          <!-- Webcam -->
          <div>
            <div class="webcam-container" id="webcamBox">
              <video id="webcamVideo" autoplay playsinline muted></video>
              <canvas id="webcamCanvas"></canvas>
              <div class="scan-line" id="scanLineEl"></div>
              <div id="faceBox" style="position:absolute;border:2px solid var(--accent-cyan);border-radius:8px;display:none;pointer-events:none;z-index:3;"></div>
            </div>
            <div id="loadingMP" style="text-align:center;padding:24px;">
              <div class="animate-spin" style="width:36px;height:36px;border:3px solid var(--bg-tertiary);border-top-color:var(--accent-cyan);border-radius:50%;margin:0 auto 12px;"></div>
              <p style="color:var(--accent-cyan);font-size:0.9rem;">Loading MediaPipe...</p>
            </div>
            <!-- rPPG Waveform -->
            <div class="card" style="margin-top:16px;padding:16px;">
              <h4 style="font-size:0.85rem;margin-bottom:8px;">💓 rPPG Signal</h4>
              <canvas id="waveformCanvas" width="580" height="80" style="width:100%;height:80px;border-radius:8px;background:var(--bg-primary);"></canvas>
            </div>
          </div>

          <!-- Shields panel -->
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div class="shield-card" id="shield1Card">
              <div class="shield-icon cyan">👁️</div>
              <div class="shield-info"><h4>${t('shield1')}</h4><p>${t('shield1Desc')}</p></div>
              <div class="shield-status" id="shield1Status" style="color:var(--text-muted);">Waiting</div>
            </div>
            <div id="shield1Details" class="card" style="padding:12px;font-size:0.82rem;">
              <div style="display:flex;justify-content:space-between;"><span>Blinks:</span><span id="blinkCount">0 / 2</span></div>
              <div style="display:flex;justify-content:space-between;margin-top:4px;"><span>Head moved:</span><span id="headStatus">No</span></div>
              <div class="progress-bar" style="margin-top:8px;"><div class="progress-bar-fill" id="shield1Progress" style="width:0%"></div></div>
            </div>

            <div class="shield-card" id="shield2Card">
              <div class="shield-icon purple">🔍</div>
              <div class="shield-info"><h4>${t('shield2')}</h4><p>${t('shield2Desc')}</p></div>
              <div class="shield-status" id="shield2Status" style="color:var(--text-muted);">Waiting</div>
            </div>
            <div id="shield2Details" class="card" style="padding:12px;font-size:0.82rem;">
              <div style="display:flex;justify-content:space-between;"><span>Frames:</span><span id="dfFrames">0 / 30</span></div>
              <div class="progress-bar" style="margin-top:8px;"><div class="progress-bar-fill" id="shield2Progress" style="width:0%"></div></div>
            </div>

            <div class="shield-card" id="shield3Card">
              <div class="shield-icon green">💓</div>
              <div class="shield-info"><h4>${t('shield3')}</h4><p>${t('shield3Desc')}</p></div>
              <div class="shield-status" id="shield3Status" style="color:var(--text-muted);">Waiting</div>
            </div>
            <div id="shield3Details" class="card" style="padding:12px;font-size:0.82rem;">
              <div style="display:flex;justify-content:space-between;"><span>Samples:</span><span id="rppgSamples">0</span></div>
              <div style="display:flex;justify-content:space-between;margin-top:4px;"><span>BPM:</span><span id="bpmDisplay">--</span></div>
              <div class="progress-bar" style="margin-top:8px;"><div class="progress-bar-fill" id="shield3Progress" style="width:0%"></div></div>
            </div>

            <button id="startBtn" class="btn btn-primary btn-full" style="margin-top:8px;" disabled>${t('startVerification')}</button>
          </div>
        </div>

        <button id="backBtn" class="btn btn-secondary btn-sm" style="margin-top:20px;">← ${t('back')}</button>
      </div>
    </div>
  `;

  // Responsive: stack on mobile
  const style = document.createElement('style');
  style.textContent = `@media(max-width:800px){#bioGrid{grid-template-columns:1fr!important;}}`;
  document.head.appendChild(style);

  const video = document.getElementById('webcamVideo');
  const startBtn = document.getElementById('startBtn');
  let lastTimestamp = 0;
  let startTime = 0;

  // Init
  (async () => {
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' } });
      video.srcObject = stream;
      await video.play();
      document.getElementById('webcamBox').style.display = 'block';
    } catch (e) {
      showToast('Camera access denied', 'error');
      document.getElementById('loadingMP').innerHTML = '<p style="color:var(--accent-red);">❌ Camera access required</p>';
      return;
    }

    try {
      if (!faceLandmarker) await initMediaPipe();
      document.getElementById('loadingMP').style.display = 'none';
      startBtn.disabled = false;
      showToast('Camera ready. Start verification.', 'success');
    } catch (e) {
      console.error('MediaPipe init error:', e);
      document.getElementById('loadingMP').innerHTML = '<p style="color:var(--accent-red);">❌ Failed to load MediaPipe</p>';
    }
  })();

  startBtn.addEventListener('click', () => {
    if (running) return;
    running = true;
    startTime = performance.now();
    startBtn.disabled = true;
    startBtn.textContent = t('analyzing');
    document.getElementById('shield1Card').classList.add('active');
    processFrames();
  });

  function processFrames() {
    if (!running) return;
    const now = performance.now();
    if (now - lastTimestamp < 33) { animId = requestAnimationFrame(processFrames); return; } // ~30fps
    lastTimestamp = now;

    if (!faceLandmarker || video.readyState < 2) { animId = requestAnimationFrame(processFrames); return; }

    const results = faceLandmarker.detectForVideo(video, now);
    if (results.faceLandmarks && results.faceLandmarks.length > 0) {
      const landmarks = results.faceLandmarks[0];

      // Draw face box
      const fb = document.getElementById('faceBox');
      const xs = landmarks.map(l => l.x), ys = landmarks.map(l => l.y);
      const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
      fb.style.display = 'block';
      fb.style.left = `${(1 - maxX) * 100}%`; fb.style.top = `${minY * 100}%`;
      fb.style.width = `${(maxX - minX) * 100}%`; fb.style.height = `${(maxY - minY) * 100}%`;

      // Shield 1: Liveness
      const liveStatus = liveness.processFrame(landmarks);
      document.getElementById('blinkCount').textContent = `${liveStatus.blinks} / 2`;
      document.getElementById('headStatus').textContent = liveStatus.headMoved ? '✅ Yes' : 'No';
      document.getElementById('shield1Progress').style.width = `${liveStatus.progress}%`;
      if (liveStatus.passed) {
        document.getElementById('shield1Card').classList.remove('active');
        document.getElementById('shield1Card').classList.add('pass');
        document.getElementById('shield1Status').textContent = t('passed');
        document.getElementById('shield1Status').style.color = 'var(--accent-green)';
        document.getElementById('shield2Card').classList.add('active');
      }

      // Shield 2 & 3 only run AFTER Shield 1 passes to prevent UI confusion
      if (liveness.passed) {
        // Shield 2: Deepfake
        if (!deepfake.analysisComplete) {
          deepfake.captureFrame(video, { x: minX, y: minY, width: maxX - minX, height: maxY - minY });
          document.getElementById('dfFrames').textContent = `${deepfake.frames.length} / 30`;
          document.getElementById('shield2Progress').style.width = `${deepfake.getStatus().progress}%`;
        }
        if (deepfake.analysisComplete && !document.getElementById('shield2Card').classList.contains('pass') && !document.getElementById('shield2Card').classList.contains('fail')) {
          const r = deepfake.result;
          const pass = r.result === 'Real';
          document.getElementById('shield2Card').classList.remove('active');
          document.getElementById('shield2Card').classList.add(pass ? 'pass' : 'fail');
          document.getElementById('shield2Status').textContent = r.result;
          document.getElementById('shield2Status').style.color = pass ? 'var(--accent-green)' : 'var(--accent-red)';
          document.getElementById('shield3Card').classList.add('active');
        }

        // Shield 3: rPPG
        if (!rppg.analysisComplete) {
          rppg.captureFrame(video, landmarks);
          document.getElementById('rppgSamples').textContent = rppg.greenSignal.length;
          document.getElementById('shield3Progress').style.width = `${rppg.getStatus().progress}%`;
          drawWaveform(rppg.greenSignal.slice(-120));
        }
        if (rppg.analysisComplete && !document.getElementById('shield3Card').classList.contains('pass') && !document.getElementById('shield3Card').classList.contains('fail')) {
          const r = rppg.result;
          const pass = r.pulseDetected;
          document.getElementById('shield3Card').classList.remove('active');
          document.getElementById('shield3Card').classList.add(pass ? 'pass' : 'fail');
          document.getElementById('shield3Status').textContent = pass ? `${r.estimatedBPM} BPM` : t('noPulse');
          document.getElementById('shield3Status').style.color = pass ? 'var(--accent-green)' : 'var(--accent-red)';
          document.getElementById('bpmDisplay').textContent = `${r.estimatedBPM} BPM`;
        }
      }

      // All done (Success)
      if (liveness.passed && deepfake.analysisComplete && rppg.analysisComplete) {
        if (deepfake.result.result === 'Real' && rppg.result.pulseDetected) {
          running = false;
          import('../modules/risk-engine.js').then(({ computeRisk }) => {
            const rawRisk = computeRisk(liveness.getStatus(), deepfake.result, rppg.result);
            const riskDecision = {
              status: rawRisk.decision,
              score: rawRisk.score,
              reasons: rawRisk.reasons.map(r => r.text)
            };
            save('riskDecision', riskDecision);
            document.getElementById('scanLineEl').style.display = 'none';
            showToast('Biometric verification complete!', 'success');
            setTimeout(() => { cleanup(); navigate('/result'); }, 2000);
          });
          return;
        }
      }

      // Failure Condition: Explicit Failures or Timeout (15 seconds)
      const elapsedSec = (now - startTime) / 1000;
      const pulseFailed = rppg.analysisComplete && !rppg.result.pulseDetected;
      const deepfakeFailed = deepfake.analysisComplete && deepfake.result.result !== 'Real';
      const timeoutFailed = elapsedSec > 15 && !liveness.passed;

      if (pulseFailed || deepfakeFailed || timeoutFailed) {
        running = false;
        
        let reason = "Spoof Attempt Detected!";
        if (pulseFailed) reason = "No biological pulse found (Photo detected)";
        else if (deepfakeFailed) reason = "Deepfake/Screen playback detected";
        else if (timeoutFailed) reason = "Liveness verification timed out";

        const riskDecision = {
          status: 'BLOCK',
          score: 15,
          reasons: [reason, 'Please use a real human face']
        };
        
        save('riskDecision', riskDecision);
        document.getElementById('scanLineEl').style.display = 'none';
        showToast(reason, 'error');
        
        // Highlight fails
        if (timeoutFailed) {
          document.getElementById('shield1Card').classList.add('fail');
          document.getElementById('shield1Status').textContent = 'Failed';
          document.getElementById('shield1Status').style.color = 'var(--accent-red)';
        }

        setTimeout(() => { cleanup(); navigate('/result'); }, 2000);
        return;
      }
    }
    animId = requestAnimationFrame(processFrames);
  }

  function drawWaveform(signal) {
    const canvas = document.getElementById('waveformCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    if (signal.length < 2) return;

    const min = Math.min(...signal), max = Math.max(...signal);
    const range = max - min || 1;

    ctx.beginPath();
    ctx.strokeStyle = '#00e676';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#00e676';
    ctx.shadowBlur = 6;
    signal.forEach((v, i) => {
      const x = (i / (signal.length - 1)) * w;
      const y = h - ((v - min) / range) * (h - 10) - 5;
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  function cleanup() {
    running = false;
    if (animId) cancelAnimationFrame(animId);
    if (stream) stream.getTracks().forEach(t => t.stop());
    stream = null;
  }

  document.getElementById('backBtn').addEventListener('click', () => { cleanup(); navigate('/document'); });
  return cleanup;
}
