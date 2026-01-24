// src/content/main.js
// Joins the modules together
console.log('X-Batch Ops: Content Script Loaded');

// Global state management
let batchRunning = false;
let batchStats = { liked: 0, followed: 0, unfollowed: 0, errors: 0 };
let followManager = null;
let operationMode = 'AUTO'; // AUTO, FOLLOW_ONLY, UNFOLLOW_ONLY, SMART

// Message type constants (matching MessageProtocol.js)
const MSG_TYPES = {
    PING: 'PING',
    GET_STATUS: 'GET_STATUS',
    START_AUTOPILOT: 'START_AUTOPILOT',
    STOP_AUTOPILOT: 'STOP_AUTOPILOT',
    SET_MODE: 'SET_MODE',
    GET_MODE: 'GET_MODE',
    GET_STATS: 'GET_STATS',
    // Legacy types
    START_BATCH: 'START_BATCH',
    STOP_BATCH: 'STOP_BATCH',
    START_TASK: 'START_TASK',
    STOP_TASK: 'STOP_TASK'
};

/**
 * Parse incoming message to extract mode and other fields
 * @param {object} msg - Raw message
 * @returns {object} Normalized message
 */
function parseIncomingMessage(msg) {
    const type = msg.type || msg.action;
    const payload = msg.payload || {};

    // Extract mode from various possible locations
    let mode = 'AUTO';
    if (payload.mode) {
        mode = payload.mode;
    } else if (msg.mode) {
        mode = msg.mode;
    }

    return {
        type: type,
        mode: mode,
        payload: payload,
        // Legacy compatibility
        action: type
    };
}

/**
 * Wait for all dependencies to be loaded
 * @param {number} timeout - Maximum wait time in ms
 * @returns {Promise<boolean>}
 */
async function waitForDependencies(timeout = 10000) {
    const startTime = Date.now();
    let lastLogTime = 0;

    while (Date.now() - startTime < timeout) {
        const hasBasics = window.domScanner &&
            window.interactionExecutor &&
            typeof SafetyController !== 'undefined';

        const hasFollowModules = typeof FollowManager !== 'undefined' &&
            typeof UserFilter !== 'undefined' &&
            typeof Whitelist !== 'undefined';

        if (hasBasics && hasFollowModules) {
            console.log('[CS] ✓ All dependencies loaded successfully');
            return true;
        }

        // 每秒输出一次等待日志
        const now = Date.now();
        if (now - lastLogTime > 1000) {
            console.log('[CS] ⏳ Waiting for dependencies...', {
                domScanner: !!window.domScanner,
                interactionExecutor: !!window.interactionExecutor,
                SafetyController: typeof SafetyController !== 'undefined',
                FollowManager: typeof FollowManager !== 'undefined',
                UserFilter: typeof UserFilter !== 'undefined',
                Whitelist: typeof Whitelist !== 'undefined'
            });
            lastLogTime = now;
        }

        await new Promise(resolve => setTimeout(resolve, 100));
    }

    console.error('[CS] ❌ Dependencies timeout - not all modules loaded:', {
        domScanner: !!window.domScanner,
        interactionExecutor: !!window.interactionExecutor,
        SafetyController: typeof SafetyController !== 'undefined',
        FollowManager: typeof FollowManager !== 'undefined',
        UserFilter: typeof UserFilter !== 'undefined',
        Whitelist: typeof Whitelist !== 'undefined'
    });
    return false;
}

/**
 * Wait for page to be ready (Twitter/X SPA fully loaded)
 * @param {number} timeout - Maximum wait time in ms
 * @returns {Promise<boolean>}
 */
async function waitForPageReady(timeout = 10000) {
    const startTime = Date.now();

    while (Date.now() - startTime < timeout) {
        const hasTweets = document.querySelector('[data-testid="tweet"]');
        const hasTimeline = document.querySelector('[aria-label*="Timeline"]');
        const hasUserCells = document.querySelector('[data-testid="UserCell"]');

        if (hasTweets || hasTimeline || hasUserCells) {
            console.log('[CS] ✓ Page ready');
            return true;
        }

        await new Promise(resolve => setTimeout(resolve, 500));
    }

    console.warn('[CS] ⚠️ Page ready timeout');
    return false;
}

/**
 * Initialize FollowManager
 */
async function initFollowManager() {
    if (!followManager) {
        followManager = new FollowManager({ mode: operationMode });
        await followManager.initialize();
    }
    return followManager;
}

