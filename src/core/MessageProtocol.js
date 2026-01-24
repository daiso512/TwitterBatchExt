/**
 * MessageProtocol.js
 * Unified message protocol for extension communication.
 * Used by popup, service_worker, and content scripts.
 */

/**
 * Message Types - All possible actions in the extension
 */
const MessageTypes = {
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
const OperationModes = {
    AUTO: 'AUTO',               // Auto: Like + Follow
    FOLLOW_ONLY: 'FOLLOW_ONLY', // Only follow
    UNFOLLOW_ONLY: 'UNFOLLOW_ONLY', // Only unfollow
    SMART: 'SMART'              // Smart: Follow + Unfollow based on rules
};

/**
 * Event Types for CONTENT_EVENT
 */
const EventTypes = {
    STATS_UPDATE: 'STATS_UPDATE',
    BATCH_FAILED: 'BATCH_FAILED',
    LIMIT_REACHED: 'LIMIT_REACHED',
    ERROR_LIMIT_REACHED: 'ERROR_LIMIT_REACHED'
};

/**
 * Create a standardized message
 * @param {string} type - Message type from MessageTypes
 * @param {object} payload - Message payload
 * @returns {object} Standardized message object
 */
function createMessage(type, payload = {}) {
    return {
        type: type,
        action: type, // For backward compatibility
        payload: payload,
        timestamp: Date.now()
    };
}

/**
 * Create a START_AUTOPILOT message
 * @param {string} mode - Operation mode from OperationModes
 * @param {object} config - Optional configuration
 * @returns {object}
 */
function createStartMessage(mode = OperationModes.AUTO, config = {}) {
    return createMessage(MessageTypes.START_AUTOPILOT, {
        mode: mode,
        config: config
    });
}

/**
 * Create a STOP_AUTOPILOT message
 * @returns {object}
 */
function createStopMessage() {
    return createMessage(MessageTypes.STOP_AUTOPILOT, {});
}

/**
 * Create a SET_MODE message
 * @param {string} mode - Operation mode from OperationModes
 * @returns {object}
 */
function createSetModeMessage(mode) {
    return createMessage(MessageTypes.SET_MODE, { mode: mode });
}

/**
 * Create a STATS_UPDATE event message
 * @param {object} stats - Statistics object
 * @returns {object}
 */
function createStatsUpdateMessage(stats) {
    return createMessage(MessageTypes.CONTENT_EVENT, {
        eventType: EventTypes.STATS_UPDATE,
        stats: stats
    });
}

/**
 * Create an ERROR message
 * @param {string} error - Error message
 * @param {string} code - Optional error code
 * @returns {object}
 */
function createErrorMessage(error, code = 'UNKNOWN') {
    return createMessage(MessageTypes.ERROR, {
        error: error,
        code: code
    });
}

/**
 * Parse incoming message and extract standardized fields
 * @param {object} message - Raw message object
 * @returns {object} Normalized message
 */
function parseMessage(message) {
    // Handle both new and legacy message formats
    const type = message.type || message.action;
    const payload = message.payload || {};

    // Extract mode from various locations
    const mode = payload.mode || message.mode || OperationModes.AUTO;

    return {
        type: type,
        mode: mode,
        payload: payload,
        timestamp: message.timestamp || Date.now(),
        // Legacy fields for backward compatibility
        action: type,
        eventType: payload.eventType || message.eventType,
        data: payload.stats || payload.data || message.data
    };
}

/**
 * Check if message is a legacy format
 * @param {object} message
 * @returns {boolean}
 */
function isLegacyMessage(message) {
    return !message.type && message.action;
}

/**
 * Convert legacy message to new format
 * @param {object} message - Legacy message
 * @returns {object} New format message
 */
function convertLegacyMessage(message) {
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

// Make available globally for content scripts
if (typeof window !== 'undefined') {
    window.MessageProtocol = {
        MessageTypes,
        OperationModes,
        EventTypes,
        createMessage,
        createStartMessage,
        createStopMessage,
        createSetModeMessage,
        createStatsUpdateMessage,
        createErrorMessage,
        parseMessage,
        isLegacyMessage,
        convertLegacyMessage
    };
}
