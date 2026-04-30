// Trust Vault — Google Cloud Vision API Module
// Replace 'YOUR_API_KEY' with your actual Google Cloud API Key

const GOOGLE_VISION_API_KEY = 'AIzaSyC2BsaNiClzOJ6LyjSE8-xsuvawEke81Z8';

export async function extractDataWithVisionAPI(base64Image) {
  if (GOOGLE_VISION_API_KEY === 'YOUR_API_KEY_HERE') {
    throw new Error('Please set your Google Cloud Vision API Key in src/modules/cloudVision.js');
  }

  const endpoint = `https://vision.googleapis.com/v1/images:annotate?key=${GOOGLE_VISION_API_KEY}`;

  // Remove the data URI prefix if present
  const base64Data = base64Image.replace(/^data:image\/(png|jpg|jpeg);base64,/, "");

  const requestBody = {
    requests: [
      {
        image: {
          content: base64Data
        },
        features: [
          {
            type: 'TEXT_DETECTION'
          },
          {
            type: 'FACE_DETECTION'
          }
        ]
      }
    ]
  };

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(requestBody)
    });

    const result = await response.json();
    
    if (result.error) {
      throw new Error(`Vision API Error: ${result.error.message}`);
    }

    if (!result.responses || !result.responses[0]) {
      throw new Error('Invalid response from Vision API');
    }

    const annotations = result.responses[0];

    if (annotations.error) {
       throw new Error(`Vision API Annotation Error: ${annotations.error.message}`);
    }

    if (!annotations.fullTextAnnotation) {
      throw new Error('No clear text detected in the image. Please try a clearer photo.');
    }

    const fullText = annotations.fullTextAnnotation.text;

    // Simple parsing logic (can be further refined with LLM)
    const parsed = parseVisionText(fullText);

    return {
      ...parsed,
      rawText: fullText,
      facesFound: annotations.faceAnnotations ? annotations.faceAnnotations.length : 0
    };

  } catch (error) {
    console.error("Vision API Error:", error);
    throw error;
  }
}

function parseVisionText(text) {
  const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 2);

  let name = 'Not Found';
  let age = 25;
  let docNumber = 'Not Found';

  // Aadhaar Regex
  const aadhaarMatch = text.match(/\d{4}\s\d{4}\s\d{4}/);
  if (aadhaarMatch) docNumber = aadhaarMatch[0];

  // Year of Birth Regex
  const yobMatch = text.match(/(?:Year of Birth|YOB|DOB)[\s:-]*(\d{4})/i);
  if (yobMatch) {
    age = new Date().getFullYear() - parseInt(yobMatch[1], 10);
  }

  // Improved Name Extraction (Vision API usually returns clean lines)
  // Look for the line above "Year of Birth" or "DOB"
  const dobKeywords = ['DOB', 'Year of Birth', 'YOB', 'Male', 'Female'];
  for (let i = 0; i < lines.length; i++) {
    if (dobKeywords.some(k => lines[i].includes(k)) && i > 0) {
      // The line before DOB is often the name on Aadhaar
      let potentialName = lines[i - 1].replace(/[^a-zA-Z\s]/g, '').trim();
      if (potentialName.split(' ').length >= 2) {
        name = potentialName;
        break;
      }
    }
  }

  return { name, age, documentNumber: docNumber };
}
