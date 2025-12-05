/**
 * HumanBehavior Module
 * Simulates human-like behavior to avoid bot detection
 */

const CONFIG = require('../config/config');
const { log, LogLevel } = require('../utils/logger');

/**
 * Creates a random delay between min and max milliseconds
 * @param {number} min - Minimum delay in ms
 * @param {number} max - Maximum delay in ms
 * @returns {Promise}
 */
async function randomDelay(min = 1500, max = 2500) {
    const delay = Math.floor(Math.random() * (max - min + 1)) + min;
    log(LogLevel.DEBUG, `⏱️ Human delay: ${delay}ms`);
    return new Promise((resolve) => setTimeout(resolve, delay));
}

/**
 * Simulates human reading time based on content length
 * @param {string} contentDescription - Description of what's being read
 */
async function humanReadingDelay(contentDescription = 'content') {
    const { min, max } = CONFIG.DELAYS.reading;
    const delay = Math.floor(Math.random() * (max - min + 1)) + min;
    log(LogLevel.DEBUG, `👀 Reading ${contentDescription} for ${delay}ms`);
    await new Promise((resolve) => setTimeout(resolve, delay));
}

/**
 * Simulates mouse hover before clicking
 */
async function humanHoverDelay() {
    const { min, max } = CONFIG.DELAYS.hover;
    const delay = Math.floor(Math.random() * (max - min + 1)) + min;
    log(LogLevel.DEBUG, `🖱️ Hovering for ${delay}ms before click`);
    await new Promise((resolve) => setTimeout(resolve, delay));
}

/**
 * Simulates delay before clicking a button
 */
async function beforeClickDelay() {
    const { min, max } = CONFIG.DELAYS.beforeClick;
    const delay = Math.floor(Math.random() * (max - min + 1)) + min;
    log(LogLevel.DEBUG, `🎯 Preparing to click in ${delay}ms`);
    await new Promise((resolve) => setTimeout(resolve, delay));
}

/**
 * Simulates delay after clicking
 */
async function afterClickDelay() {
    const { min, max } = CONFIG.DELAYS.afterClick;
    const delay = Math.floor(Math.random() * (max - min + 1)) + min;
    log(LogLevel.DEBUG, `⏳ Waiting for action result: ${delay}ms`);
    await new Promise((resolve) => setTimeout(resolve, delay));
}

/**
 * Simulates scrolling behavior with delay
 * @param {Object} page - Puppeteer page object
 * @param {string} direction - 'down' or 'up'
 * @param {number} amount - Scroll amount in pixels
 */
async function humanScroll(page, direction = 'down', amount = 300) {
    const { min, max } = CONFIG.DELAYS.scroll;
    const delay = Math.floor(Math.random() * (max - min + 1)) + min;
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
 * @param {Object} page - Puppeteer page object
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

/**
 * Types text with human-like delays and occasional pauses
 * @param {Object} page - Puppeteer page object
 * @param {Object} element - Element to type into
 * @param {string} text - Text to type
 */
async function humanTypeText(page, element, text) {
    log(LogLevel.INFO, `⌨️ Typing message with human-like speed (${text.length} chars)`);

    let charCount = 0;
    const pauseEvery = Math.floor(Math.random() * 15) + 10; // Pause every 10-25 characters

    for (const char of text) {
        const { min, max } = CONFIG.DELAYS.typing;
        const typingDelay = Math.floor(Math.random() * (max - min + 1)) + min;

        await element.type(char);
        await new Promise((resolve) => setTimeout(resolve, typingDelay));

        charCount++;

        // Occasional longer pause (like human thinking)
        if (charCount % pauseEvery === 0) {
            const { min: pMin, max: pMax } = CONFIG.DELAYS.typingPause;
            const pauseDelay = Math.floor(Math.random() * (pMax - pMin + 1)) + pMin;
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
 * Delay between processing contacts
 */
async function delayBetweenContacts() {
    const { min, max } = CONFIG.DELAYS.betweenContacts;
    const delay = Math.floor(Math.random() * (max - min + 1)) + min;
    const seconds = Math.round(delay / 1000);
    log(LogLevel.INFO, `⏳ Waiting ${seconds} seconds before next contact...`);
    await new Promise((resolve) => setTimeout(resolve, delay));
}

module.exports = {
    randomDelay,
    humanReadingDelay,
    humanHoverDelay,
    beforeClickDelay,
    afterClickDelay,
    humanScroll,
    randomMouseMovement,
    humanTypeText,
    delayBetweenContacts,
};
