// export all needed parts
export { LogAdapter, LogConfig, LogLevels, LogMethod, Logger } from "./logger";
import { LogAdapter, LogConfig, Logger } from "./logger";

// export logger builder
export function logger(logAdapters?: LogAdapter[]) {
  return new Logger(logAdapters)
}

// export logAdapter builder
export function logAdapter(config: LogConfig) {
  return new LogAdapter(config)
}

// default export Logger
export default logger;
