// Main Application Controller & Views Renderer
if (typeof UI_TRANSLATIONS !== 'undefined') {
  const chooserTranslations = {
    Hindi: {
      "Overview": "अवलोकन",
      "Planning": "योजना",
      "Market & Inputs": "बाज़ार एवं कृषि सामग्री",
      "Protection": "सुरक्षा",
      "Records": "रिकॉर्ड",
      "Support": "सहायता",
      "Choose your workspace": "अपना वर्कस्पेस चुनें",
      "Select the portal you want to use. You can switch workspaces any time.": "जिस पोर्टल का उपयोग करना है उसे चुनें। आप कभी भी वर्कस्पेस बदल सकते हैं।",
      "Farmer": "किसान",
      "Recommendations, simulator, markets, inputs, health, schemes, advisor, and farm records.": "सिफारिशें, सिमुलेटर, बाज़ार, कृषि सामग्री, स्वास्थ्य, योजनाएँ, सलाहकार और खेत के रिकॉर्ड।",
      "AEO": "कृषि अधिकारी",
      "Village dashboard, recommendation reviews, advisories, and farmer queries.": "गाँव डैशबोर्ड, सिफारिश समीक्षा, सलाह और किसान प्रश्न।",
      "Admin": "प्रशासक",
      "Platform metrics, village registry, and market price updates.": "प्लेटफ़ॉर्म मेट्रिक्स, गाँव रजिस्ट्री और बाज़ार भाव अपडेट।",
      "Workspace": "वर्कस्पेस",
      "✓ Verified by AEO K. Surekha": "✓ कृषि अधिकारी के. सुरेखा द्वारा सत्यापित",
      "⏳ Ready for AEO Review": "⏳ कृषि अधिकारी समीक्षा के लिए तैयार",
      "Switch workspace": "वर्कस्पेस बदलें"
    },
    Telugu: {
      "Overview": "అవలోకనం",
      "Planning": "ప్రణాళిక",
      "Market & Inputs": "మార్కెట్ మరియు ఇన్‌పుట్లు",
      "Protection": "రక్షణ",
      "Records": "రికార్డులు",
      "Support": "సహాయం",
      "Choose your workspace": "మీ వర్క్‌స్పేస్ ఎంచుకోండి",
      "Select the portal you want to use. You can switch workspaces any time.": "మీరు ఉపయోగించాలనుకుంటున్న పోర్టల్‌ను ఎంచుకోండి. మీరు ఎప్పుడైనా వర్క్‌స్పేస్ మార్చవచ్చు.",
      "Farmer": "రైతు",
      "Recommendations, simulator, markets, inputs, health, schemes, advisor, and farm records.": "సిఫారసులు, సిమ్యులేటర్, మార్కెట్లు, ఇన్‌పుట్లు, ఆరోగ్యం, పథకాలు, సలహాదారు మరియు పొలం రికార్డులు.",
      "AEO": "వ్యవసాయ విస్తరణ అధికారి",
      "Village dashboard, recommendation reviews, advisories, and farmer queries.": "గ్రామ డ్యాష్‌బోర్డ్, సిఫారసు సమీక్షలు, సలహాలు మరియు రైతు ప్రశ్నలు.",
      "Admin": "అడ్మిన్",
      "Platform metrics, village registry, and market price updates.": "ప్లాట్‌ఫారం మెట్రిక్స్, గ్రామ రిజిస్ట్రీ మరియు మార్కెట్ ధర అప్‌డేట్లు.",
      "Workspace": "వర్క్‌స్పేస్",
      "✓ Verified by AEO K. Surekha": "✓ వ్యవసాయ అధికారి కె. సురేఖ చే ధృవీకరించబడింది",
      "⏳ Ready for AEO Review": "⏳ వ్యవసాయ అధికారి సమీక్ష కోసం సిద్ధం",
      "Switch workspace": "వర్క్‌స్పేస్ మార్చండి"
    }
  };
  Object.keys(chooserTranslations).forEach(lang => {
    Object.assign(UI_TRANSLATIONS[lang], chooserTranslations[lang]);
  });
}
let simChartInstance = null;
let marketChartInstance = null;
let aeoCropsChartInstance = null;
let satelliteChartInstance = null;

