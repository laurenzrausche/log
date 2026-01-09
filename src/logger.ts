import { inspect, InspectOptions } from "util";
import type { DeepRequired } from "./deepRequire";

// types declared for the logger class
export enum LogLevels {
  DEBUG = "debug",
  INFO = "info",
  WARN = "warn",
  ERROR = "error",
}
export type LogMethod = (logLevel: LogLevels, data: string) => void;
export type LogMethodWithProps = (
  ...args: [...Parameters<LogMethod>, props: LogProps]
) => ReturnType<LogMethod>;
export type LogConfig = {
  inspectOptions?: InspectOptions;
  format?: string;
  levels?: {
    [key in LogLevels]?: boolean;
  };
  method?: LogMethodWithProps;
};
export type LogScopes = { [key: string]: { name: string } };
type LogProps = {
  date: Date;
  scope: string;
};

// adapter class that creates a way of logging used by the logger class
export class LogAdapter {
  // internal configuration of a logger instance
  private config: DeepRequired<LogConfig>;

  constructor(config?: LogConfig) {
    // create a default log method that uses the console
    const defaultLogMethod: LogMethodWithProps = (logLevel, data) => {
      console[logLevel](data);
    };

    // set config and define defaults
    this.config = {
      format: config?.format ?? "[%L] %m",
      inspectOptions: {
        breakLength: config?.inspectOptions?.breakLength ?? 80,
        colors: config?.inspectOptions?.colors ?? true,
        compact: config?.inspectOptions?.compact ?? true,
        customInspect: config?.inspectOptions?.customInspect ?? true,
        depth: config?.inspectOptions?.depth ?? 2,
        getters: config?.inspectOptions?.getters ?? false,
        maxArrayLength: config?.inspectOptions?.maxArrayLength ?? 100,
        maxStringLength: config?.inspectOptions?.maxStringLength ?? 10000,
        numericSeparator: config?.inspectOptions?.numericSeparator ?? false,
        showHidden: config?.inspectOptions?.showHidden ?? false,
        showProxy: config?.inspectOptions?.showProxy ?? false,
        sorted: config?.inspectOptions?.sorted ?? undefined,
      },
      method: config?.method ?? defaultLogMethod,
      // build levels config for all levels dynamic from LogLevels enum with default of true
      levels: Object.values(LogLevels).reduce(
        (levels, level) => {
          levels[level] = config?.levels?.[level] ?? true;
          return levels;
        },
        {} as DeepRequired<Record<`${LogLevels}`, boolean>>,
      ),
    };
  }

  // format single char strings into 0 + char
  private twoChar(str: string) {
    return (str.length === 1 ? "0" : "") + str;
  }

  // align log level to left or to right
  private left(logLevel: string) {
    return logLevel + (logLevel.length === 4 ? " " : "");
  }
  private right(logLevel: string) {
    return (logLevel.length === 4 ? " " : "") + logLevel;
  }

  // date and time related format
  private date(date: Date) {
    return `${date.getFullYear()}-${this.twoChar((date.getMonth() + 1).toString())}-${this.twoChar(date.getDate().toString())}`;
  }
  private time(date: Date) {
    return `${this.twoChar(date.getHours().toString())}:${this.twoChar(date.getMinutes().toString())}:${this.twoChar(date.getSeconds().toString())}`;
  }

  // format the log message
  private format(logLevel: LogLevels, data: string, props: LogProps) {
    return data
      .split("\n")
      .map((line) => this.formatLine(logLevel, line, props))
      .join("\n");
  }

  // format each line of message (replace % placeholders)
  private formatLine(logLevel: LogLevels, line: string, props: LogProps) {
    // create lower and uppercase versions of logLevel
    const lowerCaseLogLevel = logLevel.toLowerCase();
    const upperCaseLogLevel = logLevel.toUpperCase();

    // create a map for all replaces symbols
    const replaceMap: { symbol: string; replacement: string }[] = [
      { symbol: "ll", replacement: this.left(lowerCaseLogLevel) }, // %ll -> lowercase left aligned log level
      { symbol: "lL", replacement: this.left(upperCaseLogLevel) }, // %lL -> uppercase left aligned log level
      { symbol: "rl", replacement: this.right(lowerCaseLogLevel) }, // %rl -> lowercase right aligned log level
      { symbol: "rL", replacement: this.right(upperCaseLogLevel) }, // %rL -> uppercase right aligned log level
      { symbol: "l", replacement: lowerCaseLogLevel }, // %l -> lowercase log level
      { symbol: "L", replacement: upperCaseLogLevel }, // %L -> uppercase log level
      { symbol: "s", replacement: props.scope }, // %s -> current scope
      { symbol: "d", replacement: this.date(props.date) }, // %d -> current date as YYYY-MM-DD
      { symbol: "t", replacement: this.time(props.date) }, // %t -> current time as HH:MM:SS
      // !! %m SHOULD ALWAYS BE AT THE END, SO NOTHING IN THE MESSAGE WILL BE REPLACED !!
      { symbol: "m", replacement: line }, // %m -> current line
    ];

    // replace all symbols with replacement string and return formated line
    return replaceMap.reduce(
      (str, { symbol, replacement }) =>
        // replace current symbol with replacement string
        str.replaceAll(`%${symbol}`, replacement),
      // use format as initial template
      this.config.format,
    );
  }

  // format data and run method
  public run(logLevel: LogLevels, data: unknown, props: LogProps) {
    // only run if level is enabled for this adapter
    if (!this.config.levels[logLevel]) return;

    let dataString: string;
    if (typeof data === "string") {
      // skip inspect for strings
      dataString = data;
    } else {
      // format data to string with util inspect
      dataString = inspect(data, this.config.inspectOptions);
    }

    // run configured method
    this.config.method(
      logLevel,
      this.format(logLevel, dataString, props),
      props,
    );
  }
}

export interface Logger<
  Scopes extends LogScopes,
  ScopeNames extends keyof Scopes = keyof Scopes,
> extends Record<LogLevels, (data?: unknown) => {}> {}

export class Logger<
  Scopes extends LogScopes,
  ScopeNames extends keyof Scopes = keyof Scopes,
> {
  // all log adapters
  private logAdapters: LogAdapter[];
  private scopes: Scopes;
  private currentScope?: string | undefined;

  // set log adapters or create default one
  constructor(logAdapters?: LogAdapter[], scopes?: Scopes) {
    this.logAdapters = logAdapters ?? [new LogAdapter()];

    // set the scopes
    this.scopes = scopes ?? ({} as Scopes);

    // add all alias functions
    Object.values(LogLevels).forEach((level) => {
      (this as any)[level] = (data: unknown) => this.log(level, data);
    });
  }

  // the scoping function
  public scope(scope: ScopeNames) {
    if (this.scopes[scope]) this.currentScope = this.scopes[scope]["name"];
    else this.currentScope == "Unscoped";
    return this;
  }

  // log function that gets called by the user
  public log(logLevel: LogLevels, data?: unknown) {
    // create one date for all given adapters, so that all adapters will log the same date and time
    const date = new Date();

    // run all adapters
    this.logAdapters.forEach((logAdapter) =>
      logAdapter.run(logLevel, data, {
        date: date,
        scope: this.currentScope ?? "Unscoped",
      }),
    );

    // reset the scope
    this.currentScope = undefined;
  }
}
