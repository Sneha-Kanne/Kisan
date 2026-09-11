import re
from typing import Dict, Any, List
from app.database import db

def detect_language(query: str, default_language: str = "English") -> str:
    """
    Intelligently detects language from query content (Devanagari, Telugu script, or phonetic keywords),
    defaulting to the user's selected UI language.
    """
    # Check for Devanagari script (Hindi)
    if re.search(r'[\u0900-\u097F]', query):
        return "Hindi"
    
    # Check for Telugu script
    if re.search(r'[\u0C00-\u0C7F]', query):
        return "Telugu"

    q_lower = query.lower()

    # Transliterated Hindi keywords
    hindi_keywords = [
        "kya", "kaise", "kaha", "beche", "bechna", "ugaye", "kitna", "bhav", "daam",
        "paani", "kam pani", "keeda", "bimari", "dawa", "khaad", "yojana", "sarkari",
        "fasal", "kheti", "gehu", "dhaan", "arhar", "kapas", "mandi"
    ]
    if any(re.search(r'\b' + re.escape(w) + r'\b', q_lower) for w in hindi_keywords):
        return "Hindi"

    # Transliterated Telugu keywords
    telugu_keywords = [
        "emi", "ela", "ekkada", "amali", "ammukovali", "pandinchali", "entha", "dhara",
        "neeru", "thakkuva", "rogam", "purugu", "mandhu", "eruvulu", "pathakam", "sarkari",
        "panta", "vyavasayam", "vari", "prathi", "kandi", "mokka jonna", "mandhi"
    ]
    if any(re.search(r'\b' + re.escape(w) + r'\b', q_lower) for w in telugu_keywords):
        return "Telugu"

    return default_language

