// Trust Vault — Landing Page
import { t, setLanguage, getLanguage } from '../utils/i18n.js';
import { navigate } from '../utils/router.js';

export default function landingPage(container) {
  const lang = getLanguage();
  const isHi = lang === 'hi';

  const texts = {
    title: isHi ? 'डीपफेक-प्रतिरोधी पहचान सत्यापन' : 'Deepfake-Resistant Identity Verification',
    subtitle: isHi ? 'ट्रस्ट वॉल्ट पर सुरक्षित केवाईसी, पुन: प्रयोज्य पहचान, और गोपनीयता-संरक्षित साझाकरण अब उपलब्ध है।' : 'Secure KYC, reusable identity, and privacy-preserving sharing now available on Trust Vault.',
    start: isHi ? 'आरंभ करें' : 'Get Started',
    loginBtn: isHi ? 'लॉगिन / रजिस्टर' : 'Login / Register',
    newIn: isHi ? 'ट्रस्ट वॉल्ट में नया' : 'New in Trust Vault',
    footer: isHi ? 'फिनटेक हैकथॉन के लिए निर्मित • शून्य-ज्ञान प्रमाण' : 'Built for Fintech Hackathon • Zero-knowledge proof of trust',
    available: isHi ? 'अब उपलब्ध है' : 'Available Now'
  };

  const cards = [
    { icon: '🛡️', title: isHi ? 'बहु-स्तरीय बायोमेट्रिक्स' : 'Multi-Layer Biometrics', desc: isHi ? 'जीवंतता और डीपफेक जांच' : 'Liveness & Deepfake Check', color: '#1d4ed8' },
    { icon: '🚨', title: isHi ? 'गार्जियन मोड' : 'Guardian Mode', desc: isHi ? 'विश्वसनीय संपर्क अलर्ट' : 'Trusted Contact Alerts', color: '#1d4ed8' },
    { icon: '🔗', title: isHi ? 'पुन: प्रयोज्य केवाईसी' : 'Reusable KYC', desc: isHi ? 'शून्य-ज्ञान साझाकरण' : 'Zero-Knowledge Sharing', color: '#1d4ed8' },
    { icon: '💓', title: isHi ? 'rPPG रक्त प्रवाह' : 'rPPG Blood Flow', desc: isHi ? 'लाइव पल्स डिटेक्शन' : 'Live Pulse Detection', color: '#1d4ed8' }
  ];

  container.innerHTML = `
    <div class="page" style="padding:0; min-height:100vh; background: #f8fafc; font-family: 'Inter', sans-serif;">
      
      <!-- Top bar -->
      <div style="background: #ffffff; padding: 16px 32px; display:flex; justify-content:space-between; align-items:center; border-bottom: 1px solid #e2e8f0; box-shadow: 0 1px 2px rgba(0,0,0,0.05);">
        <div class="nav-brand" style="color: #0f172a; display: flex; align-items: center; gap: 12px;">
          <img src="/favicon.svg" alt="Trust Vault" style="width: 28px; height: 28px;" />
          <span style="font-weight: 800; font-size: 1.25rem; letter-spacing: -0.5px;">${t('appName')}</span>
        </div>
        <div style="display:flex; gap: 16px; align-items: center;">
          <select id="langSelect" style="padding: 8px 12px; font-size: 0.85rem; border-radius: 6px; border: 1px solid #cbd5e1; background: #f8fafc; color: #334155; outline: none; cursor: pointer; font-weight: 500;">
            <option value="en" ${!isHi ? 'selected' : ''}>English</option>
            <option value="hi" ${isHi ? 'selected' : ''}>हिन्दी</option>
          </select>
          <button id="getVerifiedBtnHeader" class="btn btn-primary" style="background: #1d4ed8; color: white; padding: 10px 20px; border-radius: 6px; box-shadow: none; font-weight: 600; font-size: 0.9rem; border: none; cursor: pointer;">${texts.loginBtn}</button>
        </div>
      </div>

      <!-- Hero Banner -->
      <div style="background: #0f172a; padding: 80px 40px; position: relative; overflow: hidden; min-height: 350px; display: flex; align-items: center; border-bottom: 4px solid #1d4ed8;">
         <div style="max-width: 1000px; margin: 0 auto; width: 100%; display: flex; align-items: center; justify-content: space-between; position: relative; z-index: 2; flex-wrap: wrap; gap: 40px;">
            <div style="max-width: 600px;">
               <h1 style="color: #ffffff; font-size: clamp(2rem, 4vw, 2.8rem); margin-bottom: 20px; font-weight: 700; line-height: 1.2;">${texts.title}</h1>
               <p style="color: #94a3b8; font-size: 1.15rem; margin-bottom: 32px; max-width: 500px; line-height: 1.6;">${texts.subtitle}</p>
               <button id="getVerifiedBtnBanner" class="btn btn-primary" style="background: #10b981; color: white; padding: 14px 36px; border-radius: 6px; font-size: 1.1rem; border: none; font-weight: 600; box-shadow: 0 4px 14px rgba(16, 185, 129, 0.3); cursor: pointer;">${texts.start}</button>
            </div>
            <div style="opacity: 1;" class="hide-mobile">
               <div style="width: 180px; height: 180px; background: #ffffff; border-radius: 16px; display: flex; align-items: center; justify-content: center; box-shadow: 0 20px 40px rgba(0,0,0,0.3); transform: rotate(5deg);">
                  <img src="/favicon.svg" style="width: 100px; height: 100px;" />
               </div>
            </div>
         </div>
         <div style="position: absolute; top: 0; right: 0; bottom: 0; width: 50%; background: radial-gradient(circle at 100% 50%, rgba(29, 78, 216, 0.15) 0%, transparent 70%); pointer-events: none;"></div>
      </div>

      <!-- Cards Section -->
      <div style="max-width: 1000px; margin: 60px auto; padding: 0 24px; padding-bottom: 80px;">
         <h2 style="color: #0f172a; font-size: 1.5rem; margin-bottom: 32px; font-weight: 700; text-align: center;">${texts.newIn}</h2>
         <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:24px;width:100%;">
           ${cards.map(c => digiCard(c.icon, c.title, c.desc, c.color, texts.available)).join('')}
         </div>
      </div>

      <!-- Bottom Footer -->
      <div style="text-align:center; padding: 24px; background: #ffffff; border-top: 1px solid #e2e8f0; color: #64748b; font-size: 0.85rem;">
        ${texts.footer}
      </div>
    </div>
  `;

  const goToLogin = () => navigate('/login');
  document.getElementById('getVerifiedBtnHeader').addEventListener('click', goToLogin);
  document.getElementById('getVerifiedBtnBanner').addEventListener('click', goToLogin);
  
  document.getElementById('langSelect').addEventListener('change', (e) => {
    setLanguage(e.target.value);
    landingPage(container);
  });
}

