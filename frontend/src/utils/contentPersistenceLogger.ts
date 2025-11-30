interface ContentPersistenceLogEntry {
  timestamp: string;
  event: string;
  noteId: string;
  userId?: string;
  action: "load" | "save" | "update" | "delete" | "error" | "navigation" | "socket";
  contentLength?: number;
  contentPreview?: string;
  hasContent?: boolean;
  isEmpty?: boolean;
  success?: boolean;
  error?: string;
  metadata?: any;
}

class ContentPersistenceLogger {
  private logs: ContentPersistenceLogEntry[] = [];
  private maxLogs = 2000; // Keep more logs for debugging
  private sessionId: string;
  private logStorageKey = "content_persistence_logs";

  constructor() {
    this.sessionId = `session-${Date.now()}`;
    this.loadFromStorage();
  }

  private loadFromStorage() {
    try {
      const stored = localStorage.getItem(this.logStorageKey);
      if (stored) {
        this.logs = JSON.parse(stored);
        // Keep only last maxLogs
        if (this.logs.length > this.maxLogs) {
          this.logs = this.logs.slice(-this.maxLogs);
        }
      }
    } catch (error) {
      console.error("Failed to load logs from storage:", error);
    }
  }

  private saveToStorage() {
    try {
      localStorage.setItem(this.logStorageKey, JSON.stringify(this.logs));
    } catch (error) {
      console.error("Failed to save logs to storage:", error);
    }
  }

  private formatLogEntry(entry: ContentPersistenceLogEntry): string {
    const parts = [
      `[${entry.timestamp}]`,
      `[${entry.action.toUpperCase()}]`,
      `Event: ${entry.event}`,
      `NoteID: ${entry.noteId}`,
    ];

    if (entry.userId) parts.push(`UserID: ${entry.userId}`);
    if (entry.contentLength !== undefined) parts.push(`ContentLength: ${entry.contentLength}`);
    if (entry.hasContent !== undefined) parts.push(`HasContent: ${entry.hasContent}`);
    if (entry.isEmpty !== undefined) parts.push(`IsEmpty: ${entry.isEmpty}`);
    if (entry.success !== undefined) parts.push(`Success: ${entry.success}`);
    if (entry.error) parts.push(`Error: ${entry.error}`);
    if (entry.contentPreview) parts.push(`Preview: ${entry.contentPreview.substring(0, 100)}`);

    return parts.join(" | ");
  }

  private log(entry: Omit<ContentPersistenceLogEntry, "timestamp">) {
    const fullEntry: ContentPersistenceLogEntry = {
      ...entry,
      timestamp: new Date().toISOString(),
    };

    // Add to in-memory logs
    this.logs.push(fullEntry);
    if (this.logs.length > this.maxLogs) {
      this.logs.shift();
    }

    // Save to localStorage
    this.saveToStorage();

    // Console output with special formatting
    const logMessage = this.formatLogEntry(fullEntry);
    const style = this.getStyle(entry.action);
    const consoleMessage = `%c[CONTENT-PERSISTENCE] ${logMessage}`;
    
    if (entry.metadata) {
      console.log(consoleMessage, style, entry.metadata);
    } else {
      console.log(consoleMessage, style);
    }
  }

  private getStyle(action: ContentPersistenceLogEntry["action"]): string {
    const styles: Record<ContentPersistenceLogEntry["action"], string> = {
      load: "color: #2196F3; font-weight: bold; background: #E3F2FD; padding: 2px 4px;",
      save: "color: #4CAF50; font-weight: bold; background: #E8F5E9; padding: 2px 4px;",
      update: "color: #FF9800; font-weight: bold; background: #FFF3E0; padding: 2px 4px;",
      delete: "color: #F44336; font-weight: bold; background: #FFEBEE; padding: 2px 4px;",
      error: "color: #F44336; font-weight: bold; background: #FFEBEE; padding: 2px 4px;",
      navigation: "color: #9C27B0; font-weight: bold; background: #F3E5F5; padding: 2px 4px;",
      socket: "color: #00BCD4; font-weight: bold; background: #E0F7FA; padding: 2px 4px;",
    };
    return styles[action] || "";
  }

