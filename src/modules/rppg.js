// Trust Vault — Shield 3: rPPG Blood Flow Detection
// Extracts RGB signal from forehead ROI, applies FFT for pulse detection

export class RPPGDetector {
  constructor() {
    this.greenSignal = [];
    this.SAMPLE_DURATION = 8; // seconds
    this.FPS = 30;
    this.MAX_SAMPLES = this.SAMPLE_DURATION * this.FPS;
    this.analysisComplete = false;
    this.result = null;
    this.onUpdate = null;
  }

  captureFrame(videoElement, faceLandmarks) {
    if (this.analysisComplete) return;
    if (!faceLandmarks || faceLandmarks.length === 0) return;

    const canvas = document.createElement('canvas');
    canvas.width = videoElement.videoWidth;
    canvas.height = videoElement.videoHeight;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(videoElement, 0, 0);

    // Forehead ROI from landmarks 10 (top), 338 (right), 297 (bottom-right), 67 (left)
    const lm = faceLandmarks;
    const w = videoElement.videoWidth;
    const h = videoElement.videoHeight;

    const roiX = Math.floor(lm[67].x * w);
    const roiY = Math.floor(lm[10].y * h) - 15;
    const roiW = Math.floor((lm[338].x - lm[67].x) * w);
    const roiH = 30;

    if (roiW <= 0 || roiH <= 0 || roiX < 0 || roiY < 0) return;
    if (roiX + roiW > w || roiY + roiH > h) return;

    const imageData = ctx.getImageData(roiX, Math.max(0, roiY), roiW, roiH);
    const d = imageData.data;

    // Average green channel
    let gSum = 0, count = 0;
    for (let i = 0; i < d.length; i += 4) {
      gSum += d[i + 1]; // Green channel
      count++;
    }
    const gAvg = gSum / count;
    this.greenSignal.push(gAvg);

    if (this.greenSignal.length >= this.MAX_SAMPLES) {
      this.analyze();
    }

    if (this.onUpdate) {
      this.onUpdate({
        progress: (this.greenSignal.length / this.MAX_SAMPLES) * 100,
        samples: this.greenSignal.length,
        currentValue: gAvg,
        signal: this.greenSignal.slice(-60), // Last 2s for waveform display
        ...this.getStatus()
      });
    }
  }

  analyze() {
    // Detrend signal
    const signal = this.detrend(this.greenSignal);
    
    // Bandpass filter (0.75Hz - 4Hz for 45-240 BPM)
    const filtered = this.bandpassFilter(signal, this.FPS, 0.75, 4.0);
    
    // Moving average smoothing
    const smoothed = this.movingAverage(filtered, 5);
    
    // FFT to find dominant frequency
    const fftResult = this.computeFFT(smoothed);
    const peakFreq = this.findPeakFrequency(fftResult, this.FPS);
    const bpm = Math.round(peakFreq * 60);
    
    // Signal quality assessment
    const snr = this.computeSNR(fftResult, peakFreq, this.FPS);
    const signalQuality = snr > 2 ? 'good' : 'poor';
    
    const pulseDetected = bpm >= 50 && bpm <= 180 && snr > 2.5;

    this.result = { pulseDetected, estimatedBPM: bpm, signalQuality, snr: snr.toFixed(1) };
    this.analysisComplete = true;
  }

  detrend(signal) {
    const n = signal.length;
    let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
    for (let i = 0; i < n; i++) {
      sumX += i; sumY += signal[i];
      sumXY += i * signal[i]; sumX2 += i * i;
    }
    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;
    return signal.map((v, i) => v - (slope * i + intercept));
  }

  bandpassFilter(signal, fs, lowFreq, highFreq) {
    // Simple FIR bandpass using windowed sinc
    const n = signal.length;
    const result = new Array(n).fill(0);
    const fftSize = this.nextPow2(n);
    const real = new Array(fftSize).fill(0);
    const imag = new Array(fftSize).fill(0);
    
    for (let i = 0; i < n; i++) real[i] = signal[i];
    this.fft(real, imag, false);
    
    const freqResolution = fs / fftSize;
    for (let i = 0; i < fftSize; i++) {
      const freq = i * freqResolution;
      const freqMirrored = (fftSize - i) * freqResolution;
      if ((freq < lowFreq || freq > highFreq) && (freqMirrored < lowFreq || freqMirrored > highFreq)) {
        real[i] = 0; imag[i] = 0;
      }
    }
    
    this.fft(real, imag, true);
    for (let i = 0; i < n; i++) result[i] = real[i];
    return result;
  }

