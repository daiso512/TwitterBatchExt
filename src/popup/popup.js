document.addEventListener('DOMContentLoaded', async () => {
    const statusText = document.getElementById('statusText');
    const toggleBtn = document.getElementById('toggleBtn');
    const connectionCheck = document.getElementById('connectionCheck');
    const likesCount = document.getElementById('likesCount');
    const followsCount = document.getElementById('followsCount');
    const unfollowsCount = document.getElementById('unfollowsCount');
    const modeSelect = document.getElementById('modeSelect');
    const modeHint = document.getElementById('modeHint');
    const settingsLink = document.getElementById('settingsLink');

    // Mode hints
    const MODE_HINTS = {
        'AUTO': '自动点赞和关注推荐用户',
        'FOLLOW_ONLY': '只关注用户，不点赞',
        'UNFOLLOW_ONLY': '取消关注（需在关注列表页）',
        'SMART': '根据规则自动关注和取关'
    };

    // Check initial state
    try {
        const response = await chrome.runtime.sendMessage({ action: 'GET_STATUS' });
        if (response) {
            updateUI(response.isRunning || false);
        } else {
            console.warn('No response from background script');
            updateUI(false);
        }
    } catch (err) {
        console.error('Failed to get status:', err);
        statusText.textContent = 'Connection Error';
        statusText.style.color = '#ef4444';
        updateUI(false);
    }

    // Load saved mode
    const modeResult = await chrome.storage.local.get(['followManagerMode']);
    if (modeResult.followManagerMode) {
        modeSelect.value = modeResult.followManagerMode;
        updateModeHint(modeResult.followManagerMode);
    }

    // Load and display current stats
    await updateStats();

    // Set up periodic stats update when running
    let statsInterval = null;

    // 清理函数 - 防止内存泄漏
    window.addEventListener('beforeunload', () => {
        if (statsInterval) {
            clearInterval(statsInterval);
            statsInterval = null;
        }
    });

    // Mode change handler
    modeSelect.addEventListener('change', async () => {
        const newMode = modeSelect.value;
        updateModeHint(newMode);

        // Save mode to storage
        await chrome.storage.local.set({ followManagerMode: newMode });

        // Notify content script if running
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (tab && (tab.url.includes('twitter.com') || tab.url.includes('x.com'))) {
                await chrome.tabs.sendMessage(tab.id, { action: 'SET_MODE', mode: newMode });
            }
        } catch (err) {
            console.log('Could not set mode on content script:', err);
        }
    });

    // Settings link handler
    settingsLink.addEventListener('click', (e) => {
        e.preventDefault();
        chrome.runtime.openOptionsPage();
    });

    toggleBtn.addEventListener('click', async () => {
        const isRunning = toggleBtn.classList.contains('btn-danger');

        if (isRunning) {
            try {
                // Use new message format
                await chrome.runtime.sendMessage({
                    type: 'STOP_AUTOPILOT',
                    action: 'STOP_TASK',  // Legacy fallback
                    payload: {}
                });
                updateUI(false);
                if (statsInterval) {
                    clearInterval(statsInterval);
                    statsInterval = null;
                }
            } catch (err) {
                console.error('Failed to stop:', err);
                statusText.textContent = 'Error: ' + err.message;
                statusText.style.color = '#ef4444';
            }
        } else {
            try {
                const currentMode = modeSelect.value;
                console.log('Starting with mode:', currentMode);

                // Use new message format with mode in payload
                const response = await chrome.runtime.sendMessage({
                    type: 'START_AUTOPILOT',
                    action: 'START_TASK',  // Legacy fallback
                    mode: currentMode,     // Direct mode for compatibility
                    payload: {
                        mode: currentMode
                    }
                });

                if (response && response.status === 'failed') {
                    throw new Error(response.error || 'Failed to start');
                }

                updateUI(true);
                statsInterval = setInterval(updateStats, 2000);
            } catch (err) {
                console.error('Failed to start:', err);
                statusText.textContent = 'Error: ' + (err.message || '未知错误');
                statusText.style.color = '#ef4444';
                updateUI(false);
            }
        }
    });

    // Listen for stats updates from background/content script
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
        if (request.action === 'CONTENT_EVENT' && request.eventType === 'STATS_UPDATE') {
            displayStats(request.data);
        }

        // Handle error messages from background script
        if (request.action === 'SHOW_ERROR' || request.action === 'AUTOPILOT_FAILED') {
            const errorMsg = request.message || request.error || 'Unknown error';
            statusText.textContent = 'Error: ' + errorMsg;
            statusText.style.color = '#ef4444';
            updateUI(false);
            if (statsInterval) {
                clearInterval(statsInterval);
                statsInterval = null;
            }
        }

        // Handle batch failed event from content script
        if (request.action === 'CONTENT_EVENT' && request.eventType === 'BATCH_FAILED') {
            statusText.textContent = 'Failed: ' + (request.data.error || 'Unknown error');
            statusText.style.color = '#ef4444';
            updateUI(false);
            if (statsInterval) {
                clearInterval(statsInterval);
                statsInterval = null;
            }
        }

        return true; // Keep message channel open
    });

    /**
     * Update mode hint text
     */
    function updateModeHint(mode) {
        modeHint.textContent = MODE_HINTS[mode] || '';
    }

    /**
     * Update stats from storage
     */
    async function updateStats() {
        try {
            const result = await chrome.storage.local.get(['sessionStats']);
            const stats = result.sessionStats || { liked: 0, followed: 0, unfollowed: 0 };
            displayStats(stats);
        } catch (err) {
            console.error('Failed to load stats:', err);
        }
    }

    /**
     * Display stats in UI
     */
    function displayStats(stats) {
        likesCount.textContent = stats.liked || 0;
        followsCount.textContent = stats.followed || 0;
        unfollowsCount.textContent = stats.unfollowed || 0;
    }

    function updateUI(running) {
        if (running) {
            statusText.textContent = 'Running...';
            statusText.style.color = '#10b981';
            toggleBtn.textContent = 'Stop Autopilot';
            toggleBtn.className = 'btn btn-danger';
            connectionCheck.textContent = '🟢';
            modeSelect.disabled = true;
        } else {
            statusText.textContent = 'Paused';
            statusText.style.color = '#6b7280';
            toggleBtn.textContent = 'Start Autopilot';
            toggleBtn.className = 'btn btn-primary';
            connectionCheck.textContent = '🔴';
            modeSelect.disabled = false;
        }
    }
});

