/**
 * トップページ（いまのサイトと同じデザイン。中身は管理画面の内容から、開くたびに組み立てる）
 */
import type { APIRoute } from "astro";

import { renderPages } from "../lib/site-data";

export const prerender = false;

export const GET: APIRoute = async (ctx) => {
	const { html, staging } = await renderPages(ctx);
	const headers: Record<string, string> = { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=60" };
	// 準備中（管理画面の「サイトの公開状態」）のあいだは、検索エンジンに載せず、ためておかない
	if (staging) Object.assign(headers, { "X-Robots-Tag": "noindex, nofollow", "Cache-Control": "no-store" });
	return new Response(html, { headers });
};
