import { cp, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";

await mkdir("public/uploads", { recursive: true });
if (existsSync("uploads")) {
	await cp("uploads", "public/uploads", { recursive: true });
}
console.log("Build complete: copied uploads/ -> public/uploads/");
