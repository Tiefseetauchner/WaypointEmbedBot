enum LogLevel {
    Debug = 0,
    Info = 1,
    Warn = 2,
    Error = 3,
    None = 4,
}

function parseLogLevel(logLevel?: string | number): LogLevel {
    if (logLevel === undefined) {
        return LogLevel.Info;
    }

    if (typeof logLevel === "number") {
        if (logLevel < 0 || logLevel > 4)
            throw `Unknown log level '${logLevel} is outside of range.`;

        return logLevel as LogLevel;
    }

    switch ((logLevel as string).toLowerCase()) {
        case "debug":
        case "0":
            return LogLevel.Debug;
        case "info":
        case "1":
            return LogLevel.Info;
        case "warn":
        case "2":
            return LogLevel.Warn;
        case "error":
        case "3":
            return LogLevel.Error;
        case "none":
        case "4":
            return LogLevel.None;
        default:
            throw `Unknown log level '${logLevel}' cannot be parsed.`;
    }
}

const logLevel = parseLogLevel(process.env.LOG_LEVEL);

const logStyle = {
    reset: "color:white;font-weight:normal;",
    debug: "color:blue;font-weight:bold;",
    info: "color:white;font-weight:bold;",
    warn: "color:yellow;font-weight:bold;",
    error: "color:red;font-weight:bold;",
};

function logRaw(...args: unknown[]) {
    for (const secret in process.env) {
        args = args.map(a => {
            if (typeof a !== "string") return a;

            return a.replaceAll(secret, "************");
        });
    }

    console.log(...args);
}

export const createLogger = (entryPoint: string) => ({
    logDebug: (...args: unknown[]) => {
        if (logLevel > LogLevel.Debug) return;

        if (typeof args[0] === "string") {
            logRaw(
                `%c[DBG::${entryPoint}]%c ${args[0]}`,
                logStyle.debug,
                logStyle.reset,
                ...args.slice(1),
            );
        } else {
            logRaw(
                `%c[DBG::${entryPoint}]%c`,
                logStyle.debug,
                logStyle.reset,
                ...args,
            );
        }
    },
    logInfo: (...args: unknown[]) => {
        if (logLevel > LogLevel.Info) return;

        if (typeof args[0] === "string") {
            logRaw(
                `%c[INF::${entryPoint}]%c ${args[0]}`,
                logStyle.info,
                logStyle.reset,
                ...args.slice(1),
            );
        } else {
            logRaw(
                `%c[INF::${entryPoint}]%c`,
                logStyle.info,
                logStyle.reset,
                ...args,
            );
        }
    },
    logWarn: (...args: unknown[]) => {
        if (logLevel > LogLevel.Warn) return;

        if (typeof args[0] === "string") {
            logRaw(
                `%c[WRN::${entryPoint}]%c ${args[0]}`,
                logStyle.warn,
                logStyle.reset,
                ...args.slice(1),
            );
        } else {
            logRaw(
                `%c[WRN::${entryPoint}]%c`,
                logStyle.warn,
                logStyle.reset,
                ...args,
            );
        }
    },
    logError: (...args: unknown[]) => {
        if (logLevel > LogLevel.Error) return;

        if (typeof args[0] === "string") {
            logRaw(
                `%c[ERR::${entryPoint}]%c ${args[0]}`,
                logStyle.error,
                logStyle.reset,
                ...args.slice(1),
            );
        } else {
            logRaw(
                `%c[ERR::${entryPoint}]%c`,
                logStyle.error,
                logStyle.reset,
                ...args,
            );
        }
    },
});