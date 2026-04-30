// Trust Vault — Landing Page
import { t, setLanguage, getLanguage } from '../utils/i18n.js';
import { navigate } from '../utils/router.js';

export default function landingPage(container) {
  const isLow = Math.random() > 0.7;
  const lang = getLanguage();

  container.innerHTML = `
    <div class="page page-centered" style="min-height:100vh;gap:0;">
      <!-- Particles -->
      <div class="particles" id="particles"></div>

      <!-- Top bar -->
      <div style="position:fixed;top:0;left:0;right:0;padding:16px 24px;display:flex;justify-content:space-between;align-items:center;z-index:10;">
        <div class="nav-brand">
          <img src="/favicon.svg" alt="Trust Vault" />
          <span>${t('appName')}</span>
        </div>
        <div style="display:flex;gap:12px;align-items:center;">
          <div class="badge ${isLow ? 'badge-amber' : 'badge-green'}">
            <span class="status-dot ${isLow ? 'warning' : 'active'}"></span>
            ${isLow ? t('networkLow') : t('networkNormal')}
          </div>
          <select id="langSelect" class="input" style="padding:8px 12px;font-size:0.8rem;width:auto;background:var(--bg-tertiary);">
            <option value="en" ${lang === 'en' ? 'selected' : ''}>English</option>
            <option value="hi" ${lang === 'hi' ? 'selected' : ''}>हिन्दी</option>
          </select>
        </div>
      </div>

      <!-- Hero -->
      <div style="text-align:center;max-width:700px;margin-top:60px;" class="stagger-children">
        <div id="heroShield" style="width:120px;height:120px;margin:0 auto 32px;position:relative;">
          <img src="/favicon.svg" alt="" style="width:100%;height:100%;filter:drop-shadow(0 0 30px rgba(0,212,255,0.4));" class="animate-float" />
          <div style="position:absolute;inset:-10px;border:2px solid var(--accent-cyan);border-radius:50%;opacity:0.3;animation:shieldPulse 2s infinite;"></div>
        </div>

        <h1 style="margin-bottom:16px;background:linear-gradient(135deg,#fff,var(--accent-cyan));-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;">
          ${t('appName')}
        </h1>

        <p style="font-size:1.15rem;margin-bottom:40px;max-width:550px;margin-left:auto;margin-right:auto;">
          ${t('tagline')}
        </p>

        <button id="getVerifiedBtn" class="btn btn-primary btn-lg" style="font-size:1.15rem;padding:18px 52px;">
          🛡️ ${t('getVerified')}
        </button>

        <div style="margin-top:48px;display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:16px;width:100%;">
          ${featureCard('🔒', 'Multi-Layer Biometrics', 'Liveness + Deepfake + rPPG verification')}
          ${featureCard('🧬', 'rPPG Blood Flow', 'Detects real biological pulse via camera')}
          ${featureCard('📄', 'Reusable KYC', 'Verify once, share securely via QR')}
          ${featureCard('🛡️', 'Guardian Mode', 'Trusted contacts get fraud alerts')}
        </div>
      </div>

      <!-- Bottom tagline -->
      <p style="position:fixed;bottom:16px;text-align:center;font-size:0.75rem;color:var(--text-muted);width:100%;">
        Built for Fintech Hackathon • Zero-knowledge proof of trust
      </p>
    </div>
  `;

  // Particles
  const particlesEl = document.getElementById('particles');
  if (particlesEl) {
    particlesEl.style.cssText = 'position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:0;';
    for (let i = 0; i < 20; i++) {
      const p = document.createElement('div');
      const size = Math.random() * 4 + 2;
      p.style.cssText = `position:absolute;width:${size}px;height:${size}px;background:var(--accent-cyan);border-radius:50%;opacity:0.15;left:${Math.random()*100}%;animation:particleFloat ${8+Math.random()*12}s linear infinite;animation-delay:${Math.random()*10}s;`;
      particlesEl.appendChild(p);
    }
  }

  document.getElementById('getVerifiedBtn').addEventListener('click', () => navigate('/login'));
  document.getElementById('langSelect').addEventListener('change', (e) => {
    setLanguage(e.target.value);
    landingPage(container);
  });
}

function featureCard(icon, title, desc) {
  return `
    <div class="card" style="text-align:center;padding:20px 16px;">
      <div style="font-size:2rem;margin-bottom:8px;">${icon}</div>
      <h4 style="font-size:0.9rem;margin-bottom:4px;">${title}</h4>
      <p style="font-size:0.78rem;">${desc}</p>
    </div>
  `;
}
