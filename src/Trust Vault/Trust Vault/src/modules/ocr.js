// Trust Vault — OCR Extraction Module (Tesseract.js)
import { createWorker } from 'tesseract.js';
import exifr from 'exifr';

export async function extractDocumentData(file, onProgress) {
  try {
    let authenticityScore = 0;
    const authDetails = [];
    
    // Check file size (>50KB)
    if (file.size > 50 * 1024) {
      authenticityScore += 20;
      authDetails.push("Size > 50KB");
    }

    // Check EXIF for fraud (Photoshop/GIMP flag)
    try {
      const exifData = await exifr.parse(file);
      if (exifData && exifData.Software) {
         const software = exifData.Software.toLowerCase();
         if (software.includes('photoshop') || software.includes('gimp')) {
           authDetails.push(`Fraud Warning: Edited with ${exifData.Software}`);
         } else {
           authenticityScore += 10;
         }
      } else {
         authenticityScore += 10;
      }
    } catch (e) {
      authenticityScore += 10;
    }

    // Preprocess image and check resolution
    const { processedBlob, isHighRes } = await preprocessImageAndCheckRes(file);
    if (isHighRes) {
      authenticityScore += 30;
      authDetails.push("High Resolution (>300dpi est)");
    }
    
    const imageUrl = URL.createObjectURL(processedBlob);
    
    const worker = await createWorker('eng', 1, {
      logger: m => {
        if (onProgress) onProgress(m);
      }
    });

    const { data: { text } } = await worker.recognize(imageUrl);
    await worker.terminate();
    URL.revokeObjectURL(imageUrl);

    const lowerText = text.toLowerCase();
    if (!lowerText.includes('sample') && !lowerText.includes('test')) {
       authenticityScore += 20;
    } else {
       authDetails.push("Fraud Warning: Contains 'sample' or 'test'");
       authenticityScore -= 20; // Penalize
    }

    const extractedData = parseAadhaarOrPan(text);
    extractedData.documentType = detectDocType(file.name, text);
    extractedData.verified = true;
    
    if (extractedData.documentNumber !== 'Not Found' && extractedData.documentNumber !== '') {
       authenticityScore += 20;
       authDetails.push("Regex Match");
    }

    extractedData.authenticityScore = Math.max(0, Math.min(100, authenticityScore));
    extractedData.authDetails = authDetails;
    extractedData.ocrText = text; // Store OCR data for analysis
    
    return extractedData;

  } catch (error) {
    console.error("OCR Error:", error);
    throw new Error('Failed to extract data from document');
  }
}

function parseAadhaarOrPan(rawText) {
  const cleanText = rawText.replace(/‘|’|'/g, '');
  const lines = cleanText.split('\n').map(l => l.trim()).filter(l => l.length > 2);
  
  let name = 'Not Found';
  let age = 25;
  let docNumber = 'Not Found';

  const aadhaarRegex = /(?:^|\s)([0-9O]{4})\s?([0-9O]{4})\s?([0-9O]{4})(?:\s|$)/i;
  const aadhaarMatch = cleanText.match(aadhaarRegex);
  
  const panRegex = /\b([A-Z]{5}[0-9O]{4}[A-Z])\b/i;
  const panMatch = cleanText.match(panRegex);

  if (aadhaarMatch) {
    docNumber = `${aadhaarMatch[1]} ${aadhaarMatch[2]} ${aadhaarMatch[3]}`.replace(/O/ig, '0');
  } else if (panMatch) {
    docNumber = panMatch[1].toUpperCase().replace(/O/g, '0');
  } else {
    const numbersOnly = cleanText.replace(/[^0-9]/g, '');
    const fallbackAadhaar = numbersOnly.match(/\d{12}/);
    if (fallbackAadhaar) docNumber = fallbackAadhaar[0].replace(/(\d{4})/g, '$1 ').trim();
  }

  const dateRegex = /\b(\d{2})[./\-\s]+(\d{2})[./\-\s]+(\d{4})\b/;
  const dateMatch = cleanText.match(dateRegex);
  const yearRegex = /(?:Year of Birth|YOB|DOB)[\s:-]*(\d{4})/i;
  const yearMatch = cleanText.match(yearRegex);

  const currentYear = new Date().getFullYear();
  if (dateMatch) {
    age = currentYear - parseInt(dateMatch[3], 10);
  } else if (yearMatch) {
    age = currentYear - parseInt(yearMatch[1], 10);
  }

  const ignoreWords = ['GOVERNMENT', 'INDIA', 'INCOME', 'TAX', 'DEPARTMENT', 'FATHER', 'MALE', 'FEMALE', 'SIGNATURE', 'PERMANENT', 'ACCOUNT', 'CARD', 'DOB', 'YEAR', 'BIRTH', 'DATE'];
  
  let dobIndex = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].toUpperCase().match(/DOB|BIRTH|YOB/)) {
      dobIndex = i;
      break;
    }
  }

  const searchLimit = dobIndex > 0 ? dobIndex : Math.min(lines.length, 10);
  
  for (let i = 0; i < searchLimit; i++) {
    let line = lines[i].toUpperCase();
    let cleanLine = line.replace(/[^A-Z\s]/g, '').replace(/\s+/g, ' ').trim();
    if (cleanLine.length < 5) continue;
    if (ignoreWords.some(w => cleanLine.includes(w))) continue;
    
    const words = cleanLine.split(' ');
    if (words.length >= 2 && words.length <= 4) {
      name = cleanLine;
      break; 
    }
  }

  if (name !== 'Not Found') {
    name = name.toLowerCase().split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
  }

  return { name, age, documentNumber: docNumber };
}

function detectDocType(filename, text) {
  const combined = (filename + ' ' + text).toLowerCase();
  if (combined.includes('aadhaar') || combined.includes('aadhar') || combined.includes('government of india') || text.match(/\d{4}\s\d{4}\s\d{4}/)) return 'Aadhaar Card';
  if (combined.includes('pan ') || combined.includes('income tax') || text.match(/\b([A-Z]{5}[0-9]{4}[A-Z])\b/)) return 'PAN Card';
  if (combined.includes('passport')) return 'Passport';
  if (combined.includes('voter') || combined.includes('election commission')) return 'Voter ID';
  return 'Government ID';
}

function preprocessImageAndCheckRes(file) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const isHighRes = img.width > 1000 && img.height > 600; // rough proxy for 300dpi+
      
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const scale = 2.0;
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;
      
      for (let i = 0; i < data.length; i += 4) {
        const brightness = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114);
        const threshold = 128;
        const contrast = 2.0;
        let val = (brightness - threshold) * contrast + threshold;
        val = val > 255 ? 255 : (val < 0 ? 0 : val);
        data[i] = val;
        data[i+1] = val;
        data[i+2] = val;
      }
      
      ctx.putImageData(imageData, 0, 0);
      canvas.toBlob(blob => resolve({ processedBlob: blob, isHighRes }), 'image/png');
    };
    img.src = URL.createObjectURL(file);
  });
}
