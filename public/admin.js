const $ = (id) => document.getElementById(id);
const TOKEN_KEY = "rovic-portfolio-admin-token";

let activeTab = "profile";
let state = {
	profile: null,
	projects: [],
	skills: [],
	experience: [],
	education: [],
	certifications: [],
	messages: [],
};

const RESOURCE_CONFIG = {
	projects: {
		title: "Projects",
		singular: "Project",
		primaryKey: "project_title",
		secondaryKey: "tools",
		fields: [
			{ name: "project_title", label: "Project Title", type: "text", required: true },
			{ name: "role", label: "Role", type: "text" },
			{ name: "status", label: "Status", type: "select", options: ["completed", "live", "prototype", "in_progress"] },
			{ name: "period", label: "Period / Label", type: "text" },
			{ name: "tools", label: "Technologies (comma-separated)", type: "text", required: true },
			{ name: "description", label: "Description", type: "textarea", required: true },
			{ name: "repo_link", label: "GitHub Repository URL", type: "url" },
			{ name: "project_link", label: "Live Demo URL", type: "url" },
			{ name: "sort_order", label: "Sort Order", type: "number" },
		],
	},
	skills: {
		title: "Technical Skills",
		singular: "Skill",
		primaryKey: "skill_name",
		secondaryKey: "category",
		fields: [
			{ name: "skill_name", label: "Skill Name", type: "text", required: true },
			{
				name: "category",
				label: "Category",
				type: "select",
				options: ["Languages", "Frameworks & Libraries", "Tools & Environments", "Concepts & Domains"],
			},
			{ name: "sort_order", label: "Sort Order", type: "number" },
		],
	},
	experience: {
		title: "Experience & OJT",
		singular: "Experience",
		primaryKey: "job_title",
		secondaryKey: "company",
		fields: [
			{ name: "job_title", label: "Role / Title", type: "text", required: true },
			{ name: "company", label: "Organization / Program", type: "text", required: true },
			{ name: "period", label: "Period", type: "text", required: true },
			{ name: "location", label: "Location", type: "text" },
			{ name: "description", label: "Description", type: "textarea" },
			{ name: "sort_order", label: "Sort Order", type: "number" },
		],
	},
	education: {
		title: "Education",
		singular: "Education",
		primaryKey: "degree",
		secondaryKey: "school",
		fields: [
			{ name: "school", label: "School / University", type: "text", required: true },
			{ name: "degree", label: "Degree / Program", type: "text", required: true },
			{ name: "period", label: "Period", type: "text", required: true },
			{ name: "location", label: "Location", type: "text" },
			{ name: "description", label: "Notes / Focus", type: "textarea" },
			{ name: "sort_order", label: "Sort Order", type: "number" },
		],
	},
	certifications: {
		title: "Programs, Certifications & Events",
		singular: "Program / Event",
		primaryKey: "title",
		secondaryKey: "issuer",
		fields: [
			{ name: "title", label: "Program / Event Title", type: "text", required: true },
			{ name: "issuer", label: "Organizer / Issuer", type: "text", required: true },
			{ name: "period", label: "Date / Period", type: "text", required: true },
			{ name: "details", label: "Details", type: "textarea" },
			{ name: "credential_url", label: "Credential / Event URL", type: "url" },
			{ name: "sort_order", label: "Sort Order", type: "number" },
		],
	},
};

function initThemeToggle() {
	const toggle = $("theme-toggle");
	if (!toggle) return;
	toggle.addEventListener("click", () => {
		const current = document.documentElement.getAttribute("data-theme") || "light";
		const next = current === "dark" ? "light" : "dark";
		document.documentElement.setAttribute("data-theme", next);
		try {
			localStorage.setItem("portfolio-theme", next);
		} catch {}
	});
}

function getToken() {
	try {
		return sessionStorage.getItem(TOKEN_KEY) || "";
	} catch {
		return "";
	}
}

function setToken(token) {
	try {
		if (token) sessionStorage.setItem(TOKEN_KEY, token);
		else sessionStorage.removeItem(TOKEN_KEY);
	} catch {}
}

