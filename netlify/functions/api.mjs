import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { getStore } from "@netlify/blobs";
import mysql from "mysql2/promise";
import { createSeedState } from "./seed-data.mjs";

const CORS_HEADERS = {
	"Access-Control-Allow-Origin": "*",
	"Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
	"Access-Control-Allow-Headers": "Content-Type, Authorization, X-API-Key",
};

const JSON_HEADERS = {
	...CORS_HEADERS,
	"Cache-Control": "no-store",
	"Content-Type": "application/json; charset=utf-8",
};

const TOKEN_TTL_SECONDS = 60 * 60 * 8; // 8 hours
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

const SCHEMAS = {
	profile: {
		table: "profile",
		singleton: true,
		fields: {
			full_name: { type: "string", required: true, max: 120 },
			title: { type: "string", required: true, max: 160 },
			headline: { type: "string", required: true, max: 220 },
			summary: { type: "string", required: true, max: 2000 },
			about_title: { type: "string", required: true, max: 220 },
			about_text: { type: "string", required: true, max: 6000 },
			email: { type: "string", required: true, max: 150, format: "email" },
			phone: { type: "string", max: 40 },
			location: { type: "string", required: true, max: 150 },
			github: { type: "string", max: 255, format: "url" },
			linkedin: { type: "string", max: 255, format: "url" },
			profile_image: { type: "string", max: 255, format: "image" },
		},
	},
	skills: {
		table: "skills",
		orderBy: "category, sort_order, id",
		fields: {
			skill_name: { type: "string", required: true, max: 100 },
			category: { type: "string", required: true, max: 80, default: "Languages" },
			sort_order: { type: "integer", default: 0 },
		},
	},
	projects: {
		table: "projects",
		orderBy: "sort_order, id",
		fields: {
			project_title: { type: "string", required: true, max: 160 },
			role: { type: "string", max: 120, default: "Developer" },
			status: {
				type: "enum",
				values: ["completed", "live", "prototype", "in_progress"],
				default: "completed",
			},
			period: { type: "string", max: 80, default: "" },
			description: { type: "string", required: true, max: 4000 },
			tools: { type: "string", required: true, max: 255 },
			project_link: { type: "string", max: 255, format: "url", default: "" },
			repo_link: { type: "string", max: 255, format: "url", default: "" },
			is_featured: { type: "booleanInt", default: 1 },
			sort_order: { type: "integer", default: 0 },
		},
	},
	education: {
		table: "education",
		orderBy: "sort_order, id",
		fields: {
			school: { type: "string", required: true, max: 160 },
			degree: { type: "string", required: true, max: 180 },
			period: { type: "string", required: true, max: 80 },
			location: { type: "string", max: 120, default: "" },
			description: { type: "string", max: 3000, default: "" },
			sort_order: { type: "integer", default: 0 },
		},
	},
	experience: {
		table: "experience",
		orderBy: "sort_order, id",
		fields: {
			job_title: { type: "string", required: true, max: 160 },
			company: { type: "string", required: true, max: 160 },
			period: { type: "string", required: true, max: 80 },
			location: { type: "string", max: 120, default: "" },
			description: { type: "string", max: 3000, default: "" },
			sort_order: { type: "integer", default: 0 },
		},
	},
	certifications: {
		table: "certifications",
		orderBy: "sort_order, id",
		fields: {
			title: { type: "string", required: true, max: 180 },
			issuer: { type: "string", required: true, max: 160 },
			period: { type: "string", required: true, max: 80 },
			details: { type: "string", max: 3000, default: "" },
			credential_url: { type: "string", max: 255, format: "url", default: "" },
			sort_order: { type: "integer", default: 0 },
		},
	},
	messages: {
		table: "messages",
		orderBy: "id DESC",
		fields: {
			sender_name: { type: "string", required: true, max: 120 },
			sender_email: { type: "string", required: true, max: 150, format: "email" },
			subject: { type: "string", max: 160, default: "" },
			message: { type: "string", required: true, max: 4000 },
			is_read: { type: "booleanInt", default: 0 },
		},
	},
};

const COLLECTION_NAMES = ["skills", "projects", "education", "experience", "certifications"];

