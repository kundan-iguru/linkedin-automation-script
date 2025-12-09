/**
 * Configuration Module
 * Centralized configuration for LinkedIn Connection Automation
 */

const path = require('path');

const CONFIG = {
    // Browser Configuration
    BROWSER: {
        headless: false,
        executablePath: process.env.CHROME_EXECUTABLE_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        userDataDir: process.env.USER_DATA_DIR || 'C:\\Users\\Admin\\AppData\\Local\\Google\\Chrome\\User Data Puppeteer',
        viewport: { width: 1366, height: 768 },
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-blink-features=AutomationControlled',
            '--disable-infobars',
            '--no-default-browser-check',
            `--profile-directory=${process.env.PROFILE_DIR || 'Default'}`,
        ],
    },

    // Timeouts (in milliseconds)
    TIMEOUTS: {
        navigation: 60000,
        default: 30000,
        elementWait: 10000,
        dropdownWait: 5000,
    },

    // Human-like Delays (in milliseconds)
    DELAYS: {
        // Page load - wait for content to appear
        pageLoad: { min: 3000, max: 5000 },

        // Before clicking - humans look before clicking
        beforeClick: { min: 800, max: 1500 },

        // After clicking - humans wait to see result
        afterClick: { min: 2000, max: 3500 },

        // Dropdown appearing - humans wait for menu
        dropdown: { min: 1500, max: 2500 },

        // Between keystrokes - humans type at variable speed
        typing: { min: 80, max: 180 },

        // Pause during typing - humans sometimes pause mid-sentence
        typingPause: { min: 300, max: 800 },

        // Before form submit - humans review before sending
        beforeSubmit: { min: 1500, max: 3000 },

        // Final wait after action - humans observe the result
        finalWait: { min: 3000, max: 5000 },

        // Scroll delay - humans scroll naturally
        scroll: { min: 500, max: 1200 },

        // Mouse hover delay - humans hover before clicking
        hover: { min: 300, max: 700 },

        // Reading delay - simulates human reading content
        reading: { min: 2000, max: 4000 },

        // Between contacts - delay between processing each contact
        betweenContacts: { min: 30000, max: 60000 }, // 30-60 seconds
    },

    // File Paths
    PATHS: {
        dataDir: path.join(__dirname, '..', '..', 'data'),
        outputDir: path.join(__dirname, '..', '..', 'output'),
        screenshotsDir: path.join(__dirname, '..', '..', 'output', 'screenshots'),
        resultsFile: path.join(__dirname, '..', '..', 'output', 'results.json'),
    },

    // Message Template with placeholders
    // Available placeholders: {name}, {firstName}, {company}, {title}
    MESSAGE_TEMPLATE: process.env.MESSAGE_TEMPLATE
        ? process.env.MESSAGE_TEMPLATE.replace(/\\n/g, '\n')
        : `Hi {firstName},

I would like to join your network.

Agenda:
Exploring opportunities to collaborate and share ideas.`,

    // Default message (fallback if template fails)
    DEFAULT_MESSAGE: 'Hi, I came across your profile and would love to connect with you!',

    // Processing Options
    PROCESSING: {
        maxRetries: 2,              // Retry failed connections
        continueOnError: true,      // Continue processing other contacts on error
        saveScreenshotOnError: true,
    },
};

module.exports = CONFIG;
