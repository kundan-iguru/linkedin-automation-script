# LinkedIn Connection Automation - Refactoring Plan

## Goal
Transform the proof-of-concept LinkedIn automation script into a scalable, maintainable, and data-driven production system.

---

## Proposed Changes

### Architecture Overview

```mermaid
graph TD
    A[Main Entry Point - index.js] --> B[ConnectionAutomation Class]
    B --> C[DataLoader Module]
    B --> D[BrowserManager Module]
    B --> E[ProfileConnector Module]
    
    C --> F[CSV Parser]
    C --> G[Excel Parser]
    
    D --> H[Session Persistence]
    D --> I[Tab Management]
    
    E --> J[Connect Button Logic]
    E --> K[Dialog Handler]
    E --> L[Message Typer]
    
    M[Config Module] --> B
    N[Logger Module] --> B
    
    O[contacts.csv / contacts.xlsx] --> C
```

---

## File Structure

```
sent-invitation-msg/
├── src/
│   ├── index.js                    # Main entry point
│   ├── ConnectionAutomation.js     # Main orchestration class
│   ├── modules/
│   │   ├── DataLoader.js           # CSV/Excel data loading
│   │   ├── BrowserManager.js       # Browser session management
│   │   ├── ProfileConnector.js     # Connection logic (find/click/dialog)
│   │   └── HumanBehavior.js        # Human-like delays and movements
│   ├── config/
│   │   └── config.js               # All configuration settings
│   └── utils/
│       └── logger.js               # Logging utilities
├── data/
│   ├── contacts.csv                # Sample CSV input file
│   └── contacts.xlsx               # Sample Excel input file (optional)
├── output/
│   ├── screenshots/                # Error screenshots
│   └── results.json                # Execution results log
├── package.json
└── README.md
```

---

### [NEW] [src/index.js](file:///c:/Users/Admin/Desktop/Kundan/FullStack/automation/Linkedin/sent-invitation-msg/src/index.js)

Main entry point that:
- Loads configuration
- Initializes ConnectionAutomation class
- Runs batch processing from CSV/Excel

---

### [NEW] [src/ConnectionAutomation.js](file:///c:/Users/Admin/Desktop/Kundan/FullStack/automation/Linkedin/sent-invitation-msg/src/ConnectionAutomation.js)

Main orchestration class with methods:
- `constructor(config)` - Initialize with configuration
- `async loadContacts(filePath)` - Load contacts from CSV/Excel
- `async initialize()` - Start browser, create session
- `async processAllContacts()` - Iterate through all contacts
- `async processContact(contact)` - Process single contact
- `async shutdown()` - Graceful cleanup
- `getResults()` - Return execution summary

---

### [NEW] [src/modules/DataLoader.js](file:///c:/Users/Admin/Desktop/Kundan/FullStack/automation/Linkedin/sent-invitation-msg/src/modules/DataLoader.js)

Data loading module:
- `loadCSV(filePath)` - Parse CSV file
- `loadExcel(filePath)` - Parse Excel file
- `validateContact(contact)` - Validate required fields (url, name, custom_message)

**Required CSV Fields:**
| Column | Description | Example |
|--------|-------------|---------|
| `url` | LinkedIn profile URL | `https://www.linkedin.com/in/johndoe/` |
| `name` | Person's name (for personalization) | `John Doe` |
| `custom_message` | Personalized connection message | `Hi John, I'd love to connect!` |

---

### [NEW] [src/modules/BrowserManager.js](file:///c:/Users/Admin/Desktop/Kundan/FullStack/automation/Linkedin/sent-invitation-msg/src/modules/BrowserManager.js)

Browser session management:
- `async launch()` - Launch browser with saved profile
- `async getPage()` - Get or create browser page (single tab reuse)
- `async navigateTo(url)` - Navigate to profile URL
- `async close()` - Close browser gracefully
- Session persistence between contacts (NO browser close between users)

---

### [NEW] [src/modules/ProfileConnector.js](file:///c:/Users/Admin/Desktop/Kundan/FullStack/automation/Linkedin/sent-invitation-msg/src/modules/ProfileConnector.js)

