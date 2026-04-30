// Trust Vault — Grok AI (xAI) Module
const GROK_API_KEY = 'YOUR_GROK_API_KEY';

export async function refineWithGrok(base64Image) {
  if (GROK_API_KEY === 'YOUR_GROK_API_KEY') {
    throw new Error('Please set your xAI (Grok) API Key in src/modules/grok.js');
  }

  // Ensure base64 is clean
  const base64Data = base64Image.split(',')[1] || base64Image;

  const endpoint = "https://api.x.ai/v1/chat/completions";

  const requestBody = {
    model: "grok-vision-beta", // or grok-1.5-vision-preview
    messages: [
      {
        role: "user",
        content: [
          {
            type: "text",
            text: "Extract the following details from this Aadhaar card in JSON format: { 'name': 'Full Name', 'aadhaarNumber': 'XXXX XXXX XXXX', 'yob': 'Year of Birth' }. Only return the JSON object."
          },
          {
            type: "image_url",
            image_url: {
              url: `data:image/jpeg;base64,${base64Data}`
            }
          }
        ]
      }
    ],
    temperature: 0
  };

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${GROK_API_KEY}`
      },
      body: JSON.stringify(requestBody)
    });

    const result = await response.json();
    
    if (result.error) {
      throw new Error(`Grok API Error: ${result.error.message}`);
    }

    const content = result.choices[0].message.content;
    
    // Extract JSON from response (handling potential markdown)
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("Could not parse data from Grok response");
    
    const data = JSON.parse(jsonMatch[0]);

    return {
      name: data.name || 'Not Found',
      documentNumber: data.aadhaarNumber || 'Not Found',
      age: data.yob ? (new Date().getFullYear() - parseInt(data.yob, 10)) : 25,
      rawText: content
    };

  } catch (error) {
    console.error("Grok Refinement Error:", error);
    throw error;
  }
}
