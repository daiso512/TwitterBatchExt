/**
 * MessageProtocol.module.js
 * ES6 Module version for Service Worker
 */

/**
 * Message Types - All possible actions in the extension
 */
export const MessageTypes = {
    // Status
    GET_STATUS: 'GET_STATUS',
    PING: 'PING',

    // Autopilot Control
    START_AUTOPILOT: 'START_AUTOPILOT',
    STOP_AUTOPILOT: 'STOP_AUTOPILOT',

    // Mode
    SET_MODE: 'SET_MODE',
    GET_MODE: 'GET_MODE',

    // Stats
    GET_STATS: 'GET_STATS',
    STATS_UPDATE: 'STATS_UPDATE',

    // Whitelist
    WHITELIST_ADD: 'WHITELIST_ADD',
    WHITELIST_REMOVE: 'WHITELIST_REMOVE',
    WHITELIST_GET: 'WHITELIST_GET',

    // Events
    CONTENT_EVENT: 'CONTENT_EVENT',
    ERROR: 'ERROR',

    // Legacy support (will be deprecated)
    START_TASK: 'START_TASK',
    STOP_TASK: 'STOP_TASK',
    START_BATCH: 'START_BATCH',
    STOP_BATCH: 'STOP_BATCH'
};

/**
 * Operation Modes
 */
export const OperationModes = {
    AUTO: 'AUTO',               // Auto: Like + Follow
    FOLLOW_ONLY: 'FOLLOW_ONLY', // Only follow
    UNFOLLOW_ONLY: 'UNFOLLOW_ONLY', // Only unfollow
    SMART: 'SMART'              // Smart: Follow + Unfollow based on rules
};

/**
 * Event Types for CONTENT_EVENT
 */
export const EventTypes = {
    STATS_UPDATE: 'STATS_UPDATE',
    BATCH_FAILED: 'BATCH_FAILED',
    LIMIT_REACHED: 'LIMIT_REACHED',
    ERROR_LIMIT_REACHED: 'ERROR_LIMIT_REACHED'
};

/**
 * Create a standardized message
 */
export function createMessage(type, payload = {}) {
    return {
        type: type,
        action: type,
        payload: payload,
        timestamp: Date.now()
    };
}

/**
 * Create a START_AUTOPILOT message
 */
export function createStartMessage(mode = OperationModes.AUTO, config = {}) {
    return createMessage(MessageTypes.START_AUTOPILOT, {
        mode: mode,
        config: config
    });
}

/**
 * Create a STOP_AUTOPILOT message
 */
export function createStopMessage() {
    return createMessage(MessageTypes.STOP_AUTOPILOT, {});
}

/**
 * Create a SET_MODE message
 */
export function createSetModeMessage(mode) {
    return createMessage(MessageTypes.SET_MODE, { mode: mode });
}

/**
 * Create a STATS_UPDATE event message
 */
export function createStatsUpdateMessage(stats) {
    return createMessage(MessageTypes.CONTENT_EVENT, {
        eventType: EventTypes.STATS_UPDATE,
        stats: stats
    });
}

/**
 * Create an ERROR message
 */
export function createErrorMessage(error, code = 'UNKNOWN') {
    return createMessage(MessageTypes.ERROR, {
        error: error,
        code: code
    });
}

/**
 * Parse incoming message and extract standardized fields
 */
export function parseMessage(message) {
    const type = message.type || message.action;
    const payload = message.payload || {};
    const mode = payload.mode || message.mode || OperationModes.AUTO;

    return {
        type: type,
        mode: mode,
        payload: payload,
        timestamp: message.timestamp || Date.now(),
        action: type,
        eventType: payload.eventType || message.eventType,
        data: payload.stats || payload.data || message.data
    };
}

/**
 * Check if message is a legacy format
 */
export function isLegacyMessage(message) {
    return !message.type && message.action;
}

/**
 * Convert legacy message to new format
 */
export function convertLegacyMessage(message) {
    const legacyMapping = {
        'START_TASK': MessageTypes.START_AUTOPILOT,
        'STOP_TASK': MessageTypes.STOP_AUTOPILOT,
        'START_BATCH': MessageTypes.START_AUTOPILOT,
        'STOP_BATCH': MessageTypes.STOP_AUTOPILOT
    };

    const newType = legacyMapping[message.action] || message.action;

    return createMessage(newType, {
        mode: message.mode,
        ...message
    });
}
