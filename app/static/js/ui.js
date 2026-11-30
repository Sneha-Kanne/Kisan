// UI Component Renderer for Kisan
const UI = {
  // Navigation Bar with Role Switcher and Multilingual Dropdown
  renderNavbar() {
    const state = window.appState;
    const currentLang = state.currentLanguage;
    const currentRole = state.currentRole;
    const themeAction = state.theme === 'dark' ? t('theme_light') : t('theme_dark');

    return `
      <header class="bg-white border-b border-emerald-100 sticky top-0 z-50 shadow-sm">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="flex items-center justify-between h-16">
            
            <!-- Logo & Brand -->
            <div class="flex items-center space-x-3 cursor-pointer" onclick="window.appState.setTab('home')">
              <img src="/static/images/kisan-logo.png?v=4" alt="Kisan leaf and wheat logo" class="w-10 h-10 object-contain drop-shadow-sm">
              <div>
                <div class="flex items-center space-x-2">
                  <span class="font-extrabold text-xl text-emerald-950 tracking-tight">${t('app_title')}</span>
                </div>
                <p class="text-xs text-slate-500 font-medium hidden sm:block">${t('tagline')}</p>
              </div>
            </div>

            <!-- Role & Controls Switcher -->
            <div class="flex items-center space-x-3">
              
              <!-- Workspace Switcher -->
              <div class="flex items-center gap-2">
                <span class="hidden md:inline text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5">
                  ${currentRole === 'FARMER' ? '👨‍🌾 Farmer' : currentRole === 'AEO' ? '📋 AEO' : '🏛️ Admin'} workspace
                </span>
                <button onclick="window.appState.switchWorkspace()" class="px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-600 border border-slate-200 hover:bg-slate-100 transition">
                  ⇄ Switch workspace
                </button>
              </div>

              <!-- Language Selector -->
              <div class="relative">
                <select id="langSelector" onchange="window.appState.setLanguage(this.value)" class="bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-emerald-600">
                  <option value="English" ${currentLang === 'English' ? 'selected' : ''}>🇬🇧 ${t('language_english')}</option>
                  <option value="Hindi" ${currentLang === 'Hindi' ? 'selected' : ''}>🇮🇳 ${t('language_hindi')}</option>
                  <option value="Telugu" ${currentLang === 'Telugu' ? 'selected' : ''}>🇮🇳 ${t('language_telugu')}</option>
                </select>
              </div>

              <button type="button" onclick="window.appState.toggleTheme()" aria-label="${themeAction}" title="${themeAction}" class="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-200">
                <span aria-hidden="true">${state.theme === 'dark' ? '☀️' : '🌙'}</span>
                <span class="hidden lg:inline">${themeAction}</span>
              </button>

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

      </header>
    `;
  },

  // Portal chooser shown before entering a workspace
  renderPortalChooser() {
    return `
      <main class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div class="text-center mb-8">
          <h2 class="text-3xl font-black text-slate-900">Choose your workspace</h2>
          <p class="text-sm text-slate-500 mt-2">Select the portal you want to use. You can switch workspaces any time.</p>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
          <button onclick="window.appState.enterSection('FARMER')" class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 text-left hover:shadow-md hover:border-emerald-300 transition">
            <div class="text-4xl mb-3">👨‍🌾</div>
            <h3 class="text-xl font-black text-slate-900">Farmer</h3>
            <p class="text-sm text-slate-500 mt-2">Recommendations, simulator, markets, inputs, health, schemes, advisor, and farm records.</p>
          </button>
          <button onclick="window.appState.enterSection('AEO')" class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 text-left hover:shadow-md hover:border-emerald-300 transition">
            <div class="text-4xl mb-3">📋</div>
            <h3 class="text-xl font-black text-slate-900">AEO</h3>
            <p class="text-sm text-slate-500 mt-2">Village dashboard, recommendation reviews, advisories, and farmer queries.</p>
          </button>
          <button onclick="window.appState.enterSection('ADMIN')" class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 text-left hover:shadow-md hover:border-emerald-300 transition">
            <div class="text-4xl mb-3">🏛️</div>
            <h3 class="text-xl font-black text-slate-900">Admin</h3>
            <p class="text-sm text-slate-500 mt-2">Platform metrics, village registry, and market price updates.</p>
          </button>
        </div>
      </main>
    `;
  },

  // Secondary Subnav Tabs for Farmer View (grouped for easier scanning)
  renderFarmerSubnav() {
    const active = window.appState.activeTab;
    const groups = [
      {
        label: 'Overview',
        tabs: [
          { id: 'dashboard', label: t('nav_dashboard'), icon: '🏡' },
        ]
      },
      {
        label: 'Planning',
        tabs: [
          { id: 'simulator', label: t('nav_simulator'), icon: '📊' },
          { id: 'calendar', label: t('nav_calendar'), icon: '📅' },
          { id: 'lifecycle', label: t('nav_lifecycle'), icon: '🌱' },
        ]
      },
      {
        label: 'Market & Inputs',
        tabs: [
          { id: 'markets', label: t('nav_markets'), icon: '🏪' },
          { id: 'financials', label: t('nav_financials'), icon: '💰' },
          { id: 'inputs', label: t('nav_inputs'), icon: '🧪' },
        ]
      },
      {
        label: 'Protection',
        tabs: [
          { id: 'health', label: t('nav_health'), icon: '🩺' },
          { id: 'schemes', label: t('nav_schemes'), icon: '📜' },
          { id: 'eligibility', label: t('nav_eligibility'), icon: '📋' },
        ]
      },
      {
        label: 'Records',
        tabs: [
          { id: 'harvest', label: t('nav_harvest'), icon: '🌾' },
          { id: 'satellite', label: t('nav_satellite'), icon: '🛰️' },
          { id: 'onboard', label: t('nav_onboard'), icon: '➕' },
        ]
      },
      {
        label: 'Support',
        tabs: [
          { id: 'advisor', label: t('nav_advisor'), icon: '🤖' },
        ]
      },
    ];

    return `
      <div class="bg-white border-b border-slate-200 overflow-x-auto shadow-sm">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="flex flex-col gap-2 py-2">
            ${groups.map(group => `
              <div class="flex items-center gap-2">
                <span class="w-24 shrink-0 text-[9px] font-extrabold text-slate-400 uppercase tracking-wider">${group.label}</span>
                <div class="flex flex-wrap gap-1">
                  ${group.tabs.map(tab => `
                    <button onclick="window.appState.setTab('${tab.id}')" class="whitespace-nowrap px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-all ${active === tab.id ? 'bg-emerald-700 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'}">
                      <span>${tab.icon}</span>
                      <span>${tab.label}</span>
                    </button>
                  `).join('')}
                </div>
              </div>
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
            <div class="flex items-center gap-4 mt-4 mb-4">
              <img src="/static/images/kisan-logo.png?v=4" alt="Kisan leaf and wheat logo" class="w-14 h-14 sm:w-16 sm:h-16 object-contain drop-shadow-lg">
              <h1 class="text-3xl sm:text-5xl font-black tracking-tight">Kisan</h1>
            </div>
            <p class="text-xl sm:text-2xl text-emerald-200 font-medium mb-6">
              "${t('tagline')}"
            </p>
            <p class="text-sm sm:text-base text-emerald-100 leading-relaxed mb-8">
              Agricultural information and planning tools for farmers, including crop recommendations, market comparisons, farm records, and government scheme guidance.
            </p>
            <div class="flex flex-wrap gap-4">
              <button onclick="window.appState.setRole('FARMER')" class="bg-white text-emerald-900 font-bold px-6 py-3 rounded-xl shadow-lg hover:bg-emerald-50 transition text-sm flex items-center space-x-2">
                <span>🌾 Farmer Dashboard</span>
              </button>
              <button onclick="window.appState.setRole('AEO')" class="bg-emerald-700/80 hover:bg-emerald-600 text-white font-bold px-6 py-3 rounded-xl border border-emerald-400/30 transition text-sm flex items-center space-x-2">
                <span>👨‍🌾 AEO Portal</span>
              </button>
              <button onclick="window.appState.setTab('onboard')" class="bg-amber-500 hover:bg-amber-400 text-amber-950 font-bold px-6 py-3 rounded-xl shadow transition text-sm flex items-center space-x-2">
                <span>📝 Farmer Registration</span>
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
              <h3>The Kisan Decision Ecosystem</h3>
            </div>
            <ul class="space-y-3 text-xs sm:text-sm text-slate-700">
              <li class="flex items-start space-x-2">
                <span class="text-emerald-600 font-bold">✓</span>
                <span><b>Explainable AI Crop Recommendations:</b> Multi-criteria matching with explicit "Why this crop?" pros and risk caveats.</span>
              </li>
              <li class="flex items-start space-x-2">
                <span class="text-emerald-600 font-bold">✓</span>
                <span><b>Farmer and AEO Services:</b> Agricultural Extension Officers can review recommendations, share local advisories, and respond to farmer queries.</span>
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