function json(status, body) {
	return new Response(JSON.stringify(body, null, 2), { status, headers: JSON_HEADERS });
}

function errorJson(status, message, fields) {
	const error = fields && Object.keys(fields).length ? { message, fields } : { message };
	return json(status, { error });
}

function safeEqual(a, b) {
	const left = Buffer.from(String(a ?? ""), "utf8");
	const right = Buffer.from(String(b ?? ""), "utf8");
	if (left.length !== right.length) return false;
	return timingSafeEqual(left, right);
}

function getAuthConfig() {
	return {
		adminUser: process.env.ADMIN_USER || "admin",
		adminPassword: process.env.ADMIN_PASSWORD || "portfolio2026",
		apiToken: process.env.API_TOKEN || "rovic-portfolio-api-token-2026",
	};
}

function signingSecret() {
	const { adminPassword, apiToken } = getAuthConfig();
	return `${adminPassword}:${apiToken}`;
}

export function issueSessionToken(username) {
	const exp = Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS;
	const payload = Buffer.from(JSON.stringify({ sub: username, exp })).toString("base64url");
	const sig = createHmac("sha256", signingSecret()).update(payload).digest("base64url");
	return `${payload}.${sig}`;
}

export function verifySessionToken(token) {
	if (!token || typeof token !== "string") return null;
	const parts = token.split(".");
	if (parts.length !== 2) return null;
	const [payload, sig] = parts;
	const expected = createHmac("sha256", signingSecret()).update(payload).digest("base64url");
	if (!safeEqual(sig, expected)) return null;
	try {
		const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
		if (!decoded?.sub || !decoded?.exp) return null;
		if (decoded.exp < Math.floor(Date.now() / 1000)) return null;
		return decoded;
	} catch {
		return null;
	}
}

export function authenticateRequest(request) {
	const { adminUser, adminPassword, apiToken } = getAuthConfig();
	const apiKeyHeader = request.headers.get("x-api-key")?.trim();
	if (apiKeyHeader) {
		if (safeEqual(apiKeyHeader, apiToken)) return { valid: true, user: adminUser, method: "api-key" };
		const decoded = verifySessionToken(apiKeyHeader);
		if (decoded) return { valid: true, user: decoded.sub, method: "session-token" };
		return { valid: false };
	}

	const authHeader = request.headers.get("authorization")?.trim() || "";
	if (authHeader.startsWith("Bearer ")) {
		const token = authHeader.slice(7).trim();
		if (safeEqual(token, apiToken)) return { valid: true, user: adminUser, method: "bearer-static" };
		const decoded = verifySessionToken(token);
		if (decoded) return { valid: true, user: decoded.sub, method: "bearer-session" };
		return { valid: false };
	}

	if (authHeader.startsWith("Basic ")) {
		try {
			const decoded = Buffer.from(authHeader.slice(6).trim(), "base64").toString("utf8");
			const sep = decoded.indexOf(":");
			if (sep > -1) {
				const user = decoded.slice(0, sep);
				const pass = decoded.slice(sep + 1);
				if (safeEqual(user, adminUser) && safeEqual(pass, adminPassword)) {
					return { valid: true, user, method: "basic" };
				}
			}
		} catch {
			return { valid: false };
		}
	}

	return { valid: false };
}

function isValidHttpUrl(value) {
	try {
		const url = new URL(value);
		return url.protocol === "http:" || url.protocol === "https:";
	} catch {
		return false;
	}
}

function isValidImagePath(value) {
	if (!value) return true;
	if (isValidHttpUrl(value)) return true;
	if (value.startsWith("/uploads/") || value.startsWith("/media/") || value.startsWith("uploads/")) {
		return !value.includes("..");
	}
	return false;
}

