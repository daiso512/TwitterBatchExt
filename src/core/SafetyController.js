/**
 * SafetyController.js
 * Manages rate limiting, random delays, and daily limits to ensure account safety.
 */
class SafetyController {
    constructor(config = {}) {
        this.config = Object.assign({
            minDelay: 4000,
            maxDelay: 9000,
            dailyLimit: 400,
            hourlyLimit: 45
        }, config);

        this.state = {
            dailyCount: 0,
            lastActionTime: 0,
            consecutiveErrors: 0,
            actionTimestamps: [] // Store timestamps for hourly rate limiting
        };

        this.storageKey = 'safetyControllerState';
    }

    /**
     * Load state from chrome.storage
     */
    async loadState() {
        try {
            const result = await chrome.storage.local.get([this.storageKey, 'lastResetDate']);
            const today = new Date().toDateString();

            if (result.lastResetDate === today && result[this.storageKey]) {
                // Restore state from storage
                this.state = {
                    ...this.state,
                    ...result[this.storageKey]
                };
                console.log('SafetyController: State loaded from storage', this.state);
            } else {
                // Reset if it's a new day
                await this.saveState();
                await chrome.storage.local.set({ lastResetDate: today });
                console.log('SafetyController: New day, state reset');
            }
        } catch (err) {
            console.error('SafetyController: Failed to load state', err);
        }
    }

    /**
     * Save state to chrome.storage
     */
    async saveState() {
        try {
            await chrome.storage.local.set({
                [this.storageKey]: this.state
            });
        } catch (err) {
            console.error('SafetyController: Failed to save state', err);
        }
    }

    /**
     * Calculates a random delay between min and max.
     * Adds 'jitter' to make it look organic.
     */
    getDelay() {
        const baseDelay = Math.random() * (this.config.maxDelay - this.config.minDelay) + this.config.minDelay;
        const jitter = (Math.random() - 0.5) * 500; // +/- 250ms
        return Math.max(1000, Math.floor(baseDelay + jitter));
    }

    /**
     * Checks if an action is allowed based on limits.
     * @returns {Promise<boolean>}
     */
    async canProceed() {
        // 1. Check Daily Limit
        if (this.state.dailyCount >= this.config.dailyLimit) {
            console.warn('SafetyController: Daily limit reached.');
            return false;
        }

        // 2. Check Hourly Rate Limit
        const oneHourAgo = Date.now() - (60 * 60 * 1000);

        // Clean up old timestamps (older than 1 hour)
        this.state.actionTimestamps = this.state.actionTimestamps.filter(
            timestamp => timestamp > oneHourAgo
        );

        // Check if we've exceeded hourly limit
        if (this.state.actionTimestamps.length >= this.config.hourlyLimit) {
            console.warn(`SafetyController: Hourly limit reached (${this.state.actionTimestamps.length}/${this.config.hourlyLimit})`);
            return false;
        }

        // 3. Prevent rapid-fire actions (minimum time between actions)
        const timeSinceLastAction = Date.now() - this.state.lastActionTime;
        if (timeSinceLastAction < 3000) { // Minimum 3 seconds between actions
            console.warn('SafetyController: Too rapid, enforcing minimum delay');
            return false;
        }

        return true;
    }

    /**
     * Records a successful action.
     */
    async recordAction() {
        const now = Date.now();
        this.state.dailyCount++;
        this.state.lastActionTime = now;
        this.state.consecutiveErrors = 0;
        this.state.actionTimestamps.push(now);

        // 清理超过1小时的旧时间戳，防止数组无限增长
        const oneHourAgo = now - (60 * 60 * 1000);
        this.state.actionTimestamps = this.state.actionTimestamps.filter(
            timestamp => timestamp > oneHourAgo
        );

        // Persist state to storage
        await this.saveState();
    }

    /**
     * Records an error (e.g. 429).
     */
    async recordError() {
        this.state.consecutiveErrors++;
        await this.saveState();
    }

    /**
     * Waits for the calculated safety delay.
     */
    async wait() {
        const ms = this.getDelay();
        console.log(`SafetyController: Waiting ${ms}ms...`);
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// Export for module usage (if using modules) or direct global
if (typeof module !== 'undefined') {
    module.exports = SafetyController;
}

// 添加 Service Worker 支持
if (typeof self !== 'undefined' && typeof window === 'undefined') {
    self.SafetyController = SafetyController;
}