function showNotice(type, text) {
	const status = $("admin-status");
	const error = $("admin-error");
	status.hidden = true;
	error.hidden = true;
	if (!text) return;
	const target = type === "error" ? error : status;
	target.textContent = text;
	target.hidden = false;
}

async function apiFetch(path, options = {}) {
	const headers = new Headers(options.headers || {});
	const token = getToken();
	if (token) headers.set("Authorization", `Bearer ${token}`);
	if (options.body && !(options.body instanceof FormData) && !headers.has("Content-Type")) {
		headers.set("Content-Type", "application/json");
	}
	const res = await fetch(path, { ...options, headers });
	const payload = await res.json().catch(() => ({}));
	if (res.status === 401) {
		setToken("");
		showLogin();
		throw new Error(payload?.error?.message || "Session expired. Please sign in again.");
	}
	if (!res.ok) {
		const fields = payload?.error?.fields ? ` (${Object.entries(payload.error.fields).map(([k, v]) => `${k}: ${v}`).join("; ")})` : "";
		throw new Error((payload?.error?.message || "Request failed.") + fields);
	}
	return payload.data;
}

function showLogin(message = "") {
	$("login-panel").hidden = false;
	$("admin-app").hidden = true;
	const err = $("login-error");
	if (message) {
		err.textContent = message;
		err.hidden = false;
	} else {
		err.hidden = true;
	}
}

function showDashboard() {
	$("login-panel").hidden = true;
	$("admin-app").hidden = false;
}

async function loadAllData() {
	const [portfolio, messages] = await Promise.all([apiFetch("/api/portfolio"), apiFetch("/api/messages")]);
	state = {
		profile: portfolio.profile,
		projects: portfolio.projects || [],
		skills: portfolio.skills || [],
		experience: portfolio.experience || [],
		education: portfolio.education || [],
		certifications: portfolio.certifications || [],
		messages: messages || [],
	};
	updateUnreadBadge();
	renderTab();
}

function updateUnreadBadge() {
	const unread = state.messages.filter((m) => !Number(m.is_read)).length;
	const badge = $("unread-badge");
	badge.textContent = String(unread);
	badge.hidden = unread === 0;
}

function createFieldControl(field, value = "") {
	const wrap = document.createElement("div");
	wrap.className = "field";

	const label = document.createElement("label");
	label.textContent = field.label;

	let input;
	if (field.type === "textarea") {
		input = document.createElement("textarea");
		input.value = value ?? "";
	} else if (field.type === "select") {
		input = document.createElement("select");
		for (const optVal of field.options) {
			const opt = document.createElement("option");
			opt.value = optVal;
			opt.textContent = optVal;
			if (String(value) === optVal) opt.selected = true;
			input.append(opt);
		}
	} else {
		input = document.createElement("input");
		input.type = field.type || "text";
		input.value = value ?? (field.type === "number" ? 0 : "");
	}

	input.name = field.name;
	if (field.required) input.required = true;

	wrap.append(label, input);
	return wrap;
}

