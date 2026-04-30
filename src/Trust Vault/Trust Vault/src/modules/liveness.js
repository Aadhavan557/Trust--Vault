// Trust Vault — Shield 1: Active Liveness Detection
// Uses MediaPipe Face Landmarker for blink + 3D head rotation detection

export class LivenessDetector {
  constructor() {
    this.blinkCount = 0;
    this.headMoved = false;
    this.earHistory = [];
    this.yawHistory = [];
    
    // Stricter blink hysteresis to prevent camera jitter from faking a blink
    this.EAR_CLOSED = 0.20; 
    this.EAR_OPEN = 0.25; 
    this.eyeState = 'open';
    
    this.passed = false;
    this.onUpdate = null;
  }

  // Eye Aspect Ratio from landmarks
  calcEAR(landmarks, eyeIndices) {
    const p = eyeIndices.map(i => landmarks[i]);
    const vertical1 = Math.hypot(p[1].x - p[5].x, p[1].y - p[5].y);
    const vertical2 = Math.hypot(p[2].x - p[4].x, p[2].y - p[4].y);
    const horizontal = Math.hypot(p[0].x - p[3].x, p[0].y - p[3].y);
    return (vertical1 + vertical2) / (2.0 * horizontal);
  }

  processFrame(faceLandmarks) {
    if (!faceLandmarks || faceLandmarks.length === 0) return this.getStatus();

    const lm = faceLandmarks;
    
    // Left eye indices (MediaPipe): 33, 160, 158, 133, 153, 144
    const leftEAR = this.calcEAR(lm, [33, 160, 158, 133, 153, 144]);
    // Right eye indices: 362, 385, 387, 263, 373, 380
    const rightEAR = this.calcEAR(lm, [362, 385, 387, 263, 373, 380]);
    const avgEAR = (leftEAR + rightEAR) / 2;

    // Strict Blink detection with hysteresis
    if (avgEAR < this.EAR_CLOSED && this.eyeState === 'open') {
      this.eyeState = 'closed';
    } else if (avgEAR > this.EAR_OPEN && this.eyeState === 'closed') {
      this.blinkCount++;
      this.eyeState = 'open';
    }

    // 3D Head Movement (Yaw Rotation)
    // A 2D photo cannot change the 3D ratio between its nose and cheeks!
    const nose = lm[1];
    const leftCheek = lm[234];
    const rightCheek = lm[454];
    
    const distLeft = Math.hypot(leftCheek.x - nose.x, leftCheek.y - nose.y);
    const distRight = Math.hypot(rightCheek.x - nose.x, rightCheek.y - nose.y);
    const yawRatio = distLeft / (distRight || 0.001); // Avoid div by zero
    
    this.yawHistory.push(yawRatio);
    if (this.yawHistory.length > 60) this.yawHistory.shift();

    // Normal face looking straight is ~1.0. 
    // Turning head left or right pushes it above 1.3 or below 0.7.
    // A photo translated left/right will stay at exactly ~1.0!
    if (this.yawHistory.length >= 10) {
      const maxRatio = Math.max(...this.yawHistory);
      const minRatio = Math.min(...this.yawHistory);
      
      if (maxRatio > 1.35 || minRatio < 0.65) {
        this.headMoved = true;
      }
    }

    this.passed = this.blinkCount >= 2 && this.headMoved;
    if (this.onUpdate) this.onUpdate(this.getStatus());
    return this.getStatus();
  }

  getStatus() {
    return {
      passed: this.passed,
      blinks: this.blinkCount,
      headMoved: this.headMoved,
      progress: Math.min(100, (
        (Math.min(this.blinkCount, 2) / 2) * 50 +
        (this.headMoved ? 50 : 0)
      ))
    };
  }

  reset() {
    this.blinkCount = 0;
    this.headMoved = false;
    this.earHistory = [];
    this.yawHistory = [];
    this.eyeState = 'open';
    this.passed = false;
  }
}
