/**
 * options.js
 * 配置页面逻辑
 */

// 默认配置
const DEFAULT_CONFIG = {
    minDelay: 4000,
    maxDelay: 9000,
    dailyLimit: 400,
    hourlyLimit: 45
};

// 默认关注筛选配置
const DEFAULT_FILTER_CONFIG = {
    follow: {
        enabled: true,
        minFollowers: 0,
        maxFollowers: Infinity,
        mustBeVerified: false
    },
    unfollow: {
        enabled: false,
        skipVerified: true,
        skipMutuals: true
    }
};

// 页面加载时
document.addEventListener('DOMContentLoaded', async () => {
    // 初始化 Tab 切换
    initTabs();

    await loadSettings();
    await loadFilterSettings();
    await loadStats();
    await loadWhitelist();

    // 绑定事件
    document.getElementById('saveBtn').addEventListener('click', saveAllSettings);
    document.getElementById('resetBtn').addEventListener('click', resetToDefaults);

    // 白名单事件
    document.getElementById('addWhitelistBtn').addEventListener('click', addToWhitelist);
    document.getElementById('whitelistInput').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addToWhitelist();
    });
    document.getElementById('exportWhitelistBtn').addEventListener('click', exportWhitelist);
    document.getElementById('importWhitelistBtn').addEventListener('click', () => {
        document.getElementById('importFileInput').click();
    });
    document.getElementById('importFileInput').addEventListener('change', importWhitelist);
});

/**
 * 初始化 Tab 切换
 */
function initTabs() {
    const tabs = document.querySelectorAll('.tab');
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            // 移除所有 active 状态
            tabs.forEach(t => t.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));

            // 添加 active 状态
            tab.classList.add('active');
            const tabId = tab.getAttribute('data-tab');
            document.getElementById('tab-' + tabId).classList.add('active');
        });
    });
}

/**
 * 从 storage 加载配置
 */
async function loadSettings() {
    try {
        const result = await chrome.storage.local.get(['settings']);
        const settings = result.settings || DEFAULT_CONFIG;

        document.getElementById('dailyLimit').value = settings.dailyLimit;
        document.getElementById('hourlyLimit').value = settings.hourlyLimit;
        document.getElementById('minDelay').value = settings.minDelay;
        document.getElementById('maxDelay').value = settings.maxDelay;
    } catch (err) {
        console.error('Failed to load settings:', err);
    }
}

/**
 * 加载关注筛选设置
 */
async function loadFilterSettings() {
    try {
        const result = await chrome.storage.local.get(['userFilterConfig']);
        const config = result.userFilterConfig || DEFAULT_FILTER_CONFIG;

        // 关注设置
        document.getElementById('followMinFollowers').value = config.follow?.minFollowers || 0;
        const maxFollowers = config.follow?.maxFollowers;
        document.getElementById('followMaxFollowers').value = (maxFollowers && maxFollowers !== Infinity) ? maxFollowers : '';
        document.getElementById('followMustBeVerified').checked = config.follow?.mustBeVerified || false;

        // 取关设置
        document.getElementById('unfollowEnabled').checked = config.unfollow?.enabled || false;
        document.getElementById('unfollowSkipVerified').checked = config.unfollow?.skipVerified !== false;
        document.getElementById('unfollowSkipMutuals').checked = config.unfollow?.skipMutuals !== false;
    } catch (err) {
        console.error('Failed to load filter settings:', err);
    }
}

/**
 * 加载当前统计数据
 */