const App = {
  async init() {
    console.log("Initializing Kisan Application...");
    observeTranslations();
    App.applyChartTheme();
    
    // Subscribe to state changes
    window.appState.subscribe(async (event, data) => {
      console.log("App state event:", event, data);
      if (event === 'THEME_CHANGED' || event === 'LANGUAGE_CHANGED') App.applyChartTheme();
      await App.renderCurrentView();
    });

    // Initial render
    await App.renderCurrentView();
  },

  applyChartTheme() {
    if (typeof Chart === 'undefined') return;
    const dark = window.appState.theme === 'dark';
    const locale = window.appState.currentLanguage === 'Hindi' ? 'hi-IN' :
      window.appState.currentLanguage === 'Telugu' ? 'te-IN' : 'en-IN';
    Chart.defaults.locale = locale;
    Chart.defaults.color = dark ? '#cbd5e1' : '#475569';
    Chart.defaults.borderColor = dark ? '#33463e' : '#e2e8f0';
  },

  chartColor(variable) {
    return getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
  },

  async renderCurrentView() {
    const state = window.appState;
    const appContainer = document.getElementById('app');
    if (!appContainer) return;

    // Fast path: reuse rendered view when nothing relevant changed.
    const cacheKey = state.sectionChosen
      ? `${state.currentRole}:${state.activeTab}:${state.currentFarmerId}:${state.currentAeoId}:${state.currentLanguage}:${state.theme}`
      : `portal:${state.currentLanguage}:${state.theme}`;
    state.viewCache = state.viewCache || {};
    if (state.viewCache[cacheKey]) {
      appContainer.innerHTML = state.viewCache[cacheKey];
      App.afterRender();
      return;
    }

    // 1. Portal chooser (before entering any section)
    if (!state.sectionChosen) {
      let html = UI.renderNavbar();
      html += UI.renderPortalChooser();
      appContainer.innerHTML = html;
      translateTree(appContainer);
      state.viewCache[cacheKey] = appContainer.innerHTML;
      App.afterRender();
      return;
    }

    // 2. Always Render Navbar at the top
    let html = UI.renderNavbar();

    // 3. Render Subnav if in Farmer role
    if (state.currentRole === 'FARMER' && state.activeTab !== 'home') {
      html += UI.renderFarmerSubnav();
    }

      html += `<main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">`;

    // 4. Render View based on role and tab
    if (state.activeTab === 'home') {
      html += UI.renderLandingPage();
    } else if (state.currentRole === 'FARMER') {
      // Load current farmer profile
      if (!state.farmerProfile || state.farmerProfile.id !== state.currentFarmerId) {
        state.farmerProfile = await API.getFarmer(state.currentFarmerId);
      }
      
      html += UI.renderFarmerHeaderCard(state.farmerProfile);

      if (state.activeTab === 'dashboard') {
        html += await App.renderFarmerDashboardView();
      } else if (state.activeTab === 'simulator') {
        html += await App.renderSimulatorView();
      } else if (state.activeTab === 'markets') {
        html += await App.renderMarketsView();
      } else if (state.activeTab === 'financials') {
        html += await App.renderFinancialsView();
      } else if (state.activeTab === 'eligibility') {
        html += await App.renderEligibilityView();
      } else if (state.activeTab === 'inputs') {
        html += await App.renderInputsView();
      } else if (state.activeTab === 'health') {
        html += await App.renderHealthView();
      } else if (state.activeTab === 'schemes') {
        html += await App.renderSchemesView();
      } else if (state.activeTab === 'advisor') {
        html += await App.renderAdvisorView();
      } else if (state.activeTab === 'onboard') {
        html += App.renderOnboardingView();
      } else if (state.activeTab === 'calendar') {
        html += await App.renderCalendarView();
      } else if (state.activeTab === 'lifecycle') {
        html += await App.renderLifecycleView();
      } else if (state.activeTab === 'harvest') {
        html += await App.renderHarvestView();
      } else if (state.activeTab === 'satellite') {
        html += await App.renderSatelliteView();
      }
    } else if (state.currentRole === 'AEO') {
      html += await App.renderAeoPortalView();
    } else if (state.currentRole === 'ADMIN') {
      html += await App.renderAdminPortalView();
    }

    html += `</main>`;

    appContainer.innerHTML = html;
    translateTree(appContainer);
    state.viewCache[cacheKey] = appContainer.innerHTML;

    // Post-render lifecycle hooks (e.g. initialize charts, bind voice input)
    App.afterRender();
  },

  afterRender() {
    const state = window.appState;
    if (state.currentRole === 'FARMER' && state.activeTab === 'simulator') {
      App.initSimulatorChart();
    } else if (state.currentRole === 'FARMER' && state.activeTab === 'markets') {
      App.initMarketPriceChart();
    } else if (state.currentRole === 'FARMER' && state.activeTab === 'satellite') {
      App.initNdviChart(state.satelliteData);
    } else if (state.currentRole === 'AEO') {
      App.initAeoCropChart();
    }
  },

  // ==========================================
  // 1. FARMER DASHBOARD: RECOMMENDATIONS
  // ==========================================
  async renderFarmerDashboardView() {
    const state = window.appState;
    const recommendations = await API.getRecommendations(state.currentFarmerId);
    state.recommendations = recommendations;

    return `
      <div>
        <!-- High Priority Notification Alerts -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div class="bg-blue-50 border-l-4 border-blue-600 p-4 rounded-xl shadow-sm flex items-start space-x-3">
            <span class="text-2xl">🌦️</span>
            <div>
              <div class="flex items-center space-x-2">
                <h4 class="font-bold text-blue-950 text-xs uppercase tracking-wide">Weather & Drainage Alert</h4>
                <span class="bg-blue-200 text-blue-900 text-[10px] font-extrabold px-1.5 py-0.5 rounded">High Priority</span>
              </div>
              <p class="text-xs text-blue-900 mt-1 font-medium">
                Moderate to heavy rainfall (45-60mm) predicted across Warangal Rural within 72 hours. Ensure drainage furrows are cleared to protect cotton & red gram root zones.
              </p>
            </div>
          </div>

          <div class="bg-amber-50 border-l-4 border-amber-600 p-4 rounded-xl shadow-sm flex items-start space-x-3">
            <span class="text-2xl">⚠️</span>
            <div>
              <div class="flex items-center space-x-2">
                <h4 class="font-bold text-amber-950 text-xs uppercase tracking-wide">Input Advisory</h4>
                <span class="bg-amber-200 text-amber-900 text-[10px] font-extrabold px-1.5 py-0.5 rounded">AEO Verified</span>
              </div>
              <p class="text-xs text-amber-900 mt-1 font-medium">
                Neem coated urea quota is currently limited at Geesugonda PACS. AEO advises foliar application of Nano Urea (4ml/litre) at 35 DAS to prevent vegetative yellowing.
              </p>
            </div>
          </div>
        </div>

        <!-- Interactive Farm Parameter Sensitivity Bar -->
        <div class="theme-surface-gradient bg-gradient-to-r from-emerald-50 via-green-50 to-teal-50 border border-emerald-200 rounded-2xl p-4 mb-6 shadow-sm">
          <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
            <div class="flex items-center space-x-2">
              <span class="text-xl">⚙️</span>
              <div>
                <h4 class="font-extrabold text-sm text-emerald-950">Interactive Farm Parameter Sensitivity</h4>
                <p class="text-[11px] text-slate-500">Adjust any farming condition below to see the AI decision engine re-rank crops live</p>
              </div>
            </div>
            <span class="bg-emerald-200 text-emerald-900 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider self-start sm:self-auto">
              Live Input Reactivity
            </span>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <label class="block font-bold text-slate-700 mb-1">Target Season</label>
              <select id="recs-season-select" onchange="App.onParamChange()" class="w-full bg-white border border-slate-300 rounded-lg p-2 font-semibold text-slate-800 focus:ring-2 focus:ring-emerald-500">
                <option value="Kharif" selected>Kharif (Monsoon)</option>
                <option value="Rabi">Rabi (Winter)</option>
                <option value="Zaid">Zaid (Summer)</option>
              </select>
            </div>
            <div>
              <label class="block font-bold text-slate-700 mb-1">Soil Texture</label>
              <select id="recs-soil-select" onchange="App.onParamChange()" class="w-full bg-white border border-slate-300 rounded-lg p-2 font-semibold text-slate-800 focus:ring-2 focus:ring-emerald-500">
                <option value="Red Sandy Loam" selected>Red Sandy Loam</option>
                <option value="Black Cotton">Black Cotton Soil</option>
                <option value="Alluvial Loam">Alluvial Loam</option>
                <option value="Clayey Loam">Clayey Loam</option>
              </select>
            </div>
            <div>
              <label class="block font-bold text-slate-700 mb-1">Irrigation System</label>
              <select id="recs-irrig-select" onchange="App.onParamChange()" class="w-full bg-white border border-slate-300 rounded-lg p-2 font-semibold text-slate-800 focus:ring-2 focus:ring-emerald-500">
                <option value="Borewell with Drip" selected>Borewell with Drip</option>
                <option value="Canal Irrigated">Canal Irrigated</option>
                <option value="Rainfed / Dryland">Rainfed / Dryland</option>
              </select>
            </div>
            <div>
              <label class="block font-bold text-slate-700 mb-1">Water Availability</label>
              <select id="recs-water-select" onchange="App.onParamChange()" class="w-full bg-white border border-slate-300 rounded-lg p-2 font-semibold text-slate-800 focus:ring-2 focus:ring-emerald-500">
                <option value="High">High (Abundant)</option>
                <option value="Medium" selected>Medium (Standard)</option>
                <option value="Low">Low (Stressed)</option>
              </select>
            </div>
          </div>
        </div>

        <!-- Section Title -->
        <div class="flex items-center justify-between mb-4">
          <div>
            <h3 class="text-lg font-black text-slate-900 flex items-center space-x-2">
              <span>🎯</span>
              <span>AI Crop Recommendations</span>
            </h3>
            <p class="text-xs text-slate-500">Ranked by 9-factor weighted scoring (Soil 20%, Water 15%, Climate 15%, Season 10%, History 10%, Market 10%, Profit 10%, Inputs 5%, Risk 5%).</p>
          </div>
          <button onclick="window.appState.setTab('simulator')" class="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg hover:bg-emerald-100 transition border border-emerald-200">
            📊 Compare in Simulator →
          </button>
        </div>

        <!-- Recommendations Grid Container -->
        <div id="recommendations-grid-container" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          ${App.renderRecommendationsGrid(recommendations)}
        </div>
      </div>
    `;
  },

  renderRecommendationsGrid(recommendations) {
    return recommendations.map((rec, idx) => `
      <div class="bg-white rounded-2xl border ${idx === 0 ? 'border-emerald-500 shadow-md ring-2 ring-emerald-500/20' : 'border-slate-200 shadow-sm'} overflow-hidden flex flex-col justify-between">
        <div>
          <!-- Card Header -->
          <div class="${idx === 0 ? 'bg-gradient-to-r from-emerald-700 to-green-800 text-white' : 'bg-slate-50 text-slate-800'} p-4 flex items-center justify-between">
            <div>
              <div class="flex items-center space-x-2">
                <h4 class="font-black text-base">${rec.crop_name}</h4>
                ${idx === 0 ? `<span class="bg-amber-400 text-amber-950 text-[10px] font-black px-2 py-0.5 rounded-full uppercase">Top Match</span>` : ''}
              </div>
              <span class="text-xs opacity-80">${rec.category}</span>
            </div>
            
            <!-- Suitability Score Badge -->
            <div class="flex items-center space-x-1">
              <div class="w-12 h-12 rounded-full ${idx === 0 ? 'bg-white/20 border-2 border-white' : 'bg-emerald-100 text-emerald-900 border border-emerald-300'} flex flex-col items-center justify-center">
                <span class="text-sm font-black">${rec.suitability_score}%</span>
                <span class="text-[8px] uppercase font-bold">Match</span>
              </div>
            </div>
          </div>

          <!-- Core Financial & Resource Metrics -->
          <div class="p-4 grid grid-cols-2 gap-3 bg-slate-50/50 border-b border-slate-100 text-xs">
            <div class="p-2.5 bg-white rounded-xl border border-slate-200">
              <span class="text-[10px] text-slate-500 block uppercase font-semibold">Estimated Profit</span>
              <span class="font-extrabold text-sm text-emerald-700">₹${rec.expected_profit_inr.toLocaleString('en-IN')}</span>
              <span class="block text-[10px] text-emerald-600 font-medium">${rec.estimated_profit_range ? rec.estimated_profit_range.formatted : 'Range: ±15%'}</span>
            </div>
            <div class="p-2.5 bg-white rounded-xl border border-slate-200">
              <span class="text-[10px] text-slate-500 block uppercase font-semibold">Estimated Investment</span>
              <span class="font-extrabold text-sm text-slate-800">₹${rec.expected_investment_inr.toLocaleString('en-IN')}</span>
              <span class="block text-[10px] text-slate-400">${rec.expected_yield_quintals} q yield</span>
            </div>
            <div class="p-2.5 bg-white rounded-xl border border-slate-200">
              <span class="text-[10px] text-slate-500 block uppercase font-semibold">Water Requirement</span>
              <span class="font-extrabold text-xs text-sky-700">${rec.water_requirement_mm} mm</span>
              <span class="block text-[10px] text-slate-400">${rec.water_category} requirement</span>
            </div>
            <div class="p-2.5 bg-white rounded-xl border border-slate-200">
              <span class="text-[10px] text-slate-500 block uppercase font-semibold">Risk & Demand</span>
              <span class="font-extrabold text-xs ${rec.risk_level === 'High' ? 'text-red-600' : 'text-emerald-700'}">${rec.risk_level} Risk</span>
              <span class="block text-[10px] text-slate-400">Demand: ${rec.market_demand}</span>
            </div>
          </div>

          <!-- Sowing & Selling Calendar -->
          <div class="px-4 py-2 bg-emerald-50/40 text-[11px] text-slate-700 border-b border-slate-100 flex items-center justify-between">
            <span>📅 <b>Sowing:</b> ${rec.sowing_window}</span>
            <span>💰 <b>Selling:</b> ${rec.selling_window}</span>
          </div>

          <!-- Expandable: Why This Recommendation? -->
          <div class="p-4">
            <details class="group border border-emerald-200 rounded-xl bg-emerald-50/30 overflow-hidden" ${idx === 0 ? 'open' : ''}>
              <summary class="p-3 font-extrabold text-xs text-emerald-950 cursor-pointer flex items-center justify-between hover:bg-emerald-100/50 transition">
                <span class="flex items-center space-x-1.5">
                  <span>💡</span>
                  <span>Why this recommendation?</span>
                </span>
                <span class="text-xs text-emerald-700 group-open:rotate-180 transition-transform">▼</span>
              </summary>
              <div class="p-3 pt-1 border-t border-emerald-100 text-xs">
                <!-- Top 3 Reasons -->
                <div class="mb-3">
                  <span class="font-bold text-[10px] uppercase tracking-wider text-emerald-900 block mb-1">Top 3 Primary Drivers:</span>
                  <ol class="space-y-1 text-slate-700">
                    ${(rec.top_reasons && rec.top_reasons.length > 0 ? rec.top_reasons : rec.reasons.slice(0, 3)).map((r, rIdx) => `
                      <li class="flex items-start space-x-1.5">
                        <span class="font-black text-emerald-700">${rIdx + 1}.</span>
                        <span class="font-medium text-slate-800">${r.replace(/^✓\s*/, '')}</span>
                      </li>
                    `).join('')}
                  </ol>
                </div>

                <!-- Identified Risks -->
                ${rec.risk_caveats && rec.risk_caveats.length > 0 ? `
                  <div class="bg-amber-50 p-2.5 rounded-lg border border-amber-200 mb-3 text-amber-950">
                    <span class="font-bold text-[10px] uppercase block mb-1 text-amber-900">Identified Risk Factors:</span>
                    <ul class="space-y-1 text-[11px]">
                      ${rec.risk_caveats.map(rk => `
                        <li class="flex items-start space-x-1.5">
                          <span class="text-amber-600 font-bold">⚠️</span>
                          <span>${rk.replace(/^⚠\s*/, '')}</span>
                        </li>
                      `).join('')}
                    </ul>
                  </div>
                ` : ''}

                <!-- 9-Factor Weighted Score Breakdown -->
                ${rec.score_breakdown ? `
                  <div class="bg-white p-2.5 rounded-lg border border-slate-200 mb-2">
                    <span class="font-bold text-[10px] uppercase text-slate-500 block mb-1.5">9-Factor Score Breakdown (100%):</span>
                    <div class="space-y-1.5 text-[10px]">
                      <div class="flex items-center justify-between">
                        <span class="text-slate-600">Soil Texture & pH (20%):</span>
                        <span class="font-bold text-slate-800">${rec.score_breakdown.soil_score} / 20 pts</span>
                      </div>
                      <div class="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                        <div class="bg-amber-600 h-1.5 rounded-full" style="width: ${(rec.score_breakdown.soil_score / 20) * 100}%"></div>
                      </div>

                      <div class="flex items-center justify-between">
                        <span class="text-slate-600">Water Footprint (15%):</span>
                        <span class="font-bold text-slate-800">${rec.score_breakdown.water_score} / 15 pts</span>
                      </div>
                      <div class="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                        <div class="bg-sky-500 h-1.5 rounded-full" style="width: ${(rec.score_breakdown.water_score / 15) * 100}%"></div>
                      </div>

                      <div class="flex items-center justify-between">
                        <span class="text-slate-600">Climate & Rain (15%):</span>
                        <span class="font-bold text-slate-800">${rec.score_breakdown.climate_score} / 15 pts</span>
                      </div>
                      <div class="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                        <div class="bg-teal-500 h-1.5 rounded-full" style="width: ${(rec.score_breakdown.climate_score / 15) * 100}%"></div>
                      </div>

                      <div class="flex items-center justify-between">
                        <span class="text-slate-600">Season Alignment (10%):</span>
                        <span class="font-bold text-slate-800">${rec.score_breakdown.season_score} / 10 pts</span>
                      </div>
                      <div class="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                        <div class="bg-green-600 h-1.5 rounded-full" style="width: ${(rec.score_breakdown.season_score / 10) * 100}%"></div>
                      </div>

                      <div class="flex items-center justify-between">
                        <span class="text-slate-600">History & Rotation (10%):</span>
                        <span class="font-bold text-slate-800">${rec.score_breakdown.historical_score} / 10 pts</span>
                      </div>
                      <div class="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                        <div class="bg-indigo-500 h-1.5 rounded-full" style="width: ${(rec.score_breakdown.historical_score / 10) * 100}%"></div>
                      </div>

                      <div class="flex items-center justify-between">
                        <span class="text-slate-600">Market Demand (10%):</span>
                        <span class="font-bold text-slate-800">${rec.score_breakdown.market_score} / 10 pts</span>
                      </div>
                      <div class="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                        <div class="bg-purple-500 h-1.5 rounded-full" style="width: ${(rec.score_breakdown.market_score / 10) * 100}%"></div>
                      </div>

                      <div class="flex items-center justify-between">
                        <span class="text-slate-600">Expected Profitability (10%):</span>
                        <span class="font-bold text-slate-800">${rec.score_breakdown.profitability_score} / 10 pts</span>
                      </div>
                      <div class="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                        <div class="bg-emerald-600 h-1.5 rounded-full" style="width: ${(rec.score_breakdown.profitability_score / 10) * 100}%"></div>
                      </div>

                      <div class="flex items-center justify-between">
                        <span class="text-slate-600">Inputs & Seeds (5%):</span>
                        <span class="font-bold text-slate-800">${rec.score_breakdown.inputs_score} / 5 pts</span>
                      </div>
                      <div class="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                        <div class="bg-blue-500 h-1.5 rounded-full" style="width: ${(rec.score_breakdown.inputs_score / 5) * 100}%"></div>
                      </div>

                      <div class="flex items-center justify-between">
                        <span class="text-slate-600">Risk Resilience (5%):</span>
                        <span class="font-bold text-slate-800">${rec.score_breakdown.risk_score} / 5 pts</span>
                      </div>
                      <div class="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                        <div class="bg-rose-500 h-1.5 rounded-full" style="width: ${(rec.score_breakdown.risk_score / 5) * 100}%"></div>
                      </div>
                    </div>
                  </div>
                ` : ''}

                <!-- Non-Guarantee Outcome Disclaimer -->
                <p class="text-[10px] text-slate-500 italic mt-1 leading-tight">
                  ⚖️ <b>Disclaimer:</b> ${rec.disclaimer || 'Estimated projection based on historical market trends and typical agronomic conditions. Not a guaranteed outcome.'}
                </p>
              </div>
            </details>

            <!-- AEO Verification Badge -->
            <div class="mt-3 p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
              <div>
                <span class="text-[10px] text-slate-400 uppercase block font-bold">AEO Verification</span>
                <span class="font-semibold text-emerald-800 text-xs">
                  ${rec.aeo_verification.verified ? '✓ Verified by AEO K. Surekha' : '⏳ Ready for AEO Review'}
                </span>
              </div>
              <span class="text-lg">${rec.aeo_verification.verified ? '🛡️' : '⏱️'}</span>
            </div>
          </div>
        </div>

        <!-- Action Bar -->
        <div class="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs">
          <span class="text-[11px] text-slate-500 font-medium">
            ROI: <b class="text-emerald-700">${rec.roi_percent}%</b>
          </span>
          <button onclick="App.openSimulatorWithCrop('${rec.crop_id}')" class="bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-3.5 py-1.5 rounded-lg shadow-sm transition">
            Simulate Profits →
          </button>
        </div>
      </div>
    `).join('');
  },

  async onParamChange() {
    const season = document.getElementById('recs-season-select')?.value;
    const soil = document.getElementById('recs-soil-select')?.value;
    const irrig = document.getElementById('recs-irrig-select')?.value;
    const water = document.getElementById('recs-water-select')?.value;
    
    const container = document.getElementById('recommendations-grid-container');
    if (container) {
      container.innerHTML = '<div class="col-span-1 md:col-span-3 text-center py-10 text-emerald-800 font-bold animate-pulse text-sm">🔄 Recalculating crop suitability with updated farm parameters...</div>';
    }

    try {
      const recs = await API.getRecommendations(window.appState.currentFarmerId, {
        season,
        soil_type: soil,
        irrigation_type: irrig,
        water_availability: water
      });
      window.appState.recommendations = recs;
      if (container) {
        container.innerHTML = App.renderRecommendationsGrid(recs);
      }
    } catch (e) {
      console.error("Failed to re-evaluate recommendations:", e);
    }
  },

  // ==========================================
  // 2. FARM DECISION SIMULATOR
  // ==========================================
  async renderSimulatorView() {
    const state = window.appState;
    const landArea = state.farmerProfile ? state.farmerProfile.land_area_acres : 3.5;
    
    // Default initial simulation with Cotton, Red Gram, and Maize
    const initialSim = await API.runSimulation({
      crop_ids: ['CROP-002', 'CROP-003', 'CROP-004'],
      land_area_acres: landArea,
      price_shock_percent: 0.0,
      yield_shock_percent: 0.0,
      investment_shock_percent: 0.0
    });
    state.simulationResults = initialSim;

    return `
      <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 mb-8">
        <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-200 pb-4 mb-6">
          <div>
            <h3 class="text-xl font-black text-slate-900 flex items-center space-x-2">
              <span>📊</span>
              <span>Farm Decision Simulator</span>
            </h3>
            <p class="text-xs text-slate-500 mt-0.5">
              Compare crops side-by-side (Crop A vs Crop B vs Crop C) and dynamically test changing prices, yields, and acreage.
            </p>
          </div>
          <span class="bg-amber-100 text-amber-900 text-xs font-extrabold px-3 py-1 rounded-full border border-amber-300">
            Interactive Dynamic Model
          </span>
        </div>

        <!-- Sliders for Assumptions -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 p-4 bg-slate-50 rounded-2xl border border-slate-200 mb-6">
          
          <!-- Land Area Slider -->
          <div>
            <div class="flex items-center justify-between mb-1.5">
              <label class="text-xs font-bold text-slate-700">Land Area (Acres)</label>
              <span id="sliderLandVal" class="text-xs font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">${landArea} ac</span>
            </div>
            <input type="range" id="simLandSlider" min="0.5" max="15.0" step="0.5" value="${landArea}" oninput="App.onSimSliderChange()" class="w-full accent-emerald-700 cursor-pointer">
          </div>

          <!-- Market Price Shock Slider -->
          <div>
            <div class="flex items-center justify-between mb-1.5">
              <label class="text-xs font-bold text-slate-700">Market Price Variation (%)</label>
              <span id="sliderPriceVal" class="text-xs font-extrabold text-slate-700 bg-white px-2 py-0.5 rounded border border-slate-200">0%</span>
            </div>
            <input type="range" id="simPriceSlider" min="-30" max="40" step="5" value="0" oninput="App.onSimSliderChange()" class="w-full accent-emerald-700 cursor-pointer">
          </div>

          <!-- Yield Shock Slider -->
          <div>
            <div class="flex items-center justify-between mb-1.5">
              <label class="text-xs font-bold text-slate-700">Yield Variation (%)</label>
              <span id="sliderYieldVal" class="text-xs font-extrabold text-slate-700 bg-white px-2 py-0.5 rounded border border-slate-200">0%</span>
            </div>
            <input type="range" id="simYieldSlider" min="-30" max="30" step="5" value="0" oninput="App.onSimSliderChange()" class="w-full accent-emerald-700 cursor-pointer">
          </div>

          <!-- Investment Cost Slider -->
          <div>
            <div class="flex items-center justify-between mb-1.5">
              <label class="text-xs font-bold text-slate-700">Input Cost Variation (%)</label>
              <span id="sliderInvVal" class="text-xs font-extrabold text-slate-700 bg-white px-2 py-0.5 rounded border border-slate-200">0%</span>
            </div>
            <input type="range" id="simInvSlider" min="-20" max="30" step="5" value="0" oninput="App.onSimSliderChange()" class="w-full accent-emerald-700 cursor-pointer">
          </div>
        </div>

        <!-- Simulation Comparison Chart & Outcome Table -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
          
          <!-- Chart Container -->
          <div class="lg:col-span-6 bg-slate-50 p-4 rounded-2xl border border-slate-200">
            <h4 class="text-xs font-bold text-slate-700 uppercase tracking-wide mb-3 flex items-center space-x-2">
              <span>📈</span>
              <span>Projected Net Profit vs Upfront Investment</span>
            </h4>
            <div class="h-64 relative">
              <canvas id="simulatorChart"></canvas>
            </div>
          </div>

          <!-- Comparison Table -->
          <div class="lg:col-span-6 overflow-x-auto">
            <h4 class="text-xs font-bold text-slate-700 uppercase tracking-wide mb-3 flex items-center space-x-2">
              <span>📋</span>
              <span>Side-by-Side Crop Comparison</span>
            </h4>
            <div id="simOutcomesTableContainer">
              ${App.renderSimOutcomesTable(initialSim.outcomes)}
            </div>
          </div>
        </div>

        <!-- Automated Analytical Insights -->
        <div class="bg-emerald-50/70 p-4 rounded-2xl border border-emerald-200">
          <h4 class="text-xs font-extrabold text-emerald-950 uppercase tracking-wide mb-2 flex items-center space-x-1.5">
            <span>💡</span>
            <span>Simulator Intelligence Takeaways:</span>
          </h4>
          <ul id="simTakeawaysList" class="space-y-1.5 text-xs text-slate-700">
            ${initialSim.key_takeaways.map(t => `
              <li class="flex items-start space-x-2">
                <span class="text-emerald-600 font-bold">✓</span>
                <span>${t}</span>
              </li>
            `).join('')}
          </ul>
          <p class="text-[10px] text-slate-400 mt-3 border-t border-emerald-200/60 pt-2 italic">
            ${initialSim.disclaimer}
          </p>
        </div>
      </div>
    `;
  },

  renderSimOutcomesTable(outcomes) {
    return `
      <table class="w-full text-left text-xs border border-slate-200 rounded-xl overflow-hidden">
        <thead class="bg-slate-100 text-slate-700 font-bold">
          <tr>
            <th class="p-2.5">Crop</th>
            <th class="p-2.5">Investment</th>
            <th class="p-2.5">Yield</th>
            <th class="p-2.5">Net Profit</th>
            <th class="p-2.5">ROI %</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          ${outcomes.map((o, i) => `
            <tr class="${i === 0 ? 'bg-emerald-50/60 font-semibold' : 'bg-white'}">
              <td class="p-2.5">
                <b>${o.crop_name}</b>
                <span class="block text-[10px] text-slate-400">${o.water_requirement_mm} mm water</span>
              </td>
              <td class="p-2.5 text-slate-700">₹${o.investment_inr.toLocaleString('en-IN')}</td>
              <td class="p-2.5 text-slate-700">${o.yield_quintals} q</td>
              <td class="p-2.5 font-bold text-emerald-700">₹${o.net_profit_inr.toLocaleString('en-IN')}</td>
              <td class="p-2.5 font-bold text-slate-800">${o.roi_percent}%</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  },

  async onSimSliderChange() {
    const land = parseFloat(document.getElementById('simLandSlider').value);
    const price = parseFloat(document.getElementById('simPriceSlider').value);
    const yld = parseFloat(document.getElementById('simYieldSlider').value);
    const inv = parseFloat(document.getElementById('simInvSlider').value);

    document.getElementById('sliderLandVal').innerText = `${land} ac`;
    document.getElementById('sliderPriceVal').innerText = `${price > 0 ? '+' : ''}${price}%`;
    document.getElementById('sliderYieldVal').innerText = `${yld > 0 ? '+' : ''}${yld}%`;
    document.getElementById('sliderInvVal').innerText = `${inv > 0 ? '+' : ''}${inv}%`;

    const updated = await API.runSimulation({
      crop_ids: ['CROP-002', 'CROP-003', 'CROP-004'],
      land_area_acres: land,
      price_shock_percent: price,
      yield_shock_percent: yld,
      investment_shock_percent: inv
    });
    window.appState.simulationResults = updated;

    // Update table
    const tableEl = document.getElementById('simOutcomesTableContainer');
    if (tableEl) tableEl.innerHTML = App.renderSimOutcomesTable(updated.outcomes);

    // Update takeaways
    const takeawaysEl = document.getElementById('simTakeawaysList');
    if (takeawaysEl) {
      takeawaysEl.innerHTML = updated.key_takeaways.map(t => `
        <li class="flex items-start space-x-2">
          <span class="text-emerald-600 font-bold">✓</span>
          <span>${t}</span>
        </li>
      `).join('');
    }

    // Update Chart
    App.updateSimulatorChart(updated.outcomes);
  },

  initSimulatorChart() {
    const canvas = document.getElementById('simulatorChart');
    if (!canvas) return;
    const outcomes = window.appState.simulationResults ? window.appState.simulationResults.outcomes : [];
    if (!outcomes.length) return;

    if (simChartInstance) simChartInstance.destroy();

    const labels = outcomes.map(o => translateText(o.crop_name));
    const netProfits = outcomes.map(o => o.net_profit_inr);
    const investments = outcomes.map(o => o.investment_inr);

    simChartInstance = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [
          {
            label: translateText('Net Profit (₹)'),
            data: netProfits,
            backgroundColor: App.chartColor('--chart-green'),
            borderRadius: 6
          },
          {
            label: translateText('Upfront Investment (₹)'),
            data: investments,
            backgroundColor: '#94a3b8',
            borderRadius: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              callback: (val) => '₹' + (val / 1000) + 'k'
            }
          }
        }
      }
    });
  },

  updateSimulatorChart(outcomes) {
    if (!simChartInstance) return;
    simChartInstance.data.labels = outcomes.map(o => translateText(o.crop_name));
    simChartInstance.data.datasets[0].data = outcomes.map(o => o.net_profit_inr);
    simChartInstance.data.datasets[1].data = outcomes.map(o => o.investment_inr);
    simChartInstance.update();
  },

  // ==========================================
  // 3. MARKET INTELLIGENCE: WHERE TO SELL
  // ==========================================
  async renderMarketsView() {
    const state = window.appState;
    const commodity = state.selectedCommodity || "Cotton";
    const data = await API.getMarketArbitrage(commodity, state.currentFarmerId);
    state.marketData = data;

    return `
      <div>
        <!-- Controls & Commodity Switcher -->
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h3 class="text-xl font-black text-slate-900 flex items-center space-x-2">
              <span>🏪</span>
              <span>${t('nav_markets')}</span>
            </h3>
            <p class="text-xs text-slate-500">
              Evaluates road transport cost and spot mandi prices to calculate highest net realization per quintal.
            </p>
          </div>

          <!-- Commodity Filter Buttons -->
          <div class="flex flex-wrap gap-2">
            ${['Cotton', 'Paddy (Rice)', 'Red Gram (Tur / Arhar)', 'Chilli', 'Maize (Corn)'].map(c => `
              <button onclick="App.onCommodityChange('${c}')" class="px-3 py-1.5 rounded-xl text-xs font-bold transition ${c === commodity ? 'bg-emerald-700 text-white shadow' : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'}">
                ${c}
              </button>
            `).join('')}
          </div>
        </div>

        <!-- "Where Should I Sell?" Hero Recommendation Card -->
        ${data.best_market ? `
          <div class="bg-gradient-to-r from-emerald-900 to-green-950 rounded-2xl p-6 text-white shadow-md mb-8">
            <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div>
                <div class="flex items-center space-x-2">
                  <span class="bg-amber-400 text-amber-950 font-black text-xs px-2.5 py-0.5 rounded-full uppercase">
                    ⭐ Recommended Selling Mandi
                  </span>
                  <span class="text-xs text-emerald-200 font-semibold">${data.commodity}</span>
                </div>
                <h2 class="text-2xl font-black mt-2">${data.best_market.mandi_name}</h2>
                <p class="text-xs text-emerald-200 mt-1">
                  📍 ${data.best_market.district}, ${data.best_market.state} (${data.best_market.distance_km} km road transit)
                </p>
                <div class="mt-4 p-3 bg-white/10 rounded-xl border border-white/20 text-xs text-emerald-100 max-w-2xl leading-relaxed">
                  ${data.best_market.recommendation_reason}
                </div>
              </div>

              <!-- Price & Net Realization Metric Box -->
              <div class="bg-white/15 p-4 rounded-2xl border border-white/20 text-right min-w-[220px]">
                <span class="text-[11px] uppercase font-bold text-emerald-200">${t('label_net_realization')}</span>
                <div class="text-3xl font-black text-amber-300">
                  ₹${data.best_market.net_realization_per_q.toLocaleString('en-IN')}<span class="text-xs font-normal text-white">/q</span>
                </div>
                <div class="text-xs text-emerald-200 mt-2 space-y-0.5 border-t border-white/15 pt-2">
                  <div class="flex justify-between">
                    <span>Mandi Modal Price:</span>
                    <b>₹${data.best_market.current_price_per_q.toLocaleString('en-IN')}</b>
                  </div>
                  <div class="flex justify-between text-amber-200">
                    <span>Freight Deduction:</span>
                    <b>- ₹${data.best_market.transport_cost_per_q}</b>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ` : ''}

        <!-- APMC Mandi Comparison Table & Price Trend Chart -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
          
          <!-- Mandi List Table -->
          <div class="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <h4 class="text-xs font-bold text-slate-700 uppercase tracking-wide mb-3 flex items-center space-x-1.5">
              <span>📋</span>
              <span>Regional Mandi Comparison & Freight Arbitrage</span>
            </h4>
            
            <div class="overflow-x-auto">
              <table class="w-full text-left text-xs">
                <thead class="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
                  <tr>
                    <th class="p-2.5">Mandi Yard</th>
                    <th class="p-2.5">Distance</th>
                    <th class="p-2.5">Modal Price</th>
                    <th class="p-2.5">Freight Cost</th>
                    <th class="p-2.5">Net Realization</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  ${data.markets.map(m => `
                    <tr class="${m.is_recommended ? 'bg-emerald-50/70 font-semibold' : 'hover:bg-slate-50'}">
                      <td class="p-2.5">
                        <div class="font-bold text-slate-900">${m.mandi_name}</div>
                        <span class="text-[10px] text-slate-400">Demand: ${m.demand_level} | Supply: ${m.supply_level}</span>
                      </td>
                      <td class="p-2.5 text-slate-600">${m.distance_km} km</td>
                      <td class="p-2.5 font-bold text-slate-800">₹${m.current_price_per_q.toLocaleString('en-IN')}</td>
                      <td class="p-2.5 text-red-600 font-medium">-₹${m.transport_cost_per_q}</td>
                      <td class="p-2.5 font-black ${m.is_recommended ? 'text-emerald-700 text-sm' : 'text-slate-800'}">
                        ₹${m.net_realization_per_q.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <!-- Price Trend Chart Container -->
          <div class="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between">
            <div>
              <h4 class="text-xs font-bold text-slate-700 uppercase tracking-wide mb-1 flex items-center space-x-1.5">
                <span>📈</span>
                <span>6-Month Mandi Price Trend vs MSP</span>
              </h4>
              <p class="text-[11px] text-slate-400 mb-4">${data.commodity} price movement in regional hub.</p>
              <div class="h-56 relative">
                <canvas id="marketPriceChart"></canvas>
              </div>
            </div>
            
            <div class="mt-4 p-3 bg-slate-50 rounded-xl text-xs text-slate-600 border border-slate-200">
              <span class="font-bold text-slate-800">📅 Selling Window Guidance:</span>
              <p class="mt-0.5">${data.selling_window}</p>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  async onCommodityChange(comm) {
    window.appState.selectedCommodity = comm;
    const appContainer = document.getElementById('app');
    await App.renderCurrentView();
  },

  initMarketPriceChart() {
    const canvas = document.getElementById('marketPriceChart');
    if (!canvas) return;
    const data = window.appState.marketData;
    if (!data || !data.best_market) return;

    if (marketChartInstance) marketChartInstance.destroy();

    const history = data.best_market.price_history_6m || [7400, 7550, 7680, 7800, 7920, 7850];
    const months = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep'].map(month => translateText(month));
    const msp = data.best_market.msp_per_q || 7521;
    const mspLine = new Array(months.length).fill(msp);

    marketChartInstance = new Chart(canvas, {
      type: 'line',
      data: {
        labels: months,
        datasets: [
          {
            label: translateText(`${data.commodity} Spot Price (₹/q)`),
            data: history,
            borderColor: App.chartColor('--chart-green'),
            backgroundColor: App.chartColor('--chart-green-fill'),
            fill: true,
            tension: 0.3,
            borderWidth: 2.5
          },
          {
            label: translateText(`Govt MSP (₹${msp})`),
            data: mspLine,
            borderColor: '#dc2626',
            borderDash: [5, 5],
            borderWidth: 1.5,
            pointRadius: 0,
            fill: false
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            ticks: {
              callback: (val) => '₹' + val
            }
          }
        }
      }
    });
  },

  // ==========================================
  // 4. INPUT INTELLIGENCE
  // ==========================================
  async renderInputsView() {
    const state = window.appState;
    const category = state.inputCategory || "All";
    const res = await API.getInputs(category);
    state.inputData = res;

    return `
      <div>
        <!-- Header -->
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h3 class="text-xl font-black text-slate-900 flex items-center space-x-2">
              <span>🧪</span>
              <span>${t('nav_inputs')}</span>
            </h3>
            <p class="text-xs text-slate-500">
              View reported seed, fertilizer, and bio-pesticide availability at nearby cooperative and private dealers.
            </p>
          </div>

          <!-- Category Filters -->
          <div class="flex flex-wrap gap-2">
            ${['All', 'Fertilizers', 'Seeds', 'Bio-Pesticides', 'Irrigation'].map(cat => `
              <button onclick="App.onInputCategoryChange('${cat}')" class="px-3 py-1.5 rounded-xl text-xs font-bold transition ${cat === category ? 'bg-emerald-700 text-white shadow' : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'}">
                ${cat}
              </button>
            `).join('')}
          </div>
        </div>

        <!-- Critical Shortage Alert Banner -->
        ${res.critical_alerts.length > 0 ? `
          <div class="bg-amber-50 border border-amber-300 rounded-2xl p-4 mb-6">
            <div class="flex items-center space-x-2 text-amber-950 font-bold text-sm mb-2">
              <span>⚠️</span>
              <h4>Critical Local Stock Warning:</h4>
            </div>
            <div class="space-y-2">
              ${res.critical_alerts.map(a => `
                <div class="bg-white/80 p-3 rounded-xl border border-amber-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
                  <div>
                    <span class="font-bold text-slate-900">${a.name}</span>
                    <span class="bg-red-100 text-red-800 text-[10px] font-extrabold px-2 py-0.5 rounded-full ml-2">${a.stock_status}</span>
                    <p class="text-slate-600 text-[11px] mt-0.5">${a.alert_note}</p>
                  </div>
                  <span class="text-slate-500 font-medium">${a.supplier_name} (${a.distance_km} km)</span>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}

        <!-- Inputs List Grid -->
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          ${res.inputs.map(item => `
            <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between">
              <div>
                <div class="flex items-start justify-between mb-3">
                  <div>
                    <span class="text-[10px] font-bold text-emerald-800 uppercase tracking-wider bg-emerald-50 px-2 py-0.5 rounded">
                      ${item.category}
                    </span>
                    <h4 class="font-extrabold text-sm text-slate-900 mt-1">${item.name}</h4>
                  </div>
                  <span class="text-xs font-black px-2 py-0.5 rounded-md ${
                    item.stock_status === 'In Stock' ? 'bg-green-100 text-green-800' :
                    item.stock_status === 'Low Stock' ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800'
                  }">
                    ${item.stock_status}
                  </span>
                </div>

                <div class="space-y-1 text-xs text-slate-600 mb-4">
                  <div class="flex justify-between py-1 border-b border-slate-100">
                    <span class="text-slate-400">Price / Unit:</span>
                    <b class="text-slate-900">₹${item.price_inr} / ${item.unit}</b>
                  </div>
                  <div class="flex justify-between py-1 border-b border-slate-100">
                    <span class="text-slate-400">Supplier:</span>
                    <span class="font-medium text-slate-800">${item.supplier_name}</span>
                  </div>
                  <div class="flex justify-between py-1 border-b border-slate-100">
                    <span class="text-slate-400">Distance:</span>
                    <span class="font-medium text-slate-800">🚗 ${item.distance_km} km away</span>
                  </div>
                  <div class="py-1">
                    <span class="text-slate-400 block text-[10px] uppercase font-semibold">Dosage / Usage:</span>
                    <span class="text-slate-700 text-[11px]">${item.recommended_dosage}</span>
                  </div>
                </div>
              </div>

              <button onclick="localizedAlert('Contacting ${item.supplier_name} at Geesugonda Kendra. Stock reserved for your survey number!')" class="w-full bg-slate-100 hover:bg-emerald-700 hover:text-white text-slate-800 font-bold py-2 rounded-xl text-xs transition">
                📞 Inquire / Reserve Stock
              </button>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  },

  async onInputCategoryChange(cat) {
    window.appState.inputCategory = cat;
    await App.renderCurrentView();
  },

  // ==========================================
  // 5. CROP HEALTH & REFERENCE GUIDANCE
  // ==========================================
  async renderHealthView() {
    const state = window.appState;
    const riskData = await API.getCropHealthRisk(state.currentFarmerId);
    state.healthData = riskData;

    return `
      <div>
        <!-- Header -->
        <div class="mb-6">
          <h3 class="text-xl font-black text-slate-900 flex items-center space-x-2">
            <span>🩺</span>
            <span>${t('nav_health')}</span>
          </h3>
          <p class="text-xs text-slate-500">
            Review farm risk indicators and reference-based crop condition guidance. Confirm suspected issues with an agricultural specialist.
          </p>
        </div>

        <!-- Integrated Farm Risk Matrix -->
        <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          
          <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <span class="text-xs font-bold text-slate-400 uppercase">Crop Risk Score</span>
            <div class="flex items-baseline space-x-2 mt-2">
              <span class="text-4xl font-black text-emerald-700">${riskData.overall_risk_score}</span>
              <span class="text-xs text-slate-400">/ 100</span>
            </div>
            <span class="inline-block mt-2 text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
              ${riskData.summary_badge}
            </span>
          </div>

          <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <span class="text-xs font-bold text-slate-400 uppercase">Pest Threat Index</span>
            <div class="text-xl font-extrabold text-slate-800 mt-2">
              ${riskData.sub_risks.pest_risk}
            </div>
            <p class="text-[11px] text-slate-500 mt-2">Scout for pink bollworm and whitefly</p>
          </div>

          <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <span class="text-xs font-bold text-slate-400 uppercase">Water Stress</span>
            <div class="text-xl font-extrabold text-sky-700 mt-2">
              ${riskData.sub_risks.water_stress}
            </div>
            <p class="text-[11px] text-slate-500 mt-2">Borewell discharge is stable</p>
          </div>

          <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <span class="text-xs font-bold text-slate-400 uppercase">Weather Vulnerability</span>
            <div class="text-xl font-extrabold text-amber-700 mt-2">
              ${riskData.sub_risks.weather_anomaly}
            </div>
            <p class="text-[11px] text-slate-500 mt-2">Normal monsoon rhythm</p>
          </div>
        </div>

        <!-- Crop Condition Reference -->
        <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 mb-8">
          <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4 border-b border-slate-100 pb-3">
            <div>
              <h4 class="font-black text-slate-900 text-base flex items-center space-x-2">
                <span>🌿</span>
                <span>Crop Condition Reference</span>
              </h4>
              <p class="text-xs text-slate-500">Select a reference case to review common symptoms and recommended next steps. Image analysis is not available.</p>
            </div>
            <span class="bg-slate-100 text-slate-700 text-xs font-semibold px-3 py-1 rounded-full">
              Reference Guidance
            </span>
          </div>

          <!-- Preset Case Study Selector -->
          <div class="mb-4">
            <label class="text-xs font-bold text-slate-700 block mb-2">Select a crop condition:</label>
            <div class="flex flex-wrap gap-2">
              <button onclick="App.runScanPreset('DIS-001')" class="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 transition">
                🌾 Rice Blast (Magnaporthe)
              </button>
              <button onclick="App.runScanPreset('DIS-002')" class="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 transition">
                🌱 Cotton Bollworm & Leaf Curl
              </button>
              <button onclick="App.runScanPreset('DIS-003')" class="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 transition">
                🍅 Tomato Early Blight
              </button>
              <button onclick="App.runScanPreset('DIS-004')" class="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 transition">
                🌿 Healthy Wheat (No Disease)
              </button>
            </div>
          </div>

          <!-- Output Diagnostic Card Container -->
          <div id="diseaseScanOutput" class="mt-4">
            <!-- Filled dynamically by runScanPreset() -->
            <div class="p-8 text-center bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200 text-slate-400 text-xs">
              <span class="text-4xl block mb-2">📷</span>
              Select a crop condition above to view reference symptoms and guidance.
            </div>
          </div>
        </div>
      </div>
    `;
  },

  async runScanPreset(presetId) {
    const scanContainer = document.getElementById('diseaseScanOutput');
    if (!scanContainer) return;

    scanContainer.innerHTML = `
      <div class="p-6 text-center text-xs text-emerald-800 bg-emerald-50 rounded-2xl">
        <span class="animate-spin inline-block text-2xl mb-2">⏳</span>
        <p class="font-bold">Loading crop condition reference...</p>
      </div>
    `;

    const result = await API.scanCropHealth({ preset_id: presetId });

    scanContainer.innerHTML = `
      <div class="theme-surface-gradient bg-gradient-to-br from-emerald-50/60 to-slate-50 rounded-2xl p-5 border border-emerald-200">
        <div class="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-emerald-200/60 pb-4 mb-4">
          <div>
            <span class="bg-emerald-700 text-white font-bold text-[10px] px-2.5 py-0.5 rounded-full uppercase">
              Reference Condition
            </span>
            <h3 class="text-xl font-black text-slate-900 mt-1">${result.condition}</h3>
            <p class="text-xs text-slate-600 mt-0.5">Crop: <b>${result.crop_name}</b> | Severity: <b class="text-red-700">${result.severity}</b></p>
          </div>
        </div>

        <div class="mb-4">
          <span class="text-xs font-bold text-slate-800 uppercase block mb-1">Common symptoms:</span>
          <p class="text-xs text-slate-700 bg-white p-3 rounded-xl border border-slate-200 leading-relaxed">
            ${result.symptoms}
          </p>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div class="bg-green-50 p-4 rounded-xl border border-green-200">
            <h5 class="font-bold text-green-950 text-xs uppercase mb-2 flex items-center space-x-1.5">
              <span>🌿</span>
              <span>Organic & IPM Remediation:</span>
            </h5>
            <ul class="space-y-1.5 text-xs text-green-900">
              ${result.organic_remedies.map(r => `
                <li class="flex items-start space-x-1.5">
                  <span class="font-bold">✓</span>
                  <span>${r}</span>
                </li>
              `).join('')}
            </ul>
          </div>

          <div class="bg-slate-50 p-4 rounded-xl border border-slate-200">
            <h5 class="font-bold text-slate-900 text-xs uppercase mb-2 flex items-center space-x-1.5">
              <span>🧪</span>
              <span>Chemical Control (If Threshold Exceeded):</span>
            </h5>
            <ul class="space-y-1.5 text-xs text-slate-700">
              ${result.chemical_remedies.map(c => `
                <li class="flex items-start space-x-1.5">
                  <span class="font-bold">⚠</span>
                  <span>${c}</span>
                </li>
              `).join('')}
            </ul>
          </div>
        </div>

        <div class="bg-white p-3 rounded-xl border border-slate-200 text-xs">
          <span class="text-slate-600 text-[11px]">${result.disclaimer}</span>
        </div>
      </div>
    `;
  },

  // ==========================================
  // 6. GOVERNMENT SCHEMES DIRECTORY
  // ==========================================
  async renderSchemesView() {
    const state = window.appState;
    const category = state.schemeCategory || "All";
    const data = await API.getSchemes(category);
    state.schemesData = data.schemes;

    return `
      <div>
        <!-- Header & Category Filter -->
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h3 class="text-xl font-black text-slate-900 flex items-center space-x-2">
              <span>📜</span>
              <span>${t('nav_schemes')}</span>
            </h3>
            <p class="text-xs text-slate-500">
              Verified Central and State agricultural assistance programs, financial support, and equipment subsidies.
            </p>
          </div>
          <!-- Categories -->
          <div class="flex flex-wrap gap-2">
            ${data.available_categories.map(cat => `
              <button onclick="App.onSchemeCategoryChange('${cat}')" class="px-3 py-1.5 rounded-xl text-xs font-bold transition ${cat === category ? 'bg-emerald-700 text-white shadow' : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'}">
                ${cat}
              </button>
            `).join('')}
          </div>
        </div>

        <!-- Scheme Cards Grid -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          ${data.schemes.map(s => `
            <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col justify-between">
              <div>
                <div class="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <span class="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-md uppercase">
                      ${s.category}
                    </span>
                    <h4 class="text-base font-extrabold text-slate-900 mt-1">${s.name}</h4>
                  </div>
                  <span class="bg-green-100 text-green-800 text-xs font-bold px-2.5 py-0.5 rounded-full">
                    ${s.status}
                  </span>
                </div>

                <p class="text-xs text-slate-600 mb-3 leading-relaxed">
                  ${s.purpose}
                </p>

                <!-- Benefits Box -->
                <div class="bg-emerald-50/60 p-3.5 rounded-xl border border-emerald-200 mb-4 text-xs">
                  <span class="text-[10px] font-bold text-emerald-900 uppercase block mb-1">Financial / Operational Benefits:</span>
                  <p class="font-extrabold text-emerald-950">${s.benefits}</p>
                </div>

                <!-- Eligibility & Documents -->
                <div class="space-y-1.5 text-xs text-slate-600 mb-4">
                  <div>
                    <span class="text-slate-400 font-semibold text-[11px]">Eligibility:</span>
                    <span class="text-slate-800 ml-1">${s.eligibility}</span>
                  </div>
                  <div>
                    <span class="text-slate-400 font-semibold text-[11px]">Key Documents:</span>
                    <span class="text-slate-800 ml-1">${s.documents_required.join(', ')}</span>
                  </div>
                </div>
              </div>

              <div class="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span class="text-[10px] text-slate-400">${s.official_source}</span>
                <button onclick="App.openSchemeModal('${s.id}')" class="text-emerald-700 font-bold hover:underline">
                  View Application Steps →
                </button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  },

  async onSchemeCategoryChange(cat) {
    window.appState.schemeCategory = cat;
    await App.renderCurrentView();
  },

  async renderFinancialsView() {
    const state = window.appState;
    const commodity = state.selectedSaleCommodity || 'Cotton';
    const [overview, history, buyers] = await Promise.all([
      API.getFinancialOverview(state.currentFarmerId),
      API.getSalesHistory(state.currentFarmerId),
      API.getBuyers(commodity)
    ]);
    const buyer = buyers[0];

    return `
      <div class="space-y-6">
        <div>
          <h3 class="text-xl font-black text-slate-900">💰 Financials, Sales & Buyers</h3>
          <p class="text-xs text-slate-500 mt-1">Track recorded sales, pending payments, and available buyers.</p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <p class="text-xs font-bold uppercase text-slate-500">Total Revenue</p>
            <p class="text-2xl font-black text-emerald-700 mt-2">₹${Number(overview.total_revenue_inr || 0).toLocaleString('en-IN')}</p>
          </div>
          <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <p class="text-xs font-bold uppercase text-slate-500">Pending Payments</p>
            <p class="text-2xl font-black text-amber-700 mt-2">₹${Number(overview.pending_payments_inr || 0).toLocaleString('en-IN')}</p>
          </div>
          <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <p class="text-xs font-bold uppercase text-slate-500">Sales Recorded</p>
            <p class="text-2xl font-black text-slate-900 mt-2">${overview.total_sales_count || 0}</p>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <h4 class="text-sm font-black text-slate-900 mb-4">Record a Sale</h4>
            <form onsubmit="App.submitSale(event)" class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label class="text-xs font-semibold text-slate-600">Commodity
                <select name="commodity" onchange="App.onSaleCommodityChange(this.value)" class="mt-1 w-full p-2.5 border border-slate-200 rounded-lg">
                  ${['Cotton', 'Chilli'].map(name => `<option value="${name}" ${name === commodity ? 'selected' : ''}>${name}</option>`).join('')}
                </select>
              </label>
              <label class="text-xs font-semibold text-slate-600">Buyer
                <select name="buyer_name" required class="mt-1 w-full p-2.5 border border-slate-200 rounded-lg">
                  ${buyers.map(item => `<option value="${item.name}">${item.name} — ₹${Number(item.price_per_q).toLocaleString('en-IN')}/q</option>`).join('')}
                  ${buyers.length ? '' : '<option value="" disabled selected>No buyers available</option>'}
                </select>
              </label>
              <label class="text-xs font-semibold text-slate-600">Quantity (quintals)
                <input name="quantity_quintals" type="number" min="0.1" step="0.1" required class="mt-1 w-full p-2.5 border border-slate-200 rounded-lg" placeholder="e.g. 10">
              </label>
              <label class="text-xs font-semibold text-slate-600">Price per quintal (₹)
                <input name="price_per_quintal" type="number" min="0.01" step="0.01" value="${buyer ? buyer.price_per_q : ''}" required class="mt-1 w-full p-2.5 border border-slate-200 rounded-lg">
              </label>
              <label class="text-xs font-semibold text-slate-600">Payment status
                <select name="payment_status" class="mt-1 w-full p-2.5 border border-slate-200 rounded-lg">
                  <option>Pending</option>
                  <option>Paid</option>
                </select>
              </label>
              <button type="submit" ${buyers.length ? '' : 'disabled'} class="self-end bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 text-white font-bold py-2.5 rounded-lg transition">Save Sale</button>
            </form>
          </section>

          <section class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <h4 class="text-sm font-black text-slate-900 mb-4">Available Buyers · ${commodity}</h4>
            ${buyers.length ? `
              <div class="space-y-3">
                ${buyers.map(item => `
                  <div class="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <div class="font-bold text-slate-900">${item.name}</div>
                    <div class="text-xs text-slate-500 mt-1">${item.location} · Minimum ${item.min_qty_quintals} q</div>
                    <div class="text-sm font-black text-emerald-700 mt-2">₹${Number(item.price_per_q).toLocaleString('en-IN')} / q</div>
                  </div>
                `).join('')}
              </div>
            ` : '<p class="text-sm text-slate-500">No buyers currently listed for this commodity.</p>'}
          </section>
        </div>

        <section class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <h4 class="text-sm font-black text-slate-900 mb-4">Sales History</h4>
          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead class="bg-slate-50 text-slate-700 font-bold">
                <tr><th class="p-3">Date</th><th class="p-3">Crop</th><th class="p-3">Buyer</th><th class="p-3">Quantity</th><th class="p-3">Total</th><th class="p-3">Payment</th></tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                ${history.length ? history.map(sale => `
                  <tr>
                    <td class="p-3">${sale.recorded_at ? sale.recorded_at.split('T')[0] : '—'}</td>
                    <td class="p-3 font-semibold">${sale.crop_name}</td>
                    <td class="p-3">${sale.buyer_name}</td>
                    <td class="p-3">${sale.quantity_quintals} q</td>
                    <td class="p-3 font-bold">₹${Number(sale.total_amount).toLocaleString('en-IN')}</td>
                    <td class="p-3">${sale.payment_status}</td>
                  </tr>
                `).join('') : '<tr><td colspan="6" class="p-4 text-center text-slate-400">No sales recorded yet.</td></tr>'}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    `;
  },

  async renderEligibilityView() {
    const schemes = await API.checkSchemeEligibility(window.appState.currentFarmerId);
    if (!Array.isArray(schemes)) {
      return `
        <div class="bg-red-50 rounded-2xl border border-red-200 p-5 text-sm text-red-800">
          ${schemes.error || 'Unable to load scheme eligibility. Please try again.'}
        </div>
      `;
    }

    return `
      <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <h3 class="text-xl font-black text-slate-900 mb-4 flex items-center space-x-2">
          <span>📋</span><span>Government Scheme Eligibility Checker</span>
        </h3>
        <p class="text-xs text-slate-500 mb-6">Preliminary eligibility assessment based on your farm profile. Always verify with official CSC centers.</p>

        <div class="space-y-4">
          ${schemes.map(scheme => `
            <div class="p-4 rounded-xl border ${scheme.eligibility_status === 'Likely Eligible' ? 'bg-emerald-50 border-emerald-200' : 'bg-slate-50 border-slate-200'}">
              <div class="flex items-start justify-between gap-3">
                <div>
                  <h4 class="font-bold text-slate-900">${scheme.name}</h4>
                  <p class="text-xs text-slate-600 mt-1">${scheme.purpose}</p>
                </div>
                <span class="px-2 py-1 rounded-full text-xs font-bold ${scheme.eligibility_status === 'Likely Eligible' ? 'bg-emerald-200 text-emerald-800' : 'bg-red-100 text-red-800'}">
                  ${scheme.eligibility_status}
                </span>
              </div>
              ${scheme.rejection_reason ? `<p class="text-xs text-red-600 mt-2 font-medium">Reason: ${scheme.rejection_reason}</p>` : ''}
              <div class="mt-3 text-xs text-slate-700">
                <span class="font-bold">Benefits:</span> ${scheme.benefits}
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  },

  async onSaleCommodityChange(commodity) {
    window.appState.selectedSaleCommodity = commodity;
    await App.renderCurrentView();
  },

  async submitSale(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    const quantity = Number(formData.get('quantity_quintals'));
    const price = Number(formData.get('price_per_quintal'));
    const result = await API.recordSale({
      farmer_id: window.appState.currentFarmerId,
      crop_name: formData.get('commodity'),
      buyer_name: formData.get('buyer_name'),
      quantity_quintals: quantity,
      price_per_quintal: price,
      total_amount: quantity * price,
      payment_status: formData.get('payment_status')
    });
    if (result.error || !result.record) {
      localizedAlert(result.error || 'Unable to record sale.');
      return;
    }
    localizedAlert('Sale recorded successfully.');
    await App.renderCurrentView();
  },

  openSchemeModal(schemeId) {
    const scheme = window.appState.schemesData.find(s => s.id === schemeId);
    if (!scheme) return;

    const modalContainer = document.getElementById('modalContainer');
    modalContainer.innerHTML = `
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop" onclick="App.closeModal(event)">
        <div class="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-slate-200 relative" onclick="event.stopPropagation()">
          <button onclick="App.closeModal()" class="absolute top-4 right-4 text-slate-400 hover:text-slate-700 text-lg">✕</button>
          
          <span class="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-md uppercase">${scheme.category}</span>
          <h3 class="text-xl font-black text-slate-900 mt-2 mb-3">${scheme.name}</h3>

          <div class="space-y-3 text-xs text-slate-700">
            <div>
              <span class="font-bold text-slate-900 block mb-0.5">Eligibility:</span>
              <p class="text-slate-600">${scheme.eligibility}</p>
            </div>
            <div>
              <span class="font-bold text-slate-900 block mb-0.5">Direct Benefits:</span>
              <p class="text-emerald-900 font-semibold bg-emerald-50 p-2.5 rounded-xl border border-emerald-200">${scheme.benefits}</p>
            </div>
            <div>
              <span class="font-bold text-slate-900 block mb-0.5">Required Documents:</span>
              <ul class="list-disc pl-4 space-y-1 text-slate-600">
                ${scheme.documents_required.map(d => `<li>${d}</li>`).join('')}
              </ul>
            </div>
            <div>
              <span class="font-bold text-slate-900 block mb-0.5">How to Apply:</span>
              <p class="text-slate-600">${scheme.application_process}</p>
            </div>
          </div>

          <div class="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
            <span class="text-[10px] text-slate-400">${scheme.official_source}</span>
            <button onclick="localizedAlert('Connecting to CSC Portal for ${scheme.name} registration with farmer Aadhaar!')" class="bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-4 py-2 rounded-xl text-xs shadow">
              Apply via CSC Kendra
            </button>
          </div>
        </div>
      </div>
    `;
  },

  // ==========================================
  // 7. KISAN AI ADVISOR (VOICE + TEXT CHAT)
  // ==========================================
  async renderAdvisorView() {
    const state = window.appState;
    const farmer = state.farmerProfile || { name: 'Kisan Bandhu' };

    return `
      <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 max-w-4xl mx-auto">
        <div class="flex items-center justify-between border-b border-slate-200 pb-4 mb-6">
          <div class="flex items-center space-x-3">
            <div class="w-12 h-12 rounded-2xl bg-emerald-700 flex items-center justify-center text-white text-2xl shadow">
              🤖
            </div>
            <div>
              <h3 class="text-lg font-black text-slate-900">Kisan AI Advisor</h3>
              <p class="text-xs text-slate-500">Grounded in your land profile, current soil parameters, and local mandi prices.</p>
            </div>
          </div>
          <span class="bg-emerald-100 text-emerald-900 text-xs font-bold px-3 py-1 rounded-full">
            Multilingual Voice Enabled
          </span>
        </div>

        <!-- Quick Inquiry Prompt Chips -->
        <div class="mb-4">
          <span class="text-xs font-bold text-slate-700 block mb-2">${t('quick_prompts_title')}</span>
          <div class="flex flex-wrap gap-2">
            ${[t('quick_q1'), t('quick_q2'), t('quick_q3'), t('quick_q4'), t('quick_q5')].map(q => `
              <button onclick="App.askAdvisorPreset('${q.replace(/'/g, "\\'")}')" class="text-xs bg-slate-100 hover:bg-emerald-50 hover:text-emerald-900 text-slate-700 font-semibold px-3 py-1.5 rounded-xl border border-slate-200 transition">
                💬 ${q}
              </button>
            `).join('')}
          </div>
        </div>

        <!-- Chat Conversation Stream -->
        <div id="advisorChatStream" class="h-80 overflow-y-auto space-y-4 p-4 bg-slate-50 rounded-2xl border border-slate-200 mb-4">
          <!-- Initial AI greeting (Multilingual) -->
          <div class="flex items-start space-x-3">
            <div class="w-8 h-8 rounded-full bg-emerald-700 text-white flex items-center justify-center text-sm font-bold flex-shrink-0">
              🤖
            </div>
            <div class="bg-white p-3.5 rounded-2xl shadow-sm border border-slate-200 text-xs text-slate-800 max-w-xl">
              <p class="leading-relaxed">
                ${state.currentLanguage === 'Hindi' ?
                  `नमस्ते <b>${farmer.name}</b> जी! मैं आपका किसान एआई सलाहकार हूँ। मैंने <b>${farmer.village || 'गीसुगोंडा'}</b> में आपकी <b>${farmer.land_area_acres || 3.5} एकड़ ${farmer.soil_type || 'लाल रेतीली दोमट'}</b> भूमि का विश्लेषण किया है। आप मुझसे फसल चयन, मंडी भाव, कम पानी वाली फसलों, या कीट नियंत्रण के बारे में अपनी भाषा में पूछ सकते हैं।` :
                  state.currentLanguage === 'Telugu' ?
                  `నమస్కారం <b>${farmer.name}</b> గారు! నేను మీ కిసాన్ ఏఐ వ్యవసాయ సలహాదారుని. <b>${farmer.village || 'గీసుగొండ'}</b> లోని మీ <b>${farmer.land_area_acres || 3.5} ఎకరాల ${farmer.soil_type || 'ఎర్ర నేల'}</b> పొలాన్ని విశ్లేషించాను. పంటల ఎంపిక, మార్కెట్ ధరలు, నీటి యాజమాన్యం, లేదా పురుగుల నివారణ గురించి మీరు అడగవచ్చు.` :
                  `Namaste <b>${farmer.name}</b>! I am your Kisan AI Farm Advisor. I have examined your <b>${farmer.land_area_acres || 3.5} acres</b> of <b>${farmer.soil_type || 'Red Sandy Loam'}</b> in <b>${farmer.village || 'Geesugonda'}</b>. You can ask me about crop selection, market selling opportunities, water management, or pest remediation in your preferred language.`
                }
              </p>
              <div class="mt-2 pt-2 border-t border-slate-100 flex items-center justify-end">
                <button onclick="App.speakGreeting()" class="text-xs text-emerald-700 hover:text-emerald-900 font-bold flex items-center space-x-1">
                  <span>🔊</span>
                  <span>${state.currentLanguage === 'Hindi' ? 'आवाज़ में सुनें' : state.currentLanguage === 'Telugu' ? 'వాయిస్ వినండి' : 'Listen'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Controls: Auto-read toggle & Stop button -->
        <div class="flex items-center justify-between px-1 mb-3 text-xs text-slate-600">
          <label class="flex items-center space-x-2 cursor-pointer select-none">
            <input type="checkbox" id="autoReadToggle" checked class="rounded text-emerald-700 focus:ring-emerald-600 accent-emerald-700">
            <span class="font-semibold">🔊 ${state.currentLanguage === 'Hindi' ? 'जवाब अपने-आप आवाज़ में बोलें' : state.currentLanguage === 'Telugu' ? 'సమాధానాన్ని స్వయంచాలకంగా చదవండి' : 'Automatically read answers aloud'}</span>
          </label>
          <button onclick="window.speechSynthesis.cancel()" class="text-[11px] text-slate-500 hover:text-red-600 font-bold flex items-center space-x-1">
            <span>⏹️</span>
            <span>${state.currentLanguage === 'Hindi' ? 'आवाज़ रोकें' : state.currentLanguage === 'Telugu' ? 'వాయిస్ ఆపండి' : 'Stop Audio'}</span>
          </button>
        </div>

        <!-- Input Area with Voice Support -->
        <div class="flex items-center space-x-2">
          <input type="text" id="advisorInput" placeholder="${state.currentLanguage === 'Hindi' ? 'यहाँ अपना प्रश्न लिखें या माइक दबाकर बोलें...' : state.currentLanguage === 'Telugu' ? 'ఇక్కడ మీ ప్రశ్నను టైప్ చేయండి లేదా మైక్ నొక్కి మాట్లాడండి...' : 'Type or speak your agricultural query in your language...'}" class="flex-1 bg-white border border-slate-300 rounded-xl px-4 py-3 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600" onkeydown="if(event.key === 'Enter') App.sendAdvisorMessage()">
          
          <!-- Voice Button (Web Speech API) -->
          <button id="voiceBtn" onclick="App.toggleSpeechRecognition()" title="Speak with microphone" class="p-3 bg-amber-500 hover:bg-amber-600 text-white rounded-xl shadow transition text-sm flex items-center space-x-1">
            <span>🎤</span>
            <span class="text-[10px] font-bold uppercase hidden sm:inline">${state.currentLanguage === 'Hindi' ? 'बोलें' : state.currentLanguage === 'Telugu' ? 'మాట్లాడండి' : 'Speak'}</span>
          </button>

          <!-- Send Button -->
          <button onclick="App.sendAdvisorMessage()" class="bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-5 py-3 rounded-xl text-xs shadow transition">
            ${t('btn_ask_ai')}
          </button>
        </div>

        <p class="text-[10px] text-slate-400 mt-3 text-center">
          ${t('disclaimer_text')}
        </p>
      </div>
    `;
  },

  speakGreeting() {
    const state = window.appState;
    const farmer = state.farmerProfile || { name: 'Kisan Bandhu' };
    const text = state.currentLanguage === 'Hindi' ?
      `नमस्ते ${farmer.name} जी! मैं आपका किसान एआई सलाहकार हूँ। आप मुझसे फसल चुनाव, मंडी भाव, या कीट नियंत्रण के बारे में कुछ भी पूछ सकते हैं।` :
      state.currentLanguage === 'Telugu' ?
      `నమస్కారం ${farmer.name} గారు! నేను మీ కిసాన్ ఏఐ వ్యవసాయ సలహాదారుని. పంటల ఎంపిక, మార్కెట్ ధరలు, లేదా పురుగుల నివారణ గురించి మీరు నన్ను అడగవచ్చు.` :
      `Namaste ${farmer.name}! I am your Kisan AI Farm Advisor. You can ask me about crop selection, market selling opportunities, water management, or pest remediation.`;
    App.speakText(text, state.currentLanguage);
  },

  async askAdvisorPreset(query) {
    const input = document.getElementById('advisorInput');
    if (input) input.value = query;
    await App.sendAdvisorMessage();
  },

  async sendAdvisorMessage() {
    const input = document.getElementById('advisorInput');
    if (!input || !input.value.trim()) return;

    const userText = input.value.trim();
    input.value = '';

    const stream = document.getElementById('advisorChatStream');
    
    // Append User message
    stream.innerHTML += `
      <div class="flex items-start justify-end space-x-2">
        <div class="bg-emerald-700 text-white p-3 rounded-2xl shadow-sm text-xs max-w-lg">
          ${userText}
        </div>
        <div class="w-8 h-8 rounded-full bg-slate-300 text-slate-700 flex items-center justify-center text-sm font-bold flex-shrink-0">
          👤
        </div>
      </div>
    `;
    stream.scrollTop = stream.scrollHeight;

    // Show typing state
    const typingId = 'typing-' + Date.now();
    stream.innerHTML += `
      <div id="${typingId}" class="flex items-start space-x-3">
        <div class="w-8 h-8 rounded-full bg-emerald-700 text-white flex items-center justify-center text-sm font-bold flex-shrink-0">
          🤖
        </div>
        <div class="bg-white p-3 rounded-2xl shadow-sm border border-slate-200 text-xs text-slate-500">
          <span class="animate-pulse">${window.appState.currentLanguage === 'Hindi' ? 'कृषि आंकड़ों और मंडी भाव का विश्लेषण हो रहा है...' : window.appState.currentLanguage === 'Telugu' ? 'వ్యవసాయ మరియు మార్కెట్ సమాచారాన్ని విశ్లేషిస్తోంది...' : 'Analyzing agronomic factors and regional mandi data...'}</span>
        </div>
      </div>
    `;
    stream.scrollTop = stream.scrollHeight;

    const res = await API.askAiAdvisor(
      window.appState.currentFarmerId,
      userText,
      window.appState.currentLanguage
    );

    // Remove typing
    const typingEl = document.getElementById(typingId);
    if (typingEl) typingEl.remove();

    const usedLang = res.language_used || window.appState.currentLanguage;

    // Append AI Response
    stream.innerHTML += `
      <div class="flex items-start space-x-3">
        <div class="w-8 h-8 rounded-full bg-emerald-700 text-white flex items-center justify-center text-sm font-bold flex-shrink-0">
          🤖
        </div>
        <div class="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 text-xs text-slate-800 max-w-xl">
          <p class="leading-relaxed mb-3">${res.answer}</p>
          
          ${res.key_actions.length > 0 ? `
            <div class="bg-emerald-50/70 p-3 rounded-xl border border-emerald-200 mb-2">
              <span class="text-[10px] font-bold text-emerald-900 uppercase block mb-1">${usedLang === 'Hindi' ? 'मुख्य अनुशंसित कदम:' : usedLang === 'Telugu' ? 'సిఫార్సు చేసిన ముఖ్య చర్యలు:' : 'Recommended Action Steps:'}</span>
              <ul class="space-y-1 text-slate-700">
                ${res.key_actions.map(a => `<li class="flex items-start space-x-1.5"><span class="text-emerald-700 font-bold">✓</span><span>${a}</span></li>`).join('')}
              </ul>
            </div>
          ` : ''}

          <div class="flex items-center justify-between border-t border-slate-100 pt-2 mt-2">
            <span class="text-[9px] text-slate-400">${usedLang === 'Hindi' ? 'कृषि विभाग (AEO) दिशानिर्देश आधारित' : usedLang === 'Telugu' ? 'ఏఈవో వ్యవసాయ నిబంధనల ఆధారితం' : 'Grounded in AEO Agri Guidelines'}</span>
            <button onclick="App.speakText('${res.answer.replace(/'/g, "\\'")}', '${usedLang}')" class="text-xs text-emerald-700 hover:text-emerald-900 font-bold flex items-center space-x-1">
              <span>🔊</span>
              <span>${usedLang === 'Hindi' ? 'आवाज़ में सुनें' : usedLang === 'Telugu' ? 'వాయిస్ వినండి' : 'Read Aloud'}</span>
            </button>
          </div>
        </div>
      </div>
    `;
    stream.scrollTop = stream.scrollHeight;

    // Check if Auto-Read Aloud is enabled
    const autoReadCheck = document.getElementById('autoReadToggle');
    if (autoReadCheck && autoReadCheck.checked) {
      App.speakText(res.answer, usedLang);
    }
  },

  // Speech Recognition (Web Speech API)
  toggleSpeechRecognition() {
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      localizedAlert("Voice input is not supported in this browser. Please use Chrome, Edge, or Safari.");
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    
    const langCode = window.appState.currentLanguage === 'Hindi' ? 'hi-IN' :
                     window.appState.currentLanguage === 'Telugu' ? 'te-IN' : 'en-IN';
    recognition.lang = langCode;
    recognition.interimResults = false;

    const voiceBtn = document.getElementById('voiceBtn');
    if (voiceBtn) {
      voiceBtn.classList.add('animate-ping');
      voiceBtn.innerText = '🔴';
    }

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      const input = document.getElementById('advisorInput');
      if (input) {
        input.value = transcript;
        // Automatically submit spoken query
        App.sendAdvisorMessage();
      }
    };

    recognition.onerror = (event) => {
      console.warn("Speech recognition error:", event.error);
    };

    recognition.onend = () => {
      if (voiceBtn) {
        voiceBtn.classList.remove('animate-ping');
        voiceBtn.innerHTML = `<span>🎤</span><span class="text-[10px] font-bold uppercase hidden sm:inline">${window.appState.currentLanguage === 'Hindi' ? 'बोलें' : window.appState.currentLanguage === 'Telugu' ? 'మాట్లాడండి' : 'Speak'}</span>`;
      }
    };

    recognition.start();
  },

  // Multilingual Text to Speech
  speakText(rawText, langPreference) {
    if (!('speechSynthesis' in window)) {
      localizedAlert("Text-to-speech is not supported in this browser.");
      return;
    }

    // Cancel any ongoing utterance
    window.speechSynthesis.cancel();

    // Clean text: strip markdown bold asterisks, bullets, backticks
    let cleanText = rawText
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/`(.*?)`/g, '$1')
      .replace(/✓/g, '')
      .replace(/⚠/g, '')
      .replace(/\[(.*?)\]\(.*?\)/g, '$1')
      .replace(/#+/g, '');

    const utterance = new SpeechSynthesisUtterance(cleanText);

    // Determine target language code
    let langCode = 'en-IN';
    const lang = langPreference || window.appState.currentLanguage;

    if (lang === 'Hindi' || /[\u0900-\u097F]/.test(cleanText)) {
      langCode = 'hi-IN';
    } else if (lang === 'Telugu' || /[\u0C00-\u0C7F]/.test(cleanText)) {
      langCode = 'te-IN';
    } else {
      langCode = 'en-IN';
    }

    utterance.lang = langCode;
    utterance.rate = 0.95; // Slightly slower for clear rural understanding
    utterance.pitch = 1.0;

    // Pick best matching native voice if available
    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      const match = voices.find(v => v.lang === langCode || v.lang.startsWith(langCode.split('-')[0]));
      if (match) {
        utterance.voice = match;
      }
    }

    window.speechSynthesis.speak(utterance);
  },

  // ==========================================
  // 8. FARMER ONBOARDING WIZARD
  // ==========================================
  renderOnboardingView() {
    return `
      <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 max-w-3xl mx-auto">
        <div class="border-b border-slate-200 pb-4 mb-6">
          <div class="flex items-center space-x-2">
            <span class="bg-emerald-100 text-emerald-800 text-xs font-bold px-2.5 py-0.5 rounded-full uppercase">Step-by-Step</span>
            <span class="text-xs text-slate-400">Village / CSC Assisted</span>
          </div>
          <h3 class="text-2xl font-black text-slate-900 mt-2">Farmer Onboarding</h3>
          <p class="text-xs text-slate-500">Provide basic land and farming parameters to receive instant localized AI recommendations.</p>
        </div>

        <form id="onboardingForm" onsubmit="App.submitOnboarding(event)" class="space-y-6">
          
          <!-- Step 1: Personal & Location -->
          <div>
            <h4 class="text-xs font-black text-slate-900 uppercase tracking-wider mb-3 text-emerald-800">
              1. Personal & Location Information
            </h4>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="text-xs font-bold text-slate-700 block mb-1">Farmer Full Name *</label>
                <input type="text" name="name" required placeholder="e.g. Laxman Goud" class="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-emerald-600 focus:outline-none">
              </div>
              <div>
                <label class="text-xs font-bold text-slate-700 block mb-1">Mobile Number *</label>
                <input type="text" name="mobile" required placeholder="+91 98765 43210" class="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-emerald-600 focus:outline-none">
              </div>
              <div>
                <label class="text-xs font-bold text-slate-700 block mb-1">State *</label>
                <select name="state" class="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-emerald-600 focus:outline-none">
                  <option value="Telangana">Telangana</option>
                  <option value="Andhra Pradesh">Andhra Pradesh</option>
                  <option value="Maharashtra">Maharashtra</option>
                  <option value="Uttar Pradesh">Uttar Pradesh</option>
                  <option value="Karnataka">Karnataka</option>
                </select>
              </div>
              <div>
                <label class="text-xs font-bold text-slate-700 block mb-1">Village & District *</label>
                <input type="text" name="village" required placeholder="e.g. Geesugonda, Warangal Rural" class="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-emerald-600 focus:outline-none">
              </div>
            </div>
          </div>

          <!-- Step 2: Land & Soil Characteristics -->
          <div class="pt-4 border-t border-slate-100">
            <h4 class="text-xs font-black text-slate-900 uppercase tracking-wider mb-3 text-emerald-800">
              2. Land & Soil Characteristics
            </h4>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label class="text-xs font-bold text-slate-700 block mb-1">Total Land Area (Acres) *</label>
                <input type="number" step="0.5" name="land_area_acres" required value="4.0" class="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-emerald-600 focus:outline-none">
              </div>
              <div>
                <label class="text-xs font-bold text-slate-700 block mb-1">Soil Type *</label>
                <select name="soil_type" class="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-emerald-600 focus:outline-none">
                  <option value="Red Sandy Loam">Red Sandy Loam</option>
                  <option value="Black Cotton">Black Cotton Soil</option>
                  <option value="Alluvial">Alluvial Loam</option>
                  <option value="Clayey Loam">Clayey Loam</option>
                  <option value="Medium Black">Medium Black</option>
                </select>
              </div>
              <div>
                <label class="text-xs font-bold text-slate-700 block mb-1">Soil pH (from Soil Card)</label>
                <input type="number" step="0.1" name="soil_ph" value="6.8" class="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-emerald-600 focus:outline-none">
              </div>
              <div>
                <label class="text-xs font-bold text-slate-700 block mb-1">Irrigation System *</label>
                <select name="irrigation_type" class="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-emerald-600 focus:outline-none">
                  <option value="Borewell with Drip">Borewell with Drip</option>
                  <option value="Canal Irrigated">Canal Irrigated</option>
                  <option value="Open Well">Open Well</option>
                  <option value="Rainfed Only">Rainfed (Dryland)</option>
                </select>
              </div>
              <div>
                <label class="text-xs font-bold text-slate-700 block mb-1">Target Season *</label>
                <select name="farming_season" class="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-emerald-600 focus:outline-none">
                  <option value="Kharif">Kharif (Monsoon)</option>
                  <option value="Rabi">Rabi (Winter)</option>
                  <option value="Zaid">Zaid (Summer)</option>
                </select>
              </div>
              <div>
                <label class="text-xs font-bold text-slate-700 block mb-1">Investment Budget (₹)</label>
                <input type="number" step="5000" name="investment_capacity_inr" value="70000" class="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-emerald-600 focus:outline-none">
              </div>
            </div>
          </div>

          <!-- Step 3: Farming History -->
          <div class="pt-4 border-t border-slate-100">
            <h4 class="text-xs font-black text-slate-900 uppercase tracking-wider mb-3 text-emerald-800">
              3. Farming History & Challenges
            </h4>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="text-xs font-bold text-slate-700 block mb-1">Previous Season Crop</label>
                <input type="text" name="previous_crop" placeholder="e.g. Cotton" class="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-emerald-600 focus:outline-none">
              </div>
              <div>
                <label class="text-xs font-bold text-slate-700 block mb-1">Current Standing Crop</label>
                <input type="text" name="current_crop" placeholder="e.g. Red Gram" class="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-emerald-600 focus:outline-none">
              </div>
            </div>
          </div>

          <div class="pt-4 border-t border-slate-100 flex items-center justify-end space-x-3">
            <button type="button" onclick="window.appState.setTab('dashboard')" class="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600">
              Cancel
            </button>
            <button type="submit" class="bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-6 py-2.5 rounded-xl text-xs shadow-md transition">
              Complete Onboarding & Generate Recommendations →
            </button>
          </div>
        </form>
      </div>
    `;
  },

  async submitOnboarding(e) {
    e.preventDefault();
    const form = e.target;
    const formData = new FormData(form);

    const payload = {
      name: formData.get('name'),
      mobile: formData.get('mobile'),
      state: formData.get('state'),
      district: formData.get('village').split(',')[1]?.trim() || 'Warangal Rural',
      village: formData.get('village').split(',')[0]?.trim() || 'Geesugonda',
      village_id: 'VIL-001',
      land_area_acres: parseFloat(formData.get('land_area_acres')),
      land_type: 'Cultivable Wetland',
      soil_type: formData.get('soil_type'),
      soil_ph: parseFloat(formData.get('soil_ph')),
      irrigation_type: formData.get('irrigation_type'),
      water_source: formData.get('irrigation_type').includes('Canal') ? 'Canal' : 'Borewell',
      farming_season: formData.get('farming_season'),
      previous_crop: formData.get('previous_crop') || 'Paddy (Rice)',
      current_crop: formData.get('current_crop') || 'Cotton',
      investment_capacity_inr: parseFloat(formData.get('investment_capacity_inr')),
      farming_challenges: ['Input costs', 'Weather uncertainty']
    };

    const newFarmer = await API.onboardFarmer(payload);
    localizedAlert(`Registration successful! Welcome, ${newFarmer.name}. Generated Farmer ID: ${newFarmer.id}`);

    // Update state to view the new farmer
    window.appState.currentFarmerId = newFarmer.id;
    window.appState.setTab('dashboard');
  },

  // ==========================================
  // 9. AEO PORTAL (VERIFICATION & ADVISORIES)
  // ==========================================
  async renderAeoPortalView() {
    const state = window.appState;
    const aeoId = state.currentAeoId || "AEO-001";
    const data = await API.getAeoDashboard(aeoId);
    state.aeoDashboard = data;

    const queueData = await API.getAeoQueue(aeoId);
    const queue = queueData.queue || [];

    return `
      <div>
        <!-- AEO Jurisdiction Banner -->
        <div class="bg-gradient-to-r from-emerald-900 to-green-950 rounded-2xl p-6 text-white shadow-md mb-6">
          <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div class="flex items-center space-x-4">
              <div class="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center text-3xl border border-white/20">
                👨‍🔬
              </div>
              <div>
                <span class="bg-emerald-500/30 text-emerald-200 text-xs px-2.5 py-0.5 rounded-full uppercase font-semibold">
                  Agricultural Extension Officer Portal
                </span>
                <h2 class="text-2xl font-black mt-1">${data.aeo_profile.name}</h2>
                <p class="text-xs text-emerald-200">${data.aeo_profile.jurisdiction} | ${data.aeo_profile.office_location}</p>
                <div class="flex flex-wrap gap-2 mt-2 text-xs">
                  <span class="bg-white/15 px-2.5 py-1 rounded-lg">🏘️ Assigned Villages: <b>${data.aeo_profile.assigned_villages.join(', ')}</b></span>
                  <span class="bg-white/15 px-2.5 py-1 rounded-lg">👨‍🌾 Active Farmers: <b>${data.total_farmers}</b></span>
                </div>
              </div>
            </div>

            <!-- Quick Action to Publish Advisory -->
            <button onclick="App.openPublishAdvisoryModal()" class="bg-amber-400 hover:bg-amber-300 text-amber-950 font-extrabold px-5 py-3 rounded-xl text-xs shadow-lg transition">
              📢 Broadcast Village Advisory
            </button>
          </div>
        </div>

        <!-- Metric Cards -->
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <span class="text-xs font-bold text-slate-400 uppercase">Pending AI Verifications</span>
            <div class="text-2xl font-black text-amber-600 mt-1">${queue.filter(q => q.review_status === 'Pending Review').length} Cases</div>
            <p class="text-[11px] text-slate-500 mt-1">Farmers awaiting official validation</p>
          </div>
          <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <span class="text-xs font-bold text-slate-400 uppercase">Active Advisories Published</span>
            <div class="text-2xl font-black text-emerald-700 mt-1">${data.active_advisories.length} Bulletins</div>
            <p class="text-[11px] text-slate-500 mt-1">Live in Rythu Vedika network</p>
          </div>
          <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <span class="text-xs font-bold text-slate-400 uppercase">Unresolved Farmer Queries</span>
            <div class="text-2xl font-black text-red-600 mt-1">${data.unresolved_queries.length} Queries</div>
            <p class="text-[11px] text-slate-500 mt-1">Requires agronomic guidance</p>
          </div>
        </div>

        <!-- AI Recommendation Verification Pipeline -->
        <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 mb-8">
          <div class="flex items-center justify-between mb-4 border-b border-slate-100 pb-3">
            <div>
              <h3 class="text-lg font-black text-slate-900 flex items-center space-x-2">
                <span>🛡️</span>
                <span>AI Recommendation Review Pipeline</span>
              </h3>
              <p class="text-xs text-slate-500">
                AEO review system: Review, add agronomic remarks, and approve recommendations for farmers in your circle.
              </p>
            </div>
            <span class="bg-emerald-50 text-emerald-800 text-xs font-extrabold px-3 py-1 rounded-full border border-emerald-200">
              Verified Recommendation Engine
            </span>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead class="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
                <tr>
                  <th class="p-3">Farmer & Village</th>
                  <th class="p-3">Soil & Land</th>
                  <th class="p-3">Recommended Crop</th>
                  <th class="p-3">Suitability Score</th>
                  <th class="p-3">Status</th>
                  <th class="p-3">Officer Remarks</th>
                  <th class="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                ${queue.map(item => `
                  <tr class="hover:bg-slate-50/80">
                    <td class="p-3">
                      <b class="text-slate-900">${item.farmer_name}</b>
                      <span class="block text-[10px] text-slate-400">${item.village} (${item.farmer_id})</span>
                    </td>
                    <td class="p-3 text-slate-700">
                      ${item.soil_type}
                      <span class="block text-[10px] text-slate-400">${item.land_area} acres</span>
                    </td>
                    <td class="p-3">
                      <span class="font-extrabold text-slate-900">${item.crop_name}</span>
                      <span class="block text-[10px] text-emerald-700 font-semibold">₹${item.expected_profit.toLocaleString('en-IN')} net profit</span>
                    </td>
                    <td class="p-3">
                      <span class="font-black text-emerald-700">${item.suitability_score}%</span>
                    </td>
                    <td class="p-3">
                      <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                        item.review_status === 'Approved' ? 'bg-green-100 text-green-800' :
                        item.review_status === 'Modified' ? 'bg-amber-100 text-amber-800' :
                        item.review_status === 'Rejected' ? 'bg-red-100 text-red-800' : 'bg-slate-100 text-slate-700'
                      }">
                        ${item.review_status}
                      </span>
                    </td>
                    <td class="p-3 text-slate-600 text-[11px] max-w-xs">
                      ${item.aeo_notes || '<span class="text-slate-400 italic">No notes added</span>'}
                    </td>
                    <td class="p-3 text-right whitespace-nowrap">
                      <button onclick="App.openReviewModal('${item.farmer_id}', '${item.crop_id}', '${item.crop_name}')" class="bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-3 py-1.5 rounded-lg text-xs shadow-sm transition">
                        Verify / Review
                      </button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Farmer Queries Desk -->
        <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 mb-8">
          <h3 class="text-lg font-black text-slate-900 mb-2 flex items-center space-x-2">
            <span>❓</span>
            <span>Incoming Farmer Agronomic Queries</span>
          </h3>
          <p class="text-xs text-slate-500 mb-4">Direct questions submitted by farmers requiring field inspection and advisory response.</p>

          <div class="space-y-3">
            ${data.unresolved_queries.map(qry => `
              <div class="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs">
                <div>
                  <div class="flex items-center space-x-2">
                    <span class="font-extrabold text-slate-900">${qry.farmer_name}</span>
                    <span class="text-slate-400">(${qry.village})</span>
                    <span class="bg-amber-100 text-amber-900 font-bold px-2 py-0.5 rounded text-[10px]">${qry.crop}</span>
                  </div>
                  <p class="text-slate-700 font-medium mt-1">"${qry.subject}"</p>
                </div>
                <button onclick="App.openResolveQueryModal('${qry.id}', '${qry.farmer_name}', '${qry.subject}')" class="bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-4 py-2 rounded-lg text-xs shadow-sm whitespace-nowrap">
                  Reply & Resolve →
                </button>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  },

  initAeoCropChart() {
    // Chart placeholder for AEO if needed
  },

  openReviewModal(farmerId, cropId, cropName) {
    const modalContainer = document.getElementById('modalContainer');
    modalContainer.innerHTML = `
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop" onclick="App.closeModal(event)">
        <div class="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-slate-200 relative" onclick="event.stopPropagation()">
          <button onclick="App.closeModal()" class="absolute top-4 right-4 text-slate-400 hover:text-slate-700 text-lg">✕</button>
          
          <span class="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-md uppercase">AEO Decision Action</span>
          <h3 class="text-xl font-black text-slate-900 mt-2 mb-1">Verify Recommendation for ${cropName}</h3>
          <p class="text-xs text-slate-500 mb-4">Farmer: ${farmerId}</p>

          <form onsubmit="App.submitAeoReview(event, '${farmerId}', '${cropId}', '${cropName}')" class="space-y-4 text-xs">
            <div>
              <label class="font-bold text-slate-700 block mb-1">AEO Verification Decision *</label>
              <select id="reviewStatusSelect" class="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 font-bold text-slate-800">
                <option value="Approved">✓ Approve AI Recommendation (Verified for Local Soil)</option>
                <option value="Modified">✏️ Modify (Add Agronomic Conditions)</option>
                <option value="Rejected">✕ Reject (High Disease Risk / Water Constraints)</option>
              </select>
            </div>

            <div>
              <label class="font-bold text-slate-700 block mb-1">Official Agronomist Notes *</label>
              <textarea id="reviewNotesInput" rows="3" required placeholder="e.g. Agronomically verified for red sandy tract. Recommend installing pheromone traps at 45 DAS." class="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-emerald-600 focus:outline-none"></textarea>
            </div>

            <div>
              <label class="font-bold text-slate-700 block mb-1">Signing Officer Name</label>
              <input type="text" id="reviewOfficerInput" value="Officer K. Surekha (AEO Warangal)" class="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs font-semibold">
            </div>

            <div class="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
              <button type="button" onclick="App.closeModal()" class="px-4 py-2 rounded-xl text-slate-600 font-semibold">Cancel</button>
              <button type="submit" class="bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-5 py-2.5 rounded-xl shadow">
                Save & Stamp Recommendation
              </button>
            </div>
          </form>
        </div>
      </div>
    `;
  },

  async submitAeoReview(e, farmerId, cropId, cropName) {
    e.preventDefault();
    const status = document.getElementById('reviewStatusSelect').value;
    const notes = document.getElementById('reviewNotesInput').value;
    const officer = document.getElementById('reviewOfficerInput').value;

    await API.submitAeoReview({
      farmer_id: farmerId,
      crop_id: cropId,
      crop_name: cropName,
      status: status,
      aeo_notes: notes,
      reviewed_by: officer
    });

    localizedAlert(`Recommendation updated! Official status marked as '${status}'.`);
    App.closeModal();
    await App.renderCurrentView();
  },

  openPublishAdvisoryModal() {
    const modalContainer = document.getElementById('modalContainer');
    modalContainer.innerHTML = `
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop" onclick="App.closeModal(event)">
        <div class="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-slate-200 relative" onclick="event.stopPropagation()">
          <button onclick="App.closeModal()" class="absolute top-4 right-4 text-slate-400 hover:text-slate-700 text-lg">✕</button>
          
          <span class="bg-amber-100 text-amber-900 text-[10px] font-bold px-2 py-0.5 rounded-md uppercase">Village Broadcast</span>
          <h3 class="text-xl font-black text-slate-900 mt-2 mb-4">Publish Local Agricultural Advisory</h3>

          <form onsubmit="App.submitBroadcastAdvisory(event)" class="space-y-4 text-xs">
            <div>
              <label class="font-bold text-slate-700 block mb-1">Target Village *</label>
              <select id="advVillageSelect" class="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-slate-800">
                <option value="VIL-001">Geesugonda (All Farmers)</option>
                <option value="VIL-002">Duggondi</option>
                <option value="VIL-003">Parvathagiri</option>
                <option value="ALL">Entire Warangal Rural Circle</option>
              </select>
            </div>

            <div>
              <label class="font-bold text-slate-700 block mb-1">Target Crop Focus *</label>
              <input type="text" id="advCropFocus" required value="Cotton & Red Gram" class="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs">
            </div>

            <div>
              <label class="font-bold text-slate-700 block mb-1">Advisory Headline *</label>
              <input type="text" id="advHeadline" required placeholder="e.g. Pre-Monsoon Drainage Advisory" class="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs">
            </div>

            <div>
              <label class="font-bold text-slate-700 block mb-1">Advisory Message Content *</label>
              <textarea id="advContent" rows="3" required placeholder="Detailed agronomic guidance..." class="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs"></textarea>
            </div>

            <div class="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
              <button type="button" onclick="App.closeModal()" class="px-4 py-2 rounded-xl text-slate-600 font-semibold">Cancel</button>
              <button type="submit" class="bg-amber-500 hover:bg-amber-600 text-amber-950 font-bold px-5 py-2.5 rounded-xl shadow">
                Broadcast Advisory Now
              </button>
            </div>
          </form>
        </div>
      </div>
    `;
  },

  async submitBroadcastAdvisory(e) {
    e.preventDefault();
    const vid = document.getElementById('advVillageSelect').value;
    const crop = document.getElementById('advCropFocus').value;
    const headline = document.getElementById('advHeadline').value;
    const content = document.getElementById('advContent').value;

    await API.publishAdvisory({
      aeo_id: 'AEO-001',
      aeo_name: 'K. Surekha (AEO Warangal)',
      village_id: vid,
      village_name: 'Geesugonda',
      crop_focus: crop,
      headline: headline,
      content: content,
      severity: 'High'
    });

    localizedAlert("Advisory published and pushed to village notification board!");
    App.closeModal();
    await App.renderCurrentView();
  },

  openResolveQueryModal(queryId, farmerName, subject) {
    const modalContainer = document.getElementById('modalContainer');
    modalContainer.innerHTML = `
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop" onclick="App.closeModal(event)">
        <div class="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-slate-200 relative" onclick="event.stopPropagation()">
          <button onclick="App.closeModal()" class="absolute top-4 right-4 text-slate-400 hover:text-slate-700 text-lg">✕</button>
          
          <h3 class="text-lg font-black text-slate-900 mb-1">Reply to Farmer Query</h3>
          <p class="text-xs text-slate-500 mb-3">Farmer: <b>${farmerName}</b> | Issue: <i>"${subject}"</i></p>

          <form onsubmit="App.submitResolveQuery(event, '${queryId}')" class="space-y-3 text-xs">
            <div>
              <label class="font-bold text-slate-700 block mb-1">Official Agronomic Response *</label>
              <textarea id="queryResponseText" rows="4" required placeholder="Write actionable guidance (e.g. Spray 5% neem extract and monitor sticky traps)..." class="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs"></textarea>
            </div>
            <div class="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
              <button type="button" onclick="App.closeModal()" class="px-4 py-2 rounded-xl text-slate-600 font-semibold">Cancel</button>
              <button type="submit" class="bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-5 py-2 rounded-xl shadow">
                Send Response & Mark Resolved
              </button>
            </div>
          </form>
        </div>
      </div>
    `;
  },

  async submitResolveQuery(e, queryId) {
    e.preventDefault();
    const resp = document.getElementById('queryResponseText').value;
    await API.resolveQuery(queryId, resp);
    localizedAlert("Response dispatched to farmer!");
    App.closeModal();
    await App.renderCurrentView();
  },

  // ==========================================
  // 10. ADMIN CONSOLE & SYSTEM METRICS
  // ==========================================
  async renderAdminPortalView() {
    const metrics = await API.getAdminMetrics();
    const villageData = await API.getAdminVillages();

    return `
      <div>
        <div class="flex items-center justify-between mb-6">
          <div>
            <h3 class="text-2xl font-black text-slate-900 flex items-center space-x-2">
              <span>🏛️</span>
              <span>${t('nav_admin')}</span>
            </h3>
            <p class="text-xs text-slate-500">System oversight, village agricultural intelligence, and master commodity data management.</p>
          </div>
          <span class="bg-emerald-100 text-emerald-900 text-xs font-bold px-3 py-1 rounded-full">
            ${metrics.system_status}
          </span>
        </div>

        <!-- Metric Cards -->
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <span class="text-xs font-bold text-slate-400 uppercase">Total Farmers Enrolled</span>
            <div class="text-3xl font-black text-slate-900 mt-2">${metrics.total_farmers}</div>
            <span class="text-[11px] text-emerald-700 font-semibold">${metrics.total_cultivated_acres} Total Acres</span>
          </div>

          <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <span class="text-xs font-bold text-slate-400 uppercase">AEO Officers Active</span>
            <div class="text-3xl font-black text-slate-900 mt-2">${metrics.total_aeos}</div>
            <span class="text-[11px] text-slate-500">Coverage across 6 Circles</span>
          </div>

          <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <span class="text-xs font-bold text-slate-400 uppercase">Monitored APMC Mandis</span>
            <div class="text-3xl font-black text-slate-900 mt-2">${metrics.total_mandis_monitored}</div>
            <span class="text-[11px] text-emerald-700 font-semibold">100% Active Arbitrage</span>
          </div>

          <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <span class="text-xs font-bold text-slate-400 uppercase">Government Schemes</span>
            <div class="text-3xl font-black text-slate-900 mt-2">${metrics.total_government_schemes}</div>
            <span class="text-[11px] text-slate-500">Central & State Indexed</span>
          </div>
        </div>

        <!-- Village Agricultural Intelligence Table -->
        <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 mb-8">
          <h4 class="text-sm font-black text-slate-900 uppercase tracking-wide mb-3 flex items-center space-x-2">
            <span>🏘️</span>
            <span>Village Agricultural Command Registry</span>
          </h4>

          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead class="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
                <tr>
                  <th class="p-3">Village & District</th>
                  <th class="p-3">Total Area</th>
                  <th class="p-3">Farmers</th>
                  <th class="p-3">Predominant Soil</th>
                  <th class="p-3">Groundwater Status</th>
                  <th class="p-3">Major Crops</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                ${villageData.villages.map(v => `
                  <tr>
                    <td class="p-3">
                      <b class="text-slate-900">${v.name}</b>
                      <span class="block text-[10px] text-slate-400">${v.district}, ${v.state}</span>
                    </td>
                    <td class="p-3 font-semibold text-slate-800">${v.total_area_acres} ac</td>
                    <td class="p-3 text-slate-700">${v.farmers_count}</td>
                    <td class="p-3 text-slate-700">${v.predominant_soil}</td>
                    <td class="p-3 font-semibold ${v.groundwater_status.includes('Critical') ? 'text-red-600' : 'text-slate-800'}">
                      ${v.groundwater_status}
                    </td>
                    <td class="p-3 text-slate-700">
                      ${v.major_crops.join(', ')}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Mandi Spot Price Simulation -->
        <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <h4 class="text-sm font-black text-slate-900 uppercase tracking-wide mb-2 flex items-center space-x-2">
            <span>⚙️</span>
            <span>APMC Mandi Price Scenario Tool</span>
          </h4>
          <p class="text-xs text-slate-500 mb-4">Update a mandi price to review its effect on market comparisons.</p>

          <form onsubmit="App.submitPriceUpdate(event)" class="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
            <div>
              <label class="font-bold text-slate-700 block mb-1">Mandi Hub</label>
              <select id="updateMandiSelect" class="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5">
                <option value="MANDI-001">Warangal Enumamula Mandi</option>
                <option value="MANDI-002">Suryapet APMC</option>
                <option value="MANDI-004">Guntur Mirchi Yard</option>
              </select>
            </div>
            <div>
              <label class="font-bold text-slate-700 block mb-1">Commodity</label>
              <select id="updateCommSelect" class="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5">
                <option value="Cotton">Cotton</option>
                <option value="Paddy (Rice)">Paddy (Rice)</option>
                <option value="Red Gram (Tur / Arhar)">Red Gram (Tur / Arhar)</option>
                <option value="Chilli">Chilli</option>
              </select>
            </div>
            <div>
              <label class="font-bold text-slate-700 block mb-1">New Modal Price (₹/q)</label>
              <input type="number" id="updatePriceInput" value="8150" class="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 font-bold">
            </div>
            <div class="flex items-end">
              <button type="submit" class="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-bold p-2.5 rounded-xl shadow transition">
                Update Price
              </button>
            </div>
          </form>
        </div>
      </div>
    `;
  },

  async submitPriceUpdate(e) {
    e.preventDefault();
    const mandiId = document.getElementById('updateMandiSelect').value;
    const comm = document.getElementById('updateCommSelect').value;
    const price = parseFloat(document.getElementById('updatePriceInput').value);

    await API.updateMarketPrice(mandiId, comm, price);
    localizedAlert(`Spot price for ${comm} updated to ₹${price}/q. Market comparisons have been refreshed.`);
    await App.renderCurrentView();
  },

  // Modal helpers
  openExplainabilityModal(cropId) {
    const rec = window.appState.recommendations.find(r => r.crop_id === cropId);
    if (!rec) return;

    const modalContainer = document.getElementById('modalContainer');
    modalContainer.innerHTML = `
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop" onclick="App.closeModal(event)">
        <div class="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-slate-200 relative" onclick="event.stopPropagation()">
          <button onclick="App.closeModal()" class="absolute top-4 right-4 text-slate-400 hover:text-slate-700 text-lg">✕</button>
          
          <span class="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-md uppercase">Explainability Breakdown</span>
          <h3 class="text-xl font-black text-slate-900 mt-2 mb-2">Why was ${rec.crop_name} recommended?</h3>
          <p class="text-xs text-slate-500 mb-4">Overall Suitability Score: <b class="text-emerald-700 text-sm">${rec.suitability_score}%</b></p>

          <div class="space-y-4 text-xs">
            <div class="bg-emerald-50/70 p-4 rounded-xl border border-emerald-200">
              <span class="font-bold text-emerald-950 uppercase block mb-2">Top Compatibility Factors:</span>
              <ul class="space-y-1.5 text-emerald-900">
                ${rec.reasons.map(r => `<li class="flex items-start space-x-2"><span class="font-bold">✓</span><span>${r.replace('✓ ', '')}</span></li>`).join('')}
              </ul>
            </div>

            <div class="bg-amber-50 p-4 rounded-xl border border-amber-200">
              <span class="font-bold text-amber-950 uppercase block mb-2">Risk Considerations & Caveats:</span>
              <ul class="space-y-1.5 text-amber-900">
                ${rec.risk_caveats.map(c => `<li class="flex items-start space-x-2"><span class="font-bold">⚠</span><span>${c.replace('⚠ ', '')}</span></li>`).join('')}
              </ul>
            </div>

            <div class="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span class="font-bold text-slate-800 block text-[11px] mb-1">AEO Field Validation:</span>
              <p class="text-slate-600 text-[11px]">${rec.aeo_verification.officer_notes}</p>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  openSimulatorWithCrop(cropId) {
    window.appState.setTab('simulator');
  },

  closeModal(e) {
    const modalContainer = document.getElementById('modalContainer');
    if (modalContainer) modalContainer.innerHTML = '';
  },

  // ==========================================
  // CALENDAR, LIFECYCLE, HARVEST
  // ==========================================
  async renderCalendarView() {
    const state = window.appState;
    const calendar = await API.getFarmingCalendar(state.currentFarmerId);
    return `
    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <h3 class="text-xl font-black text-slate-900 mb-4 flex items-center space-x-2">
            <span>📅</span><span>Personalized Farming Calendar</span>
        </h3>
        <div class="space-y-3">
            ${calendar.map(day => `
            <div class="flex items-start space-x-4 p-4 rounded-xl border ${day.status === 'Completed' ? 'bg-emerald-50 border-emerald-200' : 'bg-slate-50 border-slate-200'}">
                <div class="flex-shrink-0 w-16 text-center">
                    <div class="text-xs font-bold text-slate-500">Day ${day.days_after_sowing}</div>
                    <div class="text-sm font-black text-slate-900">${day.date.split('-')[2]}/${day.date.split('-')[1]}</div>
                </div>
                <div class="flex-1">
                    <h4 class="font-bold text-slate-900">${day.activity}</h4>
                    <p class="text-xs text-slate-600 mt-1">${day.description}</p>
                </div>
                <span class="px-2 py-1 rounded-full text-[10px] font-bold ${day.status === 'Completed' ? 'bg-emerald-200 text-emerald-800' : 'bg-amber-200 text-amber-800'}">
                    ${day.status}
                </span>
            </div>
            `).join('')}
        </div>
    </div>`;
  },

  async renderLifecycleView() {
    const state = window.appState;
    const tracker = await API.getLifecycleTracker(state.currentFarmerId);
    return `
    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <h3 class="text-xl font-black text-slate-900 mb-6 flex items-center space-x-2">
            <span>🌱</span><span>Crop Lifecycle Tracker: ${tracker.crop_name}</span>
        </h3>
        
        <div class="mb-8">
            <div class="flex justify-between text-xs font-bold text-slate-700 mb-2">
                <span>Current Stage: ${tracker.current_stage}</span>
                <span>${tracker.progress_percent}% Complete</span>
            </div>
            <div class="w-full bg-slate-200 rounded-full h-4 overflow-hidden">
                <div class="bg-emerald-600 h-4 rounded-full transition-all duration-500" style="width: ${tracker.progress_percent}%"></div>
            </div>
            <p class="text-xs text-slate-500 mt-2">Next Milestone: <b>${tracker.next_milestone}</b> (Day ${tracker.days_since_sowing + 15})</p>
        </div>

        <div class="grid grid-cols-5 gap-2 text-center text-xs">
            ${['Sowing', 'Vegetative', 'Flowering', 'Maturation', 'Harvest'].map((stage, i) => {
                const isActive = i * 20 <= tracker.progress_percent;
                return `
                <div class="p-3 rounded-xl border ${isActive ? 'bg-emerald-100 border-emerald-300 text-emerald-900 font-bold' : 'bg-slate-50 border-slate-200 text-slate-400'}">
                    <div class="text-lg mb-1">${['🌱', '🌿', '🌸', '🟡', '🌾'][i]}</div>
                    <div>${stage}</div>
                </div>`;
            }).join('')}
        </div>
    </div>`;
  },

  async renderHarvestView() {
    const state = window.appState;
    const history = await API.getHarvestHistory(state.currentFarmerId);
    return `
    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <h3 class="text-xl font-black text-slate-900 mb-4 flex items-center space-x-2">
            <span>🌾</span><span>Harvest Management</span>
        </h3>
        
        <form onsubmit="App.submitHarvest(event)" class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8 p-4 bg-slate-50 rounded-xl border border-slate-200">
            <input type="text" name="crop_name" value="${state.farmerProfile.current_crop}" required class="p-2 border rounded-lg text-sm" placeholder="Crop Name">
            <input type="number" step="0.1" name="expected_yield_quintals" required class="p-2 border rounded-lg text-sm" placeholder="Expected Yield (q)">
            <input type="number" step="0.1" name="actual_yield_quintals" required class="p-2 border rounded-lg text-sm" placeholder="Actual Yield (q)">
            <button type="submit" class="bg-emerald-700 text-white font-bold py-2 rounded-lg hover:bg-emerald-800 transition">Record Harvest</button>
        </form>

        <div class="overflow-x-auto">
            <table class="w-full text-left text-sm">
                <thead class="bg-slate-100 text-slate-700 font-bold">
                    <tr>
                        <th class="p-3">Date</th>
                        <th class="p-3">Crop</th>
                        <th class="p-3">Expected (q)</th>
                        <th class="p-3">Actual (q)</th>
                        <th class="p-3">Variance</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                    ${history.length === 0 ? '<tr><td colspan="5" class="p-4 text-center text-slate-400">No harvest records yet. Use the form above to record your first harvest.</td></tr>' : 
                    history.map(h => {
                        const variance = h.actual_yield_quintals - h.expected_yield_quintals;
                        const color = variance >= 0 ? 'text-emerald-700' : 'text-red-700';
                        return `
                        <tr>
                            <td class="p-3">${h.recorded_at.split('T')[0]}</td>
                            <td class="p-3 font-bold">${h.crop_name}</td>
                            <td class="p-3">${h.expected_yield_quintals}</td>
                            <td class="p-3">${h.actual_yield_quintals}</td>
                            <td class="p-3 font-bold ${color}">${variance > 0 ? '+' : ''}${variance.toFixed(1)} q</td>
                        </tr>`;
                    }).join('')}
                </tbody>
            </table>
        </div>
    </div>`;
  },

  async renderSatelliteView() {
    const data = await API.getNdviHistory(window.appState.currentFarmerId);
    if (!Array.isArray(data.ndvi_timeline)) {
      return `
        <div class="bg-red-50 rounded-2xl border border-red-200 p-5 text-sm text-red-800">
          ${data.detail || 'Unable to load satellite vegetation data.'}
        </div>
      `;
    }
    window.appState.satelliteData = data;

    const healthColor = data.health_status === 'Healthy'
      ? 'text-emerald-700'
      : data.health_status === 'Stressed'
        ? 'text-amber-600'
        : 'text-red-600';

    return `
      <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <div class="flex items-center justify-between mb-6 border-b border-slate-100 pb-4">
          <div>
            <h3 class="text-xl font-black text-slate-900 flex items-center space-x-2">
              <span>🛰️</span><span>Satellite Vegetation Monitor (NDVI)</span>
            </h3>
            <p class="text-xs text-slate-500 mt-1">Tracking ${data.crop} health in ${data.location} over the last 90 days.</p>
          </div>
          <div class="text-right">
            <span class="text-[10px] font-bold text-slate-400 uppercase block">Current NDVI</span>
            <span class="text-2xl font-black ${healthColor}">${Number(data.current_ndvi).toFixed(3)}</span>
            <span class="block text-xs font-bold ${healthColor}">${data.health_status}</span>
          </div>
        </div>

        <div class="h-80 w-full mb-6">
          <canvas id="ndviChart" aria-label="NDVI over the last 90 days" role="img"></canvas>
        </div>

        <div class="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs text-slate-600">
          <h4 class="font-bold text-slate-800 mb-2">📊 Understanding NDVI (Normalized Difference Vegetation Index):</h4>
          <ul class="space-y-1.5">
            <li class="flex items-start space-x-2"><span class="font-bold text-emerald-600">0.6 - 1.0:</span><span>Dense, healthy vegetation. Peak photosynthetic activity.</span></li>
            <li class="flex items-start space-x-2"><span class="font-bold text-amber-600">0.2 - 0.5:</span><span>Moderate vegetation. Early growth stages or mild water stress.</span></li>
            <li class="flex items-start space-x-2"><span class="font-bold text-red-600">0.0 - 0.2:</span><span>Bare soil, senescing crops, or heavy cloud cover interference.</span></li>
          </ul>
          <p class="mt-3 text-[10px] text-slate-400 italic">${data.disclaimer}</p>
        </div>
      </div>
    `;
  },

  initNdviChart(ndviData = window.appState.satelliteData) {
    const canvas = document.getElementById('ndviChart');
    if (!canvas || !ndviData || !ndviData.ndvi_timeline.length) return;

    if (satelliteChartInstance) satelliteChartInstance.destroy();

    satelliteChartInstance = new Chart(canvas, {
      type: 'line',
      data: {
        labels: ndviData.ndvi_timeline.map(point => point.date),
        datasets: [{
          label: translateText('NDVI Value'),
          data: ndviData.ndvi_timeline.map(point => point.ndvi),
          borderColor: App.chartColor('--chart-green'),
          backgroundColor: App.chartColor('--chart-green-fill'),
          pointBackgroundColor: ndviData.ndvi_timeline.map(point => point.cloud_cover ? '#94a3b8' : App.chartColor('--chart-green')),
          pointRadius: 3,
          fill: true,
          tension: 0.4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            min: 0,
            max: 1,
            ticks: { stepSize: 0.2 },
            title: { display: true, text: translateText('NDVI (0–1)') }
          },
          x: {
            ticks: { maxTicksLimit: 10 }
          }
        },
        plugins: {
          tooltip: {
            callbacks: {
              label(context) {
                const isCloudy = ndviData.ndvi_timeline[context.dataIndex].cloud_cover;
                return `${translateText('NDVI: ')}${context.parsed.y} ${isCloudy ? translateText('(Cloud Cover)') : ''}`;
              }
            }
          }
        }
      }
    });
  },

  async submitHarvest(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    const payload = {
        farmer_id: window.appState.currentFarmerId,
        crop_name: formData.get('crop_name'),
        expected_yield_quintals: parseFloat(formData.get('expected_yield_quintals')),
        actual_yield_quintals: parseFloat(formData.get('actual_yield_quintals')),
        quality_grade: 'A',
        notes: ''
    };
    await API.saveHarvestRecord(payload);
    localizedAlert('Harvest recorded successfully!');
    await App.renderCurrentView();
  }
};

// Bootstrap app on DOMContentLoaded
window.addEventListener('DOMContentLoaded', () => {
  App.init();
});