function renderProfileTab(container) {
	const p = state.profile || {};

	// Photo upload card
	const photoCard = document.createElement("section");
	photoCard.className = "admin-card";
	const photoHeading = document.createElement("h2");
	photoHeading.textContent = "Profile Photo";

	const editor = document.createElement("div");
	editor.className = "photo-editor";

	const preview = document.createElement("img");
	preview.className = "photo-preview";
	preview.src = p.profile_image || "/uploads/profile-rovic.jpg";
	preview.alt = p.full_name || "Profile photo";
	preview.hidden = !p.profile_image;

	const photoForm = document.createElement("form");
	photoForm.className = "form-grid";
	photoForm.style.flex = "1";

	const fileField = document.createElement("div");
	fileField.className = "field";
	const fileLabel = document.createElement("label");
	fileLabel.textContent = "Upload New Photo (JPG, PNG, GIF, WebP — max 5 MB)";
	const fileInput = document.createElement("input");
	fileInput.type = "file";
	fileInput.name = "photo";
	fileInput.accept = "image/jpeg,image/png,image/gif,image/webp";
	fileField.append(fileLabel, fileInput);

	const actions = document.createElement("div");
	actions.style.display = "flex";
	actions.style.gap = "10px";
	actions.style.flexWrap = "wrap";

	const uploadBtn = document.createElement("button");
	uploadBtn.type = "submit";
	uploadBtn.className = "btn btn-primary btn-sm";
	uploadBtn.textContent = "Upload Photo";

	const removeBtn = document.createElement("button");
	removeBtn.type = "button";
	removeBtn.className = "btn btn-danger btn-sm";
	removeBtn.textContent = "Remove Photo";
	removeBtn.addEventListener("click", async () => {
		try {
			const fd = new FormData();
			fd.append("remove_image", "1");
			state.profile = await apiFetch("/api/profile/photo", { method: "POST", body: fd });
			showNotice("success", "Profile photo removed.");
			renderTab();
		} catch (err) {
			showNotice("error", err.message);
		}
	});

	actions.append(uploadBtn, removeBtn);
	photoForm.append(fileField, actions);

	photoForm.addEventListener("submit", async (e) => {
		e.preventDefault();
		if (!fileInput.files?.length) {
			showNotice("error", "Select an image file first.");
			return;
		}
		try {
			const fd = new FormData();
			fd.append("photo", fileInput.files[0]);
			state.profile = await apiFetch("/api/profile/photo", { method: "POST", body: fd });
			showNotice("success", "Profile photo updated.");
			renderTab();
		} catch (err) {
			showNotice("error", err.message);
		}
	});

	editor.append(preview, photoForm);
	photoCard.append(photoHeading, editor);

	// Profile details card
	const detailsCard = document.createElement("section");
	detailsCard.className = "admin-card";
	const detailsHeading = document.createElement("h2");
	detailsHeading.textContent = "Profile & Contact Details";

	const form = document.createElement("form");
	form.className = "form-grid";

	const fields = [
		{ name: "full_name", label: "Full Name", type: "text", required: true },
		{ name: "title", label: "Title / Role", type: "text", required: true },
		{ name: "headline", label: "Hero Headline", type: "text", required: true },
		{ name: "summary", label: "Hero Summary", type: "textarea", required: true },
		{ name: "about_title", label: "About Section Heading", type: "text", required: true },
		{ name: "about_text", label: "About Me Text (blank line for new paragraph)", type: "textarea", required: true },
		{ name: "email", label: "Email", type: "email", required: true },
		{ name: "phone", label: "Phone", type: "text" },
		{ name: "location", label: "Location", type: "text", required: true },
		{ name: "github", label: "GitHub URL", type: "url" },
		{ name: "linkedin", label: "LinkedIn URL", type: "url" },
	];

	for (const f of fields) {
		form.append(createFieldControl(f, p[f.name] ?? ""));
	}

	const saveBtn = document.createElement("button");
	saveBtn.type = "submit";
	saveBtn.className = "btn btn-primary";
	saveBtn.style.justifySelf = "start";
	saveBtn.textContent = "Save Profile";
	form.append(saveBtn);

	form.addEventListener("submit", async (e) => {
		e.preventDefault();
		const body = Object.fromEntries(new FormData(form).entries());
		try {
			state.profile = await apiFetch("/api/profile", {
				method: "PATCH",
				body: JSON.stringify(body),
			});
			showNotice("success", "Profile updated successfully.");
		} catch (err) {
			showNotice("error", err.message);
		}
	});

	detailsCard.append(detailsHeading, form);
	container.append(photoCard, detailsCard);
}

