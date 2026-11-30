const API = {
  async getRoles() {
    const res = await fetch('/api/auth/roles');
    return res.json();
  },

  async getFarmer(id) {
    const res = await fetch(`/api/farmers/${id}`);
    return res.json();
  },

  async getAllFarmers() {
    const res = await fetch('/api/farmers');
    return res.json();
  },

  async onboardFarmer(payload) {
    if (window.appState) window.appState.viewCache = {};
    const res = await fetch('/api/farmers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return res.json();
  },

  async getRecommendations(farmerId, params = {}) {
    const cleanParams = Object.fromEntries(Object.entries(params).filter(([_, v]) => v !== undefined && v !== null && v !== ''));
    const qs = new URLSearchParams(cleanParams).toString();
    const url = `/api/recommendations/${farmerId}${qs ? '?' + qs : ''}`;
    const res = await fetch(url);
    return res.json();
  },

  async runSimulation(payload) {
    if (window.appState) window.appState.viewCache = {};
    const res = await fetch('/api/simulation/simulate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return res.json();
  },

  async getMarketArbitrage(commodity, farmerId) {
    const res = await fetch(`/api/markets/arbitrage?commodity=${encodeURIComponent(commodity)}&farmer_id=${farmerId}`);
    return res.json();
  },

  async getMandis() {
    const res = await fetch('/api/markets/mandis');
    return res.json();
  },

  async getInputs(category = '') {
    const url = category && category !== 'All' ? `/api/inputs?category=${encodeURIComponent(category)}` : '/api/inputs';
    const res = await fetch(url);
    return res.json();
  },

  async getCropHealthRisk(farmerId) {
    const res = await fetch(`/api/crop-health/risk/${farmerId}`);
    return res.json();
  },

  async getDiseasePresets() {
    const res = await fetch('/api/crop-health/presets');
    return res.json();
  },

  async scanCropHealth(payload) {
    if (window.appState) window.appState.viewCache = {};
    const res = await fetch('/api/crop-health/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return res.json();
  },

  async getSchemes(category = '', state = '', landArea = '') {
    let url = '/api/schemes?';
    if (category && category !== 'All') url += `category=${encodeURIComponent(category)}&`;
    if (state) url += `state=${encodeURIComponent(state)}&`;
    if (landArea) url += `land_area=${landArea}&`;
    const res = await fetch(url);
    return res.json();
  },

  async getFinancialOverview(farmerId) {
    const res = await fetch(`/api/analytics/overview/${farmerId}`);
    return res.json();
  },

  async getBuyers(commodity) {
    const res = await fetch(`/api/analytics/buyers?commodity=${encodeURIComponent(commodity)}`);
    return res.json();
  },

  async recordSale(payload) {
    if (window.appState) window.appState.viewCache = {};
    const res = await fetch('/api/sales/record', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return res.json();
  },

  async getSalesHistory(farmerId) {
    const res = await fetch(`/api/sales/history/${farmerId}`);
    return res.json();
  },

  async checkSchemeEligibility(farmerId) {
    const res = await fetch(`/api/schemes-eligibility/check/${farmerId}`);
    return res.json();
  },

  async askAiAdvisor(farmerId, message, language = 'English') {
    const res = await fetch('/api/advisor/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmer_id: farmerId,
        message: message,
        language: language
      })
    });
    return res.json();
  },

  async getAeoDashboard(aeoId) {
    const res = await fetch(`/api/aeo/${aeoId}/dashboard`);
    return res.json();
  },

  async getAeoQueue(aeoId) {
    const res = await fetch(`/api/aeo/${aeoId}/recommendations-queue`);
    return res.json();
  },

  async submitAeoReview(payload) {
    if (window.appState) window.appState.viewCache = {};
    const res = await fetch('/api/aeo/review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return res.json();
  },

  async publishAdvisory(payload) {
    if (window.appState) window.appState.viewCache = {};
    const res = await fetch('/api/aeo/advisories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return res.json();
  },

  async resolveQuery(queryId, aeoResponse) {
    if (window.appState) window.appState.viewCache = {};
    const res = await fetch(`/api/aeo/resolve-query?query_id=${queryId}&aeo_response=${encodeURIComponent(aeoResponse)}`, {
      method: 'POST'
    });
    return res.json();
  },

  async getAdminMetrics() {
    const res = await fetch('/api/admin/metrics');
    return res.json();
  },

  async getAdminVillages() {
    const res = await fetch('/api/admin/villages');
    return res.json();
  },

  async updateMarketPrice(mandiId, commodity, newPrice) {
    if (window.appState) window.appState.viewCache = {};
    const res = await fetch(`/api/admin/market-price-update?mandi_id=${mandiId}&commodity=${encodeURIComponent(commodity)}&new_price=${newPrice}`, {
      method: 'POST'
    });
    return res.json();
  },
      async getFarmingCalendar(farmerId) {
        const res = await fetch(`/api/lifecycle/calendar/${farmerId}`);
        return res.json();
    },
    async getLifecycleTracker(farmerId) {
        const res = await fetch(`/api/lifecycle/tracker/${farmerId}`);
        return res.json();
    },
    async saveHarvestRecord(payload) {
        if (window.appState) window.appState.viewCache = {};
const res = await fetch('/api/lifecycle/harvest', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        return res.json();
    },
    async getHarvestHistory(farmerId) {
        const res = await fetch(`/api/lifecycle/harvest/${farmerId}`);
        return res.json();
    },
    async getNdviHistory(farmerId) {
      const res = await fetch(`/api/satellite/ndvi/${farmerId}`);
      return res.json();
    },
};

    