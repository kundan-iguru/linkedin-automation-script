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
    }

    /**
     * Load contacts from a file (auto-detects format based on extension)
     * @param {string} filePath - Path to the data file
     * @returns {Promise<Array>} Array of contact objects
     */
    async load(filePath) {
        const extension = path.extname(filePath).toLowerCase();

        log(LogLevel.INFO, `Loading contacts from: ${filePath}`);

        if (!fs.existsSync(filePath)) {
            throw new Error(`File not found: ${filePath}`);
        }

        switch (extension) {
            case '.csv':
                this.contacts = await this.loadCSV(filePath);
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
     * @returns {Promise<Array>} Array of contact objects
     */
    loadCSV(filePath) {
        return new Promise((resolve, reject) => {
            const contacts = [];

            fs.createReadStream(filePath)
                .pipe(csv())
                .on('data', (row) => {
                    contacts.push(this.normalizeContact(row));
                })
                .on('end', () => {
                    resolve(contacts);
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

        return data.map(row => this.normalizeContact(row));
    }

    /**
     * Normalize contact object to ensure consistent field names
     * @param {Object} row - Raw row from file
     * @returns {Object} Normalized contact object
     */
    normalizeContact(row) {
        return {
            url: row.url || row.URL || row.profile_url || row.linkedin_url || '',
            name: row.name || row.Name || row.full_name || row.fullName || '',
            customMessage: row.custom_message || row.customMessage || row.message || row.Message || '',
            // Additional optional fields
            company: row.company || row.Company || '',
            title: row.title || row.Title || row.job_title || '',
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
            } else if (!contact.url.includes('linkedin.com/in/')) {
                errors.push('Invalid LinkedIn URL');
            }

            if (!contact.name) {
                errors.push('Missing name');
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
