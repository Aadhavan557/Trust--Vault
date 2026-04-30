// Trust Vault — Shield 2: Passive Deepfake Detection
// Frame consistency, texture, and noise analysis

export class DeepfakeDetector {
  constructor() {
    this.frames = [];
    this.MAX_FRAMES = 30;
    this.analysisComplete = false;
    this.result = null;
    this.onUpdate = null;
  }

  captureFrame(videoElement, faceBounds) {
    if (this.analysisComplete) return;
    
    const canvas = document.createElement('canvas');
    const size = 128;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    // Extract face region
    const sx = faceBounds.x * videoElement.videoWidth;
    const sy = faceBounds.y * videoElement.videoHeight;
    const sw = faceBounds.width * videoElement.videoWidth;
    const sh = faceBounds.height * videoElement.videoHeight;

    ctx.drawImage(videoElement, sx, sy, sw, sh, 0, 0, size, size);
    const imageData = ctx.getImageData(0, 0, size, size);
    this.frames.push(imageData);

    if (this.frames.length >= this.MAX_FRAMES) {
      this.analyze();
    }

    if (this.onUpdate) {
      this.onUpdate({
        progress: (this.frames.length / this.MAX_FRAMES) * 100,
        framesCollected: this.frames.length,
        ...this.getStatus()
      });
    }
  }

  analyze() {
    const textureScore = this.analyzeTexture();
    const consistencyScore = this.analyzeConsistency();
    const noiseScore = this.analyzeNoise();
    const colorScore = this.analyzeColorChannels();

    // Weighted scoring (higher = more real)
    const totalScore = (
      textureScore * 0.3 +
      consistencyScore * 0.3 +
      noiseScore * 0.2 +
      colorScore * 0.2
    );

    this.result = {
      result: totalScore > 50 ? 'Real' : 'Fake',
      confidence: Math.round(Math.min(100, totalScore)),
      details: {
        texture: Math.round(textureScore),
        consistency: Math.round(consistencyScore),
        noise: Math.round(noiseScore),
        color: Math.round(colorScore)
      }
    };
    this.analysisComplete = true;
  }

  // Laplacian-like sharpness variance across frames
  analyzeTexture() {
    let totalVariance = 0;
    for (const frame of this.frames) {
      const d = frame.data;
      let sum = 0, sumSq = 0, count = 0;
      // Simple edge detection (difference of neighbors)
      for (let y = 1; y < frame.height - 1; y++) {
        for (let x = 1; x < frame.width - 1; x++) {
          const idx = (y * frame.width + x) * 4;
          const gray = d[idx] * 0.299 + d[idx + 1] * 0.587 + d[idx + 2] * 0.114;
          const grayUp = d[((y - 1) * frame.width + x) * 4] * 0.299 +
                         d[((y - 1) * frame.width + x) * 4 + 1] * 0.587 +
                         d[((y - 1) * frame.width + x) * 4 + 2] * 0.114;
          const grayLeft = d[(y * frame.width + x - 1) * 4] * 0.299 +
                           d[(y * frame.width + x - 1) * 4 + 1] * 0.587 +
                           d[(y * frame.width + x - 1) * 4 + 2] * 0.114;
          const laplacian = Math.abs(gray * 4 - grayUp - grayLeft - gray - gray);
          sum += laplacian;
          sumSq += laplacian * laplacian;
          count++;
        }
      }
      const mean = sum / count;
      const variance = sumSq / count - mean * mean;
      totalVariance += variance;
    }
    // Real faces have moderate texture variance; deepfakes tend to extremes
    const avgVar = totalVariance / this.frames.length;
    return Math.min(100, avgVar * 0.5 + 40);
  }

  // Frame-to-frame pixel consistency
  analyzeConsistency() {
    let totalDiff = 0;
    for (let i = 1; i < this.frames.length; i++) {
      const prev = this.frames[i - 1].data;
      const curr = this.frames[i].data;
      let diff = 0;
      for (let j = 0; j < prev.length; j += 4) {
        diff += Math.abs(prev[j] - curr[j]) +
                Math.abs(prev[j + 1] - curr[j + 1]) +
                Math.abs(prev[j + 2] - curr[j + 2]);
      }
      totalDiff += diff / (prev.length / 4 * 3);
    }
    const avgDiff = totalDiff / (this.frames.length - 1);
    // Real faces have natural micro-movements (avgDiff ~2-15)
    if (avgDiff > 1.5 && avgDiff < 20) return 85;
    if (avgDiff >= 20) return 40; // Too much variation (glitch)
    return 10; // Too static (printed photo or screen replay)
  }

  // High-frequency noise analysis
  analyzeNoise() {
    let totalNoise = 0;
    for (const frame of this.frames) {
      const d = frame.data;
      let noise = 0, count = 0;
      for (let y = 0; y < frame.height - 1; y++) {
        for (let x = 0; x < frame.width - 1; x++) {
          const idx = (y * frame.width + x) * 4;
          const idxR = (y * frame.width + x + 1) * 4;
          noise += Math.abs(d[idx] - d[idxR]);
          count++;
        }
      }
      totalNoise += noise / count;
    }
    const avgNoise = totalNoise / this.frames.length;
    // Real webcam images have natural sensor noise (avgNoise 5-25)
    if (avgNoise > 3 && avgNoise < 30) return 80;
    return 40;
  }

  // Color channel distribution analysis
  analyzeColorChannels() {
    let totalScore = 0;
    for (const frame of this.frames) {
      const d = frame.data;
      let rSum = 0, gSum = 0, bSum = 0, count = 0;
      for (let i = 0; i < d.length; i += 4) {
        rSum += d[i]; gSum += d[i + 1]; bSum += d[i + 2];
        count++;
      }
      const rMean = rSum / count;
      const gMean = gSum / count;
      const bMean = bSum / count;
      // Natural skin has specific R>G>B pattern
      if (rMean > gMean && gMean > bMean * 0.8) totalScore += 80;
      else totalScore += 45;
    }
    return totalScore / this.frames.length;
  }

  getStatus() {
    return {
      analysisComplete: this.analysisComplete,
      result: this.result,
      progress: (this.frames.length / this.MAX_FRAMES) * 100
    };
  }

  reset() {
    this.frames = [];
    this.analysisComplete = false;
    this.result = null;
  }
}