function isValidEmail(value) {
	return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function validatePayload(schema, rawInput, { partial = false } = {}) {
	if (!rawInput || typeof rawInput !== "object" || Array.isArray(rawInput)) {
		return { ok: false, fields: { body: "Expected a JSON object." } };
	}

	const cleaned = {};
	const fields = {};

	for (const [key, rule] of Object.entries(schema.fields)) {
		const provided = Object.prototype.hasOwnProperty.call(rawInput, key);
		if (!provided) {
			if (!partial) {
				if (rule.required) {
					fields[key] = "This field is required.";
				} else if (Object.prototype.hasOwnProperty.call(rule, "default")) {
					cleaned[key] = rule.default;
				}
			}
			continue;
		}

		const value = rawInput[key];

		if (rule.type === "integer") {
			const num = Number(value);
			if (!Number.isInteger(num) || num < 0 || num > 10000) {
				fields[key] = "Must be an integer between 0 and 10000.";
			} else {
				cleaned[key] = num;
			}
			continue;
		}

		if (rule.type === "booleanInt") {
			if (typeof value === "boolean") {
				cleaned[key] = value ? 1 : 0;
			} else if (value === 0 || value === 1 || value === "0" || value === "1") {
				cleaned[key] = Number(value);
			} else {
				fields[key] = "Must be a boolean (true/false or 0/1).";
			}
			continue;
		}

		if (rule.type === "enum") {
			const str = String(value ?? "").trim();
			if (!rule.values.includes(str)) {
				fields[key] = `Must be one of: ${rule.values.join(", ")}.`;
			} else {
				cleaned[key] = str;
			}
			continue;
		}

		const str = value == null ? "" : String(value).trim();
		if (rule.required && !str) {
			fields[key] = "This field is required.";
			continue;
		}
		if (rule.max && str.length > rule.max) {
			fields[key] = `Maximum length is ${rule.max} characters.`;
			continue;
		}
		if (str && rule.format === "email" && !isValidEmail(str)) {
			fields[key] = "Enter a valid email address.";
			continue;
		}
		if (str && rule.format === "url" && !isValidHttpUrl(str)) {
			fields[key] = "Enter a valid http:// or https:// URL.";
			continue;
		}
		if (str && rule.format === "image" && !isValidImagePath(str)) {
			fields[key] = "Enter a valid image path or URL.";
			continue;
		}

		cleaned[key] = str;
	}

	if (Object.keys(fields).length) {
		return { ok: false, fields };
	}
	if (partial && Object.keys(cleaned).length === 0) {
		return { ok: false, fields: { body: "Provide at least one valid field to update." } };
	}
	return { ok: true, data: cleaned };
}

function detectImageType(bytes) {
	if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
		return { ext: "jpg", mime: "image/jpeg" };
	}
	if (
		bytes.length >= 8 &&
		bytes[0] === 0x89 &&
		bytes[1] === 0x50 &&
		bytes[2] === 0x4e &&
		bytes[3] === 0x47
	) {
		return { ext: "png", mime: "image/png" };
	}
	if (
		bytes.length >= 6 &&
		bytes[0] === 0x47 &&
		bytes[1] === 0x49 &&
		bytes[2] === 0x46 &&
		bytes[3] === 0x38
	) {
		return { ext: "gif", mime: "image/gif" };
	}
	if (
		bytes.length >= 12 &&
		bytes[0] === 0x52 &&
		bytes[1] === 0x49 &&
		bytes[2] === 0x46 &&
		bytes[3] === 0x46 &&
		bytes[8] === 0x57 &&
		bytes[9] === 0x45 &&
		bytes[10] === 0x42 &&
		bytes[11] === 0x50
	) {
		return { ext: "webp", mime: "image/webp" };
	}
	return null;
}

// Storage adapters: MySQL/TiDB when configured, Netlify Blobs in production, local JSON in dev

let mysqlPool = null;
let memoryState = null;

function hasMysqlEnv() {
	return Boolean(process.env.TIDB_HOST || process.env.DB_HOST);
}

function getMysqlPool() {
	if (mysqlPool) return mysqlPool;
	const isTidb = Boolean(process.env.TIDB_HOST);
	const host = process.env.TIDB_HOST || process.env.DB_HOST;
	const port = Number(process.env.TIDB_PORT || process.env.DB_PORT || (isTidb ? 4000 : 3306));
	const user = process.env.TIDB_USER || process.env.DB_USER || "root";
	const password = process.env.TIDB_PASSWORD ?? process.env.DB_PASSWORD ?? "";
	const database = process.env.TIDB_DATABASE || process.env.DB_NAME || "rovic_portfolio";
	const useTls = isTidb || process.env.DB_SSL === "1" || process.env.DB_SSL === "true";

	mysqlPool = mysql.createPool({
		host,
		port,
		user,
		password,
		database,
		charset: "utf8mb4",
		waitForConnections: true,
		connectionLimit: 4,
		...(useTls ? { ssl: { minVersion: "TLSv1.2", rejectUnauthorized: true } } : {}),
	});
	return mysqlPool;
}

