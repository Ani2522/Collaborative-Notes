# Content Persistence Logging Guide

## Overview

A dedicated logging system has been created specifically for tracking content persistence issues. All logs related to content loading, saving, and persistence are stored in separate files for easy debugging.

## Backend Logging

### Log File Location
- **Directory**: `backend/logs/content-persistence/`
- **File Format**: `content-persistence-YYYY-MM-DD.log`
- **Example**: `backend/logs/content-persistence/content-persistence-2024-01-15.log`

### Log Format
Each log entry includes:
- Timestamp
- Action type (LOAD, SAVE, UPDATE, ERROR, NAVIGATION, SOCKET)
- Event name
- Note ID
- User ID
- Content length
- Has content flag
- Is empty flag
- Success status
- Content preview (first 100 characters)
- Error messages (if any)
- Additional metadata

### Example Log Entry
```
[2024-01-15T10:30:45.123Z] [SAVE] Event: NOTE_SAVED | NoteID: 12345 | UserID: user@example.com | ContentLength: 150 | HasContent: true | IsEmpty: false | Success: true | Preview: <p>Hello world...</p>
```

### Viewing Backend Logs

#### View Today's Log
```bash
cat backend/logs/content-persistence/content-persistence-$(date +%Y-%m-%d).log
```

#### Tail Logs in Real-Time
```bash
tail -f backend/logs/content-persistence/content-persistence-$(date +%Y-%m-%d).log
```

#### Search for Specific Note
```bash
grep "NoteID: YOUR_NOTE_ID" backend/logs/content-persistence/*.log
```

#### Search for Errors Only
```bash
grep "\[ERROR\]" backend/logs/content-persistence/*.log
```

#### Search for Failed Saves
```bash
grep "Success: false" backend/logs/content-persistence/*.log
```

## Frontend Logging

### Log Storage
- **In-Memory**: Last 2000 log entries
- **LocalStorage**: Automatically backed up
- **Console**: Color-coded output

### Accessing Frontend Logs

#### Browser Console
1. Open DevTools (F12)
2. Check Console tab
3. Look for `[CONTENT-PERSISTENCE]` prefixed logs
4. Logs are color-coded by action type:
   - 🔵 Blue: LOAD
   - 🟢 Green: SAVE
   - 🟠 Orange: UPDATE
   - 🟣 Purple: NAVIGATION
   - 🔵 Cyan: SOCKET
   - 🔴 Red: ERROR

#### Download Logs

**As JSON:**
```javascript
// In browser console
contentPersistenceLogger.downloadLogs()
```

**As Text File:**
```javascript
// In browser console
contentPersistenceLogger.downloadLogsAsText()
```

#### Query Logs Programmatically

```javascript
// Get all logs
contentPersistenceLogger.getLogs()

// Get logs for specific note
contentPersistenceLogger.getLogsForNote("note-id-here")

// Get logs by action type
contentPersistenceLogger.getLogsByAction("save")

// Get only errors
contentPersistenceLogger.getErrors()

// Clear all logs
contentPersistenceLogger.clear()

// Get session ID
contentPersistenceLogger.getSessionId()
```

## What Gets Logged

### Backend Logs

1. **Note Loading** (`logLoad`)
   - When note is fetched from database
   - Content length and preview
   - Whether content exists

2. **Note Saving** (`logSave`)
   - Auto-save attempts (debounced)
   - Immediate saves
   - Success/failure status
   - Content validation results

3. **Socket Events** (`logSocketEvent`)
   - `note:updated` events
   - `note:saved` events
   - Content being broadcast

4. **Errors** (`logError`)
   - Failed saves
   - Database errors
   - Validation errors

### Frontend Logs

1. **Note Loading** (`logLoad`)
   - When note is fetched from API
   - Content received from server
   - Redux store updates

2. **Note Saving** (`logSave`)
   - Auto-save API calls
   - Save success/failure
   - Content being saved

3. **Navigation Saves** (`logNavigation`)
   - Content saved before navigation
   - Success/failure of navigation saves

4. **Socket Events** (`logSocketEvent`)
   - Remote updates received
   - Saved events received
   - Content synchronization

5. **Errors** (`logError`)
   - API call failures
   - Save failures
   - Network errors

## Debugging Content Persistence Issues

