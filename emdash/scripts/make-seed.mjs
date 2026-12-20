#!/usr/bin/env node
/**
 * 最初の中身（seed/seed.json）を、いまのサイトのデータ（../data/site.json）から作る
 *
 *   node scripts/make-seed.mjs
 *
 * seed/seed.json は、Cloudflare に初めて公開して管理画面の初期設定を終えたときに、1回だけ読み込まれます。
 * そのあとの内容は管理画面で編集します（このスクリプトを実行し直しても、公開中の内容は変わりません）。
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const d = JSON.parse(readFileSync(join(HERE, '../../data/site.json'), 'utf8'));
const s = d.settings || {};

/* ---------- 項目の作り方 ---------- */
const f = (slug, label, type = 'string', extra = {}) => ({ slug, label, type, ...extra });
const repeater = (slug, label, subFields) => ({ slug, label, type: 'repeater', validation: { subFields } });
const order = f('sort_order', '並び順（小さい数字が先）', 'integer');

/* ---------- 内容の種類（コレクション） ---------- */
const collections = [
  {
    slug: 'site', label: 'サイトの基本情報', labelSingular: 'サイトの基本情報',
    supports: ['revisions'],
    fields: [
      f('title', '管理用の名前（サイトには出ません）', 'string', { required: true }),
      f('candidate_name', '名前（姓と名の間に空白）', 'string', { required: true }),
      f('candidate_kana', 'ふりがな（姓と名の間に空白）'),
      f('candidate_title', '肩書き（名前の下に出ます）'),
      f('election_label', '選挙の名前'),
      f('district', '選挙区'),
      f('catchphrase', 'キャッチコピー'),
      f('photo', '最初の画面の写真（アップロードすると、こちらが使われます）', 'image'),
      f('photo_url', '写真のアドレス（アップロードしないとき）'),
      f('lead', 'ごあいさつ：最初のひと言', 'text'),
      f('message_title', 'ごあいさつ：見出し'),
      f('message_body', 'ごあいさつ：本文（空行で段落を分けます）', 'text'),
      f('policy_heading_title', '目指すこと：見出し（例：県政パンチ！）'),
      f('policy_heading_lead', '目指すこと：見出しの下のひと言'),
      f('slogans', '流れる文字の帯（1行に1つ）', 'text'),
      repeater('highlights', '数字で見る、これまで', [f('value', '数字'), f('unit', '単位'), f('label', '説明')]),
      f('bio', 'プロフィール：どんな人？（空行で段落を分けます）', 'text'),
      repeater('profile_facts', 'プロフィール：表（内容は「／」で行を分けます）', [f('label', '項目'), f('value', '内容', 'text')]),
      repeater('sns', 'SNS（種類：instagram / facebook / line / tiktok / x / youtube）', [f('platform', '種類'), f('label', '表示名'), f('url', 'アドレス', 'url')]),
      f('farm_title', '農園とお店：見出し'),
      f('farm_name', '農園とお店：農園の名前'),
      f('farm_lead', '農園とお店：最初のひと言', 'text'),
      f('farm_body', '農園とお店：本文（空行で段落を分けます）', 'text'),
      repeater('farm_facts', '農園とお店：数字', [f('value', '数字'), f('unit', '単位'), f('label', '説明')]),
      repeater('farm_shops', '農園とお店：お店', [f('name', '店名'), f('place', '場所'), f('desc', '紹介', 'text')]),
      f('farm_note', '農園とお店：注意書き'),
      repeater('farm_links', '農園とお店：リンク', [f('platform', '種類（web / facebook など）'), f('label', '表示名'), f('url', 'アドレス', 'url')]),
      f('office_name', '連絡先：名称'),
      f('office_address', '連絡先：住所'),
      f('office_tel', '連絡先：電話'),
      f('office_fax', '連絡先：FAX'),
      f('office_email', '連絡先：メール'),
      f('site_operator', 'このサイトの運営者'),
      f('notice_date', '告示日（例：2027-04-02）'),
      f('election_date', '投票日（例：2027-04-11）'),
    ],
  },
  {
    slug: 'policies', label: '目指すこと', labelSingular: '目指すこと',
    supports: ['revisions'],
    fields: [f('title', '見出し（1文字目が丸で囲まれます）', 'string', { required: true }), f('summary', 'ひと言', 'text'), f('detail', 'くわしい説明', 'text'), order],
  },
  {
    slug: 'achievements', label: '3期12年の実績', labelSingular: '実績',
    supports: ['revisions'],
    fields: [f('title', '見出し（1文字目が丸で囲まれます）', 'string', { required: true }), f('text', '説明', 'text'), order],
  },
  {
    slug: 'history', label: 'これまでの歩み', labelSingular: '歩み',
    supports: ['revisions'],
    fields: [f('date_label', '時期（例：2014年、2026年4月、20代）', 'string', { required: true }), f('title', '出来事', 'string', { required: true }), f('detail', 'くわしく', 'text'), order],
  },
  {
    slug: 'posts', label: '活動報告', labelSingular: '活動報告',
    supports: ['drafts', 'revisions', 'search'],
    fields: [
      f('title', '見出し', 'string', { required: true, searchable: true }),
      f('date', '日付', 'datetime', { required: true }),
      f('body', '本文（改行もそのまま出ます）', 'text', { searchable: true }),
      f('image', '写真', 'image'),
      f('link_url', '関連リンク', 'url'),
    ],
  },
];

