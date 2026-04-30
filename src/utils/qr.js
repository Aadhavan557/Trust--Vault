// Trust Vault — QR Utilities
import QRCode from 'qrcode';

export async function generateQRDataURL(data) {
  const text = typeof data === 'string' ? data : JSON.stringify(data);
  return QRCode.toDataURL(text, {
    width: 280,
    margin: 2,
    color: { dark: '#0a0e27', light: '#ffffff' },
    errorCorrectionLevel: 'M'
  });
}

export function createQRScanner(elementId, onSuccess) {
  // Dynamically import html5-qrcode
  return import('html5-qrcode').then(({ Html5Qrcode }) => {
    const scanner = new Html5Qrcode(elementId);
    return {
      start: () => scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        (decodedText) => {
          onSuccess(decodedText);
          scanner.stop().catch(() => {});
        },
        () => {}
      ),
      stop: () => scanner.stop().catch(() => {})
    };
  });
}
