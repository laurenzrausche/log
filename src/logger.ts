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
export type LogConfig = {
  inspecOptions?: InspectOptions;
  format?: string;
  levels?: {
    [key in LogLevels]?: boolean;
  };
  method?: LogMethod;
};

// adapter class that creates a way of logging used by the logger class
export class LogAdapter {
  // internal configuration of a logger instance
  private config: DeepRequired<LogConfig>;

  constructor(config?: LogConfig) {
    // create a default log method that uses the console
    const defaultLogMethod: LogMethod = (logLevel, data) => {
      console[logLevel](data);
    };

    // set config and define defaults
    this.config = {
      format: config?.format ?? "[%L] %m",
      inspecOptions: {
        breakLength: config?.inspecOptions?.breakLength ?? 80,
        colors: config?.inspecOptions?.colors ?? true,
        compact: config?.inspecOptions?.compact ?? true,
        customInspect: config?.inspecOptions?.customInspect ?? true,
        depth: config?.inspecOptions?.depth ?? 2,
        getters: config?.inspecOptions?.getters ?? false,
        maxArrayLength: config?.inspecOptions?.maxArrayLength ?? 100,
        maxStringLength: config?.inspecOptions?.maxStringLength ?? 10000,
        numericSeparator: config?.inspecOptions?.numericSeparator ?? false,
        showHidden: config?.inspecOptions?.showHidden ?? false,
        showProxy: config?.inspecOptions?.showProxy ?? false,
        sorted: config?.inspecOptions?.sorted ?? undefined,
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
  private format(logLevel: LogLevels, data: string, date: Date) {
    return data
      .split("\n")
      .map((line) => this.formatLine(logLevel, line, date))
      .join("\n");
  }

  // format each line of message (replace % placeholders)
  private formatLine(logLevel: LogLevels, line: string, date: Date) {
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
      { symbol: "d", replacement: this.date(date) }, // %d -> current date as YYYY-MM-DD
      { symbol: "t", replacement: this.time(date) }, // %t -> current time as HH:MM:SS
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
  public run(logLevel: LogLevels, date: Date, data: unknown) {
    // only run if level is enabled for this adapter
    if (!this.config.levels[logLevel]) return;

    let dataString: string;
    if (typeof data === "string") {
      // skip inspect for strings
      dataString = data;
    } else {
      // format data to string with util inspect
      dataString = inspect(data, this.config.inspecOptions);
    }

    // run configured method
    this.config.method(logLevel, this.format(logLevel, dataString, date));
  }
}

export interface Logger extends Record<LogLevels, (data: unknown) => {}> {}

export class Logger {
  // all log adapters
  private logAdapters: LogAdapter[];

  // set log adapters or create default one
  constructor(logAdapters?: LogAdapter[]) {
    this.logAdapters = logAdapters ?? [new LogAdapter()];

    // add all alias functions
    Object.values(LogLevels).forEach((level) => {
      (this as any)[level] = (data: unknown) => this.log(level, data);
    });
  }

  // log function that gets called by the user
  public log(logLevel: LogLevels, data: unknown) {
    // create one date for all given adapters, so that all adapters will log the same date and time
    const date = new Date();

    // run all adapters
    this.logAdapters.forEach((logAdapter) =>
      logAdapter.run(logLevel, date, data),
    );
  }
}
