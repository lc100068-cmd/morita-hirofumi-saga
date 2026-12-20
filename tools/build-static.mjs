#!/usr/bin/env node
/**
 * 検索エンジン・AI検索むけのファイルを作る（Node.js だけで動く。追加のインストールは不要）
 *
 *   node tools/build-static.mjs
 *
 * data/site.json の内容から、次のものを作り直します。内容を変えたら、そのたびに実行してください。
 *   1. index.html の中身の書き込み
 *      … 多くの AI の巡回ロボットは JavaScript を動かさないため、文章を HTML に最初から入れておく。
 *        ブラウザで開いたときは、これまでどおり main.js が同じ場所を描き直します。
 *   2. index.html の構造化データ（JSON-LD）… 人物・連絡先・よくある質問を、機械が読める形で
 *   3. llms.txt   … AI むけの要約（https://llmstxt.org の形式）
 *   4. robots.txt … AI の巡回ロボットも含めて、読んでよい範囲を示す
 *   5. sitemap.xml
 *
 * 組み立ての中身は tools/site-render.mjs にあります（EmDash 版と共通）。
 * サイトの住所（URL）は data/site.json の settings.site_url です（末尾は / で終える）。
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderSite } from './site-render.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(readFileSync(join(ROOT, 'data/site.json'), 'utf8'));
const out = renderSite(data, readFileSync(join(ROOT, 'index.html'), 'utf8'));
writeFileSync(join(ROOT, 'index.html'), out.html);
writeFileSync(join(ROOT, 'llms.txt'), out.llms);
writeFileSync(join(ROOT, 'robots.txt'), out.robots);
writeFileSync(join(ROOT, 'sitemap.xml'), out.sitemap);
console.log(`作成しました：index.html（中身・構造化データ）, llms.txt, robots.txt, sitemap.xml  （サイトの住所：${out.siteUrl}）`);
