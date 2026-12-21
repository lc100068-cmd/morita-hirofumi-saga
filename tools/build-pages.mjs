#!/usr/bin/env node
/**
 * Cloudflare Pages 用に、公開するファイルだけを dist/ に集める
 *
 *   node tools/build-pages.mjs
 *
 * Cloudflare Pages は .assetsignore を読まないため、作業用の資料（docs/・gas/・tools/・emdash/ など）が
 * 公開されないよう、.assetsignore に書いたもの以外をすべて dist/ にコピーします。
 * Cloudflare Pages の設定：ビルドコマンド `node tools/build-pages.mjs`、出力ディレクトリ `dist`。
 * GitHub Pages（リポジトリの一番上をそのまま公開）には影響しません。
 */
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'dist');

// .assetsignore の内容＋このスクリプトが使うもの
const ignore = new Set(['dist', '.assetsignore', '.gitignore']);
const ignoreFile = join(ROOT, '.assetsignore');
if (existsSync(ignoreFile)) {
  for (const line of readFileSync(ignoreFile, 'utf8').split('\n')) {
    const name = line.trim().replace(/\/$/, '');
    if (name && !name.startsWith('#')) ignore.add(name);
  }
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);

const copied = [];
for (const name of readdirSync(ROOT)) {
  if (ignore.has(name)) continue;
  cpSync(join(ROOT, name), join(OUT, name), { recursive: true });
  copied.push(name);
}
console.log(`dist/ に公開ファイルを集めました：${copied.sort().join(', ')}`);
