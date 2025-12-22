const dotenv = require("dotenv")
const config = dotenv.config({ path: ".env" })

module.exports = {
    apps: [
        {
            name: "waypointembedbot",
            cwd: "/opt/bots/waypointembedbot/current",
            script: "dist/index.js",
            interpreter: "node",
            exec_mode: "fork",
            instances: 1,
            autorestart: true,
            watch: false,
            max_memory_restart: "300M",
            time: true,

            env: {
                NODE_ENV: "production",
                ...config.parsed
            },

            out_file: "/opt/bots/logs/waypointembedbot.out.log",
            error_file: "/opt/bots/logs/waypointembedbot.err.log",
            merge_logs: true,
            log_date_format: "YYYY-MM-DD HH:mm:ss Z",
        },
    ],
};
