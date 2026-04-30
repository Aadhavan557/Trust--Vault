// Trust Vault — Credential Generation Module
import { sha256 } from '../utils/crypto.js';

export async function generateCredential(docData, riskResult, biometricResults) {
  const credential = {
    kyc_verified: riskResult.decision !== 'BLOCK',
    age_over_18: docData.age >= 18,
    risk_score: riskResult.riskLevel,
    biometric_proof: {
      liveness: biometricResults.liveness?.passed || false,
      rppg: biometricResults.rppg?.pulseDetected || false,
      deepfake_check: biometricResults.deepfake?.result === 'Real' ? 'pass' : 'fail'
    },
    issued_at: new Date().toISOString(),
    holder_name_hash: await sha256(docData.name),
    signature: ''
  };

  const dataStr = JSON.stringify({ ...credential, signature: undefined });
  credential.signature = await sha256(dataStr);
  return credential;
}

export async function verifyCredential(credential) {
  const sig = credential.signature;
  const dataStr = JSON.stringify({ ...credential, signature: undefined });
  const computed = await sha256(dataStr);
  return computed === sig;
}

export function selectClaims(credential, requestedClaims) {
  const selected = {};
  for (const claim of requestedClaims) {
    if (credential[claim] !== undefined) {
      selected[claim] = credential[claim];
    }
  }
  selected.signature = credential.signature;
  selected.issued_at = credential.issued_at;
  return selected;
}
