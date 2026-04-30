// Trust Vault — Main Entry Point
import './styles/index.css';
import './styles/animations.css';
import './styles/components.css';
import { registerRoute, initRouter } from './utils/router.js';

// Import pages
import landingPage from './pages/landing.js';
import loginPage from './pages/login.js';
import documentPage from './pages/document.js';
import biometricPage from './pages/biometric.js';
import resultPage from './pages/result.js';
import credentialPage from './pages/credential.js';
import dashboardPage from './pages/dashboard.js';
import sharePage from './pages/share.js';
import verifierPage from './pages/verifier.js';
import guardianPage from './pages/guardian.js';

// Register all routes
registerRoute('/landing', landingPage);
registerRoute('/login', loginPage);
registerRoute('/document', documentPage);
registerRoute('/biometric', biometricPage);
registerRoute('/result', resultPage);
registerRoute('/credential', credentialPage);
registerRoute('/dashboard', dashboardPage);
registerRoute('/share', sharePage);
registerRoute('/verifier', verifierPage);
registerRoute('/guardian', guardianPage);

// Start the app
initRouter();

console.log('%c🛡️ Trust Vault', 'font-size:20px;font-weight:bold;color:#00d4ff;');
console.log('%cDeepfake-Resistant Identity Verification', 'font-size:12px;color:#9fa8da;');
