/**
 * ProfileConnector Module
 * Handles LinkedIn profile connection logic
 */

const CONFIG = require('../config/config');
const { log, LogLevel, logStep } = require('../utils/logger');
const {
    randomDelay,
    humanReadingDelay,
    humanHoverDelay,
    beforeClickDelay,
    afterClickDelay,
    humanScroll,
    randomMouseMovement,
    humanTypeText,
} = require('./HumanBehavior');

/**
 * ProfileConnector class for handling LinkedIn connection workflow
 */
class ProfileConnector {
    constructor(browserManager) {
        this.browserManager = browserManager;
    }

    /**
     * Get the current page from browser manager
     */
    get page() {
        return this.browserManager.getPage();
    }

    /**
     * Parse message template with contact data
     * Replaces {name}, {firstName}, {company}, {title} placeholders
     * @param {string} template - Message template with placeholders
     * @param {Object} contact - Contact object with data
     * @returns {string} Parsed message
     */
    parseMessageTemplate(template, contact) {
        const firstName = contact.name ? contact.name.split(' ')[0] : '';

        return template
            .replace(/{name}/g, contact.name || '')
            .replace(/{firstName}/g, firstName)
            .replace(/{company}/g, contact.company || '')
            .replace(/{title}/g, contact.title || '')
            .trim();
    }

    /**
     * Execute the full connection workflow for a contact
     * @param {Object} contact - Contact object with url, name, customMessage
     * @returns {Promise<Object>} Result object
     */
    async connect(contact) {
        const result = {
            success: false,
            url: contact.url,
            name: contact.name,
            method: null,
            withNote: false,
            error: null,
        };

        try {
            // Navigate to profile
            await this.browserManager.navigateTo(contact.url);

            // Verify session
            await this.browserManager.verifySession();

            // Human-like: Scroll to see the profile
            await humanScroll(this.page, 'down', 150);
            await randomDelay(1000, 2000);

            // Step 1: Find and click Connect button
            const connectResult = await this.findAndClickConnect();
            if (!connectResult.success) {
                result.error = 'Failed to click Connect button';
                return result;
            }
            result.method = connectResult.method;

            // Step 2: Prepare message
            // Priority: custom_message from CSV > MESSAGE_TEMPLATE > DEFAULT_MESSAGE
            let message;
            if (contact.customMessage && contact.customMessage.trim()) {
                // Use custom message from CSV (also parse placeholders)
                message = this.parseMessageTemplate(contact.customMessage, contact);
                log(LogLevel.INFO, '📝 Using custom message from CSV');
            } else if (CONFIG.MESSAGE_TEMPLATE) {
                // Use template with placeholders
                message = this.parseMessageTemplate(CONFIG.MESSAGE_TEMPLATE, contact);
                log(LogLevel.INFO, '📝 Using message template');
            } else {
                // Fallback to default
                message = CONFIG.DEFAULT_MESSAGE;
                log(LogLevel.INFO, '📝 Using default message');
            }

            log(LogLevel.DEBUG, `Message preview: "${message.substring(0, 50)}..."`);

            // Step 3: Handle dialog and send invitation
            const sendResult = await this.handleDialogAndSend(message, connectResult.expectsPopup);

            result.success = sendResult.success;
            result.withNote = sendResult.withNote;
            result.error = sendResult.error;

        } catch (error) {
            log(LogLevel.ERROR, `Connection failed for ${contact.name}`, error.message);
            result.error = error.message;

            if (CONFIG.PROCESSING.saveScreenshotOnError) {
                await this.browserManager.takeScreenshot(`error_${contact.name.replace(/\s+/g, '_')}`);
            }
        }

        return result;
    }

