/**
 * LinkedIn Connection Automation - Main Entry Point
 * 
 * Usage:
 *   node src/index.js                    # Uses default data/contacts.csv
 *   node src/index.js data/myfile.csv    # Uses custom data file
 * 
 * @author LinkedIn Automation Team
 * @version 2.0.0
 */

require('dotenv').config();

const path = require('path');
const ConnectionAutomation = require('./ConnectionAutomation');
const { log, LogLevel } = require('./utils/logger');
const CONFIG = require('./config/config');

// ============================================================================
// CONFIGURATION
// ============================================================================

// Default data file path (can be overridden via command line argument)
const DEFAULT_DATA_FILE = path.join(CONFIG.PATHS.dataDir, 'contacts.csv');

// Get data file from command line argument or use default
const dataFilePath = process.argv[2] || DEFAULT_DATA_FILE;

// ============================================================================
// MAIN EXECUTION
// ============================================================================

async function main() {
    console.log(`
╔═══════════════════════════════════════════════════════════════════════╗
║                                                                       ║
║       ██╗     ██╗███╗   ██╗██╗  ██╗███████╗██████╗ ██╗███╗   ██╗     ║
║       ██║     ██║████╗  ██║██║ ██╔╝██╔════╝██╔══██╗██║████╗  ██║     ║
║       ██║     ██║██╔██╗ ██║█████╔╝ █████╗  ██║  ██║██║██╔██╗ ██║     ║
║       ██║     ██║██║╚██╗██║██╔═██╗ ██╔══╝  ██║  ██║██║██║╚██╗██║     ║
║       ███████╗██║██║ ╚████║██║  ██╗███████╗██████╔╝██║██║ ╚████║     ║
║       ╚══════╝╚═╝╚═╝  ╚═══╝╚═╝  ╚═╝╚══════╝╚═════╝ ╚═╝╚═╝  ╚═══╝     ║
║                                                                       ║
║                 CONNECTION AUTOMATION v2.0                            ║
║                 🤖 Batch Processing Mode                              ║
║                                                                       ║
╚═══════════════════════════════════════════════════════════════════════╝
    `);

    log(LogLevel.INFO, `Data file: ${dataFilePath}`);
    log(LogLevel.INFO, `Output directory: ${CONFIG.PATHS.outputDir}`);

    // Create automation instance
    const automation = new ConnectionAutomation();

    try {
        // Run the automation
        const results = await automation.run(dataFilePath);

        // Exit with appropriate code
        if (results.failed === 0) {
            log(LogLevel.SUCCESS, '🎉 All connections sent successfully!');
            process.exit(0);
        } else {
            log(LogLevel.WARNING, `⚠️ Completed with ${results.failed} failures`);
            process.exit(1);
        }

    } catch (error) {
        log(LogLevel.ERROR, 'Fatal error in automation', error.message);
        console.error(error);
        process.exit(1);
    }
}

// Run the main function
main();
