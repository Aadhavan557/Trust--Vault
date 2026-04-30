// Trust Vault — Guardian Module
import { save, load } from '../utils/storage.js';

export function getGuardians() {
  return load('guardians', []);
}

export function addGuardian(name, phone) {
  const guardians = getGuardians();
  guardians.push({ id: Date.now(), name, phone, addedAt: new Date().toISOString() });
  save('guardians', guardians);
  return guardians;
}

export function removeGuardian(id) {
  let guardians = getGuardians();
  guardians = guardians.filter(g => g.id !== id);
  save('guardians', guardians);
  return guardians;
}

export function triggerAlert(guardian) {
  return new Promise(resolve => {
    setTimeout(() => {
      resolve({
        sent: true,
        to: guardian.name,
        phone: guardian.phone,
        message: 'Suspicious activity detected on identity linked to your guardianship.',
        timestamp: new Date().toISOString()
      });
    }, 1500);
  });
}