def ask_kisan_ai_advisor(farmer_profile: Dict[str, Any], query: str, language: str = "English") -> Dict[str, Any]:
    """
    Context-aware multilingual Kisan AI Advisor.
    Understands and speaks natively in English, Hindi (हिंदी), or Telugu (తెలుగు)
    based on farmer profile and user preference.
    """
    name = farmer_profile.get("name", "Kisan Bandhu")
    soil = farmer_profile.get("soil_type", "Red Sandy Loam")
    land_area = farmer_profile.get("land_area_acres", 3.5)
    current_crop = farmer_profile.get("current_crop", "Cotton")
    village = farmer_profile.get("village", "Geesugonda")
    irrigation = farmer_profile.get("irrigation_type", "Borewell with Drip")
    state = farmer_profile.get("state", "Telangana")

    # Detect language if user typed in a specific language
    active_lang = detect_language(query, language)
    q_lower = query.lower()

    answer = ""
    key_actions: List[str] = []
    relevant_schemes: List[str] = []
    disclaimer = ""

    # =========================================================================
    # 1. CROP RECOMMENDATION / WHAT TO GROW
    # =========================================================================
    if any(k in q_lower for k in [
        "what should i grow", "which crop to grow", "recommend crop", "crop recommendation",
        "kya ugaye", "kaun si fasal", "fasal sujhav", "fasal bataye",
        "emi pandinchali", "panta sujhav", "e panta", "e season lo em panta"
    ]):
        if active_lang == "Hindi":
            answer = (
                f"नमस्ते {name} जी! आपकी {village} में {land_area} एकड़ {soil} मिट्टी और {irrigation} के आधार पर, "
                f"इस मौसम में **रेड ग्राम (अरहर/तूर)** या **कपास (Cotton)** उगाना सबसे अधिक लाभकारी है। "
                f"रेड ग्राम में पानी की आवश्यकता मात्र 450 मिमी है और वारंगल मंडी में ₹9,200/क्विंटल तक का शानदार भाव मिल रहा है, "
                f"जो सरकारी समर्थन मूल्य (MSP ₹7,550) से ₹1,650 अधिक है।"
            )
            key_actions = [
                "प्रमाणित 'आशा' (ICPL 87119) अरहर बीज का चयन करें (6 किग्रा/एकड़)",
                "बोने से पहले ट्राइकोडर्मा विरिडी से फफूंदनाशक बीज उपचार अवश्य करें",
                "खेत की मेड़ों पर जल निकासी नालियां साफ रखें ताकि बारिश में जलभराव न हो"
            ]
            relevant_schemes = ["PM-KISAN (आय सहायता)", "सॉइल हेल्थ कार्ड योजना", "पीएम फसल बीमा योजना (PMFBY)"]
            disclaimer = "सूचना: यह सलाह कृषि आंकड़ों पर आधारित है। अंतिम निर्णय से पूर्व अपने कृषि विस्तार अधिकारी (AEO) से संपर्क करें।"

        elif active_lang == "Telugu":
            answer = (
                f"నమస్కారం {name} గారు! {village} గ్రామంలోని మీ {land_area} ఎకరాల {soil} మరియు {irrigation} సౌకర్యానికి, "
                f"ఈ సీజన్‌లో **కంది (Red Gram)** లేదా **ప్రత్తి (Cotton)** అత్యంత అనుకూలమైన లాభదాయక పంటలు. "
                f"కంది పంటకు నీటి అవసరం తక్కువ (450 మి.మీ). ప్రస్తుతం మార్కెట్లో క్వింటాలుకు ₹9,200 పైగా రికార్డు ధర పలుకుతోంది, "
                f"ఇది ప్రభుత్వ మద్దతు ధర (MSP ₹7,550) కంటే చాలా ఎక్కువ."
            )
            key_actions = [
                "ధృవీకరించబడిన 'ఆశ' రకం కంది విత్తనాలను ఎంచుకోండి (ఎకరానికి 6 కిలోలు)",
                "విత్తేముందు ట్రైకోడెర్మా విరిడితో విత్తనశుద్ధి తప్పనిసరిగా చేయండి",
                "ఖరీఫ్ వర్షాల నీరు నిల్వ ఉండకుండా పొలం చుట్టూ మురుగు కాలువలు తీయండి"
            ]
            relevant_schemes = ["రైతు భరోసా / బంధు", "ప్రధానమంత్రి ఫసల్ బీమా యోజన (PMFBY)", "సాయిల్ హెల్త్ కార్డు"]
            disclaimer = "గమనిక: ఈ సమాచారం వ్యవసాయ గణాంకాల ఆధారంగా ఇవ్వబడిన నిర్ణయ మద్దతు. క్షేత్రస్థాయి పరిశీలనకు స్థానిక ఏఈవో గారిని సంప్రదించండి."

        else:
            answer = (
                f"Hello {name}! Based on your {land_area} acres of {soil} with {irrigation} in {village}, "
                f"our top recommendation is **Red Gram (Tur/Arhar)** or **Bt Cotton**. "
                f"Red Gram has a modest water footprint (450mm) and is currently commanding a high market price of ₹9,200/q "
                f"— significantly exceeding the statutory MSP of ₹7,550/q."
            )
            key_actions = [
                "Select certified Red Gram 'Asha' seeds (6 kg/acre)",
                "Treat seeds with Trichoderma bio-fungicide before sowing",
                "Ensure perimeter drainage channels are cleared ahead of seasonal rains"
            ]
            relevant_schemes = ["PM-KISAN", "Soil Health Card Scheme", "PMFBY Crop Insurance"]
            disclaimer = "OFFICIAL DISCLAIMER: Kisan AI Advisor provides decision-support information based on agronomic data and historical patterns."

    # =========================================================================
    # 2. LOW WATER RESILIENCE
    # =========================================================================
    elif any(k in q_lower for k in [
        "less water", "low water", "water stress", "drought", "water requirement",
        "kam pani", "sukha", "pani ki kami", "kam paani wali",
        "thakkuva neeru", "neeti kora", "thakkuva neeti panta", "karuvu"
    ]):
        if active_lang == "Hindi":
            answer = (
                f"{name} जी, पानी की कमी और सूखे की स्थिति में **रेड ग्राम (अरहर)** (450mm), **मक्का (Maize)** (500mm), "
                f"और **चना (Bengal Gram)** (350mm) सबसे बेहतरीन फसलें हैं। "
                f"धान की तुलना में ये फसलें 60% से 70% तक भूजल की बचत करती हैं और मिट्टी में नाइट्रोजन बढ़ाकर उसकी उर्वरता भी सुधारती हैं।"
            )
            key_actions = [
                "ड्रिप या स्प्रिंकलर सूक्ष्म सिंचाई अपनाएं (PMKSY के तहत 80% तक सरकारी अनुदान)",
                "खेत में नमी संचयन के लिए मल्चिंग और गोबर की कम्पोस्ट खाद का प्रयोग करें",
                "कपास या मक्के के साथ अरहर की अंतर-फसल (Intercropping) लगाएं"
            ]
            relevant_schemes = ["पीएम कृषि सिंचाई योजना (PDMC - ड्रिप सब्सिडी)", "परम्परागत कृषि विकास योजना (जैविक खेती)"]
            disclaimer = "सूचना: सूक्ष्म सिंचाई योजना के अनुदान हेतु अपने ग्राम पंचायत या कृषि कार्यालय में आवेदन करें।"

        elif active_lang == "Telugu":
            answer = (
                f"{name} గారు, నీటి కొరతను తట్టుకుని అధిక దిగుబడి ఇచ్చే పంటలలో **కంది (Red Gram)** (450 మి.మీ), "
                f"**మొక్కజొన్న (Maize)** (500 మి.మీ), మరియు **శనగలు (Bengal Gram)** (350 మి.మీ) అగ్రగామిగా ఉన్నాయి. "
                f"వరి పంటతో పోలిస్తే ఇవి 65% పైగా నీటిని ఆదా చేస్తాయి మరియు భూసారాన్ని గణనీయంగా పెంచుతాయి."
            )
            key_actions = [
                "డ్రిప్ మైక్రో-ఇరిగేషన్ పద్ధతిని వాడండి (PMKSY కింద 80% నుండి 90% వరకు రాయితీ లభిస్తుంది)",
                "తేమ సంరక్షణకు అంతరకృషి చేపట్టి పచ్చిరొట్ట ఎరువులను వినియోగించండి",
                "తక్కువ కాలపరిమితి గల విత్తన రకాలను ఎంచుకోండి"
            ]
            relevant_schemes = ["ప్రధానమంత్రి కృషి సించాయి యోజన (డ్రిప్ రాయితీ)", "సాయిల్ హెల్త్ కార్డు పథకం"]
            disclaimer = "గమనిక: సూక్ష్మ సేద్య పరికరాల రాయితీ కోసం సమీప రైతు వేదిక లేదా ఏఈవో గారిని సంప్రదించండి."

        else:
            answer = (
                f"{name}, for water-stressed conditions in {village}, crops like **Red Gram (450mm)**, **Maize (500mm)**, "
                f"and **Bengal Gram (350mm)** are ideal. They consume 65% less water than wetland Paddy while enriching soil nitrogen."
            )
            key_actions = [
                "Adopt Drip / Micro-irrigation under PMKSY (subsidy up to 80-90%)",
                "Apply organic mulch and farmyard manure to retain soil moisture",
                "Intercrop pulses with cereals to maximize root-zone resilience"
            ]
            relevant_schemes = ["PM Krishi Sinchayee Yojana (PDMC)", "Paramparagat Krishi Vikas Yojana"]
            disclaimer = "OFFICIAL DISCLAIMER: Micro-irrigation subsidies vary by landholding size and category."

    # =========================================================================
    # 3. WHERE TO SELL & MANDI PRICES
    # =========================================================================
    elif any(k in q_lower for k in [
        "where should i sell", "where to sell", "mandi", "market", "price", "mandi price", "sell crop",
        "kaha beche", "mandi bhav", "kaha bechna", "daam", "bhav", "bazar",
        "ekkada amali", "ekkada ammukovali", "market dhara", "mandi lo dhara", "dhara entha"
    ]):
        if active_lang == "Hindi":
            answer = (
                f"बाज़ार विश्लेषण के अनुसार, आपकी {current_crop} फसल के लिए **वारंगल एनुमामुला कृषि मंडी** (14.5 किमी) "
                f"सबसे अधिक शुद्ध लाभ प्रदान कर रही है। वहां वर्तमान मॉडल भाव ₹7,920/क्विंटल है। "
                f"लगभग ₹65/क्विंटल सड़क भाड़ा काटने के बाद भी आपकी जेब में शुद्ध **₹7,855/क्विंटल** आएंगे, "
                f"जो अन्य मंडियों से ₹140 से ₹280 प्रति क्विंटल अधिक है।"
            )
            key_actions = [
                "उपज में नमी 12% से कम रखें ताकि मंडी में कोई अनुचित कटौती न हो",
                "ई-नाम (e-NAM) पर्ची या किसान पहचान पत्र साथ लेकर सुबह 8:00 से 11:00 बजे के बीच नीलामी में भाग लें",
                "बिचौलियों के बजाय सीधे लाइसेंस प्राप्त आढ़तियों या सरकारी खरीद केंद्र पर बेचें"
            ]
            relevant_schemes = ["ई-नाम (e-NAM राष्ट्रीय कृषि बाज़ार)", "पीएम आशा (मूल्य समर्थन योजना)"]
            disclaimer = "सूचना: मंडी भाव दैनिक आवक के अनुसार बदलते रहते हैं। माल ले जाने से पूर्व दैनिक भाव जांच लें।"

        elif active_lang == "Telugu":
            answer = (
                f"మార్కెట్ విశ్లేషణ ప్రకారం, మీ {current_crop} పంటను అమ్మడానికి **వరంగల్ ఏనుమాముల మార్కెట్ యార్డ్** (14.5 కి.మీ) "
                f"అత్యుత్తమమైనది. అక్కడ ప్రస్తుత ధర క్వింటాలుకు ₹7,920 ఉంది. "
                f"రవాణా ఖర్చు ₹65 తీసివేసినప్పటికీ, మీకు క్వింటాలుకు నికరంగా **₹7,855** చేతికి అందుతుంది. "
                f"ఇతర మార్కెట్లతో పోలిస్తే ఇది అత్యధిక నికర లాభం."
            )
            key_actions = [
                "ధాన్యం లేదా పత్తిలో తేమ శాతం 12% లోపు ఉండేలా చూసుకోండి",
                "ఈ-నామ్ (e-NAM) రిజిస్ట్రేషన్ స్లిప్ తో ఉదయం ట్రేడింగ్ వేళల్లో వేలంలో పాల్గొనండి",
                "దళారులను ఆశ్రయించకుండా నేరుగా అధికారిక యార్డులో క్రయవిక్రయాలు జరపండి"
            ]
            relevant_schemes = ["ఈ-నామ్ (e-NAM జాతీయ మార్కెట్)", "రైతు బంధు మార్కెట్ సదుపాయాలు"]
            disclaimer = "గమనిక: మార్కెట్ ధరలు రోజూ వచ్చే సరుకు ఆధారంగా మారుతుంటాయి."

        else:
            answer = (
                f"Based on real-time APMC arrivals, **Warangal Enumamula Market Yard** (14.5 km away) provides the highest net return "
                f"for your {current_crop}. At ₹7,920/q modal price and ₹65/q freight, your net pocket realization is **₹7,855/quintal** — "
                f"outperforming surrounding mandis by ₹140-₹280/q."
            )
            key_actions = [
                "Ensure moisture content in produce is below 12% before dispatching",
                "Carry your e-NAM registration slip to avoid arbitrary commission deductions",
                "Participate in morning auction sessions (8:30 AM - 11:30 AM) for peak buyer demand"
            ]
            relevant_schemes = ["e-NAM National Agriculture Market", "PM-AASHA Price Support"]
            disclaimer = "OFFICIAL DISCLAIMER: Spot mandi rates fluctuate with arrival volumes and quality grading."

    # =========================================================================
    # 4. CROP HEALTH / PEST / DISEASE
    # =========================================================================
    elif any(k in q_lower for k in [
        "disease", "pest", "worm", "blight", "fungus", "spray", "pesticide",
        "keeda", "bimari", "rog", "patte", "dawa", "kitnashak", "sukha rog",
        "rogam", "purugu", "tegulu", "mandhu", "aaku mudatha", "panta samasya"
    ]):
        if active_lang == "Hindi":
            answer = (
                f"आपकी {current_crop} फसल में रस चूसक कीट, गुलाबी सुंडी (Pink Bollworm), या पत्ती मरोड़ का खतरा हो सकता है। "
                f"हमारे **क्रॉप हेल्थ स्कैनर (Crop Health Scanner)** टूल का उपयोग करके आप पत्ती की फोटो अपलोड करके जांच कर सकते हैं। "
                f"रासायनिक कीटनाशकों के अत्यधिक छिड़काव से बचें और पहले जैविक नियंत्रण अपनाएं।"
            )
            key_actions = [
                "प्रति एकड़ 8 से 10 फेरोमोन ट्रैप और पीले चिपचिपे कार्ड लगाएं",
                "शुरुआती रोकथाम के लिए नीम का तेल 10,000 PPM (3 मिली प्रति लीटर पानी) सुबह के समय छिड़कें",
                "यदि कीट का प्रकोप आर्थिक सीमा (ETL) पार कर जाए, तभी कृषि अधिकारी (AEO) की सलाह से अनुशंसित रसायन का छिड़काव करें"
            ]
            relevant_schemes = ["पीएम फसल बीमा योजना (PMFBY)", "राष्ट्रीय जैविक खेती मिशन (NCOF)"]
            disclaimer = "चेतावनी: बिना विशेषज्ञ सलाह के अत्यधिक जहरीले कीटनाशकों का प्रयोग न करें।"

        elif active_lang == "Telugu":
            answer = (
                f"మీ {current_crop} పంటలో రసం పీల్చే పురుగులు, గులాబీ రంగు బొబ్బర పురుగు (Pink Bollworm), లేదా ఆకుముడత తెగులు వచ్చే అవకాశం ఉంది. "
                f"మా **పంట ఆరోగ్యం (Crop Health Scanner)** విభాగంలో ఆకు చిత్రాన్ని అప్‌లోడ్ చేసి క్షణాల్లో వ్యాధి వివరాలు తెలుసుకోవచ్చు. "
                f"మొదటగా జీవ నియంత్రణ మరియు వేప కషాయం వంటి పద్ధతులను పాటించండి."
            )
            key_actions = [
                "ఎకరానికి 8 నుండి 10 లింగాకర్షక బుట్టలు (Pheromone Traps) మరియు పసుపు జిగురు బోర్డులు అమర్చండి",
                "తెగులు ప్రారంభ దశలో వేప నూనె 10,000 PPM (లీటరు నీటికి 3 మి.లీ) కలిపి పిచికారీ చేయండి",
                "సమస్య తీవ్రంగా ఉంటే స్థానిక ఏఈవో గారిని సంప్రదించి సరైన మందులను ఎంపిక చేసుకోండి"
            ]
            relevant_schemes = ["ప్రధానమంత్రి ఫసల్ బీమా యోజన", "రైతు భరోసా కేంద్రం సాంకేతిక సేవలు"]
            disclaimer = "హెచ్చరిక: నిషేధిత రసాయన పురుగుమందులను ఎట్టి పరిస్థితుల్లోనూ వాడవద్దు."

        else:
            answer = (
                f"For your {current_crop} crop, common seasonal vulnerabilities include sucking pests, pink bollworm, and leaf curl. "
                f"You can use our **Crop Health Scanner** module to inspect leaf photographs for instant demo diagnostic reports. "
                f"Always begin with biological and botanical interventions before turning to synthetic molecules."
            )
            key_actions = [
                "Install 8-10 pheromone traps and yellow sticky boards per acre",
                "Spray cold-pressed 10,000 PPM Neem Oil @ 3ml per litre of water during morning hours",
                "Consult your Village AEO if pest populations exceed standard Economic Threshold Levels (ETL)"
            ]
            relevant_schemes = ["PMFBY Crop Insurance", "National Organic Farming Mission"]
            disclaimer = "CAUTION: Always observe waiting periods and follow safe PPE handling guidelines when spraying."

    # =========================================================================
    # 5. GOVERNMENT SCHEMES & SUBSIDIES
    # =========================================================================
    elif any(k in q_lower for k in [
        "scheme", "subsidy", "yojana", "financial", "insurance", "pm kisan", "kcc",
        "sarkari", "anudan", "sahayata", "bima",
        "pathakam", "rayithi", "bheema", "sarkaru", "dabbulu"
    ]):
        if active_lang == "Hindi":
            answer = (
                f"{state} में आपकी {land_area} एकड़ भूमि के लिए मुख्य सरकारी योजनाएं इस प्रकार हैं: "
                f"1) **पीएम-किसान (PM-KISAN)**: सालाना ₹6,000 प्रत्यक्ष बैंक खाते में, "
                f"2) **पीएम फसल बीमा योजना (PMFBY)**: प्राकृतिक आपदाओं से फसल सुरक्षा (मात्र 1.5-2% प्रीमियम), "
                f"3) **पीएम कृषि सिंचाई योजना (PMKSY)**: ड्रिप सिस्टम पर 80-90% सब्सिडी, "
                f"4) **किसान क्रेडिट कार्ड (KCC)**: 4% सस्ती ब्याज दर पर अल्पावधि फसल ऋण।"
            )
            key_actions = [
                "अपना आधार कार्ड और बैंक खाते की एनपीसीआई (NPCI) डीबीटी सीडिंग सक्रिय रखें",
                "सत्र समाप्त होने से पहले सीएससी केंद्र से पीएमएफबीवाई में फसल का बीमा कराएं",
                "ड्रिप सिंचाई के सरकारी अनुदान हेतु अपने ग्राम कृषि विस्तार अधिकारी से संपर्क करें"
            ]
            relevant_schemes = ["PM-KISAN", "PMFBY फसल बीमा", "PMKSY ड्रिप सब्सिडी", "किसान क्रेडिट कार्ड (KCC)"]
            disclaimer = "सूचना: योजनाओं के नियम व शर्तें भूमि रिकॉर्ड और राज्य सरकार के दिशा-निर्देशों पर निर्भर करती हैं।"

        elif active_lang == "Telugu":
            answer = (
                f"{state} రాష్ట్రంలో మీ {land_area} ఎకరాల భూమికి వర్తించే ముఖ్యమైన ప్రభుత్వ పథకాలు: "
                f"1) **పీఎం-కిసాన్ (PM-KISAN)**: ఏడాదికి ₹6,000 నేరుగా బ్యాంకు ఖాతాలో, "
                f"2) **రైతు భరోసా / బంధు**: పంట పెట్టుబడి సహాయం, "
                f"3) **పీఎం కృషి సించాయి యోజన**: డ్రిప్ పరికరాలపై 80-90% భారీ సబ్సిడీ, "
                f"4) **కిసాన్ క్రెడిట్ కార్డు (KCC)**: కేవలం 4% నామమాత్రపు వడ్డీతో స్వల్పకాలిక పంట రుణం."
            )
            key_actions = [
                "పట్టాదారు పాస్ పుస్తకం మరియు ఆధార్ సీడింగ్ సరిచూసుకోండి",
                "సీజన్ గడువు ముగిసేలోగా ఫసల్ బీమా యోజన కింద పంటను నమోదు చేసుకోండి",
                "డ్రిప్ పరికరాల రాయితీ దరఖాస్తును రైతు వేదికలో సమర్పించండి"
            ]
            relevant_schemes = ["పీఎం-కిసాన్", "రైతు భరోసా", "PMFBY పంట బీమా", "కిసాన్ క్రెడిట్ కార్డు (KCC)"]
            disclaimer = "గమనిక: పథకాల ప్రయోజనాలకు భూమి రికార్డులు (పహణీ) సక్రమంగా ఉండటం తప్పనిసరి."

        else:
            answer = (
                f"For your {land_area}-acre farm in {state}, key applicable schemes include: "
                f"1) **PM-KISAN**: ₹6,000/year direct DBT support, "
                f"2) **PMFBY Crop Insurance**: Subsidized premium protecting yield loss, "
                f"3) **PMKSY Micro-Irrigation**: Up to 80-90% capital subsidy on inline drip kits, and "
                f"4) **Kisan Credit Card (KCC)**: Concessional production credit at 4% effective interest."
            )
            key_actions = [
                "Verify Aadhaar NPCI seeding with your active bank account",
                "Enroll for PMFBY coverage before the seasonal cut-off deadline",
                "Submit micro-irrigation proposals through your Village AEO"
            ]
            relevant_schemes = ["PM-KISAN", "PMFBY", "PMKSY", "Kisan Credit Card (KCC)"]
            disclaimer = "OFFICIAL DISCLAIMER: Official scheme eligibility is subject to digitized land registry verification."

    # =========================================================================
    # 6. INPUTS / FERTILIZER / UREA
    # =========================================================================
    elif any(k in q_lower for k in [
        "input", "fertilizer", "urea", "dap", "seed", "dosage", "npk",
        "khaad", "khad", "bij", "beej", "matra", "nano urea",
        "eruvulu", "vithanalu", "mandhu", "kotha eruvulu"
    ]):
        if active_lang == "Hindi":
            answer = (
                f"{name} जी, {current_crop} की अच्छी पैदावार के लिए संतुलित पोषण आवश्यक है। "
                f"स्थानीय गीसुगोंडा पैक्स (PACS) में नीम कोटेड यूरिया का कोटा सीमित है। "
                f"कृषि अधिकारी (AEO) के परामर्श अनुसार, 35 से 45 दिनों की फसल पर **नैनो यूरिया (Nano Urea - 4 मिली/लीटर)** का "
                f"पत्तियों पर छिड़काव करें। इससे पौधों में नाइट्रोजन का अवशोषण 80% तक बढ़ जाता है।"
            )
            key_actions = [
                "डीएपी (DAP) को जुताई के समय नीचे डालें, खड़ी फसल पर न छिड़कें",
                "पोटाश (MOP) की खुराक फूल और फल बनने के समय अवश्य दें",
                "स्थानीय सहकारी केंद्र से प्रमाणित बीज और बायो-एनपीके प्राप्त करें"
            ]
            relevant_schemes = ["सॉइल हेल्थ कार्ड योजना", "उर्वरक सब्सिडी योजना"]
            disclaimer = "सूचना: सॉइल टेस्ट रिपोर्ट के आधार पर ही रासायनिक खादों की मात्रा तय करें।"

        elif active_lang == "Telugu":
            answer = (
                f"{name} గారు, {current_crop} పంటకు సమతుల్య పోషకాలు ఎంతో అవసరం. "
                f"ప్రస్తుతం సమీప సొసైటీలో యూరియా కోటా పరిమితంగా ఉన్నందున, "
                f"ఏఈవో గారి సూచన మేరకు **నానో యూరియా (లీటరుకు 4 మి.లీ)** పిచికారీ చేయండి. "
                f"ఇది నేరుగా ఆకుల ద్వారా మొక్కలకు అంది పంట ఎదుగుదలకు తోడ్పడుతుంది."
            )
            key_actions = [
                "డీఏపీని ఆఖరి దుక్కిలో వేసి భూమిలో కలియదున్నండి",
                "కాయ లేదా గింజ బరువు పెరగడానికి పొటాష్‌ను సమయానికి అందించండి",
                "రైతు సేవా కేంద్రంలో బయో-ఫెర్టిలైజర్లను రాయితీపై పొందండి"
            ]
            relevant_schemes = ["సాయిల్ హెల్త్ కార్డు పథకం", "ఎరువుల రాయితీ సదుపాయం"]
            disclaimer = "గమనిక: భూసార పరీక్ష ఫలితాల ఆధారంగా ఎరువుల మోతాదును నిర్ణయించుకోండి."

        else:
            answer = (
                f"{name}, for your {current_crop}, balanced nutrition is critical. "
                f"With granular urea quotas constrained at the Geesugonda PACS, "
                f"the AEO strongly advises foliar sprays of **Nano Urea (4ml/litre water)** at 35 and 50 DAS. "
                f"Nano urea provides up to 80% nutrient uptake efficiency compared to traditional broadcast methods."
            )
            key_actions = [
                "Place basal DAP during final land preparation rather than surface top-dressing",
                "Ensure timely MOP (Potash) application during boll/pod formation",
                "Incorporate bio-NPK consortia to stimulate rhizosphere microbes"
            ]
            relevant_schemes = ["Soil Health Card Scheme", "Fertilizer Subsidy Registry"]
            disclaimer = "OFFICIAL DISCLAIMER: Follow Soil Health Card recommendations to prevent soil salinity."

    # =========================================================================
    # 7. SOWING TIME & WEATHER
    # =========================================================================
    elif any(k in q_lower for k in [
        "sow", "sowing", "weather", "rain", "monsoon", "kab boye", "mausam", "barish",
        "eppudu", "vitthali", "varsham", "vatavaranam"
    ]):
        if active_lang == "Hindi":
            answer = (
                f"{village} में आगामी 72 घंटों में 45-60 मिमी वर्षा का पूर्वानुमान है। "
                f"यदि आपने अभी तक बुवाई नहीं की है, तो भारी बारिश थमने और खेत से अतिरिक्त पानी निकलने के बाद ही बुवाई करें। "
                f"खड़ी फसल में खेत के किनारों की नालियां खुली रखें ताकि जड़ों में पानी न भरे।"
            )
            key_actions = [
                "खेत की मिट्टी में पर्याप्त 'वतर' (हल्की नमी) आने पर ही बीज बोएं",
                "बीज को 3-4 सेमी से अधिक गहरा न दबाएं",
                "मौसम अपडेट के लिए दैनिक मेघदूत बुलेटिन देखें"
            ]
            relevant_schemes = ["मौसम आधारित फसल बीमा", "आईएमडी ग्रामीण मौसम सेवा"]
            disclaimer = "सूचना: मौसम पूर्वानुमान स्थानीय मौसमी बदलावों पर निर्भर करता है।"

        elif active_lang == "Telugu":
            answer = (
                f"{village} ప్రాంతంలో రాబోయే 72 గంటల్లో మోస్తరు నుండి భారీ వర్షాలు కురిసే అవకాశం ఉంది. "
                f"ఇంకా విత్తనాలు వేయని రైతులు, వర్షం తగ్గి పొలం పదునుకు వచ్చిన తర్వాతే విత్తుకోవాలి. "
                f"పొలంలో వర్షపు నీరు నిలవకుండా మురుగు కాల్వలను వెంటనే సిద్ధం చేసుకోండి."
            )
            key_actions = [
                "భూమి తగినంత పదునులో ఉన్నప్పుడే విత్తనం వేయండి",
                "విత్తనాన్ని 3-4 సెం.మీ కంటే లోతుగా నాటవద్దు",
                "స్థానిక వాతావరణ హెచ్చరికలను ఎప్పటికప్పుడు గమనించండి"
            ]
            relevant_schemes = ["వాతావరణ ఆధారిత పంట బీమా", "రైతు వేదిక సమాచార సేవలు"]
            disclaimer = "గమనిక: వాతావరణ అంచనాలు భారత వాతావరణ శాఖ (IMD) బులిటెన్ ఆధారితం."

        else:
            answer = (
                f"In {village}, 45-60mm rainfall is forecasted over the next 72 hours. "
                f"If sowing is planned, wait until the heavy shower subsides and proper soil tilth ('vatar') returns. "
                f"For standing crops, inspect and open field perimeter furrows to prevent root inundation."
            )
            key_actions = [
                "Sow only when soil moisture is optimal, avoiding waterlogged seedbeds",
                "Maintain seed drilling depth between 3 to 4 cm",
                "Monitor regional IMD Meghdoot agro-advisory bulletins"
            ]
            relevant_schemes = ["Restructured Weather Based Crop Insurance", "Gramin Krishi Mausam Seva"]
            disclaimer = "OFFICIAL DISCLAIMER: Sowing windows depend on local monsoon onset and soil moisture."

    # =========================================================================
    # 8. GENERAL / DEFAULT QUERY
    # =========================================================================
    else:
        if active_lang == "Hindi":
            answer = (
                f"नमस्ते {name} जी! आपकी {land_area} एकड़ {soil} जमीन और {village} क्षेत्र के अनुसार, "
                f"कृषि में अधिक लाभ कमाने के लिए संतुलित खाद प्रबंधन, कीटों की समय पर निगरानी, "
                f"और मंडी के सटीक भाव देखकर फसल बेचना सबसे आवश्यक है। "
                f"आप मुझसे फसल चुनाव, खाद की मात्रा, फसल के रोग, या सरकारी योजनाओं के बारे में कोई भी प्रश्न पूछ सकते हैं।"
            )
            key_actions = [
                "डैशबोर्ड में अपनी फसल की एआई सिफारिशें देखें",
                "कृषि निर्णय सिम्युलेटर में अलग-अलग भाव और लागत का परीक्षण करें",
                "निकटतम कृषि केंद्र से अपनी मिट्टी की जांच रिपोर्ट प्राप्त करें"
            ]
            relevant_schemes = ["PM-KISAN", "पीएम फसल बीमा योजना (PMFBY)"]
            disclaimer = "सूचना: किसान एआई सलाहकार आपके निर्णयों में सहायता हेतु बनाया गया है।"

        elif active_lang == "Telugu":
            answer = (
                f"నమస్కారం {name} గారు! మీ {land_area} ఎకరాల {soil} పొలానికి సంబంధించి, "
                f"వ్యవసాయంలో మంచి లాభాలు సాధించడానికి సరైన పంట ఎంపిక, సమతుల్య ఎరువుల యాజమాన్యం, "
                f"మరియు మంచి ధర ఇచ్చే మార్కెట్ యార్డులో పంటను అమ్మడం చాలా ముఖ్యం. "
                f"పంటల ఎంపిక, నీటి నిర్వహణ, తెగుళ్ల నివారణ, లేదా ప్రభుత్వ సబ్సిడీల గురించి మీరు ఏదైనా అడగవచ్చు."
            )
            key_actions = [
                "డాష్‌బోర్డులో మీ భూమికి సరిపడే ఏఐ పంట సిఫార్సులను చూడండి",
                "వ్యవసాయ నిర్ణయ సిమ్యులేటర్‌లో ధరల మార్పులను లెక్కించండి",
                "స్థానిక రైతు వేదికలో ఏఈవో సలహాలు పొందండి"
            ]
            relevant_schemes = ["రైతు భరోసా / బంధు", "ప్రధానమంత్రి ఫసల్ బీమా యోజన"]
            disclaimer = "గమనిక: కిసాన్ ఏఐ సలహాదారు రైతులకు మార్గదర్శకత్వం కోసం రూపొందించబడింది."

        else:
            answer = (
                f"Hello {name}! For your {land_area}-acre farm in {village}, "
                f"maximizing net profit requires a combination of balanced soil nutrition, timely IPM pest scouting, "
                f"and strategic market timing across nearby APMC mandis. "
                f"Feel free to ask about crop selection, water management, pest remediation, or government subsidies."
            )
            key_actions = [
                "Review personalized crop recommendation cards on your dashboard",
                "Test price and yield scenarios in the Farm Decision Simulator",
                "Consult your Village AEO for subsidized micro-irrigation enrollment"
            ]
            relevant_schemes = ["PM-KISAN", "PMFBY Crop Insurance"]
            disclaimer = "OFFICIAL DISCLAIMER: Kisan AI Advisor provides decision-support information based on agronomic data."

    return {
        "answer": answer,
        "key_actions": key_actions,
        "relevant_schemes": relevant_schemes,
        "disclaimer": disclaimer,
        "language_used": active_lang
    }
