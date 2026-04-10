// =============================================
// STORE — localStorage Wrapper
// =============================================

const STORE_PREFIX = 'awc_';

export const Store = {
  // --- Generic CRUD ---
  get(key) {
    try {
      const data = localStorage.getItem(STORE_PREFIX + key);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  },

  set(key, value) {
    try {
      localStorage.setItem(STORE_PREFIX + key, JSON.stringify(value));
      this.pushToCloud();
      return true;
    } catch {
      return false;
    }
  },

  async pushToCloud() {
    try {
      const data = this.exportAll();
      fetch('https://kvdb.io/QT1VT3NaBJ5G1ckeE1mLUb/kalendar_data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
    } catch (e) {}
  },

  async pullFromCloud() {
    try {
      const res = await fetch('https://kvdb.io/QT1VT3NaBJ5G1ckeE1mLUb/kalendar_data');
      if (res.ok) {
        const data = await res.json();
        if (data && Object.keys(data).length > 0 && data.initialized) {
          Object.keys(data).forEach(key => {
            localStorage.setItem(STORE_PREFIX + key, JSON.stringify(data[key]));
          });
          return true;
        }
      }
      return false;
    } catch (e) {
      return false;
    }
  },

  remove(key) {
    localStorage.removeItem(STORE_PREFIX + key);
  },

  // --- Collection Helpers ---
  getCollection(key) {
    return this.get(key) || [];
  },

  addToCollection(key, item) {
    const collection = this.getCollection(key);
    item.id = item.id || crypto.randomUUID();
    item.createdAt = item.createdAt || new Date().toISOString();
    item.updatedAt = new Date().toISOString();
    collection.push(item);
    this.set(key, collection);
    return item;
  },

  updateInCollection(key, id, updates) {
    const collection = this.getCollection(key);
    const index = collection.findIndex(item => item.id === id);
    if (index !== -1) {
      collection[index] = { ...collection[index], ...updates, updatedAt: new Date().toISOString() };
      this.set(key, collection);
      return collection[index];
    }
    return null;
  },

  removeFromCollection(key, id) {
    const collection = this.getCollection(key);
    const filtered = collection.filter(item => item.id !== id);
    this.set(key, filtered);
    return filtered;
  },

  getFromCollection(key, id) {
    const collection = this.getCollection(key);
    return collection.find(item => item.id === id) || null;
  },

  // --- Specific Data Keys ---
  KEYS: {
    EVENTS: 'events',
    TASKS: 'tasks',
    GOALS: 'goals',
    CONTENT_PLANS: 'content_plans',
    SOCIAL_STATS: 'social_stats',
    PROJECTS: 'projects',
    ARCHIVE: 'archive',
    RESOURCES: 'resources',
    SETTINGS: 'settings',
    AI_HISTORY: 'ai_history',
    SOCIAL_CONFIG: 'social_config'
  },

  // --- Initialize with defaults ---
  initDefaults() {
    if (!this.get('initialized')) {
      // Default settings
      this.set(this.KEYS.SETTINGS, {
        name: 'Abdusattor',
        language: 'uz',
        theme: 'dark',
      });

      // Sample data for demo
      const today = new Date().toISOString().split('T')[0];
      
      // Sample events
      this.set(this.KEYS.EVENTS, [
        {
          id: crypto.randomUUID(),
          title: 'Kundalik rejani tuzish',
          date: today,
          time: '09:00',
          color: 'primary',
          description: 'Bugungi kunning muhim vazifalari',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }
      ]);

      // Sample tasks
      this.set(this.KEYS.TASKS, [
        {
          id: crypto.randomUUID(),
          title: 'Loyiha taqdimotini tayyorlash',
          description: "Omad Elite loyihasi uchun investor taqdimoti",
          priority: 'urgent',
          completed: false,
          dueDate: today,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: crypto.randomUUID(),
          title: 'Instagram kontent rejasini yangilash',
          description: "Keyingi haftaning kontent rejasi",
          priority: 'important',
          completed: false,
          dueDate: today,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: crypto.randomUUID(),
          title: "Yangi mebel katalogini ko'rib chiqish",
          description: "Yangi kelgan mebellarni saytga qo'shish",
          priority: 'later',
          completed: false,
          dueDate: today,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ]);

      // Sample goals
      this.set(this.KEYS.GOALS, [
        {
          id: crypto.randomUUID(),
          title: 'Savdo hajmini oshirish',
          progress: 60,
          type: 'yearly',
          description: "Yillik savdo hajmini 2 barobarga oshirish",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: crypto.randomUUID(),
          title: 'Instagram 10K follower',
          progress: 35,
          type: 'yearly',
          description: "Instagram sahifasida 10,000 kuzatuvchiga yetish",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: crypto.randomUUID(),
          title: 'Kunlik 3 ta post joylash',
          progress: 80,
          type: 'daily',
          description: "Har kuni kamida 3 ta sifatli post joylash",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ]);

      // Sample social stats
      this.set(this.KEYS.SOCIAL_STATS, {
        instagram: { followers: 0, likes: 0, views: 0, posts: 0, updatedAt: null },
        linkedin: { connections: 0, likes: 0, views: 0, posts: 0, updatedAt: null },
        telegram: { subscribers: 0, views: 0, posts: 0, updatedAt: null },
        youtube: { subscribers: 0, likes: 0, views: 0, videos: 0, updatedAt: null },
      });

      this.set('initialized', true);
    }
  },

  // --- Export all data ---
  exportAll() {
    const allData = {};
    Object.values(this.KEYS).forEach(key => {
      allData[key] = this.get(key);
    });
    return allData;
  },

  // --- Clear all data ---
  clearAll() {
    Object.values(this.KEYS).forEach(key => {
      this.remove(key);
    });
    this.remove('initialized');
  }
};
