/**
 * ConnectionAutomation Class
 * Main orchestration class for LinkedIn connection automation
 */

const CONFIG = require('./config/config');
const { log, LogLevel, logHeader, logSummary, saveResults, getTimestamp } = require('./utils/logger');
const DataLoader = require('./modules/DataLoader');
const BrowserManager = require('./modules/BrowserManager');
const ProfileConnector = require('./modules/ProfileConnector');
const { delayBetweenContacts } = require('./modules/HumanBehavior');

/**
 * ConnectionAutomation - Main class for batch LinkedIn connection processing
 */
class ConnectionAutomation {
    /**
     * Create a new ConnectionAutomation instance
     * @param {Object} options - Configuration options
     */
    constructor(options = {}) {
        this.config = { ...CONFIG, ...options };
        this.dataLoader = new DataLoader();
        this.browserManager = new BrowserManager();
        this.profileConnector = null;

        this.contacts = [];
        this.results = {
            startTime: null,
            endTime: null,
            totalContacts: 0,
            processed: 0,
            successful: 0,
            failed: 0,
            skipped: 0,
            details: [],
        };
    }

    /**
     * Load contacts from a CSV or Excel file
     * @param {string} filePath - Path to the data file
     * @returns {Promise<number>} Number of contacts loaded
     */
    async loadContacts(filePath) {
        this.contacts = await this.dataLoader.load(filePath);
        this.results.totalContacts = this.contacts.length;
        return this.contacts.length;
    }

    /**
     * Initialize the browser session
     * @returns {Promise<void>}
     */
    async initialize() {
        await this.browserManager.launch();
        this.profileConnector = new ProfileConnector(this.browserManager);
        log(LogLevel.SUCCESS, 'Automation initialized');
    }

    /**
     * Process all loaded contacts
     * @returns {Promise<Object>} Results summary
     */
    async processAllContacts() {
        if (this.contacts.length === 0) {
            log(LogLevel.WARNING, 'No contacts to process');
            return this.results;
        }

        this.results.startTime = getTimestamp();

        logHeader('LINKEDIN CONNECTION AUTOMATION', {
            'Total Contacts': this.contacts.length,
            'Started At': this.results.startTime,
            'Mode': 'Batch Processing (Single Tab)',
        });

        for (let i = 0; i < this.contacts.length; i++) {
            const contact = this.contacts[i];
            const progress = `[${i + 1}/${this.contacts.length}]`;

            log(LogLevel.INFO, `\n${'─'.repeat(60)}`);
            log(LogLevel.INFO, `${progress} Processing: ${contact.name}`);
            log(LogLevel.INFO, `URL: ${contact.url}`);
            log(LogLevel.INFO, `${'─'.repeat(60)}`);

            try {
                const result = await this.processContact(contact);
                this.recordResult(contact, result);

                if (result.success) {
                    log(LogLevel.SUCCESS, `${progress} ✅ ${contact.name} - CONNECTION SENT`);
                } else {
                    log(LogLevel.ERROR, `${progress} ❌ ${contact.name} - FAILED: ${result.error}`);
                }

            } catch (error) {
                log(LogLevel.ERROR, `${progress} ❌ ${contact.name} - ERROR: ${error.message}`);
                this.recordResult(contact, { success: false, error: error.message });

                if (!this.config.PROCESSING.continueOnError) {
                    log(LogLevel.WARNING, 'Stopping due to error (continueOnError is false)');
                    break;
                }
            }

            // Delay between contacts (except for last one)
            if (i < this.contacts.length - 1) {
                await delayBetweenContacts();
            }
        }

        this.results.endTime = getTimestamp();
        return this.results;
    }

    /**
     * Process a single contact
     * @param {Object} contact - Contact object
     * @returns {Promise<Object>} Result object
     */
    async processContact(contact) {
        return await this.profileConnector.connect(contact);
    }

    /**
     * Record the result of processing a contact
     * @param {Object} contact - Contact object
     * @param {Object} result - Result object
     */
    recordResult(contact, result) {
        this.results.processed++;

        const status = result.success ? 'sent' : 'failed';

        if (result.success) {
            this.results.successful++;
        } else {
            this.results.failed++;
        }

        // Update CSV with status
        this.dataLoader.updateContactStatus(contact, status);

        this.results.details.push({
            url: contact.url,
            name: contact.name,
            success: result.success,
            method: result.method || null,
            withNote: result.withNote || false,
            error: result.error || null,
            processedAt: getTimestamp(),
        });
    }

    /**
     * Get results summary
     * @returns {Object} Results object
     */
    getResults() {
        return this.results;
    }

    /**
     * Save results to JSON file
     * @param {string} filePath - Optional custom file path
     */
    saveResultsToFile(filePath = null) {
        const outputPath = filePath || this.config.PATHS.resultsFile;
        saveResults(outputPath, this.results);
    }

    /**
     * Print results summary
     */
    printSummary() {
        const successRate = this.results.processed > 0
            ? Math.round((this.results.successful / this.results.processed) * 100)
            : 0;

        logSummary({
            'Status': this.results.successful === this.results.totalContacts ? '✅ ALL SUCCESS' : '⚠️ COMPLETED WITH ISSUES',
            'Total Contacts': this.results.totalContacts,
            'Processed': this.results.processed,
            'Successful': `${this.results.successful} (${successRate}%)`,
            'Failed': this.results.failed,
            'Start Time': this.results.startTime,
            'End Time': this.results.endTime,
        });
    }

    /**
     * Shutdown the automation (close browser)
     * @param {boolean} keepBrowserOpen - If true, don't close the browser
     */
    async shutdown(keepBrowserOpen = false) {
        if (!keepBrowserOpen) {
            await this.browserManager.close();
        }
        log(LogLevel.INFO, 'Automation shutdown complete');
    }

    /**
     * Run the complete automation workflow
     * @param {string} dataFilePath - Path to the data file
     * @returns {Promise<Object>} Results summary
     */
    async run(dataFilePath) {
        try {
            // Load contacts
            await this.loadContacts(dataFilePath);

            // Initialize browser
            await this.initialize();

            // Process all contacts
            await this.processAllContacts();

            // Save and print results
            this.saveResultsToFile();
            this.printSummary();

            return this.results;

        } catch (error) {
            log(LogLevel.ERROR, 'Automation failed', error.message);
            throw error;

        } finally {
            // Optionally close browser
            // await this.shutdown(true); // Keep browser open for debugging
        }
    }
}

module.exports = ConnectionAutomation;
