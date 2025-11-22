const GEMINI_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const OMDB_KEY = import.meta.env.VITE_OMDB_API_KEY;

const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${GEMINI_KEY}`;

export const fetchGeminiData = async (fullPrompt) => {
  if (!GEMINI_KEY) {
    console.error("Gemini Key missing in .env file");
    throw new Error("Configuration Error");
  }

  try {
    const response = await fetch(GEMINI_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: fullPrompt }] }],
        generationConfig: { responseMimeType: "application/json" },
      }),
    });

    if (!response.ok) throw new Error("AI Service Unavailable");

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    return text ? JSON.parse(text) : null;
  } catch (error) {
    console.error("Gemini Service Error:", error);
    throw new Error("Unable to curate list at this moment.");
  }
};

export const fetchOmdbDetails = async (title, year) => {
  if (!OMDB_KEY) {
    console.warn("OMDb Key missing. Posters will not load.");
    return { Response: "False", Error: "Missing Key" };
  }

  try {
    const response = await fetch(
      `https://www.omdbapi.com/?t=${encodeURIComponent(
        title
      )}&y=${year}&apikey=${OMDB_KEY}&plot=short`
    );
    return await response.json();
  } catch (err) {
    console.error("OMDb Service Error:", err);
    return null;
  }
};