/* ---------- 最初の中身 ---------- */
const pad2 = (n) => String(n).padStart(2, '0');
const entry = (collection, i, data, slug) => ({ id: `${collection}-${pad2(i + 1)}`, slug: slug || `${collection}-${pad2(i + 1)}`, status: 'published', data });
const content = {
  site: [{
    id: 'site-main', slug: 'main', status: 'published',
    data: {
      title: 'サイトの基本情報',
      candidate_name: s.candidate_name, candidate_kana: s.candidate_kana, candidate_title: s.candidate_title,
      election_label: s.election_label, district: s.district, catchphrase: s.catchphrase,
      photo_url: s.photo_url,
      lead: s.lead, message_title: d.message?.title, message_body: d.message?.body,
      policy_heading_title: d.policy_heading?.title, policy_heading_lead: d.policy_heading?.lead,
      slogans: (d.slogans || []).join('\n'),
      highlights: (d.highlights || []).map((h) => ({ value: String(h.value), unit: h.unit || '', label: h.label || '' })),
      bio: s.bio,
      profile_facts: (d.profile || []).map((r) => ({ label: r.label, value: r.value })),
      sns: (d.sns || []).map((r) => ({ platform: r.platform, label: r.label, url: r.url })),
      farm_title: d.farm?.title, farm_name: d.farm?.name, farm_lead: d.farm?.lead, farm_body: d.farm?.body,
      farm_facts: (d.farm?.facts || []).map((h) => ({ value: String(h.value), unit: h.unit || '', label: h.label || '' })),
      farm_shops: (d.farm?.shops || []).map((x) => ({ name: x.name, place: x.place || '', desc: x.desc || '' })),
      farm_note: d.farm?.note,
      farm_links: (d.farm?.links || []).map((r) => ({ platform: r.platform || 'web', label: r.label, url: r.url })),
      office_name: s.office_name, office_address: s.office_address, office_tel: s.office_tel, office_fax: s.office_fax,
      office_email: s.office_email, site_operator: s.site_operator, notice_date: s.notice_date, election_date: s.election_date,
    },
  }],
  policies: (d.policies || []).map((p, i) => entry('policy', i, { title: p.title, summary: p.summary || '', detail: p.detail || '', sort_order: (i + 1) * 10 })),
  achievements: (d.achievements || []).map((a, i) => entry('achievement', i, { title: a.title, text: a.text || '', sort_order: (i + 1) * 10 })),
  history: (d.history || []).map((h, i) => entry('history', i, { date_label: h.date, title: h.title, detail: h.detail || '', sort_order: (i + 1) * 10 })),
  posts: (d.posts || []).map((p, i) => ({
    id: `post-${p.id}`, slug: `post-${p.id}`, status: 'published',
    data: { title: p.title, date: `${p.date}T09:00:00+09:00`, body: p.body || '', ...(p.link_url ? { link_url: p.link_url } : {}) },
  })),
};
// 空の値は入れない
for (const list of Object.values(content)) for (const e of list) for (const [k, v] of Object.entries(e.data)) if (v == null || v === '') delete e.data[k];

const seed = {
  $schema: 'https://emdashcms.com/seed.schema.json',
  version: '1',
  meta: { name: `${String(s.candidate_name || '').replace(/\s+/g, '')} 活動サイト`, description: s.catchphrase || '', author: s.site_operator || '' },
  settings: { title: `${String(s.candidate_name || '').replace(/\s+/g, '')} 活動サイト`, tagline: s.catchphrase || '', timezone: 'Asia/Tokyo' },
  collections,
  content,
};
writeFileSync(join(HERE, '../seed/seed.json'), JSON.stringify(seed, null, 2) + '\n');
console.log('seed/seed.json を作りました：', Object.entries(content).map(([k, v]) => `${k} ${v.length}件`).join('、'));
