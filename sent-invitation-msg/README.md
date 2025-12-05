# LinkedIn Connection Automation

Automated LinkedIn connection requests with personalized messages using Puppeteer.

## Features

- ✅ **Batch Processing** - Process multiple contacts from CSV/Excel files
- ✅ **Personalized Messages** - Custom connection message for each contact
- ✅ **Single Tab Reuse** - Browser stays open, same tab navigates between profiles
- ✅ **Human-like Behavior** - Random delays, scrolling, and typing to avoid detection
- ✅ **Results Tracking** - JSON output with success/failure status for each contact

---

## Quick Start

### 1. Prerequisites

- Node.js (v16 or higher)
- Google Chrome browser installed
- LinkedIn account (logged in via Chrome)

### 2. Installation

```bash
cd sent-invitation-msg
npm install
```

### 3. Setup LinkedIn Session

Before running the automation, you need to be logged into LinkedIn:

1. Close all Chrome windows
2. Open Chrome with the Puppeteer profile:
   ```bash
   "C:\Program Files\Google\Chrome\Application\chrome.exe" --user-data-dir="C:\Users\Admin\AppData\Local\Google\Chrome\User Data Puppeteer"
   ```
3. Go to [linkedin.com](https://www.linkedin.com) and log in manually
4. Close Chrome completely

### 4. Run the Automation

```bash
# Batch mode (uses data/contacts.csv)
npm run batch

# Or with custom file
node src/index.js data/my-contacts.csv

# Single profile mode (original script)
npm run single
```

---

## CSV File Format

Create a CSV file in the `data/` folder with these columns:

| Column | Required | Description |
|--------|----------|-------------|
| `url` | ✅ | LinkedIn profile URL |
| `name` | ✅ | Person's name (for logging) |
| `custom_message` | Optional | Personalized connection message |

### Example: `data/contacts.csv`

```csv
url,name,custom_message
https://www.linkedin.com/in/johndoe/,John Doe,"Hi John, I'd love to connect with you!"
https://www.linkedin.com/in/janesmith/,Jane Smith,"Hello Jane, looking forward to networking!"
https://www.linkedin.com/in/bobwilson/,Bob Wilson,
```

> **Note:** If `custom_message` is empty, the **message template** from config will be used.

---

## Message Template

The message template is in `src/config/config.js`:

```javascript
MESSAGE_TEMPLATE: `Hi {firstName},

I would like to join your network.

Agenda:
Exploring opportunities to collaborate and share ideas.`,
```

### Available Placeholders:

| Placeholder | Description | Example |
|-------------|-------------|---------|
| `{name}` | Full name | John Doe |
| `{firstName}` | First name only | John |
| `{company}` | Company name | Google (if in CSV) |
| `{title}` | Job title | Software Engineer (if in CSV) |

### Message Priority:

1. **custom_message from CSV** → Used if provided
2. **MESSAGE_TEMPLATE** → Used with placeholder replacement
3. **DEFAULT_MESSAGE** → Fallback if template fails

```
sent-invitation-msg/
├── src/
│   ├── index.js                 # Main entry point
│   ├── ConnectionAutomation.js  # Orchestration class
│   ├── config/
│   │   └── config.js            # Configuration settings
│   ├── modules/
│   │   ├── DataLoader.js        # CSV/Excel loading
│   │   ├── BrowserManager.js    # Browser session management
│   │   ├── ProfileConnector.js  # Connection logic
│   │   └── HumanBehavior.js     # Human-like delays
│   └── utils/
│       └── logger.js            # Logging utilities
├── data/
│   └── contacts.csv             # Your contact list
├── output/
│   ├── results.json             # Execution results
│   └── screenshots/             # Error screenshots
└── index-sent-invitation-msg.js # Legacy single-profile script
```

---

## Configuration

Edit `src/config/config.js` to customize:

```javascript
// Delays between contacts (avoid rate limiting)
betweenContacts: { min: 30000, max: 60000 }, // 30-60 seconds

// Default message (used if contact has no custom_message)
DEFAULT_MESSAGE: 'Hi, I would love to connect with you!',

// Continue processing if one contact fails
PROCESSING: {
    continueOnError: true,
}
```

---

## Output

After running, check `output/results.json`:

```json
{
  "totalContacts": 3,
  "processed": 3,
  "successful": 2,
  "failed": 1,
  "details": [
    {
      "name": "John Doe",
      "success": true,
      "method": "Direct Connect Button",
      "withNote": true
    },
    ...
  ]
}
```

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| "Browser already running" | Close all Chrome windows first |
| "Not logged in" | Manually log into LinkedIn using the Puppeteer profile |
| "Connect button not found" | You may already be connected or have a pending request |
| Rate limiting | Increase delay times in `config.js` |

---

## Important Notes

⚠️ **Use responsibly** - LinkedIn may restrict accounts that send too many connection requests.

- Limit to 50-100 connections per day
- Use realistic delays (30-60 seconds between contacts)
- Don't run 24/7 - simulate human working hours

---

## NPM Scripts

| Script | Command | Description |
|--------|---------|-------------|
| `npm run batch` | `node src/index.js data/contacts.csv` | Process contacts from CSV |
| `npm run single` | `node index-sent-invitation-msg.js` | Run legacy single-profile script |
| `npm start` | `node src/index.js` | Start with default data file |
