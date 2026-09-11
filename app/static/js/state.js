class AppState {
  constructor() {
    this.currentRole = 'FARMER'; // 'FARMER' | 'AEO' | 'ADMIN'
    this.currentLanguage = 'English'; // 'English' | 'Hindi' | 'Telugu'
    this.currentFarmerId = 'FARMER-001';
    this.currentAeoId = 'AEO-001';
    this.activeTab = 'dashboard'; // 'home' | 'dashboard' | 'simulator' | 'markets' | 'inputs' | 'health' | 'schemes' | 'advisor' | 'onboard' | 'aeo' | 'admin'
    
    this.farmerProfile = null;
    this.recommendations = [];
    this.simulationResults = null;
    this.marketData = null;
    this.inputData = null;
    this.healthData = null;
    this.schemesData = [];
    this.aeoDashboard = null;
    this.adminMetrics = null;
    
    this.listeners = [];
  }

  subscribe(listener) {
    this.listeners.push(listener);
  }

  notify(event, data) {
    this.listeners.forEach(fn => fn(event, data));
  }

  setRole(role) {
    this.currentRole = role;
    if (role === 'FARMER') {
      this.activeTab = 'dashboard';
    } else if (role === 'AEO') {
      this.activeTab = 'aeo';
    } else if (role === 'ADMIN') {
      this.activeTab = 'admin';
    }
    this.notify('ROLE_CHANGED', role);
  }

  setLanguage(lang) {
    this.currentLanguage = lang;
    this.notify('LANGUAGE_CHANGED', lang);
  }

  setFarmer(farmerId) {
    this.currentFarmerId = farmerId;
    this.notify('FARMER_CHANGED', farmerId);
  }

  setTab(tab) {
    this.activeTab = tab;
    this.notify('TAB_CHANGED', tab);
  }
}

window.appState = new AppState();