function localStoreFilePath() {
	return process.env.PORTFOLIO_DATA_FILE || path.resolve(process.cwd(), ".data", "portfolio-store.json");
}

function shouldUseMemoryStore() {
	return process.env.PORTFOLIO_STORAGE === "memory" || process.env.NODE_ENV === "test";
}

function shouldUseNetlifyBlobs() {
	return Boolean(process.env.NETLIFY || process.env.NETLIFY_BLOBS_CONTEXT);
}

export function resetMemoryStore() {
	memoryState = createSeedState();
}

async function readState() {
	if (shouldUseMemoryStore()) {
		if (!memoryState) memoryState = createSeedState();
		return memoryState;
	}

	if (shouldUseNetlifyBlobs()) {
		const store = getStore("portfolio-data");
		const existing = await store.get("state-v1", { type: "json" });
		if (existing && existing.profile) return existing;
		const seeded = createSeedState();
		await store.setJSON("state-v1", seeded);
		return seeded;
	}

	const filePath = localStoreFilePath();
	if (existsSync(filePath)) {
		const raw = await readFile(filePath, "utf8");
		return JSON.parse(raw);
	}
	const seeded = createSeedState();
	await mkdir(path.dirname(filePath), { recursive: true });
	await writeFile(filePath, JSON.stringify(seeded, null, 2), "utf8");
	return seeded;
}

async function writeState(state) {
	if (shouldUseMemoryStore()) {
		memoryState = state;
		return;
	}
	if (shouldUseNetlifyBlobs()) {
		const store = getStore("portfolio-data");
		await store.setJSON("state-v1", state);
		return;
	}
	const filePath = localStoreFilePath();
	await mkdir(path.dirname(filePath), { recursive: true });
	await writeFile(filePath, JSON.stringify(state, null, 2), "utf8");
}

function sortCollection(resource, items) {
	const copy = [...items];
	if (resource === "messages") {
		return copy.sort((a, b) => b.id - a.id);
	}
	if (resource === "skills") {
		return copy.sort((a, b) => (a.sort_order - b.sort_order) || (a.id - b.id));
	}
	return copy.sort((a, b) => (a.sort_order - b.sort_order) || (a.id - b.id));
}

