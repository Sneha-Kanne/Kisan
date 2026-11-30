class AppState {
  constructor() {
    this.currentRole = 'FARMER'; // 'FARMER' | 'AEO' | 'ADMIN'
    const savedLanguage = window.localStorage.getItem('kisan-language');
    this.currentLanguage = ['Hindi', 'Telugu'].includes(savedLanguage) ? savedLanguage : 'English';
    this.theme = window.localStorage.getItem('kisan-theme') === 'light' ? 'light' : 'dark';
    document.documentElement.dataset.theme = this.theme;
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
    this.selectedSaleCommodity = 'Cotton';
    this.satelliteData = null;
    this.aeoDashboard = null;
    this.adminMetrics = null;
    
    this.listeners = [];
    const savedSection = localStorage.getItem('kisan-section');
    this.sectionChosen = savedSection !== null;
    this.viewCache = {};
    if (this.sectionChosen) {
      this.currentRole = savedSection;
      if (savedSection === 'FARMER') this.activeTab = 'dashboard';
      else if (savedSection === 'AEO') this.activeTab = 'aeo';
      else if (savedSection === 'ADMIN') this.activeTab = 'admin';
    }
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

  enterSection(role) {
    this.currentRole = role;
    if (role === 'FARMER') {
      this.activeTab = 'dashboard';
    } else if (role === 'AEO') {
      this.activeTab = 'aeo';
    } else if (role === 'ADMIN') {
      this.activeTab = 'admin';
    }
    this.sectionChosen = true;
    this.viewCache = {};
    try { localStorage.setItem('kisan-section', role); } catch (e) {}
    this.notify('SECTION_CHANGED', role);
  }

  switchWorkspace() {
    this.sectionChosen = false;
    this.viewCache = {};
    try { localStorage.removeItem('kisan-section'); } catch (e) {}
    this.notify('SECTION_CHANGED', null);
  }

  setLanguage(lang) {
    this.currentLanguage = lang;
    window.localStorage.setItem('kisan-language', lang);
    document.documentElement.lang = lang === 'Hindi' ? 'hi' : lang === 'Telugu' ? 'te' : 'en';
    document.title = t('document_title');
    this.notify('LANGUAGE_CHANGED', lang);
  }

  toggleTheme() {
    this.theme = this.theme === 'dark' ? 'light' : 'dark';
    window.localStorage.setItem('kisan-theme', this.theme);
    document.documentElement.dataset.theme = this.theme;
    this.notify('THEME_CHANGED', this.theme);
  }

  setFarmer(farmerId) {
    this.currentFarmerId = farmerId;
    this.viewCache = {};
    this.notify('FARMER_CHANGED', farmerId);
  }

  setTab(tab) {
    this.activeTab = tab;
    this.notify('TAB_CHANGED', tab);
  }
}

window.appState = new AppState();
document.documentElement.lang = window.appState.currentLanguage === 'Hindi' ? 'hi' :
  window.appState.currentLanguage === 'Telugu' ? 'te' : 'en';
document.title = t('document_title');