function renderCollectionTab(container, resource) {
	const cfg = RESOURCE_CONFIG[resource];
	const items = state[resource] || [];

	let editingId = null;

	const formCard = document.createElement("section");
	formCard.className = "admin-card";
	const formHeading = document.createElement("h2");
	formHeading.textContent = `Add ${cfg.singular}`;

	const form = document.createElement("form");
	form.className = "form-grid";

	const renderFormFields = (item = null) => {
		form.replaceChildren();
		editingId = item ? item.id : null;
		formHeading.textContent = item ? `Edit ${cfg.singular} #${item.id}` : `Add ${cfg.singular}`;

		for (const f of cfg.fields) {
			form.append(createFieldControl(f, item ? item[f.name] : ""));
		}

		const btnRow = document.createElement("div");
		btnRow.style.display = "flex";
		btnRow.style.gap = "10px";

		const submitBtn = document.createElement("button");
		submitBtn.type = "submit";
		submitBtn.className = "btn btn-primary";
		submitBtn.textContent = item ? "Save Changes" : `Add ${cfg.singular}`;
		btnRow.append(submitBtn);

		if (item) {
			const cancelBtn = document.createElement("button");
			cancelBtn.type = "button";
			cancelBtn.className = "btn btn-secondary";
			cancelBtn.textContent = "Cancel";
			cancelBtn.addEventListener("click", () => renderFormFields(null));
			btnRow.append(cancelBtn);
		}

		form.append(btnRow);
	};

	renderFormFields(null);

	form.addEventListener("submit", async (e) => {
		e.preventDefault();
		const raw = Object.fromEntries(new FormData(form).entries());
		if (Object.prototype.hasOwnProperty.call(raw, "sort_order")) {
			raw.sort_order = Number(raw.sort_order) || 0;
		}
		try {
			if (editingId) {
				await apiFetch(`/api/${resource}/${editingId}`, {
					method: "PUT",
					body: JSON.stringify(raw),
				});
				showNotice("success", `${cfg.singular} updated.`);
			} else {
				await apiFetch(`/api/${resource}`, {
					method: "POST",
					body: JSON.stringify(raw),
				});
				showNotice("success", `${cfg.singular} created.`);
			}
			await loadAllData();
		} catch (err) {
			showNotice("error", err.message);
		}
	});

	formCard.append(formHeading, form);

	const listCard = document.createElement("section");
	listCard.className = "admin-card";
	const listHeading = document.createElement("h2");
	listHeading.textContent = `Existing ${cfg.title} (${items.length})`;

	const list = document.createElement("div");
	list.className = "item-list";

	if (!items.length) {
		const empty = document.createElement("p");
		empty.style.color = "var(--text-muted)";
		empty.textContent = `No ${cfg.title.toLowerCase()} yet.`;
		list.append(empty);
	}

	for (const item of items) {
		const row = document.createElement("div");
		row.className = "item-row";

		const body = document.createElement("div");
		body.className = "item-row-body";

		const title = document.createElement("strong");
		title.textContent = item[cfg.primaryKey] || `#${item.id}`;

		const sub = document.createElement("p");
		sub.textContent = [item[cfg.secondaryKey], item.period].filter(Boolean).join(" · ");

		body.append(title, sub);

		const actions = document.createElement("div");
		actions.className = "item-row-actions";

		const editBtn = document.createElement("button");
		editBtn.type = "button";
		editBtn.className = "btn btn-secondary btn-sm";
		editBtn.textContent = "Edit";
		editBtn.addEventListener("click", () => {
			renderFormFields(item);
			formCard.scrollIntoView({ behavior: "smooth", block: "start" });
		});

		const delBtn = document.createElement("button");
		delBtn.type = "button";
		delBtn.className = "btn btn-danger btn-sm";
		delBtn.textContent = "Delete";
		delBtn.addEventListener("click", async () => {
			if (!confirm(`Delete "${item[cfg.primaryKey]}"?`)) return;
			try {
				await apiFetch(`/api/${resource}/${item.id}`, { method: "DELETE" });
				showNotice("success", `${cfg.singular} deleted.`);
				await loadAllData();
			} catch (err) {
				showNotice("error", err.message);
			}
		});

		actions.append(editBtn, delBtn);
		row.append(body, actions);
		list.append(row);
	}

	listCard.append(listHeading, list);
	container.append(formCard, listCard);
}