function createAdapter() {
	if (hasMysqlEnv()) {
		const db = getMysqlPool();
		return {
			mode: process.env.TIDB_HOST ? "tidb-mysql" : "mysql",
			async getProfile() {
				const [rows] = await db.query("SELECT * FROM profile WHERE id = 1");
				return rows[0] || null;
			},
			async updateProfile(data) {
				const keys = Object.keys(data);
				const sql = keys.map((k) => `\`${k}\` = ?`).join(", ");
				await db.execute(`UPDATE profile SET ${sql} WHERE id = 1`, keys.map((k) => data[k]));
				return this.getProfile();
			},
			async list(resource) {
				const schema = SCHEMAS[resource];
				const [rows] = await db.query(`SELECT * FROM \`${schema.table}\` ORDER BY ${schema.orderBy}`);
				return rows;
			},
			async getById(resource, id) {
				const schema = SCHEMAS[resource];
				const [rows] = await db.execute(`SELECT * FROM \`${schema.table}\` WHERE id = ?`, [id]);
				return rows[0] || null;
			},
			async create(resource, data) {
				const schema = SCHEMAS[resource];
				const keys = Object.keys(data);
				const cols = keys.map((k) => `\`${k}\``).join(", ");
				const placeholders = keys.map(() => "?").join(", ");
				const [res] = await db.execute(
					`INSERT INTO \`${schema.table}\` (${cols}) VALUES (${placeholders})`,
					keys.map((k) => data[k])
				);
				return this.getById(resource, res.insertId);
			},
			async update(resource, id, data) {
				const schema = SCHEMAS[resource];
				const existing = await this.getById(resource, id);
				if (!existing) return null;
				const keys = Object.keys(data);
				const sql = keys.map((k) => `\`${k}\` = ?`).join(", ");
				await db.execute(`UPDATE \`${schema.table}\` SET ${sql} WHERE id = ?`, [
					...keys.map((k) => data[k]),
					id,
				]);
				return this.getById(resource, id);
			},
			async remove(resource, id) {
				const schema = SCHEMAS[resource];
				const [res] = await db.execute(`DELETE FROM \`${schema.table}\` WHERE id = ?`, [id]);
				return res.affectedRows > 0;
			},
		};
	}

	const mode = shouldUseMemoryStore()
		? "memory"
		: shouldUseNetlifyBlobs()
			? "netlify-blobs"
			: "local-json";

	return {
		mode,
		async getProfile() {
			const state = await readState();
			return state.profile;
		},
		async updateProfile(data) {
			const state = await readState();
			state.profile = { ...state.profile, ...data, id: 1, updated_at: new Date().toISOString() };
			await writeState(state);
			return state.profile;
		},
		async list(resource) {
			const state = await readState();
			return sortCollection(resource, state[resource] || []);
		},
		async getById(resource, id) {
			const state = await readState();
			return (state[resource] || []).find((item) => item.id === id) || null;
		},
		async create(resource, data) {
			const state = await readState();
			const id = state.nextIds[resource] || 1;
			state.nextIds[resource] = id + 1;
			const record = {
				id,
				...data,
				created_at: new Date().toISOString(),
			};
			state[resource].push(record);
			await writeState(state);
			return record;
		},
		async update(resource, id, data) {
			const state = await readState();
			const idx = (state[resource] || []).findIndex((item) => item.id === id);
			if (idx === -1) return null;
			state[resource][idx] = { ...state[resource][idx], ...data, id };
			await writeState(state);
			return state[resource][idx];
		},
		async remove(resource, id) {
			const state = await readState();
			const before = (state[resource] || []).length;
			state[resource] = (state[resource] || []).filter((item) => item.id !== id);
			if (state[resource].length === before) return false;
			await writeState(state);
			return true;
		},
	};
}

// Profile photo upload and media serving

async function handlePhotoUpload(request, adapter) {
	const contentType = request.headers.get("content-type") || "";
	if (!contentType.includes("multipart/form-data")) {
		return errorJson(415, "Send multipart/form-data with a 'photo' file field or 'remove_image=1'.");
	}

	const formData = await request.formData();
	const removeFlag = formData.get("remove_image");
	if (removeFlag === "1" || removeFlag === "true") {
		const updated = await adapter.updateProfile({ profile_image: "" });
		return json(200, { data: updated });
	}

	const file = formData.get("photo") || formData.get("profile_image");
	if (!(file instanceof File) || file.size === 0) {
		return errorJson(422, "Choose an image file to upload.", { photo: "File is required." });
	}
	if (file.size > MAX_IMAGE_BYTES) {
		return errorJson(422, "Image must be 5 MB or smaller.", { photo: "Exceeds 5 MB limit." });
	}

	const bytes = new Uint8Array(await file.arrayBuffer());
	const detected = detectImageType(bytes);
	if (!detected) {
		return errorJson(422, "Upload a valid JPG, PNG, GIF, or WebP image.", {
			photo: "Unsupported image format.",
		});
	}

	const key = `profile-${randomUUID()}.${detected.ext}`;
	let imagePath = `/media/${key}`;

	if (shouldUseNetlifyBlobs()) {
		const mediaStore = getStore("portfolio-media");
		await mediaStore.set(key, new Blob([bytes], { type: detected.mime }), {
			metadata: { contentType: detected.mime },
		});
	} else if (!shouldUseMemoryStore()) {
		const uploadsDir = path.resolve(process.cwd(), "public", "uploads");
		await mkdir(uploadsDir, { recursive: true });
		await writeFile(path.join(uploadsDir, key), bytes);
		imagePath = `/uploads/${key}`;
	}

	const updated = await adapter.updateProfile({ profile_image: imagePath });
	return json(200, { data: updated });
}