  logLoad(noteId: string, userId: string, contentLength: number, hasContent: boolean, contentPreview?: string, metadata?: any) {
    this.log({
      event: "NOTE_LOADED",
      noteId,
      userId,
      action: "load",
      contentLength,
      hasContent,
      isEmpty: !hasContent,
      contentPreview,
      success: true,
      metadata,
    });
  }

  logSave(noteId: string, userId: string, contentLength: number, hasContent: boolean, success: boolean, contentPreview?: string, error?: string, metadata?: any) {
    this.log({
      event: "NOTE_SAVED",
      noteId,
      userId,
      action: "save",
      contentLength,
      hasContent,
      isEmpty: !hasContent,
      contentPreview,
      success,
      error,
      metadata,
    });
  }

  logUpdate(noteId: string, userId: string, contentLength: number, hasContent: boolean, contentPreview?: string, metadata?: any) {
    this.log({
      event: "NOTE_UPDATED",
      noteId,
      userId,
      action: "update",
      contentLength,
      hasContent,
      isEmpty: !hasContent,
      contentPreview,
      success: true,
      metadata,
    });
  }

  logNavigation(noteId: string, userId: string, contentLength: number, hasContent: boolean, success: boolean, contentPreview?: string, error?: string) {
    this.log({
      event: "NAVIGATION_SAVE",
      noteId,
      userId,
      action: "navigation",
      contentLength,
      hasContent,
      isEmpty: !hasContent,
      contentPreview,
      success,
      error,
    });
  }

  logSocketEvent(noteId: string, userId: string, eventType: string, contentLength: number, hasContent: boolean, contentPreview?: string, metadata?: any) {
    this.log({
      event: `SOCKET_${eventType.toUpperCase()}`,
      noteId,
      userId,
      action: "socket",
      contentLength,
      hasContent,
      isEmpty: !hasContent,
      contentPreview,
      success: true,
      metadata,
    });
  }

  logError(noteId: string, userId: string | undefined, event: string, error: string, metadata?: any) {
    this.log({
      event: `ERROR_${event}`,
      noteId,
      userId,
      action: "error",
      success: false,
      error,
      metadata,
    });
  }

  // Get all logs
  getLogs(): ContentPersistenceLogEntry[] {
    return [...this.logs];
  }

  // Get logs for a specific note
  getLogsForNote(noteId: string): ContentPersistenceLogEntry[] {
    return this.logs.filter(log => log.noteId === noteId);
  }

  // Get logs by action
  getLogsByAction(action: ContentPersistenceLogEntry["action"]): ContentPersistenceLogEntry[] {
    return this.logs.filter(log => log.action === action);
  }

  // Get errors only
  getErrors(): ContentPersistenceLogEntry[] {
    return this.logs.filter(log => log.action === "error" || log.success === false);
  }

  // Download logs as JSON file
  downloadLogs() {
    const logsJson = JSON.stringify(this.logs, null, 2);
    const blob = new Blob([logsJson], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `content-persistence-logs-${new Date().toISOString().split("T")[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // Download logs as text file (readable format)
  downloadLogsAsText() {
    const text = this.logs.map(log => this.formatLogEntry(log)).join("\n");
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `content-persistence-logs-${new Date().toISOString().split("T")[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // Clear logs
  clear() {
    this.logs = [];
    localStorage.removeItem(this.logStorageKey);
  }

  // Get session ID
  getSessionId(): string {
    return this.sessionId;
  }
}

// Export singleton instance
export const contentPersistenceLogger = new ContentPersistenceLogger();

// Make logger available globally for debugging
if (typeof window !== "undefined") {
  (window as any).contentPersistenceLogger = contentPersistenceLogger;
}

