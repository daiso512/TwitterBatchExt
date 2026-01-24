/**
 * Whitelist.js
 * Manages a whitelist of users that should never be unfollowed.
 * Data is persisted to Chrome storage.
 */
class Whitelist {
    constructor() {
        this.users = new Set();
        this.storageKey = 'whitelist';
    }

    /**
     * Add a username to the whitelist
     * @param {string} username - Username without @ symbol
     * @returns {boolean} - True if added, false if already exists
     */
    add(username) {
        const normalized = this.normalize(username);
        if (this.users.has(normalized)) {
            return false;
        }
        this.users.add(normalized);
        this.save();
        return true;
    }

    /**
     * Remove a username from the whitelist
     * @param {string} username - Username to remove
     * @returns {boolean} - True if removed, false if not found
     */
    remove(username) {
        const normalized = this.normalize(username);
        const removed = this.users.delete(normalized);
        if (removed) {
            this.save();
        }
        return removed;
    }

    /**
     * Check if a username is in the whitelist
     * @param {string} username - Username to check
     * @returns {boolean}
     */
    has(username) {
        return this.users.has(this.normalize(username));
    }

    /**
     * Get all whitelisted usernames
     * @returns {string[]}
     */
    getAll() {
        return Array.from(this.users);
    }

    /**
     * Get the count of whitelisted users
     * @returns {number}
     */
    count() {
        return this.users.size;
    }

    /**
     * Clear the entire whitelist
     */
    clear() {
        this.users.clear();
        this.save();
    }

    /**
     * Normalize username (lowercase, remove @ symbol)
     * @param {string} username 
     * @returns {string}
     */
    normalize(username) {
        return username.toLowerCase().replace(/^@/, '').trim();
    }

    /**
     * Save whitelist to Chrome storage
     */
    async save() {
        try {
            await chrome.storage.local.set({
                [this.storageKey]: this.getAll()
            });
            console.log('Whitelist saved:', this.getAll());
        } catch (err) {
            console.error('Failed to save whitelist:', err);
        }
    }

    /**
     * Load whitelist from Chrome storage
     */
    async load() {
        try {
            const result = await chrome.storage.local.get([this.storageKey]);
            const savedList = result[this.storageKey] || [];
            this.users = new Set(savedList.map(u => this.normalize(u)));
            console.log('Whitelist loaded:', this.getAll());
        } catch (err) {
            console.error('Failed to load whitelist:', err);
        }
    }

    /**
     * Import usernames from array
     * @param {string[]} usernames - Array of usernames to add
     * @returns {number} - Number of new users added
     */
    import(usernames) {
        let added = 0;
        usernames.forEach(username => {
            if (this.add(username)) {
                added++;
            }
        });
        return added;
    }

    /**
     * Export whitelist as CSV string
     * @returns {string}
     */
    exportCSV() {
        return this.getAll().join('\n');
    }
}

// Make available globally for content scripts
if (typeof window !== 'undefined') {
    window.Whitelist = Whitelist;
}
