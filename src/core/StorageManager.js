/**
 * StorageManager.js
 * Unified wrapper for chrome.storage.local (Sync Settings) and IndexedDB (Large Logs).
 */
class StorageManager {
    constructor() {
        this.dbName = 'XBatchOpsDB';
        this.dbVersion = 1;
        this.db = null;
    }

    // --- Chrome Storage (Settings & State) ---

    async getSettings() {
        return new Promise((resolve) => {
            chrome.storage.local.get(['settings'], (result) => {
                resolve(result.settings || {});
            });
        });
    }

    async saveSettings(settings) {
        return new Promise((resolve) => {
            chrome.storage.local.set({ settings }, resolve);
        });
    }

    async getSessionState() {
        return new Promise((resolve) => {
            chrome.storage.local.get(['sessionState'], (result) => {
                resolve(result.sessionState || { running: false, stats: { followed: 0, liked: 0 } });
            });
        });
    }

    async updateSessionState(newState) {
        const current = await this.getSessionState();
        const updated = { ...current, ...newState };
        return new Promise((resolve) => {
            chrome.storage.local.set({ sessionState: updated }, resolve);
        });
    }

    // --- IndexedDB (Activity Logs) ---

    async initDB() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.dbName, this.dbVersion);

            request.onerror = (event) => reject('IndexedDB error: ' + event.target.errorCode);

            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                // Create an objectStore for logs
                if (!db.objectStoreNames.contains('logs')) {
                    const objectStore = db.createObjectStore('logs', { keyPath: 'id', autoIncrement: true });
                    objectStore.createIndex('timestamp', 'timestamp', { unique: false });
                    objectStore.createIndex('actionType', 'actionType', { unique: false });
                }
            };

            request.onsuccess = (event) => {
                this.db = event.target.result;
                resolve(this.db);
            };
        });
    }

    async addLog(logEntry) {
        if (!this.db) await this.initDB();

        const entry = {
            timestamp: Date.now(),
            ...logEntry
        };

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['logs'], 'readwrite');
            const store = transaction.objectStore('logs');
            const request = store.add(entry);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async getLogs(limit = 100) {
        if (!this.db) await this.initDB();
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['logs'], 'readonly');
            const store = transaction.objectStore('logs');
            const index = store.index('timestamp'); // Get latest first ideally
            const request = index.getAll(); // Simplified for now, real app should use cursor for limits

            request.onsuccess = () => {
                const results = request.result;
                // Sort desc and limit
                resolve(results.sort((a, b) => b.timestamp - a.timestamp).slice(0, limit));
            };
            request.onerror = () => reject(request.error);
        });
    }
}

const storageManager = new StorageManager();

// 添加 Service Worker 支持
if (typeof self !== 'undefined' && typeof window === 'undefined') {
    self.StorageManager = StorageManager;
    self.storageManager = storageManager;
}

// 添加浏览器环境支持
if (typeof window !== 'undefined') {
    window.StorageManager = StorageManager;
    window.storageManager = storageManager;
}
