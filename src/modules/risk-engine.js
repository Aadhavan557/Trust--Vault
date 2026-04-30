// Trust Vault — Risk Decision Engine

export function computeRisk(livenessResult, deepfakeResult, rppgResult) {
  let score = 0;
  const reasons = [];

  if (livenessResult?.passed) {
    score += 35;
    reasons.push({ text: 'Liveness verified', icon: '✅', status: 'pass' });
  } else {
    reasons.push({ text: 'Liveness check failed', icon: '❌', status: 'fail' });
  }

  if (deepfakeResult?.result === 'Real') {
    score += 35;
    reasons.push({ text: 'No deepfake detected', icon: '✅', status: 'pass' });
  } else if (deepfakeResult?.result === 'Suspicious') {
    score += 10;
    reasons.push({ text: 'Deepfake suspicion', icon: '⚠️', status: 'warn' });
  } else {
    reasons.push({ text: 'Deepfake analysis incomplete', icon: '❌', status: 'fail' });
  }

  if (rppgResult?.pulseDetected) {
    score += 30;
    reasons.push({ text: `Pulse confirmed (${rppgResult.estimatedBPM} BPM)`, icon: '✅', status: 'pass' });
  } else {
    reasons.push({ text: 'No biological pulse detected', icon: '❌', status: 'fail' });
  }

  let decision = score >= 80 ? 'SAFE' : score >= 50 ? 'REVIEW' : 'BLOCK';
  let riskLevel = score >= 80 ? 'low' : score >= 50 ? 'medium' : 'high';

  return { score, decision, reasons, riskLevel };
}
