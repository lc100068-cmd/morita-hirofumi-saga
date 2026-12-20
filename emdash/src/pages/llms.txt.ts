/**
 * AI むけの要約（https://llmstxt.org の形式）。管理画面の内容から、開くたびに組み立てる
 */
import type { APIRoute } from "astro";

import { renderPages } from "../lib/site-data";

export const prerender = false;

export const GET: APIRoute = async (ctx) => {
	const { llms } = await renderPages(ctx);
	return new Response(llms, {
		headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=300" },
	});
};
