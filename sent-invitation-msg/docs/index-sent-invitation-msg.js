import puppeteer from 'puppeteer-core';

// ============================================================================
// CONFIGURATION
// ============================================================================
const CONFIG = {
    BROWSER: {
        executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        userDataDir: 'C:\\Users\\Admin\\AppData\\Local\\Google\\Chrome\\User Data Puppeteer',
        headless: false,
        viewport: { width: 1920, height: 1080 },
    },
    TIMEOUTS: {
        navigation: 60000,
        default: 60000,
        elementWait: 5000,
        dropdownWait: 3000,
    },
    // Human-like delay ranges (in milliseconds)
    DELAYS: {
        // Page loading - humans wait and look around
        pageLoad: { min: 3000, max: 5000 },

        // Before clicking any button - humans don't click instantly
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
    },
    CONNECTION_MESSAGE: 'Hi, I would like to connect with you and expand my professional network.',
};

// ============================================================================
// LOGGING UTILITIES
// ============================================================================
const LogLevel = {
    INFO: 'INFO',
    SUCCESS: 'SUCCESS',
    WARNING: 'WARNING',
    ERROR: 'ERROR',
    DEBUG: 'DEBUG',
    STEP: 'STEP',
};

function getTimestamp() {
    return new Date().toISOString().replace('T', ' ').substring(0, 19);
}

function log(level, message, details = null) {
    const timestamp = getTimestamp();
    const prefix = {
        [LogLevel.INFO]: '📘',
        [LogLevel.SUCCESS]: '✅',
        [LogLevel.WARNING]: '⚠️',
        [LogLevel.ERROR]: '❌',
        [LogLevel.DEBUG]: '🔍',
        [LogLevel.STEP]: '📌',
    };

    const logMessage = `[${timestamp}] ${prefix[level] || '📘'} [${level}] ${message}`;

    if (level === LogLevel.ERROR) {
        console.error(logMessage);
    } else if (level === LogLevel.WARNING) {
        console.warn(logMessage);
    } else {
        console.log(logMessage);
    }

    if (details) {
        console.log(`    └─ Details: ${typeof details === 'object' ? JSON.stringify(details) : details}`);
    }
}

function logStep(stepNumber, description) {
    console.log('\n' + '═'.repeat(70));
    log(LogLevel.STEP, `STEP ${stepNumber}: ${description}`);
    console.log('═'.repeat(70));
}

// ============================================================================
// HUMAN-LIKE DELAY UTILITIES
// ============================================================================

/**
 * Creates a random delay between min and max milliseconds
 * Reason: LinkedIn has bot detection, random delays simulate human behavior
 */
function randomDelay(min = 1500, max = 2500) {
    const delay = Math.floor(Math.random() * (max - min + 1)) + min;
    log(LogLevel.DEBUG, `⏱️ Human delay: ${delay}ms`);
    return new Promise((resolve) => setTimeout(resolve, delay));
}

/**
 * Simulates human reading time based on content length
 * Reason: Humans need time to read and process information
 */
async function humanReadingDelay(contentDescription = 'content') {
    const delay = Math.floor(Math.random() * (CONFIG.DELAYS.reading.max - CONFIG.DELAYS.reading.min + 1)) + CONFIG.DELAYS.reading.min;
    log(LogLevel.DEBUG, `👀 Reading ${contentDescription} for ${delay}ms`);
    await new Promise((resolve) => setTimeout(resolve, delay));
}

/**
 * Simulates mouse hover before clicking
 * Reason: Humans hover over elements before clicking
 */
async function humanHoverDelay() {
    const delay = Math.floor(Math.random() * (CONFIG.DELAYS.hover.max - CONFIG.DELAYS.hover.min + 1)) + CONFIG.DELAYS.hover.min;
    log(LogLevel.DEBUG, `🖱️ Hovering for ${delay}ms before click`);
    await new Promise((resolve) => setTimeout(resolve, delay));
}

/**
 * Simulates delay before clicking a button
 * Reason: Humans don't click buttons instantly - they look first
 */
async function beforeClickDelay() {
    const delay = Math.floor(Math.random() * (CONFIG.DELAYS.beforeClick.max - CONFIG.DELAYS.beforeClick.min + 1)) + CONFIG.DELAYS.beforeClick.min;
    log(LogLevel.DEBUG, `🎯 Preparing to click in ${delay}ms`);
    await new Promise((resolve) => setTimeout(resolve, delay));
}

/**
 * Simulates delay after clicking
 * Reason: Humans wait to see the result of their action
 */
async function afterClickDelay() {
    const delay = Math.floor(Math.random() * (CONFIG.DELAYS.afterClick.max - CONFIG.DELAYS.afterClick.min + 1)) + CONFIG.DELAYS.afterClick.min;
    log(LogLevel.DEBUG, `⏳ Waiting for action result: ${delay}ms`);
    await new Promise((resolve) => setTimeout(resolve, delay));
}

/**
 * Simulates scrolling behavior with delay
 * Reason: Humans scroll naturally to view content
 */
async function humanScroll(page, direction = 'down', amount = 300) {
    const delay = Math.floor(Math.random() * (CONFIG.DELAYS.scroll.max - CONFIG.DELAYS.scroll.min + 1)) + CONFIG.DELAYS.scroll.min;
    log(LogLevel.DEBUG, `📜 Scrolling ${direction} with ${delay}ms delay`);

    await page.evaluate((dir, amt) => {
        window.scrollBy({
            top: dir === 'down' ? amt : -amt,
            behavior: 'smooth'
        });
    }, direction, amount);

    await new Promise((resolve) => setTimeout(resolve, delay));
}