function digiCard(icon, title, desc, iconColor, availableText) {
  return `
    <div style="background: #ffffff; border-radius: 12px; padding: 24px; border: 1px solid #e2e8f0; display: flex; flex-direction: column; align-items: flex-start; gap: 16px; box-shadow: 0 4px 6px rgba(0,0,0,0.02); transition: transform 0.2s ease, box-shadow 0.2s ease;" onmouseover="this.style.transform='translateY(-4px)';this.style.boxShadow='0 10px 25px rgba(0,0,0,0.08)';" onmouseout="this.style.transform='translateY(0)';this.style.boxShadow='0 4px 6px rgba(0,0,0,0.02)';">
      <div style="background: #f1f5f9; color: ${iconColor}; border-radius: 12px; width: 48px; height: 48px; display: flex; align-items: center; justify-content: center; font-size: 1.4rem; flex-shrink: 0;">
        ${icon}
      </div>
      <div style="display: flex; flex-direction: column; gap: 8px;">
        <h4 style="font-size: 1.05rem; font-weight: 700; line-height: 1.3; margin: 0; color: #0f172a;">${title}</h4>
        <p style="font-size: 0.85rem; color: #475569; margin: 0; line-height: 1.5;">${desc}</p>
        <div style="margin-top: 12px;">
          <span style="background: #ecfdf5; color: #10b981; font-size: 0.7rem; font-weight: 700; padding: 6px 12px; border-radius: 4px; text-transform: uppercase; letter-spacing: 0.5px;">${availableText}</span>
        </div>
      </div>
    </div>
  `;
}
