/**
 * サイトの内容（いまのサイトの data/site.json と同じ形）。ブラウザの動き（assets/js/main.js）が読み込む
 */
import type { APIRoute } from "astro";

import { loadSite } from "../../lib/site-data";

export const prerender = false;

export const GET: APIRoute = async (ctx) => {
	const data = await loadSite(ctx);
	return new Response(JSON.stringify(data), {
		headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-cache" },
	});
};
