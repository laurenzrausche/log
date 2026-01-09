import { LogLevels } from "@laurenzrausche/log";

import { log } from "./logger";

// dummy data from https://randomuser.me/api/
import dummy from "./dummy.json";

// a circular js refrence
const user: any = {};
const profile: any = {};
user.profile = profile;
profile.user = user;

// logging with .log() (NEEDS LogLevels ENUM!)
log.log(LogLevels.INFO, ".log() call with enum.");

//logging with alias methods (no need for LogLevels ENUM)
// simple debug message
log.debug("Debug Message!");

// large dummy data with deep nested objects
log.info(dummy);

// a circular refrence
log.warn(user);
log.warn(user);

// a thrown error
try {
  throw new Error("This is an Error!");
} catch (error) {
  log.error(error);
}

log.scope("scope1").debug();
log.scope("scope2").info();
log.warn();
log.scope("scope1").error();