### Step 1: Check if Note Loads Correctly

**Backend:**
```bash
grep "NOTE_LOADED" backend/logs/content-persistence/*.log | grep "NoteID: YOUR_NOTE_ID"
```

**Frontend:**
```javascript
contentPersistenceLogger.getLogsForNote("YOUR_NOTE_ID").filter(log => log.action === "load")
```

Look for:
- ✅ `HasContent: true` - Content exists in database
- ✅ `ContentLength: > 0` - Content has actual length
- ❌ `HasContent: false` or `IsEmpty: true` - Content is missing/empty

### Step 2: Check if Content Saves

**Backend:**
```bash
grep "NOTE_SAVED" backend/logs/content-persistence/*.log | grep "NoteID: YOUR_NOTE_ID"
```

**Frontend:**
```javascript
contentPersistenceLogger.getLogsForNote("YOUR_NOTE_ID").filter(log => log.action === "save")
```

Look for:
- ✅ `Success: true` - Save succeeded
- ✅ `ContentLength: > 0` - Content was saved
- ❌ `Success: false` - Save failed (check error message)

### Step 3: Check Navigation Saves

**Frontend:**
```javascript
contentPersistenceLogger.getLogsByAction("navigation")
```

Look for:
- ✅ `Success: true` - Content saved before navigation
- ❌ `Success: false` - Navigation save failed

### Step 4: Check for Errors

**Backend:**
```bash
grep "\[ERROR\]" backend/logs/content-persistence/*.log
```

**Frontend:**
```javascript
contentPersistenceLogger.getErrors()
```

## Common Issues and Solutions

### Issue: Content Disappears on Refresh

**Check:**
1. Was content saved before refresh?
   ```bash
   grep "NOTE_SAVED.*Success: true" backend/logs/content-persistence/*.log | tail -5
   ```

2. Was content loaded correctly after refresh?
   ```bash
   grep "NOTE_LOADED" backend/logs/content-persistence/*.log | tail -5
   ```

3. Check if empty content overwrote saved content:
   ```bash
   grep "IsEmpty: true.*Success: true" backend/logs/content-persistence/*.log
   ```

### Issue: Content Disappears on Navigation

**Check:**
```javascript
// In browser console
contentPersistenceLogger.getLogsByAction("navigation")
```

Look for `Success: false` entries and check error messages.

### Issue: Content Not Saving

**Check:**
1. Are save attempts being made?
   ```bash
   grep "NOTE_SAVED" backend/logs/content-persistence/*.log | grep "NoteID: YOUR_NOTE_ID"
   ```

2. Are saves failing?
   ```bash
   grep "Success: false" backend/logs/content-persistence/*.log | grep "NoteID: YOUR_NOTE_ID"
   ```

3. Check error messages:
   ```bash
   grep "Error:" backend/logs/content-persistence/*.log | grep "NoteID: YOUR_NOTE_ID"
   ```

## Log File Management

### Auto-Cleanup (Optional)

Add to your deployment script:
```bash
# Keep only last 30 days of logs
find backend/logs/content-persistence -name "*.log" -mtime +30 -delete
```

### Log Rotation

Logs rotate daily automatically. Each day gets a new file.

### Log File Size

Log files can grow large. Monitor disk space:
```bash
du -sh backend/logs/content-persistence/
```

## Quick Reference

### Backend Log File Path
```
backend/logs/content-persistence/content-persistence-YYYY-MM-DD.log
```

### Frontend Log Access
```javascript
// Download logs
contentPersistenceLogger.downloadLogs()

// View logs
contentPersistenceLogger.getLogs()

// Filter logs
contentPersistenceLogger.getLogsForNote("note-id")
contentPersistenceLogger.getLogsByAction("save")
contentPersistenceLogger.getErrors()
```

### Useful Commands

```bash
# View today's log
cat backend/logs/content-persistence/content-persistence-$(date +%Y-%m-%d).log

# Tail logs
tail -f backend/logs/content-persistence/content-persistence-$(date +%Y-%m-%d).log

# Search for note
grep "NoteID: 12345" backend/logs/content-persistence/*.log

# Count saves
grep "NOTE_SAVED" backend/logs/content-persistence/*.log | wc -l

# Find failed saves
grep "Success: false" backend/logs/content-persistence/*.log
```