async function loadStats() {
    try {
        const result = await chrome.storage.local.get(['safetyControllerState', 'followManagerStats', 'sessionStats']);
        const state = result.safetyControllerState || {
            dailyCount: 0,
            actionTimestamps: [],
            consecutiveErrors: 0
        };
        const followStats = result.followManagerStats || { followed: 0, unfollowed: 0 };
        const sessionStats = result.sessionStats || { followed: 0, unfollowed: 0 };

        // 更新显示
        document.getElementById('statDailyCount').textContent = state.dailyCount || 0;

        // 计算近1小时的操作数
        const oneHourAgo = Date.now() - (60 * 60 * 1000);
        const hourlyCount = (state.actionTimestamps || []).filter(
            timestamp => timestamp > oneHourAgo
        ).length;
        document.getElementById('statHourlyCount').textContent = hourlyCount;

        document.getElementById('statFollowed').textContent = sessionStats.followed || followStats.followed || 0;
        document.getElementById('statUnfollowed').textContent = sessionStats.unfollowed || followStats.unfollowed || 0;
        document.getElementById('statErrors').textContent = state.consecutiveErrors || 0;
    } catch (err) {
        console.error('Failed to load stats:', err);
    }
}

/**
 * 加载白名单
 */
async function loadWhitelist() {
    try {
        const result = await chrome.storage.local.get(['whitelist']);
        const whitelist = result.whitelist || [];

        renderWhitelistTags(whitelist);
        document.getElementById('whitelistCount').textContent = whitelist.length;
    } catch (err) {
        console.error('Failed to load whitelist:', err);
    }
}

/**
 * 渲染白名单标签
 */
function renderWhitelistTags(whitelist) {
    const container = document.getElementById('whitelistTags');
    container.innerHTML = '';

    whitelist.forEach(username => {
        const tag = document.createElement('span');
        tag.className = 'whitelist-tag';

        // 安全地创建用户名文本节点 - 修复 XSS 漏洞
        const usernameText = document.createTextNode(`@${username} `);
        tag.appendChild(usernameText);

        // 创建删除按钮
        const removeBtn = document.createElement('span');
        removeBtn.className = 'remove-btn';
        removeBtn.setAttribute('data-username', username);
        removeBtn.textContent = '×';
        removeBtn.style.cursor = 'pointer';

        // 绑定删除事件
        removeBtn.addEventListener('click', async () => {
            await removeFromWhitelist(username);
        });

        tag.appendChild(removeBtn);
        container.appendChild(tag);
    });
}

/**
 * 添加到白名单
 */
async function addToWhitelist() {
    const input = document.getElementById('whitelistInput');
    const username = input.value.trim().replace(/^@/, '');

    if (!username) return;

    try {
        const result = await chrome.storage.local.get(['whitelist']);
        const whitelist = result.whitelist || [];

        if (!whitelist.includes(username.toLowerCase())) {
            whitelist.push(username.toLowerCase());
            await chrome.storage.local.set({ whitelist });
            renderWhitelistTags(whitelist);
            document.getElementById('whitelistCount').textContent = whitelist.length;
        }

        input.value = '';
    } catch (err) {
        console.error('Failed to add to whitelist:', err);
    }
}

/**
 * 从白名单移除
 */
async function removeFromWhitelist(username) {
    try {
        const result = await chrome.storage.local.get(['whitelist']);
        let whitelist = result.whitelist || [];

        whitelist = whitelist.filter(u => u !== username.toLowerCase());
        await chrome.storage.local.set({ whitelist });
        renderWhitelistTags(whitelist);
        document.getElementById('whitelistCount').textContent = whitelist.length;
    } catch (err) {
        console.error('Failed to remove from whitelist:', err);
    }
}

/**
 * 导出白名单
 */
