// Trust Vault — OTP Login Page
import { t } from '../utils/i18n.js';
import { navigate } from '../utils/router.js';
import { save } from '../utils/storage.js';
import { showToast } from '../utils/toast.js';

export default function loginPage(container) {
  let generatedOtp = '';
  let phone = '';

  container.innerHTML = `
    <div class="page page-centered" style="min-height:100vh;">
      <div class="container-sm animate-fade-in-up">
        <div style="text-align:center;margin-bottom:40px;">
          <img src="/favicon.svg" alt="" style="width:64px;height:64px;margin-bottom:16px;" />
          <h2>${t('login')}</h2>
          <p style="margin-top:8px;">${t('tagline')}</p>
        </div>

        <!-- Phone step -->
        <div id="phoneStep" class="card" style="padding:32px;">
          <div class="input-group" style="margin-bottom:20px;">
            <label>${t('enterPhone')}</label>
            <div style="display:flex;gap:8px;">
              <input class="input" value="+91" style="width:70px;text-align:center;" readonly />
              <input class="input" id="phoneInput" type="tel" placeholder="9876543210" maxlength="10" style="flex:1;" />
            </div>
          </div>
          <button id="sendOtpBtn" class="btn btn-primary btn-full">${t('sendOtp')}</button>
        </div>

        <!-- OTP step -->
        <div id="otpStep" class="card" style="padding:32px;display:none;">
          <p style="text-align:center;margin-bottom:8px;color:var(--text-secondary);">${t('otpSent')}</p>
          <p id="otpHint" style="text-align:center;margin-bottom:24px;font-family:var(--font-mono);font-size:1.3rem;color:var(--accent-cyan);letter-spacing:4px;"></p>
          <div class="otp-container" style="margin-bottom:24px;">
            <input class="otp-input" maxlength="1" data-idx="0" />
            <input class="otp-input" maxlength="1" data-idx="1" />
            <input class="otp-input" maxlength="1" data-idx="2" />
            <input class="otp-input" maxlength="1" data-idx="3" />
            <input class="otp-input" maxlength="1" data-idx="4" />
            <input class="otp-input" maxlength="1" data-idx="5" />
          </div>
          <button id="verifyOtpBtn" class="btn btn-primary btn-full">${t('verifyOtp')}</button>
        </div>

        <!-- Success overlay -->
        <div id="successOverlay" style="display:none;text-align:center;padding:40px 0;">
          <div style="width:80px;height:80px;border-radius:50%;background:var(--accent-green-dim);display:flex;align-items:center;justify-content:center;margin:0 auto 20px;animation:checkBounce 0.5s ease-out;">
            <span style="font-size:2.5rem;">✅</span>
          </div>
          <h3 style="color:var(--accent-green);">Verified!</h3>
        </div>

        <button id="backBtn" class="btn btn-secondary btn-sm" style="margin-top:20px;">← ${t('back')}</button>
      </div>
    </div>
  `;

  const phoneInput = document.getElementById('phoneInput');
  const sendBtn = document.getElementById('sendOtpBtn');
  const verifyBtn = document.getElementById('verifyOtpBtn');
  const otpInputs = document.querySelectorAll('.otp-input');

  sendBtn.addEventListener('click', () => {
    phone = phoneInput.value.trim();
    if (phone.length < 10) { showToast('Enter valid 10-digit number', 'error'); return; }
    generatedOtp = String(Math.floor(100000 + Math.random() * 900000));
    document.getElementById('phoneStep').style.display = 'none';
    document.getElementById('otpStep').style.display = 'block';
    document.getElementById('otpHint').textContent = generatedOtp;
    showToast(`OTP: ${generatedOtp}`, 'info', 5000);
    otpInputs[0].focus();
  });

  // OTP auto-focus
  otpInputs.forEach((inp, i) => {
    inp.addEventListener('input', (e) => {
      if (e.target.value && i < 5) otpInputs[i + 1].focus();
      if (e.target.value) inp.classList.add('filled');
    });
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !inp.value && i > 0) otpInputs[i - 1].focus();
    });
  });

  verifyBtn.addEventListener('click', () => {
    const entered = Array.from(otpInputs).map(i => i.value).join('');
    if (entered === generatedOtp) {
      save('auth', { phone, loggedIn: true, loginAt: new Date().toISOString() });
      document.getElementById('otpStep').style.display = 'none';
      document.getElementById('successOverlay').style.display = 'block';
      showToast('Login successful!', 'success');
      setTimeout(() => navigate('/document'), 1500);
    } else {
      showToast('Invalid OTP. Try again.', 'error');
      otpInputs.forEach(i => { i.value = ''; i.classList.remove('filled'); });
      otpInputs[0].focus();
    }
  });

  document.getElementById('backBtn').addEventListener('click', () => navigate('/landing'));
}