    /**
     * Find and click Connect button
     * CASE 1: Direct Connect button
     * CASE 2: Connect via More dropdown
     */
    async findAndClickConnect() {
        logStep(1, 'Finding and Clicking Connect Button');

        // Human-like: Observe the profile first
        log(LogLevel.INFO, '👀 Observing profile page...');
        await humanReadingDelay('profile information');
        await humanScroll(this.page, 'down', 200);
        await randomDelay(1000, 2000);
        await humanScroll(this.page, 'up', 100);

        // CASE 1: Direct Connect Button
        log(LogLevel.INFO, '🔍 CASE 1: Looking for DIRECT Connect button...');
        await randomMouseMovement(this.page);
        await beforeClickDelay();

        try {
            const directResult = await this.page.evaluate(() => {
                const profileSection = document.querySelector('main > section.artdeco-card') ||
                    document.querySelector('main section[data-member-id]') ||
                    document.querySelector('section.artdeco-card') ||
                    document;

                const allButtons = profileSection.querySelectorAll('button');

                for (const btn of allButtons) {
                    const text = btn.textContent.trim();
                    const ariaLabel = btn.getAttribute('aria-label') || '';
                    const isVisible = btn.offsetParent !== null;

                    const isInsideDropdown = btn.closest('.artdeco-dropdown__content') !== null ||
                        btn.closest('[aria-hidden="true"]') !== null;

                    if (isInsideDropdown) continue;

                    if ((text === 'Connect' || text.includes('Connect') ||
                        ariaLabel.toLowerCase().includes('connect')) &&
                        isVisible && !btn.disabled) {

                        if (!text.includes('More') && !ariaLabel.includes('More')) {
                            btn.click();
                            return { success: true, buttonText: text };
                        }
                    }
                }

                return { success: false };
            });

            if (directResult.success) {
                log(LogLevel.SUCCESS, `✅ CASE 1 SUCCESS: Direct Connect clicked!`);
                await afterClickDelay();
                return {
                    success: true,
                    method: 'Direct Connect Button',
                    expectsPopup: false,
                    usedMoreDropdown: false
                };
            }
        } catch (e) {
            log(LogLevel.DEBUG, 'CASE 1 failed:', e.message);
        }

        // CASE 2: Connect via More dropdown
        log(LogLevel.INFO, '🔍 CASE 2: Looking for Connect in "More" dropdown...');
        await randomMouseMovement(this.page);
        await humanReadingDelay('action buttons');

        try {
            // Click More button
            const moreClicked = await this.page.evaluate(() => {
                const profileSection = document.querySelector('main > section.artdeco-card') ||
                    document.querySelector('section.artdeco-card') ||
                    document;

                let moreBtn = profileSection.querySelector('button[aria-label="More actions"]') ||
                    profileSection.querySelector('button[aria-label*="More"]');

                if (!moreBtn) {
                    const buttons = profileSection.querySelectorAll('button');
                    for (const btn of buttons) {
                        const text = btn.textContent.trim();
                        const isVisible = btn.offsetParent !== null;
                        const isDropdownTrigger = btn.classList.contains('artdeco-dropdown__trigger');

                        if ((text === 'More' || isDropdownTrigger) && isVisible) {
                            moreBtn = btn;
                            break;
                        }
                    }
                }

                if (moreBtn && moreBtn.offsetParent !== null) {
                    moreBtn.click();
                    return { success: true };
                }
                return { success: false };
            });

            if (!moreClicked.success) {
                log(LogLevel.ERROR, '❌ Could not find "More" button');
                return { success: false, method: null, expectsPopup: false };
            }

            log(LogLevel.SUCCESS, '✅ More button clicked - waiting for dropdown...');
            await randomDelay(CONFIG.DELAYS.dropdown.min, CONFIG.DELAYS.dropdown.max);

            // Click Connect in dropdown
            const dropdownResult = await this.page.evaluate(() => {
                const dropdown = document.querySelector('.artdeco-dropdown__content:not([aria-hidden="true"])') ||
                    document.querySelector('.artdeco-dropdown__content');

                if (!dropdown) {
                    return { success: false };
                }

                const items = dropdown.querySelectorAll(
                    '.artdeco-dropdown__item, [role="button"], div[aria-label*="connect"], div[aria-label*="Invite"]'
                );

                for (const item of items) {
                    const text = item.textContent.trim();
                    const ariaLabel = item.getAttribute('aria-label') || '';
                    const isVisible = item.offsetParent !== null;

                    if ((text.includes('Connect') || ariaLabel.toLowerCase().includes('connect') ||
                        ariaLabel.toLowerCase().includes('invite')) && isVisible) {
                        item.click();
                        return { success: true, buttonText: text };
                    }
                }

                return { success: false };
            });

            if (dropdownResult.success) {
                log(LogLevel.SUCCESS, `✅ CASE 2 SUCCESS: Connect clicked from dropdown!`);
                await afterClickDelay();
                return {
                    success: true,
                    method: 'More Dropdown → Connect',
                    expectsPopup: true,
                    usedMoreDropdown: true
                };
            }
        } catch (e) {
            log(LogLevel.WARNING, 'CASE 2 failed:', e.message);
        }

        // Both cases failed
        log(LogLevel.ERROR, '❌ FAILED: Could not find Connect button');
        await this.browserManager.takeScreenshot('no_connect_button');
        return { success: false, method: null, expectsPopup: false };
    }