/**
 * Random mouse movement to simulate human behavior
 * Reason: Bots move mouse in straight lines, humans don't
 */
async function randomMouseMovement(page) {
    const x = Math.floor(Math.random() * 800) + 200;
    const y = Math.floor(Math.random() * 400) + 100;

    try {
        await page.mouse.move(x, y, { steps: Math.floor(Math.random() * 10) + 5 });
        log(LogLevel.DEBUG, `🖱️ Random mouse movement to (${x}, ${y})`);
    } catch (e) {
        // Ignore mouse movement errors
    }

    await new Promise((resolve) => setTimeout(resolve, Math.random() * 300 + 100));
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Safely clicks an element using CSS or XPath selector with human-like delays
 * Reason: LinkedIn's DOM can be inconsistent, safe clicking prevents crashes
 */
async function safeClick(page, selector, type = 'css', timeout = 5000, description = 'element') {
    try {
        log(LogLevel.DEBUG, `Attempting to click ${description}`, { selector, type, timeout });

        // Human-like: hover delay before click
        await humanHoverDelay();

        if (type === 'xpath') {
            // Human-like: small delay before looking for element
            await beforeClickDelay();

            const clicked = await page.evaluate((xpathSelector) => {
                const result = document.evaluate(
                    xpathSelector,
                    document,
                    null,
                    XPathResult.FIRST_ORDERED_NODE_TYPE,
                    null
                );
                const element = result.singleNodeValue;
                if (element && element.offsetParent !== null) {
                    element.click();
                    return true;
                }
                return false;
            }, selector);

            if (clicked) {
                log(LogLevel.SUCCESS, `Clicked ${description} successfully`);
                // Human-like: wait after click to see result
                await afterClickDelay();
                return true;
            }

            // Wait and retry once with human-like delay
            await randomDelay(1000, 2000);
            const retryClicked = await page.evaluate((xpathSelector) => {
                const result = document.evaluate(
                    xpathSelector,
                    document,
                    null,
                    XPathResult.FIRST_ORDERED_NODE_TYPE,
                    null
                );
                const element = result.singleNodeValue;
                if (element && element.offsetParent !== null) {
                    element.click();
                    return true;
                }
                return false;
            }, selector);

            if (retryClicked) {
                log(LogLevel.SUCCESS, `Clicked ${description} successfully (after retry)`);
                await afterClickDelay();
                return true;
            }

            log(LogLevel.DEBUG, `${description} not found or not visible`);
            return false;
        } else {
            // Human-like: delay before interacting with CSS selector
            await beforeClickDelay();

            await page.waitForSelector(selector, { timeout });

            // Human-like: move mouse to element area before clicking
            await randomMouseMovement(page);

            await page.click(selector);
            log(LogLevel.SUCCESS, `Clicked ${description} successfully`);

            // Human-like: wait after click
            await afterClickDelay();
            return true;
        }
    } catch (e) {
        log(LogLevel.DEBUG, `Click failed for ${description}`, e.message);
        return false;
    }
}

/**
 * Types text with human-like delays and occasional pauses
 * Reason: Rapid typing is flagged as bot behavior
 */
async function humanTypeText(page, element, text) {
    log(LogLevel.INFO, `⌨️ Typing message with human-like speed (${text.length} chars)`);

    let charCount = 0;
    const pauseEvery = Math.floor(Math.random() * 15) + 10; // Pause every 10-25 characters

    for (const char of text) {
        // Normal typing delay
        const typingDelay = Math.floor(Math.random() * (CONFIG.DELAYS.typing.max - CONFIG.DELAYS.typing.min + 1)) + CONFIG.DELAYS.typing.min;

        await element.type(char);
        await new Promise((resolve) => setTimeout(resolve, typingDelay));

        charCount++;

        // Occasional longer pause (like human thinking)
        if (charCount % pauseEvery === 0) {
            const pauseDelay = Math.floor(Math.random() * (CONFIG.DELAYS.typingPause.max - CONFIG.DELAYS.typingPause.min + 1)) + CONFIG.DELAYS.typingPause.min;
            log(LogLevel.DEBUG, `💭 Thinking pause: ${pauseDelay}ms`);
            await new Promise((resolve) => setTimeout(resolve, pauseDelay));
        }

        // Random extra delay for some characters (spaces, punctuation)
        if (char === ' ' || char === '.' || char === ',') {
            const extraDelay = Math.floor(Math.random() * 150) + 50;
            await new Promise((resolve) => setTimeout(resolve, extraDelay));
        }
    }

    log(LogLevel.SUCCESS, '⌨️ Finished typing message');
}

/**
 * Takes a screenshot with timestamp
 * Reason: Helps debug issues in production by capturing state
 */
async function takeScreenshot(page, name) {
    const timestamp = Date.now();
    const filename = `screenshot_${name}_${timestamp}.png`;
    await page.screenshot({ path: filename });
    log(LogLevel.INFO, `Screenshot saved: ${filename}`);
    return filename;
}

/**
 * Checks if we're still on LinkedIn and logged in
 * Reason: Session might expire or redirect might occur
 */
async function verifyLinkedInSession(page) {
    const url = page.url();
    if (!url.includes('linkedin.com')) {
        throw new Error('Not on LinkedIn - possible redirect or session issue');
    }

    const isLoggedIn = await page.evaluate(() => {
        return document.querySelector('nav') !== null || document.querySelector('.global-nav') !== null;
    });

    if (!isLoggedIn) {
        log(LogLevel.WARNING, 'Could not verify LinkedIn login status - proceeding anyway');
    }
    return true;
}

// ============================================================================
// CONNECTION FLOW FUNCTIONS
// ============================================================================

/**
 * STEP 1: Find and click Connect button
 * Handles three scenarios:
 *   1a. Direct Connect button visible on profile
 *   1b. Connect via "More" dropdown menu
 *   1c. Fallback methods
 */
async function findAndClickConnectButton(page) {
    logStep(1, 'Finding and Clicking Connect Button');

    // Human-like: Read and observe the profile first
    log(LogLevel.INFO, '👀 Observing profile page like a human would...');
    await humanReadingDelay('profile information');

    // Human-like: Scroll down a bit to look at the profile
    await humanScroll(page, 'down', 200);
    await randomDelay(1000, 2000);
    await humanScroll(page, 'up', 100);

    let connectClicked = false;
    let method = '';

    // --- Method 1a: Scoped Search - Find Connect button in profile actions section ---
    log(LogLevel.INFO, 'Method 1a: Looking for Connect button in profile actions section (scoped search)');

    // Human-like: Random mouse movement while looking
    await randomMouseMovement(page);
    await beforeClickDelay();

    try {
        connectClicked = await page.evaluate(() => {
            // Step 1: Find the profile actions container first
            const actionContainers = [
                '.pvs-profile-actions__custom',           // New LinkedIn UI (your custom selector)
                '.pv-top-card-v2-ctas__custom',           // Alternative container (your custom selector)
                '.pvs-profile-actions',                   // Standard profile actions
                '.pv-top-card-v2-ctas',                   // Alternative standard container
                '.pv-top-card__cta-container',            // Older UI
                '.artdeco-card .mt2',                     // Fallback container
            ];

            let actionsSection = null;
            let sectionFound = null;

            for (const selector of actionContainers) {
                actionsSection = document.querySelector(selector);
                if (actionsSection) {
                    sectionFound = selector;
                    console.log("✅ Found actions section:", selector);
                    break;
                }
            }

            if (!actionsSection) {
                console.log("⚠️ Could not find profile actions section, falling back to full page search");
                actionsSection = document;
                sectionFound = 'document (fallback)';
            }

            // Step 2: Now search for Connect button ONLY inside this section
            const buttons = actionsSection.querySelectorAll('button');
            console.log(`Found ${buttons.length} buttons in actions section: ${sectionFound}`);

            let connectBtn = null;

            // Look for Connect button
            for (const btn of buttons) {
                const text = btn.textContent.trim();
                const isVisible = btn.offsetParent !== null;
                console.log("  Button:", text, "| Visible:", isVisible);

                if ((text === 'Connect' || text.includes('Connect')) && isVisible && !btn.disabled) {
                    connectBtn = btn;
                    break;
                }
            }

            // If not found, look for Invite button (older UI)
            if (!connectBtn) {
                for (const btn of buttons) {
                    const text = btn.textContent.trim();
                    const isVisible = btn.offsetParent !== null;

                    if (text.includes('Invite') && isVisible && !btn.disabled) {
                        connectBtn = btn;
                        break;
                    }
                }
            }

            if (connectBtn) {
                console.log("🎯 Found Connect button:", connectBtn.textContent.trim());
                connectBtn.click();
                return {
                    success: true,
                    buttonText: connectBtn.textContent.trim(),
                    section: sectionFound
                };
            }

            console.log("❌ Connect button not found in actions section");
            return { success: false, section: sectionFound };
        });

        if (connectClicked.success) {
            log(LogLevel.SUCCESS, `Direct Connect button clicked via scoped search`, {
                buttonText: connectClicked.buttonText,
                section: connectClicked.section
            });
            method = `Scoped Search (${connectClicked.section})`;
            // Human-like: Wait after clicking
            await afterClickDelay();
        } else {
            log(LogLevel.INFO, 'Connect button not found in actions section, trying More dropdown...');
            // Human-like: Looking around for other options
            await randomDelay(1500, 2500);
            connectClicked = false;
        }
    } catch (e) {
        log(LogLevel.WARNING, 'Method 1a (scoped search) failed', e.message);
        connectClicked = false;
    }

    // --- Method 1b: Connect via "More" button dropdown ---
    if (!connectClicked || !connectClicked.success) {
        log(LogLevel.INFO, 'Method 1b: Looking for Connect option in "More" dropdown');

        // Human-like: Looking for the More button
        await randomMouseMovement(page);
        await humanReadingDelay('action buttons');

        try {
            // Also use scoped search for More button
            const moreButtonSelectors = [
                '.pvs-profile-actions__custom button[aria-label*="More"]',
                '.pvs-profile-actions button[aria-label*="More actions"]',
                '.pvs-profile-actions button[aria-label*="More"]',
                'button[aria-label*="More actions"]',
                'button[aria-label*="More"]',
                '.artdeco-dropdown__trigger',
                'button.pvs-profile-actions__action--more',
            ];

            let moreClicked = false;
            for (const selector of moreButtonSelectors) {
                log(LogLevel.DEBUG, `Trying More button selector: ${selector}`);
                moreClicked = await safeClick(page, selector, 'css', CONFIG.TIMEOUTS.dropdownWait, '"More" button');
                if (moreClicked) break;
                // Human-like: Small pause between tries
                await randomDelay(500, 1000);
            }

            if (moreClicked) {
                log(LogLevel.SUCCESS, '"More" button clicked - waiting for dropdown to appear');

                // Human-like: Wait for dropdown and observe options
                await randomDelay(CONFIG.DELAYS.dropdown.min, CONFIG.DELAYS.dropdown.max);
                await humanReadingDelay('dropdown menu options');

                const dropdownConnectClicked = await page.evaluate(() => {
                    // Search in dropdown menu items
                    const menuItems = Array.from(document.querySelectorAll('[role="menuitem"], .artdeco-dropdown__item, li button, .pvs-overflow-actions-dropdown__item'));

                    console.log(`Found ${menuItems.length} menu items in dropdown`);

                    for (const item of menuItems) {
                        const text = item.textContent.trim();
                        console.log("  Menu item:", text);
                        if ((text.includes('Connect') || text.includes('Invite')) && item.offsetParent !== null) {
                            item.click();
                            return { success: true, buttonText: text };
                        }
                    }

                    // Fallback: any button with Connect text that's now visible
                    const buttons = Array.from(document.querySelectorAll('button'));
                    const btn = buttons.find((b) => {
                        const txt = b.textContent.trim();
                        return (txt.includes('Connect') || txt.includes('Invite')) && b.offsetParent !== null && !b.disabled;
                    });

                    if (btn) {
                        btn.click();
                        return { success: true, buttonText: btn.textContent.trim() };
                    }

                    return { success: false };
                });

                if (dropdownConnectClicked.success) {
                    log(LogLevel.SUCCESS, 'Connect option clicked from dropdown', { buttonText: dropdownConnectClicked.buttonText });
                    method = 'More Dropdown → Connect';
                    // Human-like: Wait after clicking
                    await afterClickDelay();
                    connectClicked = { success: true };
                } else {
                    log(LogLevel.WARNING, 'Connect option not found in dropdown menu');
                }
            } else {
                log(LogLevel.INFO, '"More" button not found on this profile');
            }
        } catch (e) {
            log(LogLevel.WARNING, 'Method 1b failed', e.message);
        }
    }

    // Check final result
    const isSuccess = connectClicked && (connectClicked.success === true || connectClicked === true);

    if (!isSuccess) {
        log(LogLevel.ERROR, 'FATAL: Could not find Connect button using any method');
        log(LogLevel.INFO, 'Possible reasons:', {
            reasons: [
                'Already connected with this person',
                'Connection request already sent (Pending)',
                'Profile has connection disabled',
                'LinkedIn UI has changed',
            ],
        });
        await takeScreenshot(page, 'no_connect_button');
        return { success: false, method: null };
    }

    log(LogLevel.SUCCESS, `Connect button clicked successfully`, { method });
    return { success: true, method };
}

/**
 * STEP 2: Handle the invitation dialog
 * After clicking Connect, LinkedIn shows:
 *   - Dialog with "Add a note to your invitation?" title
 *   - Buttons: "Add a note" and "Send without a note"
 * 
 * Based on actual LinkedIn HTML structure:
 *   - Dialog: .artdeco-modal.send-invite
 *   - Title: #send-invite-modal
 *   - Add a note button: button[aria-label="Add a note"]
 *   - Send without note: button[aria-label="Send without a note"]
 */
async function handleInvitationDialog(page) {
    logStep(2, 'Handling Invitation Dialog');

    log(LogLevel.INFO, '⏳ Waiting for invitation dialog to appear...');

    // Human-like: Wait for dialog to fully load
    await randomDelay(CONFIG.DELAYS.afterClick.min, CONFIG.DELAYS.afterClick.max);

    // Check specifically for LinkedIn's send-invite modal
    const dialogInfo = await page.evaluate(() => {
        // Primary: LinkedIn's specific send-invite modal
        const sendInviteModal = document.querySelector('.artdeco-modal.send-invite');
        // Fallback: Any dialog
        const genericDialog = document.querySelector('[role="dialog"]') || document.querySelector('.artdeco-modal');

        const dialog = sendInviteModal || genericDialog;

        if (!dialog) {
            return { exists: false };
        }

        // Get dialog title
        const title = dialog.querySelector('#send-invite-modal, .artdeco-modal__header h2');
        const titleText = title ? title.textContent.trim() : '';

        // Check what buttons are available
        const addNoteBtn = dialog.querySelector('button[aria-label="Add a note"]');
        const sendWithoutNoteBtn = dialog.querySelector('button[aria-label="Send without a note"]');
        const textareaExists = dialog.querySelector('textarea#custom-message, textarea[name="message"]') !== null;

        console.log("📋 Dialog Info:", {
            titleText,
            hasAddNoteBtn: !!addNoteBtn,
            hasSendWithoutNote: !!sendWithoutNoteBtn,
            hasTextarea: textareaExists
        });

        return {
            exists: true,
            title: titleText,
            hasAddNoteButton: !!addNoteBtn,
            hasSendWithoutNoteButton: !!sendWithoutNoteBtn,
            hasTextarea: textareaExists,
            isSendInviteModal: !!sendInviteModal
        };
    });

    if (!dialogInfo.exists) {
        log(LogLevel.INFO, 'No dialog appeared after clicking Connect');

        // Check if invitation was sent directly (Pending status)
        const directSuccess = await page.evaluate(() => {
            const pageText = document.body.innerText;
            return pageText.includes('Pending') ||
                pageText.includes('Invitation sent') ||
                pageText.includes('Request sent');
        });

        if (directSuccess) {
            log(LogLevel.SUCCESS, '✅ Invitation was sent directly without dialog!');
            return { success: true, withNote: false, sentDirectly: true };
        }

        log(LogLevel.WARNING, '⚠️ No dialog found and no success indicator');
        await takeScreenshot(page, 'no_dialog_state');
        return { success: false, reason: 'Dialog did not appear' };
    }

    log(LogLevel.SUCCESS, `✅ Dialog detected: "${dialogInfo.title}"`);
    log(LogLevel.INFO, `   - Has "Add a note" button: ${dialogInfo.hasAddNoteButton}`);
    log(LogLevel.INFO, `   - Has "Send without note" button: ${dialogInfo.hasSendWithoutNoteButton}`);
    log(LogLevel.INFO, `   - Has textarea: ${dialogInfo.hasTextarea}`);

    // Human-like: Read the dialog content
    await humanReadingDelay('invitation dialog');
    await randomMouseMovement(page);

    // --- Check for "Add a note" button and click it ---
    if (dialogInfo.hasAddNoteButton && !dialogInfo.hasTextarea) {
        log(LogLevel.INFO, '🖱️ Clicking "Add a note" button...');
        await beforeClickDelay();

        const addNoteClicked = await page.evaluate(() => {
            // Try specific selector first
            let btn = document.querySelector('.artdeco-modal.send-invite button[aria-label="Add a note"]');

            // Fallback to text search
            if (!btn) {
                const buttons = document.querySelectorAll('.artdeco-modal button, [role="dialog"] button');
                for (const b of buttons) {
                    if (b.textContent.trim().includes('Add a note') && b.offsetParent !== null) {
                        btn = b;
                        break;
                    }
                }
            }

            if (btn && btn.offsetParent !== null) {
                console.log("🎯 Found 'Add a note' button, clicking...");
                btn.click();
                return true;
            }
            console.log("❌ 'Add a note' button not found or not visible");
            return false;
        });

        if (addNoteClicked) {
            log(LogLevel.SUCCESS, '✅ "Add a note" button clicked - waiting for textarea...');
            await afterClickDelay();

            // Verify textarea appeared
            const textareaAppeared = await page.evaluate(() => {
                return document.querySelector('textarea#custom-message, .connect-button-send-invite__custom-message') !== null;
            });

            if (textareaAppeared) {
                log(LogLevel.SUCCESS, '✅ Textarea appeared - ready to type message');
                return { success: true, addNoteAvailable: true, hasTextarea: true };
            } else {
                log(LogLevel.WARNING, '⚠️ Textarea did not appear after clicking Add a note');
            }
        } else {
            log(LogLevel.WARNING, '⚠️ Could not click "Add a note" button');
        }
    }

    // If textarea already exists (second dialog state)
    if (dialogInfo.hasTextarea) {
        log(LogLevel.SUCCESS, '✅ Textarea already visible - ready to type message');
        return { success: true, addNoteAvailable: true, hasTextarea: true };
    }

    // If only "Send without a note" is available
    if (dialogInfo.hasSendWithoutNoteButton && !dialogInfo.hasAddNoteButton) {
        log(LogLevel.INFO, 'ℹ️ Only "Send without a note" option available');
        return { success: true, addNoteAvailable: false, hasTextarea: false };
    }

    // Human-like: Final delay
    await randomDelay(CONFIG.DELAYS.afterClick.min, CONFIG.DELAYS.afterClick.max);

    return { success: true, addNoteAvailable: dialogInfo.hasAddNoteButton || dialogInfo.hasTextarea };
}

/**
 * STEP 3: Type the connection message
 * Uses LinkedIn's specific textarea: #custom-message
 * Based on HTML: textarea.connect-button-send-invite__custom-message
 */
async function typeConnectionMessage(page, message) {
    logStep(3, 'Typing Connection Message');

    log(LogLevel.INFO, '🔍 Looking for message textarea...');

    // Human-like: Small delay before interacting
    await humanReadingDelay('textarea area');
    await beforeClickDelay();

    // Check for textarea with specific LinkedIn selectors
    const textareaInfo = await page.evaluate(() => {
        const selectors = [
            'textarea#custom-message',                          // LinkedIn's specific ID
            '.connect-button-send-invite__custom-message',      // LinkedIn's specific class
            '.artdeco-modal.send-invite textarea',              // Inside send-invite modal
            '[role="dialog"] textarea',                         // Generic dialog textarea
            'textarea[name="message"]'                          // Name attribute fallback
        ];

        let textarea = null;
        let selectorUsed = null;

        for (const sel of selectors) {
            textarea = document.querySelector(sel);
            if (textarea) {
                selectorUsed = sel;
                console.log("✅ Found textarea with selector:", sel);
                break;
            }
        }

        if (!textarea) {
            console.log("❌ No textarea found with any selector");
            return { found: false };
        }

        return {
            found: true,
            selector: selectorUsed,
            maxLength: textarea.getAttribute('maxlength') || 300,
            placeholder: textarea.getAttribute('placeholder')
        };
    });

    if (!textareaInfo.found) {
        log(LogLevel.WARNING, '❌ No textarea found for connection message');
        log(LogLevel.INFO, 'Possible reasons: Dialog changed, or note not available for this profile');
        await takeScreenshot(page, 'no_textarea');
        return { success: false, reason: 'Textarea not found' };
    }

    log(LogLevel.SUCCESS, `✅ Found textarea: ${textareaInfo.selector}`);
    log(LogLevel.INFO, `   Max length: ${textareaInfo.maxLength} chars`);

    // Click and focus the textarea
    await page.evaluate(() => {
        const textarea = document.querySelector('textarea#custom-message') ||
            document.querySelector('.connect-button-send-invite__custom-message') ||
            document.querySelector('.artdeco-modal.send-invite textarea');
        if (textarea) {
            textarea.focus();
            textarea.click();
            console.log("📝 Textarea focused");
        }
    });

    // Human-like: Short pause before typing
    await randomDelay(500, 1000);

    // Clear any existing text
    log(LogLevel.DEBUG, '🧹 Clearing any existing text...');
    await page.keyboard.down('Control');
    await new Promise((r) => setTimeout(r, 100));
    await page.keyboard.press('a');
    await page.keyboard.up('Control');
    await new Promise((r) => setTimeout(r, 200));
    await page.keyboard.press('Backspace');

    // Human-like: Pause before typing
    await randomDelay(300, 600);

    // Truncate message if too long
    const maxLen = parseInt(textareaInfo.maxLength) || 300;
    const truncatedMessage = message.length > maxLen ? message.substring(0, maxLen - 3) + '...' : message;

    log(LogLevel.INFO, `⌨️ Typing message (${truncatedMessage.length} chars)...`);

    // Get textarea handle for typing
    const textareaHandle = await page.evaluateHandle(() => {
        return document.querySelector('textarea#custom-message') ||
            document.querySelector('.connect-button-send-invite__custom-message') ||
            document.querySelector('.artdeco-modal.send-invite textarea');
    });

    if (textareaHandle) {
        await humanTypeText(page, textareaHandle, truncatedMessage);
        log(LogLevel.SUCCESS, '✅ Message typed successfully');
    } else {
        // Fallback: Use page.type
        log(LogLevel.INFO, 'Using fallback typing method...');
        await page.type('textarea#custom-message', truncatedMessage, { delay: 100 });
    }

    // Verify message was typed
    const typedMessage = await page.evaluate(() => {
        const textarea = document.querySelector('textarea#custom-message') ||
            document.querySelector('.connect-button-send-invite__custom-message');
        return textarea ? textarea.value : '';
    });

    if (typedMessage.length > 0) {
        log(LogLevel.SUCCESS, `✅ Message verified: ${typedMessage.length} characters typed`);
    } else {
        log(LogLevel.WARNING, '⚠️ Message may not have been typed correctly');
    }

    // Human-like: Review what was typed
    await humanReadingDelay('typed message');

    return { success: true, messageLength: typedMessage.length };
}

/**
 * STEP 4: Click the Send button
 * Uses LinkedIn's specific button: button[aria-label="Send invitation"]
 * Note: Button may be disabled until message is typed
 */
async function clickSendButton(page) {
    logStep(4, 'Sending Connection Invitation');

    log(LogLevel.INFO, '🔍 Looking for Send button...');

    // Human-like: Review before sending
    log(LogLevel.INFO, '👀 Reviewing message before sending...');
    await humanReadingDelay('final review');
    await randomMouseMovement(page);

    // Check button state
    const buttonState = await page.evaluate(() => {
        const dialog = document.querySelector('.artdeco-modal.send-invite') ||
            document.querySelector('[role="dialog"]');
        if (!dialog) {
            console.log("❌ No dialog found");
            return { dialogFound: false };
        }

        // Look for Send button with specific selectors
        const sendBtn = dialog.querySelector('button[aria-label="Send invitation"]') ||
            dialog.querySelector('button[aria-label="Send"]');

        // Also check for "Send without a note" button (first dialog)
        const sendWithoutNoteBtn = dialog.querySelector('button[aria-label="Send without a note"]');

        if (sendBtn) {
            console.log("Found Send button:", {
                disabled: sendBtn.disabled,
                text: sendBtn.textContent.trim()
            });
            return {
                dialogFound: true,
                sendButtonFound: true,
                isDisabled: sendBtn.disabled,
                buttonText: sendBtn.textContent.trim()
            };
        }

        if (sendWithoutNoteBtn) {
            console.log("Found 'Send without a note' button");
            return {
                dialogFound: true,
                sendWithoutNoteFound: true,
                buttonText: sendWithoutNoteBtn.textContent.trim()
            };
        }

        // Fallback: Look for any send-like button
        const buttons = dialog.querySelectorAll('button');
        for (const btn of buttons) {
            const text = btn.textContent.trim().toLowerCase();
            if (text.includes('send') && btn.offsetParent !== null) {
                return {
                    dialogFound: true,
                    sendButtonFound: true,
                    isDisabled: btn.disabled,
                    buttonText: btn.textContent.trim()
                };
            }
        }

        return { dialogFound: true, sendButtonFound: false };
    });

    if (!buttonState.dialogFound) {
        log(LogLevel.ERROR, '❌ Dialog not found - cannot send invitation');
        await takeScreenshot(page, 'no_dialog_for_send');
        return { success: false, reason: 'Dialog not found' };
    }

    if (!buttonState.sendButtonFound && !buttonState.sendWithoutNoteFound) {
        log(LogLevel.ERROR, '❌ Send button not found in dialog');
        await takeScreenshot(page, 'send_button_not_found');
        return { success: false, reason: 'Send button not found' };
    }

    // Check if button is disabled (message required)
    if (buttonState.isDisabled) {
        log(LogLevel.WARNING, '⚠️ Send button is disabled - waiting for it to enable...');

        // Wait and check again
        await randomDelay(1000, 2000);

        const stillDisabled = await page.evaluate(() => {
            const btn = document.querySelector('button[aria-label="Send invitation"]');
            return btn ? btn.disabled : true;
        });

        if (stillDisabled) {
            log(LogLevel.ERROR, '❌ Send button still disabled - message may be required');
            await takeScreenshot(page, 'send_button_disabled');
            return { success: false, reason: 'Send button disabled' };
        }
    }

    // Human-like: Final hesitation before clicking
    log(LogLevel.INFO, '🤔 Final check before sending...');
    await randomDelay(CONFIG.DELAYS.beforeSubmit.min, CONFIG.DELAYS.beforeSubmit.max);

    // Click the send button
    const sendClicked = await page.evaluate(() => {
        const dialog = document.querySelector('.artdeco-modal.send-invite') ||
            document.querySelector('[role="dialog"]');
        if (!dialog) return { clicked: false, reason: 'No dialog' };

        // Priority 1: Send invitation button (second dialog with textarea)
        let btn = dialog.querySelector('button[aria-label="Send invitation"]');

        // Priority 2: Send without a note button (first dialog)
        if (!btn || btn.disabled) {
            btn = dialog.querySelector('button[aria-label="Send without a note"]');
        }

        // Priority 3: Any Send button that's enabled
        if (!btn || btn.disabled) {
            const buttons = dialog.querySelectorAll('button');
            for (const b of buttons) {
                const text = b.textContent.trim().toLowerCase();
                if (text.includes('send') && !b.disabled && b.offsetParent !== null) {
                    btn = b;
                    break;
                }
            }
        }

        if (btn && !btn.disabled && btn.offsetParent !== null) {
            console.log("🎯 Clicking Send button:", btn.textContent.trim());
            btn.click();
            return { clicked: true, buttonText: btn.textContent.trim() };
        }

        console.log("❌ Could not click Send button");
        return { clicked: false, reason: 'Button disabled or not found' };
    });

    if (!sendClicked.clicked) {
        log(LogLevel.ERROR, `❌ Failed to click Send button: ${sendClicked.reason}`);
        await takeScreenshot(page, 'send_click_failed');
        return { success: false, reason: sendClicked.reason };
    }

    log(LogLevel.SUCCESS, `✅ Clicked "${sendClicked.buttonText}" button`);

    // Wait and verify success
    log(LogLevel.INFO, '⏳ Waiting for confirmation...');
    await randomDelay(CONFIG.DELAYS.finalWait.min, CONFIG.DELAYS.finalWait.max);

    // Check for success indicators
    const invitationResult = await page.evaluate(() => {
        // Check if dialog closed
        const dialog = document.querySelector('.artdeco-modal.send-invite');
        const dialogClosed = !dialog || dialog.offsetParent === null;

        // Check page text for success indicators
        const pageText = document.body.innerText;
        const successIndicators = ['Pending', 'Invitation sent', 'Request sent', 'invitation has been sent'];
        const hasSuccessText = successIndicators.some((text) => pageText.includes(text));

        // Check for any error messages
        const errorMsg = document.querySelector('.artdeco-toast--error, .artdeco-inline-feedback--error');
        const hasError = !!errorMsg;

        console.log("📋 Result check:", { dialogClosed, hasSuccessText, hasError });

        return {
            dialogClosed,
            hasSuccessText,
            hasError,
            success: (dialogClosed || hasSuccessText) && !hasError
        };
    });

    if (invitationResult.success) {
        log(LogLevel.SUCCESS, '🎉 CONNECTION INVITATION SENT SUCCESSFULLY!');
        return { success: true, verified: true };
    }

    if (invitationResult.hasError) {
        log(LogLevel.ERROR, '❌ Error detected after sending');
        await takeScreenshot(page, 'send_error');
        return { success: false, reason: 'Error message appeared' };
    }

    log(LogLevel.WARNING, '⚠️ Sent but could not fully verify - dialog may still be open');
    return { success: true, verified: false };
}

// ============================================================================
// MAIN EXECUTION FUNCTION
// ============================================================================

/**
 * Main function to execute LinkedIn connection automation
 * @param {string} profileUrl - LinkedIn profile URL to connect with
 * @param {string} customMessage - Optional custom connection message
 */
async function sendLinkedInConnection(profileUrl, customMessage = CONFIG.CONNECTION_MESSAGE) {
    console.log('\n');
    console.log('╔════════════════════════════════════════════════════════════════════╗');
    console.log('║         LINKEDIN CONNECTION AUTOMATION - PRODUCTION SCRIPT         ║');
    console.log('║                    🕐 Human-Like Delays Enabled                     ║');
    console.log('╠════════════════════════════════════════════════════════════════════╣');
    console.log(`║  Profile: ${profileUrl.substring(0, 54).padEnd(54)} ║`);
    console.log(`║  Started: ${getTimestamp().padEnd(54)} ║`);
    console.log('╚════════════════════════════════════════════════════════════════════╝');
    console.log('\n');

    let browser = null;
    let page = null;
    const result = {
        success: false,
        profileUrl,
        method: null,
        withNote: false,
        error: null,
        screenshots: [],
        timestamp: new Date().toISOString(),
    };

    try {
        // --- Browser Setup ---
        log(LogLevel.INFO, 'Launching browser with saved profile');
        browser = await puppeteer.launch({
            headless: CONFIG.BROWSER.headless,
            executablePath: CONFIG.BROWSER.executablePath,
            userDataDir: CONFIG.BROWSER.userDataDir,
            args: [
                '--start-maximized',
                '--profile-directory=Default',
                '--no-first-run',
                '--no-default-browser-check',
                '--disable-blink-features=AutomationControlled',
            ],
        });
        log(LogLevel.SUCCESS, 'Browser launched successfully');

        page = await browser.newPage();
        // Listen to browser console logs - shows logs from page.evaluate()
        // page.on('console', msg => {
        //     const type = msg.type();
        //     const text = msg.text();

        //     if (type === 'error') {
        //         console.log('🔴 BROWSER:', text);
        //     } else if (type === 'warning') {
        //         console.log('🟡 BROWSER:', text);
        //     } else {
        //         console.log('🌐 BROWSER:', text);
        //     }
        // });
        await page.setViewport(CONFIG.BROWSER.viewport);

        // Set timeouts
        page.setDefaultNavigationTimeout(CONFIG.TIMEOUTS.navigation);
        page.setDefaultTimeout(CONFIG.TIMEOUTS.default);

        // Set user agent to reduce detection
        await page.setUserAgent(
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        );

        log(LogLevel.SUCCESS, 'Browser page configured');

        // --- Navigate to Profile ---
        logStep(0, 'Navigating to LinkedIn Profile');
        log(LogLevel.INFO, `Navigating to: ${profileUrl}`);

        await page.goto(profileUrl, {
            waitUntil: 'domcontentloaded',
            timeout: CONFIG.TIMEOUTS.navigation,
        });

        log(LogLevel.SUCCESS, 'Profile page loaded');

        // Human-like: Wait for page to fully render and observe
        log(LogLevel.INFO, '👀 Observing the page like a human...');
        await randomDelay(CONFIG.DELAYS.pageLoad.min, CONFIG.DELAYS.pageLoad.max);

        // Human-like: Random mouse movement after page load
        await randomMouseMovement(page);

        // Verify we're on LinkedIn and logged in
        await verifyLinkedInSession(page);
        log(LogLevel.SUCCESS, 'LinkedIn session verified');

        // Human-like: Scroll to see the profile
        await humanScroll(page, 'down', 150);
        await randomDelay(1000, 2000);

        // --- Execute Connection Flow ---

        // STEP 1: Find and click Connect
        const connectResult = await findAndClickConnectButton(page);
        if (!connectResult.success) {
            throw new Error('Failed to click Connect button');
        }

        // return connectResult;
        result.method = connectResult.method;

        // STEP 2: Handle invitation dialog
        const dialogResult = await handleInvitationDialog(page);
        if (!dialogResult.success) {
            log(LogLevel.WARNING, 'Dialog handling returned non-success state');
        }

        // STEP 3: Type connection message (if dialog available)
        if (dialogResult.addNoteAvailable) {
            const typeResult = await typeConnectionMessage(page, customMessage);
            result.withNote = typeResult.success;
        }

        // STEP 4: Click Send
        const sendResult = await clickSendButton(page);
        result.success = sendResult.success;

        // --- Final Screenshot ---
        const finalScreenshot = await takeScreenshot(page, 'final_result');
        result.screenshots.push(finalScreenshot);

    } catch (error) {
        log(LogLevel.ERROR, 'Automation failed with error', error.message);
        result.error = error.message;

        if (page) {
            const errorScreenshot = await takeScreenshot(page, 'error_state');
            result.screenshots.push(errorScreenshot);
        }
    } finally {
        // --- Cleanup ---
        console.log('\n');
        console.log('╔════════════════════════════════════════════════════════════════════╗');
        console.log('║                          EXECUTION SUMMARY                         ║');
        console.log('╠════════════════════════════════════════════════════════════════════╣');
        console.log(`║  Status: ${(result.success ? '✅ SUCCESS' : '❌ FAILED').padEnd(56)} ║`);
        console.log(`║  Method: ${(result.method || 'N/A').substring(0, 56).padEnd(56)} ║`);
        console.log(`║  With Note: ${(result.withNote ? 'Yes' : 'No').padEnd(53)} ║`);
        if (result.error) {
            console.log(`║  Error: ${result.error.substring(0, 57).padEnd(57)} ║`);
        }
        console.log(`║  Completed: ${getTimestamp().padEnd(53)} ║`);
        console.log('╚════════════════════════════════════════════════════════════════════╝');
        console.log('\n');

        // Optionally close browser (commented for debugging)
        // if (browser) {
        //     await browser.close();
        //     log(LogLevel.INFO, 'Browser closed');
        // }
    }

    return result;
}

// ============================================================================
// EXECUTE SCRIPT
// ============================================================================

// Example usage - replace with target profile URL
const TARGET_PROFILE = 'https://www.linkedin.com/in/nathfinancas/';

// Optional: Custom message for this connection
const CUSTOM_MESSAGE = 'Hi, I came across your profile and would love to connect with you. Looking forward to networking!';

// Run the automation
sendLinkedInConnection(TARGET_PROFILE, CUSTOM_MESSAGE)
    .then((result) => {
        if (result.success) {
            log(LogLevel.SUCCESS, 'Automation completed successfully!');
        } else {
            log(LogLevel.ERROR, 'Automation completed with issues', result.error);
        }
    })
    .catch((error) => {
        log(LogLevel.ERROR, 'Unhandled error in automation', error.message);
        process.exit(1);
    });
