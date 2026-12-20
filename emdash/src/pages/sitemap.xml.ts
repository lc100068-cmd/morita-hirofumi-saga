/**
 * サイトマップ。このサイトは1ページなので、トップページと llms.txt だけを載せる
 * （EmDash の標準のサイトマップは、ページを持たない内容の種類には使えないため、こちらで置き換える）
 */
import type { APIRoute } from "astro";

import { renderPages } from "../lib/site-data";

export const prerender = false;

export const GET: APIRoute = async (ctx) => {
	const { sitemap } = await renderPages(ctx);
	return new Response(sitemap, {
		headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" },
	});
};
