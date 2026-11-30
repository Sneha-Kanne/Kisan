import json
import re
import requests
from typing import Dict, Any, List
from app.config import settings
from app.database import db

# Gemini REST API Endpoint (No extra pip install required)
GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent"

def detect_language(query: str, default_language: str = "English") -> str:
    """Detects language from query content (Devanagari, Telugu script, or phonetic keywords)."""
    if re.search(r'[\u0900-\u097F]', query):
        return "Hindi"
    if re.search(r'[\u0C00-\u0C7F]', query):
        return "Telugu"
    
    q_lower = query.lower()
    hindi_keywords = ["kya", "kaise", "kaha", "beche", "ugaye", "kitna", "bhav", "daam", "paani", "keeda", "bimari", "khaad", "yojana", "fasal", "kheti", "mandi", "peele patte", "pila padna"]
    if any(re.search(r'\b' + re.escape(w) + r'\b', q_lower) for w in hindi_keywords):
        return "Hindi"
        
    telugu_keywords = ["emi", "ela", "ekkada", "amali", "pandinchali", "entha", "neeru", "rogam", "purugu", "eruvulu", "panta", "vyavasayam", "mandhi", "aaku pakka", "aaku endutondi"]
    if any(re.search(r'\b' + re.escape(w) + r'\b', q_lower) for w in telugu_keywords):
        return "Telugu"
        
    return default_language

def _rule_based_fallback(farmer_profile: Dict[str, Any], query: str, language: str) -> Dict[str, Any]:
    """The original robust rule-based engine. Used as a fallback if Gemini is unavailable."""
    name = farmer_profile.get("name", "Kisan Bandhu")
    soil = farmer_profile.get("soil_type", "Red Sandy Loam")
    land_area = farmer_profile.get("land_area_acres", 3.5)
    current_crop = farmer_profile.get("current_crop", "Cotton")
    village = farmer_profile.get("village", "Geesugonda")
    irrigation = farmer_profile.get("irrigation_type", "Borewell with Drip")
    state = farmer_profile.get("state", "Telangana")

    active_lang = detect_language(query, language)
    q_lower = query.lower()

    # --- CROP RECOMMENDATION ---
    if any(k in q_lower for k in ["what should i grow", "which crop", "recommend crop", "kya ugaye", "kaun si fasal", "emi pandinchali", "e panta"]):
        if active_lang == "Hindi":
            answer = f"नमस्ते {name} जी! आपकी {village} में {land_area} एकड़ {soil} मिट्टी के आधार पर, इस मौसम में **रेड ग्राम (अरहर)** या **कपास (Cotton)** उगाना सबसे लाभकारी है।"
            key_actions = ["प्रमाणित 'आशा' अरहर बीज का चयन करें", "बोने से पहले ट्राइकोडर्मा विरिडी से बीज उपचार करें", "खेत की मेड़ों पर जल निकासी नालियां साफ रखें"]
        elif active_lang == "Telugu":
            answer = f"నమస్కారం {name} గారు! {village} గ్రామంలోని మీ {land_area} ఎకరాల {soil} భూమికి, ఈ సీజన్‌లో **కంది (Red Gram)** లేదా **ప్రత్తి (Cotton)** అత్యంత లాభదాయకం."
            key_actions = ["ధృవీకరించబడిన 'ఆశ' రకం కంది విత్తనాలను ఎంచుకోండి", "విత్తేముందు ట్రైకోడెర్మా విరిడితో విత్తనశుద్ధి చేయండి", "పొలం చుట్టూ మురుగు కాలువలు తీయండి"]
        else:
            answer = f"Hello {name}! Based on your {land_area} acres of {soil} in {village}, our top recommendation is **Red Gram (Tur/Arhar)** or **Bt Cotton**."
            key_actions = ["Select certified Red Gram 'Asha' seeds (6 kg/acre)", "Treat seeds with Trichoderma bio-fungicide before sowing", "Ensure perimeter drainage channels are cleared"]
        return {"answer": answer, "key_actions": key_actions, "relevant_schemes": ["PM-KISAN", "Soil Health Card"], "disclaimer": "Consult your local AEO.", "language_used": active_lang, "engine_used": "rule-based"}

    # --- CROP HEALTH / PEST / DISEASE (Expanded Keywords) ---
    elif any(k in q_lower for k in [
        "disease", "pest", "worm", "blight", "fungus", "spray", "pesticide", "keeda", "bimari", "rog",
        "rogam", "purugu", "yellow", "leaves turning", "leaf curl", "spots", "wilt", "rot", "drying",
        "holes in leaves", "caterpillar", "aphids", "whitefly", "bollworm", "thrips", "mites",
        "peele patte", "pila padna", "aaku mudatha", "panta samasya"
    ]):
        if active_lang == "Hindi":
            answer = f"आपकी {current_crop} फसल में रस चूसक कीट, गुलाबी सुंडी, या पत्ती मरोड़/पीलापन का खतरा हो सकता है। हमारे **क्रॉप हेल्थ स्कैनर** टूल का उपयोग करके पत्ती की फोटो अपलोड करें।"
            key_actions = ["प्रति एकड़ 8-10 फेरोमोन ट्रैप और पीले चिपचिपे कार्ड लगाएं", "नीम का तेल 10,000 PPM (3 मिली/लीटर) सुबह के समय छिड़कें", "यदि कीट प्रकोप आर्थिक सीमा (ETL) पार कर जाए, तो AEO की सलाह लें"]
        elif active_lang == "Telugu":
            answer = f"మీ {current_crop} పంటలో రసం పీల్చే పురుగులు, గులాబీ రంగు బొబ్బర పురుగు, లేదా ఆకుముడత/పసుపు రంగు వచ్చే అవకాశం ఉంది. మా **పంట ఆరోగ్యం స్కానర్** విభాగంలో ఆకు చిత్రాన్ని అప్‌లోడ్ చేయండి."
            key_actions = ["ఎకరానికి 8-10 లింగాకర్షక బుట్టలు మరియు పసుపు జిగురు బోర్డులు అమర్చండి", "వేప నూనె 10,000 PPM (లీటరు నీటికి 3 మి.లీ) పిచికారీ చేయండి", "సమస్య తీవ్రంగా ఉంటే స్థానిక ఏఈవో గారిని సంప్రదించండి"]
        else:
            answer = f"For your {current_crop} crop, common vulnerabilities include sucking pests, pink bollworm, and leaf curl/yellowing. Use our **Crop Health Scanner** to inspect leaf photographs."
            key_actions = ["Install 8-10 pheromone traps and yellow sticky boards per acre", "Spray cold-pressed 10,000 PPM Neem Oil @ 3ml per litre of water", "Consult your Village AEO if pest populations exceed Economic Threshold Levels (ETL)"]
        return {"answer": answer, "key_actions": key_actions, "relevant_schemes": ["PMFBY Crop Insurance"], "disclaimer": "CAUTION: Always observe waiting periods when spraying.", "language_used": active_lang, "engine_used": "rule-based"}

    # --- DEFAULT FALLBACK ---
    else:
        if active_lang == "Hindi":
            answer = f"नमस्ते {name} जी! आपकी {land_area} एकड़ {soil} जमीन के अनुसार, कृषि में अधिक लाभ के लिए संतुलित खाद प्रबंधन और मंडी के सटीक भाव देखकर फसल बेचना आवश्यक है।"
        elif active_lang == "Telugu":
            answer = f"నమస్కారం {name} గారు! మీ {land_area} ఎకరాల {soil} పొలానికి సంబంధించి, సరైన పంట ఎంపిక మరియు మంచి ధర ఇచ్చే మార్కెట్ యార్డులో పంటను అమ్మడం ముఖ్యం."
        else:
            answer = f"Hello {name}! For your {land_area}-acre farm in {village}, maximizing net profit requires balanced soil nutrition and strategic market timing."
        return {"answer": answer, "key_actions": ["Review crop recommendations", "Test scenarios in Simulator"], "relevant_schemes": ["PM-KISAN"], "disclaimer": "Kisan AI provides decision-support information.", "language_used": active_lang, "engine_used": "rule-based"}


