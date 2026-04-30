// Trust Vault — Shield 1: Active Liveness Detection (Shape Path Tracing)
export class LivenessDetector {
  constructor() {
    this.reset();
    this.HIT_RADIUS = 0.04; // Radius to hit a checkpoint
    this.TIME_LIMIT = 10000; // 10 seconds for a shape
  }

  reset() {
    this.challenge = null; // { type, path: [{x,y}], currentIndex }
    this.status = 'idle';
    this.startTime = 0;
    this.passed = false;
    this.prevNose = null;
    this.shakeLockout = 0;
    this.onUpdate = null;
  }

  generateChallenge(currentNose) {
    if (!currentNose) return null;
    
    const types = ['V_SHAPE', 'Z_SHAPE', 'SQUARE'];
    const type = types[Math.floor(Math.random() * types.length)];
    const path = [];
    const cx = currentNose.x;
    const cy = currentNose.y;
    const s = 0.12; // Scale

    if (type === 'V_SHAPE') {
      path.push({x: cx-s, y: cy-s}, {x: cx, y: cy+s}, {x: cx+s, y: cy-s});
    } else if (type === 'Z_SHAPE') {
      path.push({x: cx-s, y: cy-s}, {x: cx+s, y: cy-s}, {x: cx-s, y: cy+s}, {x: cx+s, y: cy+s});
    } else if (type === 'SQUARE') {
      path.push({x: cx-s, y: cy-s}, {x: cx+s, y: cy-s}, {x: cx+s, y: cy+s}, {x: cx-s, y: cy+s}, {x: cx-s, y: cy-s});
    }

    this.challenge = { type, path, currentIndex: 0 };
    this.status = 'pending';
    this.startTime = Date.now();
    return this.challenge;
  }

  processFrame(faceLandmarks) {
    if (!faceLandmarks || faceLandmarks.length === 0) return this.getStatus();
    const lm = faceLandmarks;
    const nose = lm[1];

    if (this.prevNose) {
      if (Math.hypot(nose.x - this.prevNose.x, nose.y - this.prevNose.y) > 0.04) this.shakeLockout = 15;
    }
    this.prevNose = { x: nose.x, y: nose.y };
    if (this.shakeLockout > 0) { this.shakeLockout--; return this.getStatus(); }

    if (this.status === 'idle') return this.getStatus();
    if (Date.now() - this.startTime > this.TIME_LIMIT && this.status !== 'passed') this.status = 'failed';

    if (this.status === 'pending' || this.status === 'tracking') {
      this.status = 'tracking';
      const target = this.challenge.path[this.challenge.currentIndex];
      const dist = Math.hypot(nose.x - target.x, nose.y - target.y);

      if (dist < this.HIT_RADIUS) {
        this.challenge.currentIndex++;
        if (this.challenge.currentIndex >= this.challenge.path.length) {
          this.status = 'passed';
          this.passed = true;
        }
      }
    }

    if (this.onUpdate) this.onUpdate(this.getStatus());
    return this.getStatus();
  }

  getStatus() {
    return {
      passed: this.passed,
      status: this.status,
      challenge: this.challenge,
      progress: this.challenge ? Math.floor((this.challenge.currentIndex / this.challenge.path.length) * 100) : 0
    };
  }
}
