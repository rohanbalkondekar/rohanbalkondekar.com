import "./render-rejections.mjs";
import { cp, mkdir, rm } from "node:fs/promises";
await mkdir("public/workout", { recursive: true });
await rm("public/rejections", { recursive: true, force: true });
await mkdir("public/rejections", { recursive: true });
await cp("rejections/style.css", "public/rejections/style.css");
for (const file of ["index.html", "index.md", "run.js", "peacock.js", "favicon-96.png", "favicon-192.png", "favicon.ico", "apple-touch-icon.png", "fonts", "img", "llms.txt", "og.png", "og-v4.png", "resume.pdf", "robots.txt", "indexnow-key.txt", ".well-known"]) await cp(file, `public/${file}`, { recursive: true });
await cp("brand/logo/icon.svg", "public/favicon.svg");
for (const file of ["gym", "exercises", "icon.svg", "icon-rg-96.png", "apple-touch-icon.png"]) await cp(`workout/${file}`, `public/workout/${file}`, { recursive: true });