async function exportWhitelist() {
    try {
        const result = await chrome.storage.local.get(['whitelist']);
        const whitelist = result.whitelist || [];

        const blob = new Blob([whitelist.join('\n')], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'x-batch-whitelist.txt';
        a.click();
        URL.revokeObjectURL(url);
    } catch (err) {
        console.error('Failed to export whitelist:', err);
    }
}

/**
 * 导入白名单
 */
async function importWhitelist(event) {
    const file = event.target.files[0];
    if (!file) return;

    try {
        const text = await file.text();
        const usernames = text.split(/[\n,]/).map(u => u.trim().replace(/^@/, '').toLowerCase()).filter(u => u);

        const result = await chrome.storage.local.get(['whitelist']);
        const whitelist = result.whitelist || [];

        // Merge without duplicates
        const merged = [...new Set([...whitelist, ...usernames])];
        await chrome.storage.local.set({ whitelist: merged });

        renderWhitelistTags(merged);
        document.getElementById('whitelistCount').textContent = merged.length;

        showSaveStatus(`✓ 已导入 ${usernames.length} 个用户`);
    } catch (err) {
        console.error('Failed to import whitelist:', err);
        alert('导入失败，请检查文件格式');
    }

    // Reset file input
    event.target.value = '';
}

/**
 * 保存所有设置
 */
async function saveAllSettings() {
    // 保存基本设置，添加 NaN 验证
    const dailyLimit = parseInt(document.getElementById('dailyLimit').value);
    const hourlyLimit = parseInt(document.getElementById('hourlyLimit').value);
    const minDelay = parseInt(document.getElementById('minDelay').value);
    const maxDelay = parseInt(document.getElementById('maxDelay').value);

    // 验证是否为有效数字
    if (isNaN(dailyLimit) || isNaN(hourlyLimit) || isNaN(minDelay) || isNaN(maxDelay)) {
        alert('请输入有效的数字！');
        return;
    }

    const settings = {
        dailyLimit,
        hourlyLimit,
        minDelay,
        maxDelay
    };

    // 验证
    if (settings.minDelay >= settings.maxDelay) {
        alert('最小延迟必须小于最大延迟！');
        return;
    }

    if (settings.dailyLimit < 1 || settings.hourlyLimit < 1) {
        alert('限制值必须大于0！');
        return;
    }

    if (settings.hourlyLimit > settings.dailyLimit) {
        alert('每小时限制不能超过每日限制！');
        return;
    }

    // 保存关注筛选设置
    const maxFollowersVal = document.getElementById('followMaxFollowers').value;
    const filterConfig = {
        follow: {
            enabled: true,
            minFollowers: parseInt(document.getElementById('followMinFollowers').value) || 0,
            maxFollowers: maxFollowersVal ? parseInt(maxFollowersVal) : Infinity,
            mustBeVerified: document.getElementById('followMustBeVerified').checked
        },
        unfollow: {
            enabled: document.getElementById('unfollowEnabled').checked,
            skipVerified: document.getElementById('unfollowSkipVerified').checked,
            skipMutuals: document.getElementById('unfollowSkipMutuals').checked
        }
    };

    try {
        await chrome.storage.local.set({ settings, userFilterConfig: filterConfig });
        showSaveStatus('✓ 已保存');
        console.log('Settings saved:', settings, filterConfig);
    } catch (err) {
        console.error('Failed to save settings:', err);
        alert('保存失败，请重试');
    }
}

/**
 * 显示保存状态
 */
function showSaveStatus(message) {
    const saveStatus = document.getElementById('saveStatus');
    saveStatus.textContent = message;
    saveStatus.classList.add('show');
    setTimeout(() => {
        saveStatus.classList.remove('show');
    }, 2000);
}

/**
 * 恢复默认设置
 */
async function resetToDefaults() {
    if (!confirm('确定要恢复默认设置吗？')) {
        return;
    }

    document.getElementById('dailyLimit').value = DEFAULT_CONFIG.dailyLimit;
    document.getElementById('hourlyLimit').value = DEFAULT_CONFIG.hourlyLimit;
    document.getElementById('minDelay').value = DEFAULT_CONFIG.minDelay;
    document.getElementById('maxDelay').value = DEFAULT_CONFIG.maxDelay;

    // 重置关注筛选设置
    document.getElementById('followMinFollowers').value = 0;
    document.getElementById('followMaxFollowers').value = '';
    document.getElementById('followMustBeVerified').checked = false;
    document.getElementById('unfollowEnabled').checked = false;
    document.getElementById('unfollowSkipVerified').checked = true;
    document.getElementById('unfollowSkipMutuals').checked = true;

    await chrome.storage.local.set({
        settings: DEFAULT_CONFIG,
        userFilterConfig: DEFAULT_FILTER_CONFIG
    });

    showSaveStatus('✓ 已恢复默认');
}

