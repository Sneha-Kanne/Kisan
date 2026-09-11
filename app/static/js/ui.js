// UI Component Renderer for Kisan Credit
const UI = {
  // Navigation Bar with Role Switcher and Multilingual Dropdown
  renderNavbar() {
    const state = window.appState;
    const currentLang = state.currentLanguage;
    const currentRole = state.currentRole;

    return `
      <header class="bg-white border-b border-emerald-100 sticky top-0 z-50 shadow-sm">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="flex items-center justify-between h-16">
            
            <!-- Logo & Brand -->
            <div class="flex items-center space-x-3 cursor-pointer" onclick="window.appState.setTab('home')">
              <div class="w-10 h-10 rounded-xl bg-emerald-700 flex items-center justify-center text-white font-bold text-xl shadow-md">
                🌾
              </div>
              <div>
                <div class="flex items-center space-x-2">
                  <span class="font-extrabold text-xl text-emerald-950 tracking-tight">${t('app_title')}</span>
                  <span class="bg-emerald-100 text-emerald-800 text-xs font-semibold px-2 py-0.5 rounded-full">GovAgri AI</span>
                </div>
                <p class="text-xs text-slate-500 font-medium hidden sm:block">${t('tagline')}</p>
              </div>
            </div>

            <!-- Role & Controls Switcher -->
            <div class="flex items-center space-x-3">
              
              <!-- Role Switcher Pills -->
              <div class="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-medium">
                <button onclick="window.appState.setRole('FARMER')" class="px-2.5 py-1.5 rounded-lg transition-all ${currentRole === 'FARMER' ? 'bg-emerald-700 text-white font-semibold shadow-sm' : 'text-slate-600 hover:text-slate-900'}">
                  👨‍🌾 ${t('role_farmer')}
                </button>
                <button onclick="window.appState.setRole('AEO')" class="px-2.5 py-1.5 rounded-lg transition-all ${currentRole === 'AEO' ? 'bg-emerald-700 text-white font-semibold shadow-sm' : 'text-slate-600 hover:text-slate-900'}">
                  📋 ${t('role_aeo')}
                </button>
                <button onclick="window.appState.setRole('ADMIN')" class="px-2.5 py-1.5 rounded-lg transition-all ${currentRole === 'ADMIN' ? 'bg-emerald-700 text-white font-semibold shadow-sm' : 'text-slate-600 hover:text-slate-900'}">
                  🏛️ ${t('role_admin')}
                </button>
              </div>

              <!-- Language Selector -->
              <div class="relative">
                <select id="langSelector" onchange="window.appState.setLanguage(this.value)" class="bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-emerald-600">
                  <option value="English" ${currentLang === 'English' ? 'selected' : ''}>🇬🇧 English</option>
                  <option value="Hindi" ${currentLang === 'Hindi' ? 'selected' : ''}>🇮🇳 हिंदी (Hindi)</option>
                  <option value="Telugu" ${currentLang === 'Telugu' ? 'selected' : ''}>🇮🇳 తెలుగు (Telugu)</option>
                </select>
              </div>

              <!-- Farmer Switcher Dropdown (Visible only in Farmer mode) -->
              ${currentRole === 'FARMER' ? `
                <select id="farmerSelector" onchange="window.appState.setFarmer(this.value)" class="hidden md:block bg-white border border-slate-300 text-slate-700 text-xs font-medium rounded-lg px-2 py-1.5">
                  <option value="FARMER-001" ${state.currentFarmerId === 'FARMER-001' ? 'selected' : ''}>Ramesh Patel (Warangal, TS)</option>
                  <option value="FARMER-002" ${state.currentFarmerId === 'FARMER-002' ? 'selected' : ''}>Venkat Rao (Guntur, AP)</option>
                  <option value="FARMER-003" ${state.currentFarmerId === 'FARMER-003' ? 'selected' : ''}>Ananya Patil (Solapur, MH)</option>
                </select>
              ` : ''}

            </div>
          </div>
        </div>

        <!-- Clarification Banner -->
        <div class="bg-amber-50 border-t border-b border-amber-200 py-1 px-4 text-center">
          <p class="text-xs text-amber-900 font-medium">
            <span class="font-bold">⚠️ ${t('not_banking_note')}</span>
          </p>
        </div>
      </header>
    `;
  },

  // Secondary Subnav Tabs for Farmer View
  renderFarmerSubnav() {
    const active = window.appState.activeTab;
    const tabs = [
      { id: 'dashboard', label: t('nav_dashboard'), icon: '🌾' },
      { id: 'simulator', label: t('nav_simulator'), icon: '📊' },
      { id: 'markets', label: t('nav_markets'), icon: '🏪' },
      { id: 'inputs', label: t('nav_inputs'), icon: '🧪' },
      { id: 'health', label: t('nav_health'), icon: '🩺' },
      { id: 'schemes', label: t('nav_schemes'), icon: '📜' },
      { id: 'advisor', label: t('nav_advisor'), icon: '🤖' },
      { id: 'onboard', label: t('nav_onboard'), icon: '➕' }
    ];

    return `
      <div class="bg-white border-b border-slate-200 overflow-x-auto shadow-sm">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="flex space-x-2 py-2">
            ${tabs.map(tab => `
              <button onclick="window.appState.setTab('${tab.id}')" class="whitespace-nowrap px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-all ${active === tab.id ? 'bg-emerald-700 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'}">
                <span>${tab.icon}</span>
                <span>${tab.label}</span>
              </button>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  },

  // Farmer Profile Header Card
  renderFarmerHeaderCard(farmer) {
    if (!farmer) return '';
    return `
      <div class="bg-gradient-to-r from-emerald-800 to-green-900 rounded-2xl p-5 text-white shadow-md mb-6">
        <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div class="flex items-start space-x-4">
            <div class="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center text-3xl border border-white/20">
              👨‍🌾
            </div>
            <div>
              <div class="flex items-center space-x-3">
                <h2 class="text-xl font-bold">${farmer.name}</h2>
                <span class="bg-emerald-500/30 text-emerald-100 text-xs px-2.5 py-0.5 rounded-full border border-emerald-400/40">
                  ${farmer.id}
                </span>
                <span class="bg-amber-400 text-amber-950 font-bold text-xs px-2 py-0.5 rounded-md">
                  ${farmer.farming_season} Season
                </span>
              </div>
              <p class="text-xs text-emerald-200 mt-1">
                📍 ${farmer.village}, ${farmer.district}, ${farmer.state} | 📱 ${farmer.mobile}
              </p>
              <div class="flex flex-wrap gap-2 mt-2">
                <span class="bg-white/15 text-xs px-2.5 py-1 rounded-lg">🌱 Land: <b>${farmer.land_area_acres} Acres</b></span>
                <span class="bg-white/15 text-xs px-2.5 py-1 rounded-lg">🏜️ Soil: <b>${farmer.soil_type} (pH ${farmer.soil_ph})</b></span>
                <span class="bg-white/15 text-xs px-2.5 py-1 rounded-lg">💧 Irrigation: <b>${farmer.irrigation_type}</b></span>
                <span class="bg-white/15 text-xs px-2.5 py-1 rounded-lg">🌾 Current: <b>${farmer.current_crop}</b></span>
              </div>
            </div>
          </div>
          
          <div class="bg-white/10 p-3 rounded-xl border border-white/20 flex items-center space-x-3">
            <div class="text-right">
              <span class="text-xs text-emerald-200 uppercase font-semibold">Farm Risk Score</span>
              <div class="text-2xl font-black text-emerald-300">28<span class="text-xs font-normal text-white">/100</span></div>
              <span class="text-xs text-emerald-300 font-semibold">✓ Low Risk State</span>
            </div>
            <button onclick="window.appState.setTab('advisor')" class="bg-white text-emerald-900 font-bold text-xs px-3.5 py-2.5 rounded-xl shadow hover:bg-emerald-50 transition">
              💬 Ask AI Advisor
            </button>
          </div>
        </div>
      </div>
    `;
  },

  // Public Landing Page
  renderLandingPage() {
    return `
      <div class="py-8">
        <!-- Hero Section -->
        <div class="relative overflow-hidden bg-gradient-to-b from-emerald-900 via-emerald-800 to-green-950 rounded-3xl p-8 sm:p-12 text-white shadow-xl mb-12">
          <div class="max-w-3xl relative z-10">
            <span class="bg-emerald-400 text-emerald-950 font-extrabold text-xs px-3 py-1 rounded-full uppercase tracking-wider">
              Rural Agri Decision Support Platform
            </span>
            <h1 class="text-3xl sm:text-5xl font-black tracking-tight mt-4 mb-4">
              Kisan Credit
            </h1>
            <p class="text-xl sm:text-2xl text-emerald-200 font-medium mb-6">
              "${t('tagline')}"
            </p>
            <p class="text-sm sm:text-base text-emerald-100 leading-relaxed mb-8">
              Empowering small and marginal farmers across India with localized Agricultural Extension Officer (AEO) intelligence,
              explainable crop selection, dynamic farm outcome simulation, transport-adjusted mandi realization, and direct scheme navigation.
            </p>
            <div class="flex flex-wrap gap-4">
              <button onclick="window.appState.setRole('FARMER')" class="bg-white text-emerald-900 font-bold px-6 py-3 rounded-xl shadow-lg hover:bg-emerald-50 transition text-sm flex items-center space-x-2">
                <span>🌾 Launch Farmer Dashboard</span>
              </button>
              <button onclick="window.appState.setRole('AEO')" class="bg-emerald-700/80 hover:bg-emerald-600 text-white font-bold px-6 py-3 rounded-xl border border-emerald-400/30 transition text-sm flex items-center space-x-2">
                <span>👨‍🌾 Open AEO Command Portal</span>
              </button>
              <button onclick="window.appState.setTab('onboard')" class="bg-amber-500 hover:bg-amber-400 text-amber-950 font-bold px-6 py-3 rounded-xl shadow transition text-sm flex items-center space-x-2">
                <span>📝 Onboard New Farmer</span>
              </button>
            </div>
          </div>
        </div>

        <!-- Problem vs Solution Matrix -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
          <div class="bg-white rounded-2xl p-6 border border-red-100 shadow-sm">
            <div class="flex items-center space-x-2 text-red-700 font-bold text-lg mb-3">
              <span>⚠️</span>
              <h3>The Core Challenge for Rural Farmers</h3>
            </div>
            <ul class="space-y-3 text-xs sm:text-sm text-slate-600">
              <li class="flex items-start space-x-2">
                <span class="text-red-500 font-bold">✕</span>
                <span><b>Fragmented Information:</b> Sowing and input purchasing are dictated by hearsay rather than soil tests and rainfall forecasts.</span>
              </li>
              <li class="flex items-start space-x-2">
                <span class="text-red-500 font-bold">✕</span>
                <span><b>AEO Knowledge Gap:</b> Agricultural Extension Officers have invaluable localized agronomic knowledge, but cannot physically visit every marginal farmer in real-time.</span>
              </li>
              <li class="flex items-start space-x-2">
                <span class="text-red-500 font-bold">✕</span>
                <span><b>Mandi Middlemen & Distress Sales:</b> Farmers lack net freight calculation, taking crops to whichever mandi is closest without comparing net pocket return.</span>
              </li>
            </ul>
          </div>

          <div class="bg-emerald-50/70 rounded-2xl p-6 border border-emerald-200 shadow-sm">
            <div class="flex items-center space-x-2 text-emerald-900 font-bold text-lg mb-3">
              <span>✓</span>
              <h3>The Kisan Credit Decision Ecosystem</h3>
            </div>
            <ul class="space-y-3 text-xs sm:text-sm text-slate-700">
              <li class="flex items-start space-x-2">
                <span class="text-emerald-600 font-bold">✓</span>
                <span><b>Explainable AI Crop Recommendations:</b> Multi-criteria matching with explicit "Why this crop?" pros and risk caveats.</span>
              </li>
              <li class="flex items-start space-x-2">
                <span class="text-emerald-600 font-bold">✓</span>
                <span><b>Farmer ↔ AEO ↔ Village Connection:</b> AEO reviews and officially stamps AI recommendations, broadcasts emergency weather advisories, and resolves pest queries.</span>
              </li>
              <li class="flex items-start space-x-2">
                <span class="text-emerald-600 font-bold">✓</span>
                <span><b>Distance-Decay Market Arbitrage:</b> Recommends "Where should I sell?" factoring in actual road haulage freight and mandi modal prices.</span>
              </li>
            </ul>
          </div>
        </div>

        <!-- Ecosystem Flow Diagram -->
        <div class="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm mb-12">
          <h3 class="font-bold text-slate-900 text-lg mb-4 text-center">Localized Agricultural Decision Workflow</h3>
          <div class="grid grid-cols-2 md:grid-cols-6 gap-3 text-center text-xs font-semibold">
            <div class="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div class="text-2xl mb-1">👨‍🌾</div>
              <div>Farmer Profile & Soil</div>
            </div>
            <div class="p-3 bg-emerald-50 rounded-xl border border-emerald-200">
              <div class="text-2xl mb-1">🤖</div>
              <div>AI Decision Engine</div>
            </div>
            <div class="p-3 bg-emerald-100 rounded-xl border border-emerald-300">
              <div class="text-2xl mb-1">🌾</div>
              <div>Crop Suitability & ROI</div>
            </div>
            <div class="p-3 bg-amber-50 rounded-xl border border-amber-200">
              <div class="text-2xl mb-1">👨‍🔬</div>
              <div>AEO Field Validation</div>
            </div>
            <div class="p-3 bg-sky-50 rounded-xl border border-sky-200">
              <div class="text-2xl mb-1">🏪</div>
              <div>Market Arbitrage</div>
            </div>
            <div class="p-3 bg-green-50 rounded-xl border border-green-200">
              <div class="text-2xl mb-1">💰</div>
              <div>Max Net Realization</div>
            </div>
          </div>
        </div>
      </div>
    `;
  }
};
