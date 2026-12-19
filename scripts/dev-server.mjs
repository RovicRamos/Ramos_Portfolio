import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import handler from "../netlify/functions/api.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const publicDir = path.join(rootDir, "public");
const port = Number(process.env.PORT || 8888);

const MIME_TYPES = {
	".html": "text/html; charset=utf-8",
	".css": "text/css; charset=utf-8",
	".js": "application/javascript; charset=utf-8",
	".mjs": "application/javascript; charset=utf-8",
	".json": "application/json; charset=utf-8",
	".svg": "image/svg+xml",
	".png": "image/png",
	".jpg": "image/jpeg",
	".jpeg": "image/jpeg",
	".gif": "image/gif",
	".webp": "image/webp",
	".ico": "image/x-icon",
};

async function collectBody(req) {
	const chunks = [];
	for await (const chunk of req) chunks.push(chunk);
	return chunks.length ? Buffer.concat(chunks) : undefined;
}

const server = http.createServer(async (req, res) => {
	const host = req.headers.host || `localhost:${port}`;
	const fullUrl = `http://${host}${req.url || "/"}`;
	const url = new URL(fullUrl);
	const pathname = url.pathname;

	// Route /api and /media to the Netlify Function handler
	if (pathname === "/api" || pathname.startsWith("/api/") || pathname.startsWith("/media/")) {
		try {
			const method = (req.method || "GET").toUpperCase();
			const body = method === "GET" || method === "HEAD" ? undefined : await collectBody(req);
			const headers = new Headers();
			for (const [key, value] of Object.entries(req.headers)) {
				if (Array.isArray(value)) {
					value.forEach((v) => headers.append(key, v));
				} else if (value !== undefined) {
					headers.set(key, value);
				}
			}
			const webRequest = new Request(fullUrl, { method, headers, body });
			const webResponse = await handler(webRequest);

			res.statusCode = webResponse.status;
			webResponse.headers.forEach((value, key) => {
				res.setHeader(key, value);
			});
			const arrayBuf = await webResponse.arrayBuffer();
			res.end(Buffer.from(arrayBuf));
		} catch (error) {
			console.error("Dev API server error:", error);
			res.statusCode = 500;
			res.setHeader("Content-Type", "application/json; charset=utf-8");
			res.end(JSON.stringify({ error: { message: "Dev server error." } }));
		}
		return;
	}

	// Serve static files from public/
	try {
		const decoded = decodeURIComponent(pathname);
		const relative = decoded === "/" ? "index.html" : decoded.replace(/^\/+/, "");
		const filePath = path.resolve(publicDir, relative);
		if (!filePath.startsWith(publicDir)) {
			res.statusCode = 403;
			res.end("Forbidden");
			return;
		}
		let target = filePath;
		const info = await stat(target).catch(() => null);
		if (info?.isDirectory()) {
			target = path.join(target, "index.html");
		}
		const content = await readFile(target);
		const ext = path.extname(target).toLowerCase();
		res.statusCode = 200;
		res.setHeader("Content-Type", MIME_TYPES[ext] || "application/octet-stream");
		res.end(content);
	} catch {
		res.statusCode = 404;
		res.setHeader("Content-Type", "text/plain; charset=utf-8");
		res.end("Not found");
	}
});

server.listen(port, () => {
	console.log(`Portfolio dev server running at http://localhost:${port}`);
	console.log(`  Public site : http://localhost:${port}/`);
	console.log(`  Admin CMS   : http://localhost:${port}/admin.html`);
	console.log(`  REST API    : http://localhost:${port}/api/health`);
});
