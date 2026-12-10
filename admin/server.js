// Tiny zero-dependency server: serves ./public and forwards /api/* to the Parfumi backend.
// Because the browser only talks to this server, there is no CORS setup to do on the backend.
const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = Number(process.env.PORT) || 3000;
const API_URL = new URL((process.env.API_URL || "http://localhost:5000").replace(/\/+$/, ""));
const PUBLIC_DIR = path.join(__dirname, "public");

const MIME = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".svg": "image/svg+xml",
    ".ico": "image/x-icon",
};

const sendJson = (res, status, body) => {
    res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify(body));
};

const proxy = (req, res) => {
    const headers = { ...req.headers, host: API_URL.host };
    const upstream = http.request(
        {
            protocol: API_URL.protocol,
            hostname: API_URL.hostname,
            port: API_URL.port || (API_URL.protocol === "https:" ? 443 : 80),
            method: req.method,
            path: req.url,
            headers,
        },
        (upRes) => {
            res.writeHead(upRes.statusCode || 502, upRes.headers);
            upRes.pipe(res);
        }
    );
    upstream.on("error", () => {
        sendJson(res, 502, {
            success: false,
            message: `Cannot reach the backend at ${API_URL.origin}. Start it first (cd backend && npm start).`,
        });
    });
    req.pipe(upstream);
};

const serveStatic = (req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    const relative = pathname === "/" ? "/index.html" : pathname;
    const file = path.normalize(path.join(PUBLIC_DIR, relative));

    if (!file.startsWith(PUBLIC_DIR)) return sendJson(res, 403, { message: "Forbidden" });

    fs.readFile(file, (err, data) => {
        if (err) return sendJson(res, 404, { message: "Not found" });
        res.writeHead(200, {
            "Content-Type": MIME[path.extname(file).toLowerCase()] || "application/octet-stream",
            "Cache-Control": "no-cache",
        });
        res.end(data);
    });
};

const server = http.createServer((req, res) => {
    try {
        if (req.url.startsWith("/api/") || req.url === "/api") return proxy(req, res);
        return serveStatic(req, res);
    } catch (error) {
        return sendJson(res, 400, { message: "Bad request" });
    }
});

server.listen(PORT, () => {
    console.log(`Parfumi admin dashboard: http://localhost:${PORT}`);
    console.log(`Forwarding /api to ${API_URL.origin}`);
});
