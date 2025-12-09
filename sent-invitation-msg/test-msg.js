require('dotenv').config();
const CONFIG = require('./src/config/config');

console.log('Loaded Configuration:');
console.log('---------------------');
console.log('RAW ENV:', process.env.MESSAGE_TEMPLATE);
console.log('PROCESSED CONFIG:', CONFIG.MESSAGE_TEMPLATE);
console.log('---------------------');

const expected = "Hi {firstName},\n\nI would like to join your network.\n\nAgenda:\nExploring opportunities to collaborate and share ideas.";

if (CONFIG.MESSAGE_TEMPLATE === expected) {
    console.log('✅ VERIFICATION SUCCESS: Message template is loaded and formatted correctly.');
    process.exit(0);
} else {
    console.log('❌ VERIFICATION FAILED: Message template mismatch.');
    console.log('Expected length:', expected.length);
    console.log('Actual length:', CONFIG.MESSAGE_TEMPLATE.length);
    process.exit(1);
}
