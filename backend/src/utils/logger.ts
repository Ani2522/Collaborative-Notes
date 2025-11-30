import fs from "fs";
import path from "path";

interface LogEntry {
  timestamp: string;
  level: "info" | "warn" | "error" | "debug";
  message: string;
  data?: any;
}

class Logger {
  private logDir: string;
  private logFile: string;

  constructor() {
    this.logDir = path.join(process.cwd(), "logs");
    this.logFile = path.join(this.logDir, `app-${new Date().toISOString().split("T")[0]}.log`);

    // Ensure logs directory exists
    if (!fs.existsSync(this.logDir)) {
      fs.mkdirSync(this.logDir, { recursive: true });
    }
  }

  private writeToFile(entry: LogEntry) {
    const logLine = `[${entry.timestamp}] [${entry.level.toUpperCase()}] ${entry.message}${entry.data ? ` | Data: ${JSON.stringify(entry.data)}` : ""}\n`;
    
    try {
      fs.appendFileSync(this.logFile, logLine, "utf8");
    } catch (error) {
      console.error("Failed to write to log file:", error);
    }
  }

  private log(level: LogEntry["level"], message: string, data?: any) {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      data,
    };

    // Console output
    const consoleMessage = `[${entry.timestamp}] [${level.toUpperCase()}] ${message}`;
    if (data) {
      if (level === "error") {
        console.error(consoleMessage, data);
      } else if (level === "warn") {
        console.warn(consoleMessage, data);
      } else {
        console.log(consoleMessage, data);
      }
    } else {
      if (level === "error") {
        console.error(consoleMessage);
      } else if (level === "warn") {
        console.warn(consoleMessage);
      } else {
        console.log(consoleMessage);
      }
    }

    // File output
    this.writeToFile(entry);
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
}

export const logger = new Logger();

