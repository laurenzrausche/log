// export all needed parts
export {
  LogAdapter,
  LogConfig,
  LogLevels,
  LogMethod,
  LogMethodWithProps,
  LogScopes,
  Logger,
} from "./logger";
import { LogAdapter, LogConfig, Logger, LogScopes } from "./logger";

// export logger builder
export function logger<
  Scopes extends LogScopes,
  ScopeNames extends keyof Scopes = keyof Scopes,
>(logAdapters?: LogAdapter[], scopes?: Scopes) {
  return new Logger<Scopes, ScopeNames>(logAdapters, scopes);
}

// export logAdapter builder
export function logAdapter(config: LogConfig) {
  return new LogAdapter(config);
}

// default export Logger
export default logger;
