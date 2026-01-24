/**
 * FollowManager.js
 * Core module for managing follow/unfollow operations.
 * Coordinates UserFilter and Whitelist modules.
 */
class FollowManager {
    /**
     * Operation modes
     */
    static MODES = {
        AUTO: 'AUTO',               // Auto mode: Like + Follow (no unfollow)
        FOLLOW_ONLY: 'FOLLOW_ONLY', // Only follow new users
        UNFOLLOW_ONLY: 'UNFOLLOW_ONLY', // Only unfollow users
        SMART: 'SMART'              // Smart mode: Follow + Unfollow based on rules
    };

    /**
     * @param {object} config - Configuration object
     */
    constructor(config = {}) {
        this.mode = config.mode || FollowManager.MODES.AUTO;
        this.userFilter = null;
        this.whitelist = null;
        this.stats = {
            followed: 0,
            unfollowed: 0,
            skipped: 0
        };
    }

    /**
     * Initialize the follow manager
     * Must be called after instantiation to load data from storage
     */
    async initialize() {
        // Initialize UserFilter
        this.userFilter = new UserFilter();
        await this.userFilter.load();

        // Initialize Whitelist
        this.whitelist = new Whitelist();
        await this.whitelist.load();

        // Load saved stats
        await this.loadStats();

        console.log('FollowManager initialized with mode:', this.mode);
        return true;
    }

    /**
     * Set operation mode
     * @param {string} mode - One of FollowManager.MODES
     */
    setMode(mode) {
        if (Object.values(FollowManager.MODES).includes(mode)) {
            this.mode = mode;
            console.log('FollowManager mode set to:', mode);
        } else {
            console.error('Invalid mode:', mode);
        }
    }

    /**
     * Get current mode
     * @returns {string}
     */
    getMode() {
        return this.mode;
    }

    /**
     * Check if follow is allowed in current mode
     * @returns {boolean}
     */
    canFollow() {
        return [
            FollowManager.MODES.AUTO,
            FollowManager.MODES.FOLLOW_ONLY,
            FollowManager.MODES.SMART
        ].includes(this.mode);
    }

    /**
     * Check if unfollow is allowed in current mode
     * @returns {boolean}
     */
    canUnfollow() {
        return [
            FollowManager.MODES.UNFOLLOW_ONLY,
            FollowManager.MODES.SMART
        ].includes(this.mode);
    }

    /**
     * Determine if a user should be followed
     * @param {object} userInfo - User information from DOM scanner
     * @returns {object} - { should: boolean, reason: string }
     */
    shouldFollow(userInfo) {
        if (!this.canFollow()) {
            return { should: false, reason: 'Follow not allowed in current mode' };
        }

        if (!this.userFilter) {
            return { should: true, reason: 'No filter configured' };
        }

        const result = this.userFilter.matchesFollowCriteria(userInfo);
        return { should: result.matches, reason: result.reason };
    }

    /**
     * Determine if a user should be unfollowed
     * @param {object} userInfo - User information from DOM scanner
     * @returns {object} - { should: boolean, reason: string }
     */
    shouldUnfollow(userInfo) {
        if (!this.canUnfollow()) {
            return { should: false, reason: 'Unfollow not allowed in current mode' };
        }

        if (!this.userFilter) {
            return { should: false, reason: 'No filter configured' };
        }

        const result = this.userFilter.matchesUnfollowCriteria(userInfo, this.whitelist);
        return { should: result.matches, reason: result.reason };
    }

    /**
     * Record a successful follow action
     */
    recordFollow() {
        this.stats.followed++;
        this.saveStats();
    }

    /**
     * Record a successful unfollow action
     */
    recordUnfollow() {
        this.stats.unfollowed++;
        this.saveStats();
    }

    /**
     * Record a skipped user
     */
    recordSkip() {
        this.stats.skipped++;
    }

    /**
     * Get current statistics
     * @returns {object}
     */
    getStats() {
        return { ...this.stats };
    }

    /**
     * Reset statistics
     */
    resetStats() {
        this.stats = {
            followed: 0,
            unfollowed: 0,
            skipped: 0
        };
        this.saveStats();
    }

    /**
     * Save statistics to Chrome storage
     */
    async saveStats() {
        try {
            await chrome.storage.local.set({ followManagerStats: this.stats });
        } catch (err) {
            console.error('Failed to save FollowManager stats:', err);
        }
    }

    /**
     * Load statistics from Chrome storage
     */
    async loadStats() {
        try {
            const result = await chrome.storage.local.get(['followManagerStats']);
            if (result.followManagerStats) {
                this.stats = { ...this.stats, ...result.followManagerStats };
            }
        } catch (err) {
            console.error('Failed to load FollowManager stats:', err);
        }
    }

    /**
     * Add user to whitelist
     * @param {string} username 
     * @returns {boolean}
     */
    addToWhitelist(username) {
        if (this.whitelist) {
            return this.whitelist.add(username);
        }
        return false;
    }

    /**
     * Remove user from whitelist
     * @param {string} username 
     * @returns {boolean}
     */
    removeFromWhitelist(username) {
        if (this.whitelist) {
            return this.whitelist.remove(username);
        }
        return false;
    }

    /**
     * Check if user is in whitelist
     * @param {string} username 
     * @returns {boolean}
     */
    isWhitelisted(username) {
        if (this.whitelist) {
            return this.whitelist.has(username);
        }
        return false;
    }

    /**
     * Get all whitelisted users
     * @returns {string[]}
     */
    getWhitelist() {
        if (this.whitelist) {
            return this.whitelist.getAll();
        }
        return [];
    }

    /**
     * Update filter configuration
     * @param {object} filterConfig 
     */
    async updateFilterConfig(filterConfig) {
        if (this.userFilter) {
            this.userFilter.updateConfig(filterConfig);
            await this.userFilter.save();
        }
    }

    /**
     * Get current filter configuration
     * @returns {object}
     */
    getFilterConfig() {
        if (this.userFilter) {
            return this.userFilter.getConfig();
        }
        return {};
    }

    /**
     * Save current mode to storage
     */
    async saveMode() {
        try {
            await chrome.storage.local.set({ followManagerMode: this.mode });
        } catch (err) {
            console.error('Failed to save mode:', err);
        }
    }

    /**
     * Load mode from storage
     */
    async loadMode() {
        try {
            const result = await chrome.storage.local.get(['followManagerMode']);
            if (result.followManagerMode) {
                this.mode = result.followManagerMode;
            }
        } catch (err) {
            console.error('Failed to load mode:', err);
        }
    }
}

// Make available globally for content scripts
if (typeof window !== 'undefined') {
    window.FollowManager = FollowManager;
}
