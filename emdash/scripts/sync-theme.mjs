#!/usr/bin/env node
/**
 * デザイン（いまのサイトのファイル）を、EmDash 版に取り込む
 *
 *   node scripts/sync-theme.mjs    （pnpm dev / pnpm build のときに自動で実行されます）
 *
 * 見た目と動きの元は、リポジトリの一番上にある いまのサイトのファイル です（ここが唯一の元）。
 *   ../index.html             → src/theme/index.html（ページのひな形）
 *   ../tools/site-render.mjs  → src/theme/site-render.mjs（ページの組み立て）
 *   ../assets/ ・ ../config.js → public/（CSS・JavaScript・画像）
 * 取り込んだファイルは GitHub には入れません（.gitignore）。直すときは、元のファイルを直してください。
 */
import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const SITE = join(HERE, '../..');      // リポジトリの一番上（いまのサイト）
const APP = join(HERE, '..');          // emdash/

rmSync(join(APP, 'public/assets'), { recursive: true, force: true });
mkdirSync(join(APP, 'public'), { recursive: true });
mkdirSync(join(APP, 'src/theme'), { recursive: true });
cpSync(join(SITE, 'assets'), join(APP, 'public/assets'), { recursive: true });
cpSync(join(SITE, 'config.js'), join(APP, 'public/config.js'));
cpSync(join(SITE, 'index.html'), join(APP, 'src/theme/index.html'));
cpSync(join(SITE, 'tools/site-render.mjs'), join(APP, 'src/theme/site-render.mjs'));
console.log('デザインを取り込みました（index.html・assets・config.js・site-render.mjs）');