def ask_kisan_ai_advisor(farmer_profile: Dict[str, Any], query: str, language: str = "English") -> Dict[str, Any]:
    """
    Context-aware multilingual Kisan AI Advisor.
    Uses Google Gemini API if configured, otherwise falls back to rule-based engine.
    """
    api_key = (settings.GEMINI_API_KEY or "").strip()
    
    # If no valid API key, use fallback immediately
    if not api_key or api_key.startswith("your_"):
        return _rule_based_fallback(farmer_profile, query, language)

    name = farmer_profile.get("name", "Kisan Bandhu")
    soil = farmer_profile.get("soil_type", "Red Sandy Loam")
    land_area = farmer_profile.get("land_area_acres", 3.5)
    current_crop = farmer_profile.get("current_crop", "Cotton")
    village = farmer_profile.get("village", "Geesugonda")
    irrigation = farmer_profile.get("irrigation_type", "Borewell with Drip")
    state = farmer_profile.get("state", "Telangana")

    active_lang = detect_language(query, language)
    lang_instruction = {
        "English": "Respond in clear, simple English.",
        "Hindi": "Respond entirely in simple Hindi (Devanagari script).",
        "Telugu": "Respond entirely in simple Telugu script."
    }.get(active_lang, "Respond in clear, simple English.")

    prompt = f"""You are 'Kisan AI', a practical agricultural advisor for Indian farmers.
FARMER CONTEXT: Name: {name}, Location: {village}, {state}, Land: {land_area} acres {soil}, Crop: {current_crop}, Irrigation: {irrigation}.
RULES:
1. {lang_instruction}
2. Give safe, standard Indian agronomic advice. NEVER invent schemes or prices.
3. If query is about disease/pest (like yellow leaves), state possible CAUSES (not confirmed diagnosis) and advise consulting AEO.
4. Keep answer concise (under 120 words).
5. Return ONLY a valid JSON object with keys: "answer" (string), "key_actions" (array of 2-3 strings), "relevant_schemes" (array of 1-3 strings), "disclaimer" (string).
USER QUERY: "{query}"
"""

    try:
        resp = requests.post(
            GEMINI_URL,
            headers={"x-goog-api-key": api_key, "Content-Type": "application/json"},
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
            "disclaimer": parsed.get("disclaimer", "Consult your local AEO."),
            "language_used": active_lang,
            "engine_used": "gemini-2.5-flash"
        }
    except Exception as e:
        print(f"Gemini API Error: {e}")
        return _rule_based_fallback(farmer_profile, query, language)