function renderMessagesTab(container) {
	const card = document.createElement("section");
	card.className = "admin-card";
	const heading = document.createElement("h2");
	heading.textContent = `Contact Messages (${state.messages.length})`;

	const list = document.createElement("div");
	list.className = "item-list";

	if (!state.messages.length) {
		const empty = document.createElement("p");
		empty.style.color = "var(--text-muted)";
		empty.textContent = "No contact messages received yet.";
		list.append(empty);
	}

	for (const msg of state.messages) {
		const row = document.createElement("div");
		row.className = "item-row";

		const body = document.createElement("div");
		body.className = "item-row-body";

		const title = document.createElement("strong");
		title.textContent = `${msg.sender_name} (${msg.sender_email})`;
		if (!Number(msg.is_read)) {
			const badge = document.createElement("span");
			badge.className = "badge-unread";
			badge.textContent = "Unread";
			title.append(badge);
		}

		const sub = document.createElement("p");
		sub.style.marginBottom = "6px";
		sub.textContent = msg.subject ? `Subject: ${msg.subject}` : "No subject";

		const text = document.createElement("p");
		text.style.color = "var(--text-secondary)";
		text.textContent = msg.message;

		body.append(title, sub, text);

		const actions = document.createElement("div");
		actions.className = "item-row-actions";

		const toggleBtn = document.createElement("button");
		toggleBtn.type = "button";
		toggleBtn.className = "btn btn-secondary btn-sm";
		toggleBtn.textContent = Number(msg.is_read) ? "Mark Unread" : "Mark Read";
		toggleBtn.addEventListener("click", async () => {
			try {
				await apiFetch(`/api/messages/${msg.id}`, {
					method: "PATCH",
					body: JSON.stringify({ is_read: Number(msg.is_read) ? 0 : 1 }),
				});
				await loadAllData();
			} catch (err) {
				showNotice("error", err.message);
			}
		});

		const delBtn = document.createElement("button");
		delBtn.type = "button";
		delBtn.className = "btn btn-danger btn-sm";
		delBtn.textContent = "Delete";
		delBtn.addEventListener("click", async () => {
			if (!confirm("Delete this message?")) return;
			try {
				await apiFetch(`/api/messages/${msg.id}`, { method: "DELETE" });
				showNotice("success", "Message deleted.");
				await loadAllData();
			} catch (err) {
				showNotice("error", err.message);
			}
		});

		actions.append(toggleBtn, delBtn);
		row.append(body, actions);
		list.append(row);
	}

	card.append(heading, list);
	container.append(card);
}

function renderTab() {
	const container = $("tab-content");
	container.replaceChildren();

	document.querySelectorAll(".tab-btn").forEach((btn) => {
		btn.classList.toggle("active", btn.dataset.tab === activeTab);
	});

	if (activeTab === "profile") renderProfileTab(container);
	else if (activeTab === "messages") renderMessagesTab(container);
	else if (RESOURCE_CONFIG[activeTab]) renderCollectionTab(container, activeTab);
}

function initAdmin() {
	initThemeToggle();

	$("admin-tabs").addEventListener("click", (e) => {
		const btn = e.target.closest(".tab-btn");
		if (!btn) return;
		activeTab = btn.dataset.tab;
		showNotice("", "");
		renderTab();
	});

	$("login-form").addEventListener("submit", async (e) => {
		e.preventDefault();
		const err = $("login-error");
		err.hidden = true;
		const body = Object.fromEntries(new FormData(e.target).entries());
		try {
			const res = await fetch("/api/auth/login", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(body),
			});
			const payload = await res.json();
			if (!res.ok) throw new Error(payload?.error?.message || "Sign in failed.");
			setToken(payload.data.token);
			e.target.reset();
			showDashboard();
			await loadAllData();
		} catch (error) {
			err.textContent = error.message;
			err.hidden = false;
		}
	});

	$("sign-out-btn").addEventListener("click", () => {
		setToken("");
		showLogin();
	});

	if (getToken()) {
		apiFetch("/api/auth/me")
			.then(() => {
				showDashboard();
				return loadAllData();
			})
			.catch(() => showLogin());
	} else {
		showLogin();
	}
}

initAdmin();