async function serveMedia(key) {
	if (!/^profile-[a-f0-9-]+\.(jpg|png|gif|webp)$/.test(key || "")) {
		return new Response("Not found", { status: 404 });
	}

	const ext = key.split(".").pop();
	const mimeMap = { jpg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp" };
	const contentType = mimeMap[ext] || "application/octet-stream";

	if (shouldUseNetlifyBlobs()) {
		const blob = await getStore("portfolio-media").get(key, { type: "blob" });
		if (!blob) return new Response("Not found", { status: 404 });
		return new Response(blob, {
			headers: {
				"Content-Type": contentType,
				"Cache-Control": "public, max-age=31536000, immutable",
				"X-Content-Type-Options": "nosniff",
			},
		});
	}

	const filePath = path.resolve(process.cwd(), "public", "uploads", key);
	if (!existsSync(filePath)) return new Response("Not found", { status: 404 });
	const buffer = await readFile(filePath);
	return new Response(buffer, {
		headers: {
			"Content-Type": contentType,
			"Cache-Control": "public, max-age=3600",
			"X-Content-Type-Options": "nosniff",
		},
	});
}

// Request parsing helpers

async function readJsonBody(request) {
	try {
		return { ok: true, body: await request.json() };
	} catch {
		return { ok: false };
	}
}

function parsePositiveId(segment) {
	if (!/^\d+$/.test(segment || "")) return null;
	const id = Number(segment);
	return Number.isInteger(id) && id > 0 ? id : null;
}

// Netlify Function request router

export default async function handler(request) {
	if (request.method === "OPTIONS") {
		return new Response(null, { status: 204, headers: CORS_HEADERS });
	}

	const url = new URL(request.url);
	const pathname = url.pathname.replace(/\/+$/, "") || "/";
	const method = request.method.toUpperCase();

	try {
		// Media endpoint
		if (pathname.startsWith("/media/")) {
			if (method !== "GET") return errorJson(405, "Method not allowed.");
			return await serveMedia(pathname.slice("/media/".length));
		}

		// Strip /api prefix
		if (pathname !== "/api" && !pathname.startsWith("/api/")) {
			return errorJson(404, "Endpoint not found.");
		}
		const segments = pathname === "/api" ? [] : pathname.slice("/api/".length).split("/");
		const adapter = createAdapter();

		// GET /api — API index
		if (segments.length === 0) {
			if (method !== "GET") return errorJson(405, "Method not allowed.");
			return json(200, {
				data: {
					name: "Rovic Fermin Ramos — Portfolio REST API",
					version: "1.0.0",
					storage: adapter.mode,
					endpoints: {
						health: "GET /api/health",
						portfolio: "GET /api/portfolio",
						auth_login: "POST /api/auth/login",
						auth_me: "GET /api/auth/me (auth)",
						profile: "GET /api/profile | PUT, PATCH /api/profile (auth) | POST /api/profile/photo (auth)",
						projects: "GET /api/projects | POST /api/projects (auth) | GET, PUT, PATCH, DELETE /api/projects/:id",
						skills: "GET /api/skills | POST /api/skills (auth) | GET, PUT, PATCH, DELETE /api/skills/:id",
						education: "GET /api/education | POST /api/education (auth) | GET, PUT, PATCH, DELETE /api/education/:id",
						experience: "GET /api/experience | POST /api/experience (auth) | GET, PUT, PATCH, DELETE /api/experience/:id",
						certifications: "GET /api/certifications | POST /api/certifications (auth) | GET, PUT, PATCH, DELETE /api/certifications/:id",
						messages: "POST /api/messages (public) | GET /api/messages (auth) | GET, PATCH, DELETE /api/messages/:id (auth)",
					},
				},
			});
		}

		const [resource, subSegment] = segments;

		// GET /api/health
		if (resource === "health" && segments.length === 1) {
			if (method !== "GET") return errorJson(405, "Method not allowed.");
			const [profile, skills, projects, education, experience, certifications, messages] = await Promise.all([
				adapter.getProfile(),
				adapter.list("skills"),
				adapter.list("projects"),
				adapter.list("education"),
				adapter.list("experience"),
				adapter.list("certifications"),
				adapter.list("messages"),
			]);
			return json(200, {
				data: {
					status: "ok",
					storage: adapter.mode,
					database_connected: true,
					counts: {
						profile: profile ? 1 : 0,
						skills: skills.length,
						projects: projects.length,
						education: education.length,
						experience: experience.length,
						certifications: certifications.length,
						messages: messages.length,
					},
					timestamp: new Date().toISOString(),
				},
			});
		}

		// GET /api/portfolio
		if (resource === "portfolio" && segments.length === 1) {
			if (method !== "GET") return errorJson(405, "Method not allowed.");
			const [profile, skills, projects, education, experience, certifications] = await Promise.all([
				adapter.getProfile(),
				adapter.list("skills"),
				adapter.list("projects"),
				adapter.list("education"),
				adapter.list("experience"),
				adapter.list("certifications"),
			]);
			return json(200, {
				data: { profile, skills, projects, education, experience, certifications },
			});
		}

		// Auth routes: /api/auth/login & /api/auth/me
		if (resource === "auth") {
			if (subSegment === "login" && segments.length === 2) {
				if (method !== "POST") return errorJson(405, "Method not allowed.");
				const parsed = await readJsonBody(request);
				if (!parsed.ok) return errorJson(400, "Invalid JSON payload.");
				const { username, password } = parsed.body || {};
				const { adminUser, adminPassword } = getAuthConfig();
				if (!username || !password) {
					return errorJson(422, "Username and password are required.", {
						username: !username ? "Username is required." : undefined,
						password: !password ? "Password is required." : undefined,
					});
				}
				if (!safeEqual(String(username), adminUser) || !safeEqual(String(password), adminPassword)) {
					return errorJson(401, "Invalid username or password.");
				}
				const token = issueSessionToken(adminUser);
				return json(200, {
					data: {
						token,
						token_type: "Bearer",
						expires_in: TOKEN_TTL_SECONDS,
						username: adminUser,
					},
				});
			}

			if (subSegment === "me" && segments.length === 2) {
				if (method !== "GET") return errorJson(405, "Method not allowed.");
				const auth = authenticateRequest(request);
				if (!auth.valid) return errorJson(401, "Authentication required.");
				return json(200, { data: { authenticated: true, username: auth.user, method: auth.method } });
			}

			return errorJson(404, "Auth endpoint not found.");
		}

		// Profile routes: /api/profile & /api/profile/photo
		if (resource === "profile") {
			if (subSegment === "photo" && segments.length === 2) {
				if (method !== "POST") return errorJson(405, "Method not allowed. Use POST with multipart/form-data.");
				const auth = authenticateRequest(request);
				if (!auth.valid) return errorJson(401, "Authentication required.");
				return await handlePhotoUpload(request, adapter);
			}

			if (segments.length !== 1) return errorJson(404, "Endpoint not found.");

			if (method === "GET") {
				const profile = await adapter.getProfile();
				if (!profile) return errorJson(404, "Profile not found.");
				return json(200, { data: profile });
			}

			if (method === "PUT" || method === "PATCH") {
				const auth = authenticateRequest(request);
				if (!auth.valid) return errorJson(401, "Authentication required.");
				const parsed = await readJsonBody(request);
				if (!parsed.ok) return errorJson(400, "Invalid JSON payload.");
				const validated = validatePayload(SCHEMAS.profile, parsed.body, { partial: method === "PATCH" });
				if (!validated.ok) return errorJson(422, "Validation failed.", validated.fields);
				const updated = await adapter.updateProfile(validated.data);
				return json(200, { data: updated });
			}

			return errorJson(405, "Method not allowed.");
		}

		// Messages routes: POST public, GET/PATCH/DELETE authenticated
		if (resource === "messages") {
			if (segments.length === 1) {
				if (method === "POST") {
					const parsed = await readJsonBody(request);
					if (!parsed.ok) return errorJson(400, "Invalid JSON payload.");
					const validated = validatePayload(SCHEMAS.messages, parsed.body, { partial: false });
					if (!validated.ok) return errorJson(422, "Validation failed.", validated.fields);
					validated.data.is_read = 0;
					const created = await adapter.create("messages", validated.data);
					return json(201, { data: created });
				}
				if (method === "GET") {
					const auth = authenticateRequest(request);
					if (!auth.valid) return errorJson(401, "Authentication required.");
					const rows = await adapter.list("messages");
					return json(200, { data: rows });
				}
				return errorJson(405, "Method not allowed.");
			}

			if (segments.length === 2) {
				const auth = authenticateRequest(request);
				if (!auth.valid) return errorJson(401, "Authentication required.");
				const id = parsePositiveId(subSegment);
				if (!id) return errorJson(400, "Invalid message ID.");

				if (method === "GET") {
					const row = await adapter.getById("messages", id);
					if (!row) return errorJson(404, "Message not found.");
					return json(200, { data: row });
				}
				if (method === "PATCH") {
					const parsed = await readJsonBody(request);
					if (!parsed.ok) return errorJson(400, "Invalid JSON payload.");
					const validated = validatePayload(
						{ fields: { is_read: SCHEMAS.messages.fields.is_read } },
						parsed.body,
						{ partial: false }
					);
					if (!validated.ok) return errorJson(422, "Validation failed.", validated.fields);
					const updated = await adapter.update("messages", id, validated.data);
					if (!updated) return errorJson(404, "Message not found.");
					return json(200, { data: updated });
				}
				if (method === "DELETE") {
					const deleted = await adapter.remove("messages", id);
					if (!deleted) return errorJson(404, "Message not found.");
					return json(200, { data: { deleted: true, id } });
				}
				return errorJson(405, "Method not allowed.");
			}

			return errorJson(404, "Endpoint not found.");
		}

		// Standard REST Collections: skills, projects, education, experience, certifications
		if (COLLECTION_NAMES.includes(resource)) {
			const schema = SCHEMAS[resource];

			if (segments.length === 1) {
				if (method === "GET") {
					let rows = await adapter.list(resource);
					if (resource === "projects" && url.searchParams.get("featured") === "1") {
						rows = rows.filter((p) => Number(p.is_featured) === 1);
					}
					if (resource === "skills" && url.searchParams.get("category")) {
						const cat = url.searchParams.get("category").toLowerCase();
						rows = rows.filter((s) => String(s.category).toLowerCase() === cat);
					}
					return json(200, { data: rows });
				}

				if (method === "POST") {
					const auth = authenticateRequest(request);
					if (!auth.valid) return errorJson(401, "Authentication required.");
					const parsed = await readJsonBody(request);
					if (!parsed.ok) return errorJson(400, "Invalid JSON payload.");
					const validated = validatePayload(schema, parsed.body, { partial: false });
					if (!validated.ok) return errorJson(422, "Validation failed.", validated.fields);
					const created = await adapter.create(resource, validated.data);
					return json(201, { data: created });
				}

				return errorJson(405, "Method not allowed.");
			}

			if (segments.length === 2) {
				const id = parsePositiveId(subSegment);
				if (!id) return errorJson(400, `Invalid ${resource} ID.`);

				if (method === "GET") {
					const row = await adapter.getById(resource, id);
					if (!row) return errorJson(404, "Record not found.");
					return json(200, { data: row });
				}

				if (method === "PUT" || method === "PATCH") {
					const auth = authenticateRequest(request);
					if (!auth.valid) return errorJson(401, "Authentication required.");
					const parsed = await readJsonBody(request);
					if (!parsed.ok) return errorJson(400, "Invalid JSON payload.");
					const validated = validatePayload(schema, parsed.body, { partial: method === "PATCH" });
					if (!validated.ok) return errorJson(422, "Validation failed.", validated.fields);
					const updated = await adapter.update(resource, id, validated.data);
					if (!updated) return errorJson(404, "Record not found.");
					return json(200, { data: updated });
				}

				if (method === "DELETE") {
					const auth = authenticateRequest(request);
					if (!auth.valid) return errorJson(401, "Authentication required.");
					const deleted = await adapter.remove(resource, id);
					if (!deleted) return errorJson(404, "Record not found.");
					return json(200, { data: { deleted: true, id } });
				}

				return errorJson(405, "Method not allowed.");
			}
		}

		return errorJson(404, "Endpoint not found.");
	} catch (error) {
		console.error("Portfolio API error:", error);
		return errorJson(500, "Internal server error. Check server logs and database configuration.");
	}
}

export const config = {
	path: ["/api", "/api/*", "/media/:key"],
};
