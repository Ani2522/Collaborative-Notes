# Logging System

This project includes a comprehensive logging system to help debug content persistence issues.

## Backend Logging

### Log Files Location
Logs are stored in the `backend/logs/` directory with daily rotation:
- Format: `app-YYYY-MM-DD.log`
- Example: `app-2024-01-15.log`

### Log Levels
- **INFO**: General information about operations (note loading, saving, etc.)
- **WARN**: Warnings about potential issues (empty content, access denied, etc.)
- **ERROR**: Errors that occurred (failed saves, database errors, etc.)
- **DEBUG**: Detailed debugging information (content comparisons, state changes, etc.)

### What Gets Logged

#### Note Operations
- When a note is fetched (`getNote`)
- When a note is updated (`updateNote`)
- Content length and preview
- Whether content is empty or valid
- Database save operations
- Socket event emissions

#### Content Persistence
- Content loading from database
- Content saving attempts
- Content validation (empty HTML checks)
- Immediate vs debounced saves
- Navigation cleanup saves

### Viewing Logs

#### Real-time (Terminal)
Logs are automatically printed to the console while the server is running.

#### Log Files
```bash
# View today's log
cat backend/logs/app-$(date +%Y-%m-%d).log

# Tail logs in real-time
tail -f backend/logs/app-$(date +%Y-%m-%d).log

# Search for errors
grep ERROR backend/logs/app-*.log

# Search for a specific note
grep "noteId: 12345" backend/logs/app-*.log
```

## Frontend Logging

### Log Storage
- **In-memory**: Last 1000 log entries kept in memory
- **Console**: All logs printed to browser console with color coding
- **LocalStorage**: Error logs backed up to localStorage

### Accessing Logs

#### Browser Console
Open browser DevTools (F12) and check the Console tab. Logs are color-coded:
- 🔵 Blue: INFO
- 🟠 Orange: WARN
- 🔴 Red: ERROR
- ⚪ Gray: DEBUG

#### Download Logs
In browser console, run:
```javascript
logger.downloadLogs()
```
This downloads all logs as a JSON file.

#### View Logs Programmatically
```javascript
// In browser console
logger.getLogs()  // Returns array of all logs
logger.clear()    // Clears all logs
```

### What Gets Logged

#### Editor Operations
- Note loading from server
- Content updates
- Auto-save triggers
- Navigation cleanup
- Socket events (note:update, note:saved)

#### Content State
- Content length and preview
- Empty content detection
- Content comparisons
- Redux store updates

## Debugging Content Persistence Issues

### Step 1: Check Backend Logs
Look for:
1. `"Fetching note"` - Was the note loaded?
2. `"Note fetched successfully"` - What content was loaded?
3. `"Update note request received"` - Was save request received?
4. `"Auto-saving content to database"` - Was content saved?
5. `"Auto-save completed successfully"` - Did save succeed?

### Step 2: Check Frontend Logs
Look for:
1. `"Loading note from server"` - Was note fetch initiated?
2. `"Note loaded from server"` - What content was received?
3. `"Calling updateNoteApi to save content"` - Was save API called?
4. `"Content saved successfully to database"` - Did save succeed?
5. `"Saving content before navigation"` - Was content saved on navigation?

### Step 3: Common Issues

#### Content Not Saving
- Check if `contentLoadedRef.current === true` in logs
- Verify content is not empty HTML (`<p></p>`)
- Check for API errors in logs

#### Content Disappearing on Refresh
- Check if content was saved before refresh
- Verify `"Auto-save completed successfully"` appears
- Check if empty content overwrote saved content

#### Content Disappearing on Navigation
- Check `"Saving content before navigation"` log
- Verify save completed before navigation
- Check for errors in navigation cleanup

## Log File Management

### Auto-cleanup (Optional)
Add to your deployment script to clean old logs:
```bash
# Keep only last 7 days of logs
find backend/logs -name "app-*.log" -mtime +7 -delete
```

### Log Rotation
Logs rotate daily automatically. Each day gets a new file.

## Example Log Entry

```
[2024-01-15T10:30:45.123Z] [INFO] Note loaded from server | Data: {"noteId":"123","contentLength":150,"hasContent":true,"contentPreview":"<p>Hello world...</p>"}
```

## Troubleshooting

If logs are not appearing:
1. Check that `logs/` directory exists and is writable
2. Check file permissions
3. Verify logger is imported correctly
4. Check console for any logger errors

