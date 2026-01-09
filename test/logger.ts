import logger, { LogAdapter, logAdapter } from "@laurenzrausche/log";
import { appendFileSync } from "fs";
import { join } from "path";

// create an adapter that logs to the console (via logAdapter builder)
const consoleLogAdapter = logAdapter({
  // short format that only prints the level
  format: "[%rL] (%s) %m",
  // color the terminal output if the process stdout is a tty session
  inspectOptions: {
    colors: Boolean(process.stdout.isTTY),
  },
});

// create an adapter (via new LogAdapter)
const fileLogAdaoter = new LogAdapter({
  // longer format with more detail
  format: "%d %t [%rL] %m",
  // dont color any output and display all objects in depth
  inspectOptions: {
    colors: false,
    depth: Infinity,
  },
  // disable debug logs write to file
  levels: {
    debug: false,
  },
  // custom method that writes lines to file
  method: (_level, data, props) => {
    appendFileSync(join(__dirname, "logs.log"), data + "\n");
  },
});

// logger with console and file adapter
export const log = logger([consoleLogAdapter, fileLogAdaoter], {
  scope1: { name: "Scope 1" },
  scope2: { name: "Scope 2" },
});
