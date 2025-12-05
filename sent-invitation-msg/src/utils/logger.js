/**
 * Logger Utility Module
 * Provides consistent logging with timestamps and log levels
 */

const fs = require('fs');
const path = require('path');

// Log Levels
const LogLevel = {
    INFO: 'INFO',
    SUCCESS: 'SUCCESS',
    WARNING: 'WARNING',
    ERROR: 'ERROR',
    DEBUG: 'DEBUG',
    STEP: 'STEP',
};

// Emoji prefixes for each log level
const LOG_PREFIXES = {
    [LogLevel.INFO]: '📘',
    [LogLevel.SUCCESS]: '✅',
    [LogLevel.WARNING]: '⚠️',
    [LogLevel.ERROR]: '❌',
    [LogLevel.DEBUG]: '🔍',
    [LogLevel.STEP]: '📌',
};

/**
 * Get current timestamp in readable format
 */
function getTimestamp() {
    return new Date().toISOString().replace('T', ' ').substring(0, 19);
}

/**
 * Log a message with level and optional details
 * @param {string} level - Log level (INFO, SUCCESS, WARNING, ERROR, DEBUG, STEP)
 * @param {string} message - Main log message
 * @param {*} details - Optional additional details
 */
function log(level, message, details = null) {
    const timestamp = getTimestamp();
    const prefix = LOG_PREFIXES[level] || '📘';
    const logMessage = `[${timestamp}] ${prefix} [${level}] ${message}`;

    if (level === LogLevel.ERROR) {
        console.error(logMessage);
    } else if (level === LogLevel.WARNING) {
        console.warn(logMessage);
    } else {
        console.log(logMessage);
    }

    if (details) {
        const detailsStr = typeof details === 'object' ? JSON.stringify(details, null, 2) : details;
        console.log(`    └─ Details: ${detailsStr}`);
    }
}

/**
 * Log a step header for major operations
 * @param {number} stepNumber - Step number
 * @param {string} description - Step description
 */
function logStep(stepNumber, description) {
    console.log('\n' + '═'.repeat(70));
    log(LogLevel.STEP, `STEP ${stepNumber}: ${description}`);
    console.log('═'.repeat(70));
}

/**
 * Log a section header
 * @param {string} title - Section title
 */
function logSection(title) {
    console.log('\n' + '─'.repeat(50));
    console.log(`  ${title}`);
    console.log('─'.repeat(50));
}

/**
 * Log batch processing header
 * @param {string} title - Title text
 * @param {Object} info - Key-value pairs to display
 */
function logHeader(title, info = {}) {
    console.log('\n');
    console.log('╔════════════════════════════════════════════════════════════════════╗');
    console.log(`║  ${title.padEnd(66)} ║`);
    console.log('╠════════════════════════════════════════════════════════════════════╣');

    for (const [key, value] of Object.entries(info)) {
        const line = `${key}: ${value}`.substring(0, 64);
        console.log(`║  ${line.padEnd(66)} ║`);
    }

    console.log('╚════════════════════════════════════════════════════════════════════╝');
    console.log('\n');
}

/**
 * Log execution summary
 * @param {Object} summary - Summary data
 */
function logSummary(summary) {
    console.log('\n');
    console.log('╔════════════════════════════════════════════════════════════════════╗');
    console.log('║                          EXECUTION SUMMARY                         ║');
    console.log('╠════════════════════════════════════════════════════════════════════╣');

    for (const [key, value] of Object.entries(summary)) {
        const line = `${key}: ${value}`.substring(0, 64);
        console.log(`║  ${line.padEnd(66)} ║`);
    }

    console.log('╚════════════════════════════════════════════════════════════════════╝');
    console.log('\n');
}

/**
 * Save results to JSON file
 * @param {string} filePath - Path to save results
 * @param {Object} results - Results object
 */
function saveResults(filePath, results) {
    try {
        const dir = path.dirname(filePath);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }

        fs.writeFileSync(filePath, JSON.stringify(results, null, 2));
        log(LogLevel.SUCCESS, `Results saved to: ${filePath}`);
    } catch (error) {
        log(LogLevel.ERROR, 'Failed to save results', error.message);
    }
}

module.exports = {
    LogLevel,
    log,
    logStep,
    logSection,
    logHeader,
    logSummary,
    saveResults,
    getTimestamp,
};