Connection logic (extracted from current script):
- `async findAndClickConnect(page)` - Find and click Connect button
- `async handleDialog(page)` - Handle invitation dialog
- `async typeMessage(page, message)` - Type custom message
- `async clickSend(page)` - Click send button
- `async verifySuccess(page)` - Verify invitation sent

---

### [NEW] [src/modules/HumanBehavior.js](file:///c:/Users/Admin/Desktop/Kundan/FullStack/automation/Linkedin/sent-invitation-msg/src/modules/HumanBehavior.js)

Human-like behavior utilities:
- `randomDelay(min, max)`
- `humanScroll(page, direction, amount)`
- `randomMouseMovement(page)`
- `humanTypeText(page, element, text)`
- `beforeClickDelay()`, `afterClickDelay()`

---

### [NEW] [src/config/config.js](file:///c:/Users/Admin/Desktop/Kundan/FullStack/automation/Linkedin/sent-invitation-msg/src/config/config.js)

Centralized configuration:
- Browser settings (headless, userDataDir, viewport)
- Delay ranges (pageLoad, beforeClick, typing, etc.)
- Timeout values
- File paths (data input, output directories)

---

### [NEW] [src/utils/logger.js](file:///c:/Users/Admin/Desktop/Kundan/FullStack/automation/Linkedin/sent-invitation-msg/src/utils/logger.js)

Logging utilities:
- Log levels (INFO, SUCCESS, WARNING, ERROR, DEBUG)
- Timestamped console output
- File logging for results

---

### [NEW] [data/contacts.csv](file:///c:/Users/Admin/Desktop/Kundan/FullStack/automation/Linkedin/sent-invitation-msg/data/contacts.csv)

Sample CSV file:
```csv
url,name,custom_message
https://www.linkedin.com/in/johndoe/,John Doe,"Hi John, I'd love to connect with you!"
https://www.linkedin.com/in/janesmith/,Jane Smith,"Hello Jane, looking forward to connecting!"
```

---

## Execution Flow

```mermaid
sequenceDiagram
    participant Main as index.js
    participant CA as ConnectionAutomation
    participant DL as DataLoader
    participant BM as BrowserManager
    participant PC as ProfileConnector
    
    Main->>CA: new ConnectionAutomation(config)
    Main->>CA: loadContacts('data/contacts.csv')
    CA->>DL: loadCSV(filePath)
    DL-->>CA: contacts[]
    
    Main->>CA: initialize()
    CA->>BM: launch()
    BM-->>CA: browser ready
    
    Main->>CA: processAllContacts()
    
    loop For each contact
        CA->>BM: navigateTo(contact.url)
        CA->>PC: findAndClickConnect(page)
        CA->>PC: handleDialog(page)
        CA->>PC: typeMessage(page, contact.custom_message)
        CA->>PC: clickSend(page)
        CA->>CA: recordResult(contact, success)
        Note over CA: Same tab reused - NO browser restart
    end
    
    Main->>CA: shutdown()
    CA->>BM: close()
    CA-->>Main: results summary
```

---

## Key Features

1. **Single Tab Reuse**: Browser tab persists across all contacts - no restart between users
2. **CSV/Excel Support**: Flexible data input formats
3. **Custom Message Injection**: Each contact gets their own personalized message
4. **OOP Design**: Clean separation of concerns with modular classes
5. **Error Recovery**: Failed contacts are logged, processing continues
6. **Results Tracking**: JSON output with success/failure status for each contact

---

## Dependencies to Add

```json
{
  "csv-parser": "^3.0.0",
  "xlsx": "^0.18.5"
}
```

---

## Verification Plan

### Automated Tests
1. Create sample CSV with 3 test profiles
2. Run automation and verify:
   - Browser opens once, stays open
   - Each profile is visited in sequence
   - Custom messages are typed correctly
   - Results JSON is generated

### Manual Verification
- Review screenshots for any errors
- Check results.json for success/failure status