// Wait for messages from Background
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    console.log('[CS] Message received:', request);

    // Parse and normalize the message
    const msg = parseIncomingMessage(request);
    console.log('[CS] Parsed message:', msg);

    // Handle PING
    if (msg.type === MSG_TYPES.PING) {
        sendResponse({ status: 'pong' });
        return false;
    }

    // Handle SET_MODE
    if (msg.type === MSG_TYPES.SET_MODE) {
        operationMode = msg.mode || 'AUTO';
        if (followManager) {
            followManager.setMode(operationMode);
        }
        console.log('[CS] Mode set to:', operationMode);
        sendResponse({ status: 'ok', mode: operationMode });
        return false;
    }

    // Handle GET_MODE
    if (msg.type === MSG_TYPES.GET_MODE) {
        sendResponse({ mode: operationMode });
        return false;
    }

    // Handle START (both new and legacy formats)
    if (msg.type === MSG_TYPES.START_AUTOPILOT ||
        msg.type === MSG_TYPES.START_BATCH ||
        msg.type === MSG_TYPES.START_TASK) {

        if (!batchRunning) {
            // 立即设置 batchRunning 标志，防止 Race Condition
            batchRunning = true;

            (async () => {
                try {
                    const ready = await waitForDependencies();
                    if (!ready) {
                        console.error('[CS] Cannot start: dependencies not loaded');
                        batchRunning = false; // 失败时重置
                        sendResponse({ status: 'failed', error: 'Dependencies not loaded. Please refresh the page.' });
                        return;
                    }

                    // Initialize FollowManager
                    await initFollowManager();

                    // Set mode from message - THIS IS THE KEY FIX
                    operationMode = msg.mode || 'AUTO';
                    followManager.setMode(operationMode);
                    console.log('[CS] ★ Starting with mode:', operationMode);

                    startBatchOperation().catch(err => {
                        console.error('[CS] Batch operation failed:', err);
                        batchRunning = false;
                        notifyBackground('BATCH_FAILED', { error: err.message });
                    });
                    sendResponse({ status: 'started', mode: operationMode });
                } catch (err) {
                    console.error('[CS] Error in START handler:', err);
                    batchRunning = false; // 错误时重置
                    sendResponse({ status: 'failed', error: err.message });
                }
            })();
            return true;
        } else {
            sendResponse({ status: 'already_running', mode: operationMode });
            return false;
        }
    }

    // Handle STOP (both new and legacy formats)
    if (msg.type === MSG_TYPES.STOP_AUTOPILOT ||
        msg.type === MSG_TYPES.STOP_BATCH ||
        msg.type === MSG_TYPES.STOP_TASK) {
        batchRunning = false;
        sendResponse({ status: 'stopped', stats: batchStats });
        return false;
    }

    // Handle GET_STATS
    if (msg.type === MSG_TYPES.GET_STATS) {
        sendResponse({ stats: batchStats, running: batchRunning, mode: operationMode });
        return false;
    }

    // Whitelist management
    if (msg.type === 'ADD_TO_WHITELIST' || request.action === 'ADD_TO_WHITELIST') {
        (async () => {
            await initFollowManager();
            const success = followManager.addToWhitelist(request.username);
            sendResponse({ success });
        })();
        return true;
    }

    if (msg.type === 'REMOVE_FROM_WHITELIST' || request.action === 'REMOVE_FROM_WHITELIST') {
        (async () => {
            await initFollowManager();
            const success = followManager.removeFromWhitelist(request.username);
            sendResponse({ success });
        })();
        return true;
    }

    if (msg.type === 'GET_WHITELIST' || request.action === 'GET_WHITELIST') {
        (async () => {
            await initFollowManager();
            const whitelist = followManager.getWhitelist();
            sendResponse({ whitelist });
        })();
        return true;
    }

    return false;
});

/**
 * Main batch operation loop
 */