    /**
     * Handle invitation dialog and send
     * @param {string} message - Custom message to send
     * @param {boolean} expectsPopup - Whether popup is expected
     */
    async handleDialogAndSend(message, expectsPopup) {
        logStep(2, 'Handling Invitation Dialog');

        log(LogLevel.INFO, '⏳ Checking for invitation dialog...');
        await randomDelay(1500, 2500);

        // Check for dialog
        const dialogInfo = await this.page.evaluate(() => {
            const sendInviteModal = document.querySelector('.artdeco-modal.send-invite');
            const genericDialog = document.querySelector('[role="dialog"]') || document.querySelector('.artdeco-modal');
            const dialog = sendInviteModal || genericDialog;

            if (!dialog) {
                return { exists: false };
            }

            const addNoteBtn = dialog.querySelector('button[aria-label="Add a note"]');
            const sendWithoutNoteBtn = dialog.querySelector('button[aria-label="Send without a note"]');
            const textareaExists = dialog.querySelector('textarea#custom-message, textarea[name="message"]') !== null;

            return {
                exists: true,
                hasAddNoteButton: !!addNoteBtn,
                hasSendWithoutNoteButton: !!sendWithoutNoteBtn,
                hasTextarea: textareaExists,
            };
        });

        // No dialog appeared
        if (!dialogInfo.exists) {
            log(LogLevel.INFO, 'No dialog appeared after clicking Connect');

            const directSuccess = await this.page.evaluate(() => {
                const pageText = document.body.innerText;
                return pageText.includes('Pending') ||
                    pageText.includes('Invitation sent') ||
                    pageText.includes('Request sent');
            });

            if (directSuccess) {
                log(LogLevel.SUCCESS, '🎉 Invitation sent directly without popup!');
                return { success: true, withNote: false };
            }

            if (!expectsPopup) {
                log(LogLevel.WARNING, '⚠️ No dialog - checking for direct success...');
                await randomDelay(2000, 3000);

                const laterSuccess = await this.page.evaluate(() => {
                    const pageText = document.body.innerText;
                    return pageText.includes('Pending') ||
                        pageText.includes('Invitation sent');
                });

                if (laterSuccess) {
                    log(LogLevel.SUCCESS, '🎉 Invitation sent directly (no note)!');
                    return { success: true, withNote: false };
                }
            }

            return { success: false, withNote: false, error: 'Dialog did not appear' };
        }

        log(LogLevel.SUCCESS, '✅ Dialog detected');

        // Click "Add a note" if available and no textarea yet
        if (dialogInfo.hasAddNoteButton && !dialogInfo.hasTextarea) {
            log(LogLevel.INFO, '🖱️ Clicking "Add a note" button...');
            await beforeClickDelay();

            await this.page.evaluate(() => {
                let btn = document.querySelector('.artdeco-modal.send-invite button[aria-label="Add a note"]');
                if (!btn) {
                    const buttons = document.querySelectorAll('.artdeco-modal button, [role="dialog"] button');
                    for (const b of buttons) {
                        if (b.textContent.trim().includes('Add a note') && b.offsetParent !== null) {
                            btn = b;
                            break;
                        }
                    }
                }
                if (btn) btn.click();
            });

            await afterClickDelay();
        }

        // Type message if textarea exists
        const hasTextarea = await this.page.evaluate(() => {
            return document.querySelector('textarea#custom-message, .connect-button-send-invite__custom-message') !== null;
        });

        let withNote = false;
        if (hasTextarea) {
            await this.typeMessage(message);
            withNote = true;
        }

        // Click Send button
        const sendSuccess = await this.clickSend();

        return { success: sendSuccess, withNote };
    }

