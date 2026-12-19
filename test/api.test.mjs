import test from "node:test";
import assert from "node:assert/strict";

process.env.NODE_ENV = "test";
process.env.PORTFOLIO_STORAGE = "memory";
process.env.ADMIN_USER = "admin";
process.env.ADMIN_PASSWORD = "test-password-123";
process.env.API_TOKEN = "test-static-token-456";

const { default: handler, resetMemoryStore } = await import("../netlify/functions/api.mjs");

function makeReq(path, { method = "GET", body, headers = {} } = {}) {
	const init = { method, headers: { ...headers } };
	if (body !== undefined) {
		if (typeof body === "string") {
			init.body = body;
		} else {
			init.body = JSON.stringify(body);
			init.headers["Content-Type"] = "application/json";
		}
	}
	return new Request(`http://localhost:8888${path}`, init);
}

test.beforeEach(() => {
	resetMemoryStore();
});

test("GET /api/health returns ok and seeded counts", async () => {
	const res = await handler(makeReq("/api/health"));
	assert.equal(res.status, 200);
	const json = await res.json();
	assert.equal(json.data.status, "ok");
	assert.equal(json.data.counts.profile, 1);
	assert.equal(json.data.counts.projects, 6);
	assert.equal(json.data.counts.skills, 24);
});

test("GET /api/portfolio returns Rovic Fermin Ramos profile and collections", async () => {
	const res = await handler(makeReq("/api/portfolio"));
	assert.equal(res.status, 200);
	const json = await res.json();
	assert.equal(json.data.profile.full_name, "Rovic Fermin Ramos");
	assert.equal(json.data.profile.profile_image, "/uploads/profile-rovic.jpg");
	assert.equal(json.data.projects.length, 6);
});

test("POST /api/auth/login issues working Bearer token and rejects bad credentials", async () => {
	const bad = await handler(
		makeReq("/api/auth/login", { method: "POST", body: { username: "admin", password: "wrong" } })
	);
	assert.equal(bad.status, 401);

	const ok = await handler(
		makeReq("/api/auth/login", { method: "POST", body: { username: "admin", password: "test-password-123" } })
	);
	assert.equal(ok.status, 200);
	const { token } = (await ok.json()).data;
	assert.ok(token);

	const me = await handler(makeReq("/api/auth/me", { headers: { Authorization: `Bearer ${token}` } }));
	assert.equal(me.status, 200);
	assert.equal((await me.json()).data.authenticated, true);
});

test("Full CRUD lifecycle on /api/projects with Bearer auth", async () => {
	const authHeaders = { Authorization: "Bearer test-static-token-456" };

	// Unauthenticated create fails with 401
	const unauth = await handler(
		makeReq("/api/projects", {
			method: "POST",
			body: { project_title: "No Auth", description: "Blocked", tools: "JS" },
		})
	);
	assert.equal(unauth.status, 401);

	// Create
	const createdRes = await handler(
		makeReq("/api/projects", {
			method: "POST",
			headers: authHeaders,
			body: {
				project_title: "Test App",
				role: "Developer",
				status: "prototype",
				description: "Testing CRUD",
				tools: "Node, SQL",
			},
		})
	);
	assert.equal(createdRes.status, 201);
	const created = (await createdRes.json()).data;
	assert.ok(created.id > 0);

	// Read single
	const getRes = await handler(makeReq(`/api/projects/${created.id}`));
	assert.equal(getRes.status, 200);
	assert.equal((await getRes.json()).data.project_title, "Test App");

	// Patch
	const patchRes = await handler(
		makeReq(`/api/projects/${created.id}`, {
			method: "PATCH",
			headers: authHeaders,
			body: { status: "live" },
		})
	);
	assert.equal(patchRes.status, 200);
	assert.equal((await patchRes.json()).data.status, "live");

	// Delete
	const delRes = await handler(makeReq(`/api/projects/${created.id}`, { method: "DELETE", headers: authHeaders }));
	assert.equal(delRes.status, 200);
	assert.equal((await delRes.json()).data.deleted, true);

	// Confirm 404 after delete
	const missing = await handler(makeReq(`/api/projects/${created.id}`));
	assert.equal(missing.status, 404);
});

test("Public POST /api/messages and Admin message workflow", async () => {
	const authHeaders = { "X-API-Key": "test-static-token-456" };

	const createRes = await handler(
		makeReq("/api/messages", {
			method: "POST",
			body: {
				sender_name: "Instructor",
				sender_email: "prof@wmsu.edu.ph",
				subject: "Great work",
				message: "Nice REST API!",
			},
		})
	);
	assert.equal(createRes.status, 201);
	const msg = (await createRes.json()).data;
	assert.equal(msg.is_read, 0);

	// Unauthenticated GET fails
	const unauthList = await handler(makeReq("/api/messages"));
	assert.equal(unauthList.status, 401);

	// Authenticated PATCH marks read
	const markRes = await handler(
		makeReq(`/api/messages/${msg.id}`, {
			method: "PATCH",
			headers: authHeaders,
			body: { is_read: true },
		})
	);
	assert.equal(markRes.status, 200);
	assert.equal((await markRes.json()).data.is_read, 1);
});

test("Error handling: 400 invalid JSON, 422 validation, 405 method not allowed", async () => {
	const authHeaders = { Authorization: "Bearer test-static-token-456" };

	const badJson = await handler(
		makeReq("/api/skills", {
			method: "POST",
			headers: { ...authHeaders, "Content-Type": "application/json" },
			body: "{ broken json",
		})
	);
	assert.equal(badJson.status, 400);

	const badFields = await handler(
		makeReq("/api/projects", {
			method: "POST",
			headers: authHeaders,
			body: { project_title: "", description: "", tools: "" },
		})
	);
	assert.equal(badFields.status, 422);
	const badPayload = await badFields.json();
	assert.ok(badPayload.error.fields.project_title);

	const badMethod = await handler(makeReq("/api/health", { method: "DELETE" }));
	assert.equal(badMethod.status, 405);
});