async function startBatchOperation() {
    console.log('Starting Batch Operation with mode:', operationMode);

    // Wait for page to be ready
    await waitForPageReady();

    // Initialize SafetyController with default config
    const safetyController = new SafetyController({
        minDelay: 4000,
        maxDelay: 9000,
        dailyLimit: 400,
        hourlyLimit: 45
    });

    // Load existing state from storage if available
    try {
        await safetyController.loadState();
    } catch (err) {
        console.error('Failed to load state:', err);
    }

    // Ensure FollowManager is initialized
    await initFollowManager();

    while (batchRunning) {
        try {
            // 1. Check if we can proceed (safety limits)
            const canProceed = await safetyController.canProceed();
            if (!canProceed) {
                console.warn('Safety limit reached, stopping batch operation');
                batchRunning = false;
                notifyBackground('LIMIT_REACHED');
                break;
            }

            let actionTaken = false;

            // 2. Execute actions based on current mode
            if (operationMode === 'AUTO' || operationMode === 'FOLLOW_ONLY' || operationMode === 'SMART') {
                // Like operations (only in AUTO mode)
                if (operationMode === 'AUTO') {
                    const likeCandidates = window.domScanner.findLikeCandidates();
                    console.log(`Found ${likeCandidates.length} like candidates`);

                    if (likeCandidates.length > 0) {
                        const candidate = likeCandidates[0];
                        const success = await window.interactionExecutor.safeClick(candidate.element);

                        if (success) {
                            await safetyController.recordAction();
                            batchStats.liked++;
                            actionTaken = true;

                            await chrome.storage.local.set({ sessionStats: batchStats });
                            console.log(`✓ Liked tweet (Total: ${batchStats.liked})`);
                            notifyBackground('STATS_UPDATE', batchStats);
                        }
                    }
                }

                // Follow operations
                if (!actionTaken) {
                    const followCandidates = window.domScanner.findFollowCandidates();
                    console.log(`Found ${followCandidates.length} follow candidates`);

                    for (const candidate of followCandidates) {
                        // Check if should follow based on filter rules
                        const shouldFollowResult = followManager.shouldFollow(candidate.userInfo || {});

                        if (shouldFollowResult.should) {
                            const success = await window.interactionExecutor.safeClick(candidate.element);

                            if (success) {
                                await safetyController.recordAction();
                                batchStats.followed++;
                                followManager.recordFollow();
                                actionTaken = true;

                                await chrome.storage.local.set({ sessionStats: batchStats });
                                const username = candidate.userInfo?.username || 'unknown';
                                console.log(`✓ Followed @${username} (Total: ${batchStats.followed})`);
                                notifyBackground('STATS_UPDATE', batchStats);
                                break;
                            }
                        } else {
                            console.log(`Skipped follow: ${shouldFollowResult.reason}`);
                            followManager.recordSkip();
                        }
                    }
                }
            }

            // Unfollow operations
            if (!actionTaken && (operationMode === 'UNFOLLOW_ONLY' || operationMode === 'SMART')) {
                const unfollowCandidates = window.domScanner.findUnfollowCandidates();
                console.log(`Found ${unfollowCandidates.length} unfollow candidates`);

                for (const candidate of unfollowCandidates) {
                    // Check if should unfollow based on filter rules
                    const shouldUnfollowResult = followManager.shouldUnfollow(candidate.userInfo || {});

                    if (shouldUnfollowResult.should) {
                        const success = await window.interactionExecutor.safeClick(candidate.element);

                        if (success) {
                            // Handle confirmation dialog if it appears
                            await handleUnfollowConfirmation();

                            await safetyController.recordAction();
                            batchStats.unfollowed++;
                            followManager.recordUnfollow();
                            actionTaken = true;

                            await chrome.storage.local.set({ sessionStats: batchStats });
                            const username = candidate.userInfo?.username || 'unknown';
                            console.log(`✓ Unfollowed @${username} (Total: ${batchStats.unfollowed})`);
                            notifyBackground('STATS_UPDATE', batchStats);
                            break;
                        }
                    } else {
                        console.log(`Skipped unfollow: ${shouldUnfollowResult.reason}`);
                        followManager.recordSkip();
                    }
                }
            }

            // 3. If no action taken, scroll to load more content
            if (!actionTaken) {
                console.log('No candidates found, scrolling...');
                window.scrollBy(0, 500);
                await safetyController.wait();
                continue;
            }

            // 4. Wait for safety delay before next action
            await safetyController.wait();

        } catch (err) {
            console.error('Error during batch operation:', err);
            await safetyController.recordError();
            batchStats.errors++;

            // Save error stats
            await chrome.storage.local.set({ sessionStats: batchStats });

            // Stop if too many consecutive errors
            if (safetyController.state.consecutiveErrors >= 3) {
                console.error('Too many consecutive errors, stopping');
                batchRunning = false;
                notifyBackground('ERROR_LIMIT_REACHED', {
                    errors: safetyController.state.consecutiveErrors,
                    lastError: err.message
                });
                break;
            }

            // Wait longer after error
            await new Promise(resolve => setTimeout(resolve, 10000));
        }
    }

    console.log('Batch operation stopped', batchStats);
}

/**
 * Handle unfollow confirmation dialog
 * Twitter shows a confirmation popup when unfollowing
 */
async function handleUnfollowConfirmation() {
    // Wait a bit for the dialog to appear
    await new Promise(resolve => setTimeout(resolve, 500));

    // Look for confirmation button
    const confirmBtn = document.querySelector('[data-testid="confirmationSheetConfirm"]');
    if (confirmBtn) {
        await window.interactionExecutor.safeClick(confirmBtn);
        console.log('Clicked unfollow confirmation');
        await new Promise(resolve => setTimeout(resolve, 300));
    }
}

/**
 * Notify background script of events
 * Note: We don't expect a response, so we use a fire-and-forget pattern
 */
function notifyBackground(eventType, data = {}) {
    try {
        chrome.runtime.sendMessage({
            action: 'CONTENT_EVENT',
            eventType,
            data
        }, () => {
            // Ignore response, suppress "message channel closed" error
            if (chrome.runtime.lastError) {
                // Expected when popup is closed, ignore silently
            }
        });
    } catch (err) {
        console.log('[CS] Background notification skipped:', err.message);
    }
}

