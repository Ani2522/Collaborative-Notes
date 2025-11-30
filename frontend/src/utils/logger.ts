interface LogEntry {
  timestamp: string;
  level: "info" | "warn" | "error" | "debug";
  message: string;
  data?: any;
}

class Logger {
  private logs: LogEntry[] = [];
  private maxLogs = 1000; // Keep last 1000 logs in memory
  private enableFileLogging = false;

  constructor() {
    // Enable file logging in development
    if (import.meta.env.DEV) {
      this.enableFileLogging = true;
    }
  }

  private log(level: LogEntry["level"], message: string, data?: any) {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      data: data ? (typeof data === "object" ? JSON.parse(JSON.stringify(data)) : data) : undefined,
    };

    // Add to in-memory log
    this.logs.push(entry);
    if (this.logs.length > this.maxLogs) {
      this.logs.shift();
    }

    // Console output with styling
    const style = this.getStyle(level);
    const consoleMessage = `%c[${entry.timestamp}] [${level.toUpperCase()}] ${message}`;
    
    if (data) {
      console.log(consoleMessage, style, data);
    } else {
      console.log(consoleMessage, style);
    }

    // File logging (download as JSON)
    if (this.enableFileLogging && level === "error") {
      this.saveToFile(entry);
    }
  }

  private getStyle(level: LogEntry["level"]): string {
    const styles: Record<LogEntry["level"], string> = {
      info: "color: #2196F3; font-weight: bold",
      warn: "color: #FF9800; font-weight: bold",
      error: "color: #F44336; font-weight: bold",
      debug: "color: #9E9E9E",
    };
    return styles[level];
  }

  private saveToFile(entry: LogEntry) {
    try {
      const logsJson = JSON.stringify(this.logs, null, 2);
      const blob = new Blob([logsJson], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      // Note: We can't automatically download, but we can provide a way to download logs
      // Store in localStorage as backup
      localStorage.setItem("app_logs", logsJson);
    } catch (error) {
      console.error("Failed to save logs:", error);
    }
  }

  info(message: string, data?: any) {
    this.log("info", message, data);
  }

  warn(message: string, data?: any) {
    this.log("warn", message, data);
  }

  error(message: string, data?: any) {
    this.log("error", message, data);
  }

  debug(message: string, data?: any) {
    this.log("debug", message, data);
  }

  // Get all logs
  getLogs(): LogEntry[] {
    return [...this.logs];
  }

  // Download logs as JSON file
  downloadLogs() {
    const logsJson = JSON.stringify(this.logs, null, 2);
    const blob = new Blob([logsJson], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `logs-${new Date().toISOString().split("T")[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // Clear logs
  clear() {
    this.logs = [];
    localStorage.removeItem("app_logs");
  }
}

export const logger = new Logger();

// Make logger available globally for debugging
if (typeof window !== "undefined") {
  (window as any).logger = logger;
}

