import json
import requests
from typing import Dict, Any
from app.config import settings
from app.engines.ai_advisor import ask_kisan_ai_advisor

GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent"

def _rule_fallback(profile: Dict[str, Any], query: str, language: str, reason: str) -> Dict[str, Any]:
    """Preserves the existing working rule-based engine as an honest fallback."""
    result = ask_kisan_ai_advisor(profile, query, language)
    result["engine_used"] = f"rule-based-fallback ({reason})"
    return result

def ask_gemini_advisor(farmer_profile: Dict[str, Any], query: str, language: str = "English") -> Dict[str, Any]:
    key = (settings.GEMINI_API_KEY or "").strip()
    if not key or key.startswith("your_"):
        return _rule_fallback(farmer_profile, query, language, "GEMINI_API_KEY missing in .env")

    lang_map = {
        "English": "Respond in clear, simple English.",
        "Hindi": "Respond entirely in simple Hindi (Devanagari script).",
        "Telugu": "Respond entirely in simple Telugu script.",
    }
    instruction = lang_map.get(language, lang_map["English"])

    prompt = f"""You are 'Kisan AI', a practical agricultural advisor for Indian farmers.

FARMER CONTEXT:
- Name: {farmer_profile.get('name', 'Farmer')}
- Location: {farmer_profile.get('village', 'Village')}, {farmer_profile.get('state', 'Telangana')}
- Land: {farmer_profile.get('land_area_acres', 3.5)} acres, {farmer_profile.get('soil_type', 'Red Sandy Loam')} soil, pH {farmer_profile.get('soil_ph', 6.8)}
- Current crop: {farmer_profile.get('current_crop', 'Cotton')}
- Irrigation: {farmer_profile.get('irrigation_type', 'Borewell with Drip')}

RULES:
1. {instruction}
2. Give safe, standard Indian agronomic advice. NEVER invent schemes, subsidy amounts, or prices.
3. If the query is about a disease/pest, state possible CAUSES (not a confirmed diagnosis) and advise consulting the local AEO/KVK.
4. Keep the answer concise (under 120 words) and farmer-friendly.
5. Return ONLY a valid JSON object with exactly these keys:
   "answer" (string), "key_actions" (array of 2-3 strings),
   "relevant_schemes" (array of 1-3 strings), "disclaimer" (string).

USER QUERY: "{query}"
"""

    try:
        resp = requests.post(
            GEMINI_URL,
            headers={"x-goog-api-key": key, "Content-Type": "application/json"},
            json={
                "contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": {"temperature": 0.3, "responseMimeType": "application/json"},
            },
            timeout=25,
        )
        resp.raise_for_status()
        data = resp.json()
        text = data["candidates"][0]["content"]["parts"][0]["text"].strip()
        if text.startswith("```"):
            text = text.split("\n", 1)[1].rsplit("```", 1)[0]
        parsed = json.loads(text)
        return {
            "answer": parsed.get("answer", "I could not process that request."),
            "key_actions": parsed.get("key_actions", []),
            "relevant_schemes": parsed.get("relevant_schemes", []),
            "disclaimer": parsed.get("disclaimer", "Consult your local AEO for critical decisions."),
            "language_used": language,
            "engine_used": "gemini-2.5-flash",
        }
    except Exception as e:
        print(f"Gemini REST error: {e}")
        return _rule_fallback(farmer_profile, query, language, "API error - see terminal log")