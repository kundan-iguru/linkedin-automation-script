require('dotenv').config();
const fs = require('fs');
const path = require('path');
const CONFIG = require('./src/config/config');

console.log('\n🔍 LinkedIn Automation Path Checker');
console.log('=================================');

console.log('\n1. Checking Environment Variables in .env');
console.log('-----------------------------------------');
const envChrome = process.env.CHROME_EXECUTABLE_PATH;
const envUserData = process.env.USER_DATA_DIR;

console.log(`CHROME_EXECUTABLE_PATH: ${envChrome ? envChrome : '❌ Not set in .env'}`);
console.log(`USER_DATA_DIR:          ${envUserData ? envUserData : '❌ Not set in .env'}`);

console.log('\n2. Checking Loaded Configuration');
console.log('--------------------------------');
console.log(`Config Executable: ${CONFIG.BROWSER.executablePath}`);
console.log(`Config UserData:   ${CONFIG.BROWSER.userDataDir}`);

console.log('\n3. Validating Paths on Disk');
console.log('---------------------------');

// Check Chrome Executable
const chromePath = CONFIG.BROWSER.executablePath;
if (fs.existsSync(chromePath)) {
    console.log(`✅ Chrome Found: "${chromePath}"`);
} else {
    console.log(`❌ Chrome NOT FOUND at: "${chromePath}"`);
    console.log('   👉 Please update CHROME_EXECUTABLE_PATH in .env to point to your chrome.exe');
    console.log('      Common locations:');
    console.log('      - C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe');
    console.log('      - C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe');
}

// Check User Data Directory
const userDataPath = CONFIG.BROWSER.userDataDir;
// Check if parent directory exists at least
if (fs.existsSync(userDataPath)) {
    console.log(`✅ User Data Dir Found: "${userDataPath}"`);
} else {
    try {
        const parentDir = path.dirname(userDataPath);
        if (fs.existsSync(parentDir)) {
            console.log(`⚠️ User Data Dir does not exist yet (Puppeteer will create it): "${userDataPath}"`);
            console.log(`   ✅ Parent directory exists: "${parentDir}"`);
        } else {
            console.log(`❌ User Data Parent Dir NOT FOUND: "${parentDir}"`);
            console.log('   👉 The path implies a directory structure that does not exist.');
            console.log('      Please update USER_DATA_DIR in .env to a valid folder path.');
            console.log(`      Example: C:\\Users\\${process.env.USERNAME}\\AppData\\Local\\Google\\Chrome\\User Data Puppeteer`);
        }
    } catch (e) {
        console.log(`❌ Invalid Path: "${userDataPath}"`);
    }
}

console.log('\nSummary');
console.log('-------');
if (fs.existsSync(chromePath)) {
    console.log('✅ Configuration looks good for this system!');
    console.log('   You can run the automation.');
} else {
    console.log('❌ Configuration needs attention.');
    console.log('   Update the .env file with the correct paths for THIS computer.');
}
console.log('=================================\n');
