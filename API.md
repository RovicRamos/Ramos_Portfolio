# Portfolio REST API

Base URL:
- Local dev: `http://localhost:8888/api`
- Netlify: `https://<your-site>.netlify.app/api`

Responses use JSON:
- Success: `{ "data": ... }`
- Error: `{ "error": { "message": "...", "fields": { ... } } }`

## Auth

Read endpoints (`GET`) and `POST /api/messages` are public. Write endpoints and reading messages require authentication using one of:

- `Authorization: Bearer <token>` from `POST /api/auth/login` (valid 8 hours)
- `Authorization: Bearer <API_TOKEN>` or `X-API-Key: <API_TOKEN>`
- HTTP Basic Auth (`ADMIN_USER` / `ADMIN_PASSWORD`)

## Endpoints

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| GET | `/api` | Public | Lists available routes |
| GET | `/api/health` | Public | Storage status and row counts |
| GET | `/api/portfolio` | Public | Returns full public portfolio payload |
| POST | `/api/auth/login` | Public | Returns a Bearer token |
| GET | `/api/auth/me` | Required | Verifies token |
| GET | `/api/profile` | Public | Read profile |
| PUT, PATCH | `/api/profile` | Required | Update profile |
| POST | `/api/profile/photo` | Required | Upload `photo` or pass `remove_image=1` (`multipart/form-data`) |
| GET, POST | `/api/projects` | GET public / POST auth | List or create projects |
| GET, PUT, PATCH, DELETE | `/api/projects/:id` | GET public / others auth | Read, update, or delete one project |
| GET, POST | `/api/skills` | GET public / POST auth | List or create skills |
| GET, PUT, PATCH, DELETE | `/api/skills/:id` | GET public / others auth | Read, update, or delete one skill |
| GET, POST | `/api/education` | GET public / POST auth | List or create education entries |
| GET, PUT, PATCH, DELETE | `/api/education/:id` | GET public / others auth | Read, update, or delete one education entry |
| GET, POST | `/api/experience` | GET public / POST auth | List or create experience entries |
| GET, PUT, PATCH, DELETE | `/api/experience/:id` | GET public / others auth | Read, update, or delete one experience entry |
| GET, POST | `/api/certifications` | GET public / POST auth | List or create programs/events |
| GET, PUT, PATCH, DELETE | `/api/certifications/:id` | GET public / others auth | Read, update, or delete one program/event |
| POST | `/api/messages` | Public | Submit contact form message |
| GET | `/api/messages` | Required | List contact messages |
| GET, PATCH, DELETE | `/api/messages/:id` | Required | Read, toggle `is_read`, or delete a message |

## Status Codes

`200` OK, `201` Created, `400` Bad Request, `401` Unauthorized, `404` Not Found, `405` Method Not Allowed, `415` Unsupported Media Type, `422` Validation Error, `500` Server Error.

## Postman

Import `postman_collection.json`, set `base_url` in the collection Variables tab, and click **Run collection**.
