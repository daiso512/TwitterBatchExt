/**
 * service_worker.js
 * The background brain of the extension.
 * Uses MessageProtocol for standardized communication.
 */

// ES6 Module imports (use .module.js version for Service Worker)
import { MessageTypes, OperationModes, parseMessage, createMessage } from '../core/MessageProtocol.module.js';

console.log('[SW] Service Worker started');

// State management
let isRunning = false;
let currentTabId = null;
let currentMode = OperationModes.AUTO;

// Listen for messages from Popup and Content Scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    console.log('[SW] Message received:', request);

    // 验证消息对象
    if (!request || typeof request !== 'object') {
        console.error('[SW] Invalid message received:', request);
        sendResponse({ status: 'error', error: 'Invalid message format' });
        return false;
    }

    // Parse message to normalized format
    const msg = parseMessage(request);

    // Handle GET_STATUS
    if (msg.type === MessageTypes.GET_STATUS || msg.type === 'GET_STATUS') {
        sendResponse({ isRunning, mode: currentMode });
        return true;
    }

    // Handle START (both legacy and new format)
    if (msg.type === MessageTypes.START_AUTOPILOT ||
        msg.type === 'START_TASK' ||
        msg.type === 'START_BATCH') {

        // Extract mode from message
        currentMode = msg.mode || msg.payload?.mode || OperationModes.AUTO;
        isRunning = true;

        console.log('[SW] Starting autopilot with mode:', currentMode);

        startAutopilot(currentMode).then(() => {
            sendResponse({ status: 'started', mode: currentMode });
        }).catch(err => {
            console.error('[SW] Failed to start autopilot:', err);
            isRunning = false;
            sendResponse({ status: 'failed', error: err.message });
        });
        return true;
    }

    // Handle STOP (both legacy and new format)
    if (msg.type === MessageTypes.STOP_AUTOPILOT ||
        msg.type === 'STOP_TASK' ||
        msg.type === 'STOP_BATCH') {

        isRunning = false;
        chrome.alarms.clearAll();

        if (currentTabId) {
            chrome.tabs.sendMessage(currentTabId, createMessage(MessageTypes.STOP_AUTOPILOT))
                .then(() => {
                    console.log('[SW] Stop signal sent to content script');
                    sendResponse({ status: 'stopped' });
                })
                .catch(err => {
                    console.error('[SW] Failed to send stop signal:', err);
                    sendResponse({ status: 'stopped', warning: 'Content script may not have received stop signal' });
                });
        } else {
            sendResponse({ status: 'stopped' });
        }
        return true;
    }

    // Handle SET_MODE
    if (msg.type === MessageTypes.SET_MODE || msg.type === 'SET_MODE') {
        currentMode = msg.mode || msg.payload?.mode || OperationModes.AUTO;

        // Forward to content script if running
        if (currentTabId && isRunning) {
            chrome.tabs.sendMessage(currentTabId, createMessage(MessageTypes.SET_MODE, { mode: currentMode }))
                .catch(err => console.error('[SW] Failed to forward SET_MODE:', err));
        }

        sendResponse({ status: 'ok', mode: currentMode });
        return true;
    }

    // Handle CONTENT_EVENT from content script
    if (msg.type === MessageTypes.CONTENT_EVENT || msg.type === 'CONTENT_EVENT') {
        console.log('[SW] Content event:', msg.payload?.eventType || request.eventType);
        // Broadcast to popup (fire-and-forget)
        chrome.runtime.sendMessage(request).catch(() => {
            // Popup might be closed, ignore error
        });
        // Send acknowledgment response
        sendResponse({ status: 'received' });
        return false;
    }

    // Unknown message type - send response to prevent channel timeout
    sendResponse({ status: 'unknown_message' });
    return false;
});

/**
 * Start autopilot with specified mode
 * @param {string} mode - Operation mode
 */
async function startAutopilot(mode) {
    // Find active X.com tab
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    const xTab = tabs.find(t => t.url && (t.url.includes('twitter.com') || t.url.includes('x.com')));

    if (!xTab) {
        const error = 'Please navigate to twitter.com or x.com first';
        console.warn('[SW]', error);
        isRunning = false;

        chrome.runtime.sendMessage({
            action: 'SHOW_ERROR',
            message: error
        }).catch(() => { });

        throw new Error(error);
    }

    currentTabId = xTab.id;

    try {
        // Send START message with mode to content script
        const startMessage = createMessage(MessageTypes.START_AUTOPILOT, {
            mode: mode,
            config: {}
        });

        console.log('[SW] Sending to content script:', startMessage);

        const response = await chrome.tabs.sendMessage(currentTabId, startMessage);

        if (response && response.status === 'failed') {
            throw new Error(response.error || 'Content script failed to start');
        }

        console.log('[SW] Autopilot started successfully:', response);

        // Set heartbeat alarm
        chrome.alarms.create('heartbeat', { periodInMinutes: 1 });

    } catch (err) {
        console.error('[SW] Failed to start autopilot:', err);
        isRunning = false;

        chrome.runtime.sendMessage({
            action: 'AUTOPILOT_FAILED',
            error: err.message
        }).catch(() => { });

        throw err;
    }
}

// Heartbeat to keep content script alive
chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === 'heartbeat' && isRunning && currentTabId) {
        chrome.tabs.sendMessage(currentTabId, createMessage(MessageTypes.PING))
            .catch(() => console.log('[SW] Tab likely closed, stopping'));
    }
});
