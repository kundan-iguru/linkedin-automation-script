/**
 * DataLoader Module
 * Handles loading contacts from CSV and Excel files
 */

const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const XLSX = require('xlsx');
const { log, LogLevel } = require('../utils/logger');

/**
 * DataLoader class for loading contacts from various file formats
 */
class DataLoader {
    constructor() {
        this.contacts = [];
        this.filePath = null;
        this.rawData = []; // Keep original data for CSV updates
    }

    /**
     * Load contacts from a file (auto-detects format based on extension)
     * @param {string} filePath - Path to the data file
     * @returns {Promise<Array>} Array of contact objects
     */
    async load(filePath) {
        const extension = path.extname(filePath).toLowerCase();
        this.filePath = filePath;

        log(LogLevel.INFO, `Loading contacts from: ${filePath}`);

        if (!fs.existsSync(filePath)) {
            throw new Error(`File not found: ${filePath}`);
        }

        switch (extension) {
            case '.csv':
                const { contacts, rawData } = await this.loadCSV(filePath);
                this.contacts = contacts;
                this.rawData = rawData;
                break;
            case '.xlsx':
            case '.xls':
                this.contacts = this.loadExcel(filePath);
                break;
            default:
                throw new Error(`Unsupported file format: ${extension}. Use .csv or .xlsx`);
        }

        // Validate contacts
        this.validateContacts();

        log(LogLevel.SUCCESS, `Loaded ${this.contacts.length} contacts`);
        return this.contacts;
    }

    /**
     * Load contacts from CSV file
     * @param {string} filePath - Path to CSV file
     * @returns {Promise<Object>} Object with contacts array and rawData
     */
    loadCSV(filePath) {
        return new Promise((resolve, reject) => {
            const contacts = [];
            const rawData = [];

            fs.createReadStream(filePath)
                .pipe(csv())
                .on('data', (row) => {
                    rawData.push({ ...row }); // Keep original row
                    contacts.push(this.normalizeContact(row, rawData.length - 1));
                })
                .on('end', () => {
                    resolve({ contacts, rawData });
                })
                .on('error', (error) => {
                    reject(error);
                });
        });
    }

    /**
     * Load contacts from Excel file
     * @param {string} filePath - Path to Excel file
     * @returns {Array} Array of contact objects
     */
    loadExcel(filePath) {
        const workbook = XLSX.readFile(filePath);
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const data = XLSX.utils.sheet_to_json(worksheet);
        this.rawData = data;

        return data.map((row, index) => this.normalizeContact(row, index));
    }

    /**
     * Normalize contact object to ensure consistent field names
     * @param {Object} row - Raw row from file
     * @param {number} index - Row index in original data
     * @returns {Object} Normalized contact object
     */
    normalizeContact(row, index) {
        return {
            url: row.url || row.URL || row.profile_url || row.linkedin_url || '',
            name: row.name || row.Name || row.full_name || row.fullName || '',
            customMessage: row.custom_message || row.customMessage || row.message || row.Message || '',
            // Additional optional fields
            company: row.company || row.Company || '',
            title: row.title || row.Title || row.job_title || '',
            status: row.status || row.Status || '',
            // Keep track of original row index
            _rowIndex: index,
        };
    }

    /**
     * Validate that all contacts have required fields
     */
    validateContacts() {
        const validContacts = [];
        const invalidContacts = [];

        for (const contact of this.contacts) {
            const errors = [];

            if (!contact.url) {
                errors.push('Missing URL');
            } else if (!contact.url.includes('linkedin.com')) {
                // Accept both regular profiles and Sales Navigator URLs
                errors.push('Invalid LinkedIn URL');
            }

            if (!contact.name) {
                errors.push('Missing name');
            }

            // Skip if already processed (has status)
            if (contact.status && (contact.status.toLowerCase() === 'sent' || contact.status.toLowerCase() === 'failed')) {
                log(LogLevel.INFO, `Skipping already processed: ${contact.name} (${contact.status})`);
                continue;
            }

            if (errors.length > 0) {
                invalidContacts.push({ contact, errors });
                log(LogLevel.WARNING, `Invalid contact: ${contact.name || contact.url}`, errors);
            } else {
                validContacts.push(contact);
            }
        }

        if (invalidContacts.length > 0) {
            log(LogLevel.WARNING, `Skipped ${invalidContacts.length} invalid contacts`);
        }

        this.contacts = validContacts;
    }

    /**
     * Update contact status in CSV file
     * @param {Object} contact - Contact object with _rowIndex
     * @param {string} status - Status to set ('sent' or 'failed')
     */
    updateContactStatus(contact, status) {
        if (!this.filePath || !this.rawData.length) {
            log(LogLevel.WARNING, 'Cannot update CSV: file path or data not available');
            return;
        }

        const rowIndex = contact._rowIndex;
        if (rowIndex === undefined || rowIndex >= this.rawData.length) {
            log(LogLevel.WARNING, `Cannot update CSV: invalid row index ${rowIndex}`);
            return;
        }

        // Update the raw data
        this.rawData[rowIndex].status = status;

        // Write back to CSV
        this.saveCSV();
        log(LogLevel.SUCCESS, `📝 Updated CSV: ${contact.name} → ${status}`);
    }

    /**
     * Save raw data back to CSV file
     */
    saveCSV() {
        if (!this.filePath || !this.rawData.length) return;

        try {
            // Get headers from first row
            const headers = Object.keys(this.rawData[0]);

            // Build CSV content
            let csvContent = headers.join(',') + '\n';

            for (const row of this.rawData) {
                const values = headers.map(header => {
                    const value = row[header] || '';
                    // Escape values with commas or quotes
                    if (value.includes(',') || value.includes('"') || value.includes('\n')) {
                        return `"${value.replace(/"/g, '""')}"`;
                    }
                    return value;
                });
                csvContent += values.join(',') + '\n';
            }

            fs.writeFileSync(this.filePath, csvContent);
        } catch (error) {
            log(LogLevel.ERROR, 'Failed to save CSV', error.message);
        }
    }

    /**
     * Get all loaded contacts
     * @returns {Array} Array of contact objects
     */
    getContacts() {
        return this.contacts;
    }

    /**
     * Get contact count
     * @returns {number} Number of loaded contacts
     */
    getCount() {
        return this.contacts.length;
    }
}

module.exports = DataLoader;

