import fs from "fs";
import path from "path";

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
  private logDir: string;
  private logFile: string;
  private sessionId: string;

  constructor() {
    // Create dedicated folder for content persistence logs
    this.logDir = path.join(process.cwd(), "logs", "content-persistence");
    const today = new Date().toISOString().split("T")[0];
    this.sessionId = `session-${Date.now()}`;
    this.logFile = path.join(this.logDir, `content-persistence-${today}.log`);

    // Ensure logs directory exists
    if (!fs.existsSync(this.logDir)) {
      fs.mkdirSync(this.logDir, { recursive: true });
    }

    // Initialize log file with header
    this.writeHeader();
  }

  private writeHeader() {
    const header = `\n${"=".repeat(80)}\n`;
    const sessionHeader = `Content Persistence Log - Session: ${this.sessionId}\n`;
    const timestamp = `Started: ${new Date().toISOString()}\n`;
    const separator = `${"=".repeat(80)}\n\n`;
    
    try {
      if (!fs.existsSync(this.logFile) || fs.statSync(this.logFile).size === 0) {
        fs.appendFileSync(this.logFile, header + sessionHeader + timestamp + separator, "utf8");
      } else {
        // Add session separator for new sessions
        fs.appendFileSync(this.logFile, `\n${"-".repeat(80)}\nNew Session: ${this.sessionId} - ${new Date().toISOString()}\n${"-".repeat(80)}\n\n`, "utf8");
      }
    } catch (error) {
      console.error("Failed to write log header:", error);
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

    let logLine = parts.join(" | ");
    
    if (entry.metadata && Object.keys(entry.metadata).length > 0) {
      logLine += `\n  Metadata: ${JSON.stringify(entry.metadata, null, 2)}`;
    }

    return logLine + "\n";
  }

  log(entry: Omit<ContentPersistenceLogEntry, "timestamp">) {
    const fullEntry: ContentPersistenceLogEntry = {
      ...entry,
      timestamp: new Date().toISOString(),
    };

    const logLine = this.formatLogEntry(fullEntry);

    // Write to file
    try {
      fs.appendFileSync(this.logFile, logLine, "utf8");
    } catch (error) {
      console.error("Failed to write to content persistence log file:", error);
    }

    // Also log to console with special formatting
    const consoleMessage = `[CONTENT-PERSISTENCE] ${logLine}`;
    if (entry.action === "error") {
      console.error(consoleMessage);
    } else if (entry.success === false) {
      console.warn(consoleMessage);
    } else {
      console.log(consoleMessage);
    }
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

  // Get log file path for easy access
  getLogFilePath(): string {
    return this.logFile;
  }

  // Get all log files
  getAllLogFiles(): string[] {
    try {
      return fs.readdirSync(this.logDir)
        .filter(file => file.startsWith("content-persistence-") && file.endsWith(".log"))
        .map(file => path.join(this.logDir, file))
        .sort()
        .reverse(); // Most recent first
    } catch (error) {
      console.error("Failed to read log directory:", error);
      return [];
    }
  }
}

// Export singleton instance
export const contentPersistenceLogger = new ContentPersistenceLogger();

