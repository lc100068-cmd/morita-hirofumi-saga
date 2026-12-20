/**
 * 管理画面（EmDash）の内容を、いまのサイトのデータ（data/site.json）と同じ形に直す
 *
 * こうしておくと、ページの組み立て（src/theme/site-render.mjs）も、ブラウザの動き（assets/js/main.js）も、
 * いまのサイトと同じものをそのまま使えます。
 */
import type { APIContext } from "astro";
import { getEmDashCollection, getEmDashEntry, getSiteSettings } from "emdash";

// @ts-expect-error -- 取り込んだ JavaScript（型なし）
import { renderSite } from "../theme/site-render.mjs";
import template from "../theme/index.html?raw";

type Row = Record<string, any>;

const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tokyo", year: "numeric", month: "2-digit", day: "2-digit" });
const str = (v: unknown) => (v == null ? "" : String(v));
const lines = (v: unknown) => str(v).split(/\r?\n/).map((t) => t.trim()).filter(Boolean);

/** 画像の項目（{ src }）を、どこからでも開けるアドレスにする */
function imageUrl(img: Row | null | undefined, origin: string): string {
	const src = img && typeof img === "object" ? str(img.src) : "";
	if (!src) return "";
	return /^https?:\/\//.test(src) ? src : origin + (src.startsWith("/") ? src : "/" + src);
}

/** 並び順（sort_order）が小さい順。同じなら作った順 */
async function ordered(collection: string): Promise<Row[]> {
	const { entries } = await getEmDashCollection(collection as any, { status: "published", limit: 200, orderBy: { sort_order: "asc" } as any });
	return (entries || []).map((e: any) => e.data as Row);
}

type SiteInfo = { siteUrl: string; staging: boolean };

/**
 * サイト全体の設定から、次の2つを読む
 * - サイトの住所：管理画面の「サイトURL」があればそれ、なければ開かれたアドレス
 * - 準備中かどうか：管理画面の「サイトの公開状態」が「準備中」のあいだは、検索エンジンに載せない
 */
async function siteInfoFor(ctx: APIContext): Promise<SiteInfo> {
	const fallback = ctx.url.origin + "/";
	try {
		const settings: Row = (await getSiteSettings()) as Row;
		const url = settings?.url && /^https?:\/\//.test(settings.url) ? String(settings.url).replace(/\/?$/, "/") : fallback;
		return { siteUrl: url, staging: settings?.staging === true };
	} catch {
		// 設定が読めないときは、開かれたアドレスを使う
		return { siteUrl: fallback, staging: false };
	}
}

/** data/site.json と同じ形のデータを作る */
export async function loadSite(ctx: APIContext, info?: SiteInfo) {
	const origin = ctx.url.origin;
	const { siteUrl } = info || (await siteInfoFor(ctx));
	const { entry } = await getEmDashEntry("site" as any, "main");
	const s: Row = (entry?.data as Row) || {};

	const [policies, achievements, history] = await Promise.all([ordered("policies"), ordered("achievements"), ordered("history")]);
	const { entries: postEntries } = await getEmDashCollection("posts" as any, { status: "published", limit: 100, orderBy: { date: "desc" } as any });

	const photo = imageUrl(s.photo, origin) || str(s.photo_url) || "assets/img/hero.jpg";

	return {
		settings: {
			candidate_name: str(s.candidate_name),
			candidate_kana: str(s.candidate_kana),
			candidate_title: str(s.candidate_title),
			election_label: str(s.election_label),
			district: str(s.district),
			catchphrase: str(s.catchphrase),
			lead: str(s.lead),
			photo_url: photo,
			bio: str(s.bio),
			office_name: str(s.office_name),
			office_address: str(s.office_address),
			office_tel: str(s.office_tel),
			office_fax: str(s.office_fax),
			office_email: str(s.office_email),
			site_operator: str(s.site_operator),
			site_url: siteUrl,
			notice_date: str(s.notice_date),
			election_date: str(s.election_date),
		},
		profile: (s.profile_facts || []).map((r: Row) => ({ label: str(r.label), value: str(r.value) })),
		policies: policies.map((p) => ({ title: str(p.title), summary: str(p.summary), detail: str(p.detail) })),
		history: history.map((h) => ({ date: str(h.date_label), title: str(h.title), detail: str(h.detail) })),
		sns: (s.sns || []).map((r: Row) => ({ platform: str(r.platform).toLowerCase(), label: str(r.label), url: str(r.url) })),
		instagram: [],
		posts: (postEntries || []).map((e: any) => {
			const p: Row = e.data;
			const date = p.date ? ymd.format(new Date(p.date)) : p.publishedAt ? ymd.format(new Date(p.publishedAt)) : "";
			return { id: str(e.id), date, title: str(p.title), body: str(p.body), image_url: imageUrl(p.image, origin), link_url: str(p.link_url) };
		}),
		policy_heading: { title: str(s.policy_heading_title), lead: str(s.policy_heading_lead) },
		message: { title: str(s.message_title), body: str(s.message_body) },
		slogans: lines(s.slogans),
		highlights: (s.highlights || []).map((h: Row) => ({ value: str(h.value), unit: str(h.unit), label: str(h.label) })),
		achievements: achievements.map((a) => ({ title: str(a.title), text: str(a.text) })),
		farm: {
			title: str(s.farm_title),
			name: str(s.farm_name),
			lead: str(s.farm_lead),
			body: str(s.farm_body),
			facts: (s.farm_facts || []).map((h: Row) => ({ value: str(h.value), unit: str(h.unit), label: str(h.label) })),
			shops: (s.farm_shops || []).map((x: Row) => ({ name: str(x.name), place: str(x.place), desc: str(x.desc) })),
			note: str(s.farm_note),
			links: (s.farm_links || []).map((r: Row) => ({ platform: str(r.platform) || "web", label: str(r.label), url: str(r.url) })),
		},
	};
}

/** ページ一式（HTML・llms.txt・robots.txt・sitemap.xml）を組み立てる */
export async function renderPages(ctx: APIContext) {
	const info = await siteInfoFor(ctx);
	const data = await loadSite(ctx, info);
	const out = renderSite(data, template, { siteUrl: data.settings.site_url }) as { html: string; llms: string; robots: string; sitemap: string; siteUrl: string };
	// 準備中のあいだは、検索エンジンに「まだ載せないで」と伝える（EmDash の標準のページと同じ動き）
	if (info.staging) out.html = out.html.replace(/<meta charset="utf-8"\s*\/?>/i, (m) => m + '\n<meta name="robots" content="noindex, nofollow">');
	return { data, staging: info.staging, ...out };
}
