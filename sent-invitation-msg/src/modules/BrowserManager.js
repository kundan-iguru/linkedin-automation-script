/**
 * BrowserManager Module
 * Handles browser session management with Puppeteer
 */

const fs = require('fs');
const puppeteer = require('puppeteer-core');
const CONFIG = require('../config/config');
const { log, LogLevel } = require('../utils/logger');
const { randomDelay, randomMouseMovement } = require('./HumanBehavior');

/**
 * BrowserManager class for managing Puppeteer browser sessions
 */
class BrowserManager {
    constructor() {
        this.browser = null;
        this.page = null;
        this.isInitialized = false;
    }

    /**
     * Launch the browser with saved profile
     * @returns {Promise<void>}
     */
    async launch() {
        log(LogLevel.INFO, 'Launching browser with saved profile...');

        // Validation: Check if executable exists
        if (!fs.existsSync(CONFIG.BROWSER.executablePath)) {
            const errorMsg = `Chrome executable not found at: ${CONFIG.BROWSER.executablePath}`;
            log(LogLevel.ERROR, errorMsg);
            log(LogLevel.INFO, '👉 Please update CHROME_EXECUTABLE_PATH in .env file');
            throw new Error(errorMsg);
        }

        try {
            this.browser = await puppeteer.launch({
                headless: CONFIG.BROWSER.headless,
                executablePath: CONFIG.BROWSER.executablePath,
                userDataDir: CONFIG.BROWSER.userDataDir,
                args: CONFIG.BROWSER.args,
            });

            // Get or create page
            const pages = await this.browser.pages();
            this.page = pages.length > 0 ? pages[0] : await this.browser.newPage();

            // Configure page
            await this.configurePage();

            this.isInitialized = true;
            log(LogLevel.SUCCESS, 'Browser launched successfully');

        } catch (error) {
            log(LogLevel.ERROR, 'Failed to launch browser', error.message);
            throw error;
        }
    }

    /**
     * Configure page settings
     */
    async configurePage() {
        // Set viewport
        await this.page.setViewport(CONFIG.BROWSER.viewport);

        // Set timeouts
        this.page.setDefaultNavigationTimeout(CONFIG.TIMEOUTS.navigation);
        this.page.setDefaultTimeout(CONFIG.TIMEOUTS.default);

        // Set user agent
        await this.page.setUserAgent(
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        );

        // Capture console logs from browser (optional)
        // this.page.on('console', msg => {
        //     if (msg.type() === 'log') {
        //         console.log('🌐 BROWSER:', msg.text());
        //     }
        // });

        log(LogLevel.DEBUG, 'Page configured with viewport and user agent');
    }

    /**
     * Get the current page (single tab reuse)
     * @returns {Object} Puppeteer page object
     */
    getPage() {
        if (!this.isInitialized) {
            throw new Error('Browser not initialized. Call launch() first.');
        }
        return this.page;
    }

    /**
     * Navigate to a URL
     * @param {string} url - URL to navigate to
     * @returns {Promise<void>}
     */
    async navigateTo(url) {
        log(LogLevel.INFO, `Navigating to: ${url}`);

        try {
            await this.page.goto(url, {
                waitUntil: 'domcontentloaded',
                timeout: CONFIG.TIMEOUTS.navigation,
            });

            log(LogLevel.SUCCESS, 'Page loaded successfully');

            // Human-like: Wait for page to fully render
            await randomDelay(
                CONFIG.DELAYS.pageLoad.min,
                CONFIG.DELAYS.pageLoad.max
            );

            // Human-like: Random mouse movement after page load
            await randomMouseMovement(this.page);

        } catch (error) {
            log(LogLevel.ERROR, 'Navigation failed', error.message);
            throw error;
        }
    }

    /**
     * Verify LinkedIn session is active
     * @returns {Promise<boolean>}
     */
    async verifySession() {
        const url = this.page.url();

        if (!url.includes('linkedin.com')) {
            log(LogLevel.WARNING, 'Not on LinkedIn - possible redirect');
            return false;
        }

        const isLoggedIn = await this.page.evaluate(() => {
            return document.querySelector('nav') !== null ||
                document.querySelector('.global-nav') !== null;
        });

        if (!isLoggedIn) {
            log(LogLevel.WARNING, 'Could not verify LinkedIn login status');
        }

        return isLoggedIn;
    }

    /**
     * Take a screenshot
     * @param {string} name - Screenshot name
     * @returns {Promise<string>} Screenshot file path
     */
    async takeScreenshot(name) {
        const timestamp = Date.now();
        const filename = `${CONFIG.PATHS.screenshotsDir}/screenshot_${name}_${timestamp}.png`;

        try {
            await this.page.screenshot({ path: filename });
            log(LogLevel.DEBUG, `Screenshot saved: ${filename}`);
            return filename;
        } catch (error) {
            log(LogLevel.WARNING, 'Failed to take screenshot', error.message);
            return null;
        }
    }

    /**
     * Close the browser
     * @returns {Promise<void>}
     */
    async close() {
        if (this.browser) {
            log(LogLevel.INFO, 'Closing browser...');
            await this.browser.close();
            this.browser = null;
            this.page = null;
            this.isInitialized = false;
            log(LogLevel.SUCCESS, 'Browser closed');
        }
    }

    /**
     * Check if browser is running
     * @returns {boolean}
     */
    isRunning() {
        return this.isInitialized && this.browser !== null;
    }
}

module.exports = BrowserManager;