  movingAverage(signal, window) {
    const result = [];
    for (let i = 0; i < signal.length; i++) {
      let sum = 0, count = 0;
      for (let j = Math.max(0, i - Math.floor(window / 2)); j <= Math.min(signal.length - 1, i + Math.floor(window / 2)); j++) {
        sum += signal[j]; count++;
      }
      result.push(sum / count);
    }
    return result;
  }

  computeFFT(signal) {
    const n = this.nextPow2(signal.length);
    const real = new Array(n).fill(0);
    const imag = new Array(n).fill(0);
    for (let i = 0; i < signal.length; i++) real[i] = signal[i];
    this.fft(real, imag, false);
    
    const magnitudes = [];
    for (let i = 0; i < n / 2; i++) {
      magnitudes.push(Math.sqrt(real[i] * real[i] + imag[i] * imag[i]));
    }
    return magnitudes;
  }

  findPeakFrequency(magnitudes, fs) {
    const n = magnitudes.length * 2;
    const freqResolution = fs / n;
    const lowBin = Math.ceil(0.75 / freqResolution);
    const highBin = Math.floor(4.0 / freqResolution);
    
    let maxMag = 0, maxIdx = lowBin;
    for (let i = lowBin; i <= Math.min(highBin, magnitudes.length - 1); i++) {
      if (magnitudes[i] > maxMag) { maxMag = magnitudes[i]; maxIdx = i; }
    }
    return maxIdx * freqResolution;
  }

  computeSNR(magnitudes, peakFreq, fs) {
    const n = magnitudes.length * 2;
    const freqRes = fs / n;
    const peakBin = Math.round(peakFreq / freqRes);
    const peakMag = magnitudes[peakBin] || 1;
    
    let noiseSum = 0, noiseCount = 0;
    for (let i = Math.ceil(0.75 / freqRes); i <= Math.min(Math.floor(4.0 / freqRes), magnitudes.length - 1); i++) {
      if (Math.abs(i - peakBin) > 2) { noiseSum += magnitudes[i]; noiseCount++; }
    }
    const noiseMean = noiseCount > 0 ? noiseSum / noiseCount : 1;
    return peakMag / noiseMean;
  }

  nextPow2(n) {
    let p = 1;
    while (p < n) p *= 2;
    return p;
  }

  // Cooley-Tukey FFT
  fft(real, imag, inverse) {
    const n = real.length;
    // Bit reversal
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) {
        [real[i], real[j]] = [real[j], real[i]];
        [imag[i], imag[j]] = [imag[j], imag[i]];
      }
    }
    for (let len = 2; len <= n; len *= 2) {
      const angle = (2 * Math.PI / len) * (inverse ? -1 : 1);
      const wReal = Math.cos(angle), wImag = Math.sin(angle);
      for (let i = 0; i < n; i += len) {
        let curReal = 1, curImag = 0;
        for (let j = 0; j < len / 2; j++) {
          const uR = real[i + j], uI = imag[i + j];
          const vR = real[i + j + len / 2] * curReal - imag[i + j + len / 2] * curImag;
          const vI = real[i + j + len / 2] * curImag + imag[i + j + len / 2] * curReal;
          real[i + j] = uR + vR; imag[i + j] = uI + vI;
          real[i + j + len / 2] = uR - vR; imag[i + j + len / 2] = uI - vI;
          const newCurReal = curReal * wReal - curImag * wImag;
          curImag = curReal * wImag + curImag * wReal;
          curReal = newCurReal;
        }
      }
    }
    if (inverse) {
      for (let i = 0; i < n; i++) { real[i] /= n; imag[i] /= n; }
    }
  }

  getStatus() {
    return {
      analysisComplete: this.analysisComplete,
      result: this.result,
      progress: (this.greenSignal.length / this.MAX_SAMPLES) * 100
    };
  }

  reset() {
    this.greenSignal = [];
    this.analysisComplete = false;
    this.result = null;
  }
}
