/**
 * UserFilter.js
 * Provides filtering rules for follow/unfollow operations.
 * Supports multiple criteria including follower count, following count, etc.
 */
class UserFilter {
    /**
     * Default filter configuration
     */
    static DEFAULT_CONFIG = {
        follow: {
            enabled: true,
            minFollowers: 0,
            maxFollowers: Infinity,
            minFollowing: 0,
            maxFollowing: Infinity,
            mustBeVerified: false,
            excludeKeywords: [],      // Usernames containing these keywords will be skipped
            includeKeywords: []       // If set, only usernames containing these keywords will be followed
        },
        unfollow: {
            enabled: false,           // Disabled by default for safety
            minFollowers: 0,
            maxFollowers: Infinity,
            skipVerified: true,       // Skip verified users when unfollowing
            skipMutuals: true,        // Skip users who follow back
            minDaysSinceFollow: 7,    // Only unfollow users followed more than X days ago
            excludeKeywords: []
        }
    };

    constructor(config = {}) {
        this.config = this.mergeConfig(UserFilter.DEFAULT_CONFIG, config);
    }

    /**
     * Deep merge configuration objects
     */
    mergeConfig(defaults, custom) {
        const result = { ...defaults };
        for (const key in custom) {
            if (typeof custom[key] === 'object' && custom[key] !== null && !Array.isArray(custom[key])) {
                result[key] = this.mergeConfig(defaults[key] || {}, custom[key]);
            } else {
                result[key] = custom[key];
            }
        }
        return result;
    }

    /**
     * Update filter configuration
     * @param {object} newConfig 
     */
    updateConfig(newConfig) {
        this.config = this.mergeConfig(this.config, newConfig);
    }

    /**
     * Check if a user matches follow criteria
     * @param {object} userInfo - User information object
     * @returns {object} - { matches: boolean, reason: string }
     */
    matchesFollowCriteria(userInfo) {
        const rules = this.config.follow;

        if (!rules.enabled) {
            return { matches: false, reason: 'Follow is disabled' };
        }

        // Check follower count
        if (userInfo.followers !== undefined) {
            if (userInfo.followers < rules.minFollowers) {
                return { matches: false, reason: `Followers (${userInfo.followers}) below minimum (${rules.minFollowers})` };
            }
            if (userInfo.followers > rules.maxFollowers) {
                return { matches: false, reason: `Followers (${userInfo.followers}) above maximum (${rules.maxFollowers})` };
            }
        }

        // Check following count
        if (userInfo.following !== undefined) {
            if (userInfo.following < rules.minFollowing) {
                return { matches: false, reason: `Following (${userInfo.following}) below minimum` };
            }
            if (userInfo.following > rules.maxFollowing) {
                return { matches: false, reason: `Following (${userInfo.following}) above maximum` };
            }
        }

        // Check verified status
        if (rules.mustBeVerified && !userInfo.isVerified) {
            return { matches: false, reason: 'User is not verified' };
        }

        // Check exclude keywords
        if (rules.excludeKeywords.length > 0 && userInfo.username) {
            const username = userInfo.username.toLowerCase();
            for (const keyword of rules.excludeKeywords) {
                if (username.includes(keyword.toLowerCase())) {
                    return { matches: false, reason: `Username contains excluded keyword: ${keyword}` };
                }
            }
        }

        // Check include keywords (if set, user must match at least one)
        if (rules.includeKeywords.length > 0 && userInfo.username) {
            const username = userInfo.username.toLowerCase();
            const hasMatch = rules.includeKeywords.some(keyword =>
                username.includes(keyword.toLowerCase())
            );
            if (!hasMatch) {
                return { matches: false, reason: 'Username does not match any include keywords' };
            }
        }

        return { matches: true, reason: 'All criteria matched' };
    }

    /**
     * Check if a user matches unfollow criteria
     * @param {object} userInfo - User information object
     * @param {Whitelist} whitelist - Whitelist instance to check
     * @returns {object} - { matches: boolean, reason: string }
     */
    matchesUnfollowCriteria(userInfo, whitelist = null) {
        const rules = this.config.unfollow;

        if (!rules.enabled) {
            return { matches: false, reason: 'Unfollow is disabled' };
        }

        // Check whitelist first
        if (whitelist && whitelist.has(userInfo.username)) {
            return { matches: false, reason: 'User is in whitelist' };
        }

        // Skip verified users if configured
        if (rules.skipVerified && userInfo.isVerified) {
            return { matches: false, reason: 'User is verified (skip enabled)' };
        }

        // Skip mutual follows if configured
        if (rules.skipMutuals && userInfo.followsBack) {
            return { matches: false, reason: 'User follows back (skip enabled)' };
        }

        // Check follower count
        if (userInfo.followers !== undefined) {
            if (userInfo.followers < rules.minFollowers) {
                return { matches: false, reason: `Followers below minimum` };
            }
            if (userInfo.followers > rules.maxFollowers) {
                return { matches: false, reason: `Followers above maximum` };
            }
        }

        // Check exclude keywords
        if (rules.excludeKeywords.length > 0 && userInfo.username) {
            const username = userInfo.username.toLowerCase();
            for (const keyword of rules.excludeKeywords) {
                if (username.includes(keyword.toLowerCase())) {
                    return { matches: false, reason: `Username contains excluded keyword: ${keyword}` };
                }
            }
        }

        return { matches: true, reason: 'All unfollow criteria matched' };
    }

    /**
     * Get current configuration
     * @returns {object}
     */
    getConfig() {
        return { ...this.config };
    }

    /**
     * Save configuration to Chrome storage
     */
    async save() {
        try {
            await chrome.storage.local.set({ userFilterConfig: this.config });
            console.log('UserFilter config saved');
        } catch (err) {
            console.error('Failed to save UserFilter config:', err);
        }
    }

    /**
     * Load configuration from Chrome storage
     */
    async load() {
        try {
            const result = await chrome.storage.local.get(['userFilterConfig']);
            if (result.userFilterConfig) {
                this.config = this.mergeConfig(UserFilter.DEFAULT_CONFIG, result.userFilterConfig);
            }
            console.log('UserFilter config loaded');
        } catch (err) {
            console.error('Failed to load UserFilter config:', err);
        }
    }
}

// Make available globally for content scripts
if (typeof window !== 'undefined') {
    window.UserFilter = UserFilter;
}