    /**
     * Type connection message
     * @param {string} message - Message to type
     */
    async typeMessage(message) {
        logStep(3, 'Typing Connection Message');

        await beforeClickDelay();

        // Focus and clear textarea
        await this.page.evaluate(() => {
            const textarea = document.querySelector('textarea#custom-message') ||
                document.querySelector('.connect-button-send-invite__custom-message') ||
                document.querySelector('.artdeco-modal.send-invite textarea');
            if (textarea) {
                textarea.focus();
                textarea.click();
            }
        });

        await randomDelay(500, 1000);

        // Clear existing text
        await this.page.keyboard.down('Control');
        await new Promise(r => setTimeout(r, 100));
        await this.page.keyboard.press('a');
        await this.page.keyboard.up('Control');
        await new Promise(r => setTimeout(r, 200));
        await this.page.keyboard.press('Backspace');

        // Type message with human-like speed
        log(LogLevel.INFO, `⌨️ Typing message (${message.length} chars)...`);
        await this.page.keyboard.type(message, { delay: 80 + Math.random() * 100 });

        log(LogLevel.SUCCESS, '✅ Message typed');
    }

    /**
     * Click the Send button
     */
    async clickSend() {
        logStep(4, 'Clicking Send Button');

        await beforeClickDelay();

        const sendClicked = await this.page.evaluate(() => {
            const selectors = [
                'button[aria-label="Send invitation"]',
                'button[aria-label="Send now"]',
                '.artdeco-modal.send-invite button[aria-label*="Send"]',
            ];

            for (const sel of selectors) {
                const btn = document.querySelector(sel);
                if (btn && btn.offsetParent !== null && !btn.disabled) {
                    btn.click();
                    return { success: true };
                }
            }

            // Fallback: find Send button by text
            const buttons = document.querySelectorAll('.artdeco-modal button, [role="dialog"] button');
            for (const btn of buttons) {
                const text = btn.textContent.trim();
                if ((text === 'Send' || text === 'Send now' || text.includes('Send invitation')) &&
                    btn.offsetParent !== null && !btn.disabled) {
                    btn.click();
                    return { success: true };
                }
            }

            return { success: false };
        });

        if (sendClicked.success) {
            log(LogLevel.SUCCESS, '✅ Send button clicked');
            await afterClickDelay();

            // Verify success
            await randomDelay(2000, 3000);
            const success = await this.page.evaluate(() => {
                const dialogClosed = document.querySelector('.artdeco-modal.send-invite') === null;
                const pageText = document.body.innerText;
                return dialogClosed || pageText.includes('Pending') || pageText.includes('Invitation sent');
            });

            return success;
        }

        log(LogLevel.ERROR, '❌ Failed to click Send button');
        return false;
    }
}

module.exports = ProfileConnector;
