/**
 * サイトの組み立て（data/site.json の形のデータ → HTML・llms.txt・robots.txt・sitemap.xml）
 *
 * - いまの静的なサイト：tools/build-static.mjs がこれを使って、ファイルを書き出します。
 * - EmDash 版（emdash/）：管理画面の内容をこの形に直して、ページを開くたびにこれで組み立てます。
 *
 * Node.js の機能は使わない（Cloudflare の上でもそのまま動くように）。
 */

/**
 * @param {object} d        data/site.json と同じ形のデータ
 * @param {string} template index.html の中身（<!-- build:名前 --> の目印つき）
 * @param {{ siteUrl?: string, today?: string }} [opt]
 * @returns {{ html: string, llms: string, robots: string, sitemap: string, siteUrl: string }}
 */
export function renderSite(d, template, opt = {}) {
  const s = d.settings || {};
  const SITE = String(opt.siteUrl || s.site_url || '').trim().replace(/\/?$/, '/');
  if (!/^https?:\/\//.test(SITE)) throw new Error('サイトの URL（settings.site_url）がありません');
  const today = opt.today || new Date().toISOString().slice(0, 10);

  /* ---------- 小さな部品 ---------- */
  const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const isTodo = (v) => /^\s*(【要入力】)?\s*$/.test(String(v ?? ''));
  const pad2 = (n) => String(n).padStart(2, '0');
  const paras = (t) => String(t || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const plainName = String(s.candidate_name || '').replace(/\s+/g, '');
  const safeUrl = (u) => (/^https?:\/\//i.test(String(u || '').trim()) ? String(u).trim() : '');
  const abs = (u) => (/^https?:\/\//.test(u) ? u : SITE + String(u).replace(/^\.?\//, ''));
  /** 見出しの1文字目を丸で囲む（main.js の titleNodes と同じ見せ方） */
  const initial = (t) => { const c = Array.from(String(t || '')); return c.length ? `<span class="initial">${esc(c[0])}</span>${esc(c.slice(1).join(''))}` : ''; };
  const policies = (d.policies || []).filter((p) => p && p.title);
  const achievements = (d.achievements || []).filter((a) => a && a.title);
  const sns = (d.sns || []).filter((r) => safeUrl(r.url));

  /* ---------- 1. index.html に書き込む中身（main.js の描き方に合わせた、動きのない版） ---------- */
  const blocks = {
    'pillars-list': policies.map((p, i) => `<li><a href="#policy-${i + 1}"><span class="pillar-no" aria-hidden="true">${pad2(i + 1)}</span><span class="pillar-title">${initial(p.title)}</span><span class="pillar-arrow" aria-hidden="true"></span></a></li>`).join(''),
    'message-title': esc(d.message?.title || ''),
    'message-body': paras(d.message?.body).map((p) => `<p>${esc(p)}</p>`).join(''),
    policies: policies.map((p, i) => `<li class="policy" id="policy-${i + 1}"><p class="policy-mark" aria-hidden="true"><span class="policy-num">${pad2(i + 1)}</span></p><h3>${initial(p.title)}</h3><div class="policy-text">${p.summary ? `<p class="summary">${esc(p.summary)}</p>` : ''}${p.detail ? `<p class="detail">${esc(p.detail)}</p>` : ''}</div></li>`).join(''),
    'stats-list': (d.highlights || []).filter((h) => h && h.value !== '' && h.value != null).map((h) => `<li><p class="stat-figure"><span class="stat-value">${esc(h.value)}</span>${h.unit ? `<span class="stat-unit">${esc(h.unit)}</span>` : ''}</p>${h.label ? `<p class="stat-label">${esc(h.label)}</p>` : ''}</li>`).join(''),
    'achievements-list': achievements.map((a) => `<li><h3>${initial(a.title)}</h3>${a.text ? `<p>${esc(a.text)}</p>` : ''}</li>`).join(''),
    bio: paras(s.bio).map((p) => `<p>${esc(p)}</p>`).join(''),
    facts: (d.profile || []).filter((r) => r.label && !isTodo(r.value)).map((r) => `<div><dt>${esc(r.label)}</dt><dd>${String(r.value).split('／').map((t) => t.trim()).filter(Boolean).map((t) => `<span>${esc(t)}</span>`).join('')}</dd></div>`).join(''),
    timeline: (d.history || []).filter((h) => h.date || h.title).map((h) => {
      const m = /^(\d{4})年\s*(.*)$/.exec(String(h.date || '').trim());
      const date = m ? `<p class="tl-date"><span class="tl-year">${m[1]}</span><span class="tl-rest">年${esc(m[2])}</span></p>` : `<p class="tl-date tl-date-plain">${esc(h.date)}</p>`;
      return `<li>${date}<div class="tl-body"><h3>${esc(h.title)}</h3>${h.detail ? `<p>${esc(h.detail)}</p>` : ''}</div></li>`;
    }).join(''),
    posts: (d.posts || []).map((p) => {
      const m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(String(p.date || ''));
      const date = m ? `<time class="post-date" datetime="${esc(m[0])}"><span class="y">${m[1]}</span><span class="md">${pad2(+m[2])}.${pad2(+m[3])}</span></time>` : `<time class="post-date">${esc(p.date)}</time>`;
      return `<article class="post-row">${date}<span class="post-main"><span class="post-title">${esc(p.title)}</span><span class="post-excerpt">${esc(String(p.body || '').replace(/\s+/g, ' '))}</span></span></article>`;
    }).join(''),
    'sns-links': sns.map((r) => `<li><a href="${esc(r.url)}" target="_blank" rel="noopener"><span class="sns-label">${esc(r.label || r.platform)}</span><span class="sns-out" aria-hidden="true"></span></a></li>`).join(''),
    'farm-title': esc(d.farm?.title || ''),
    'farm-name': esc(d.farm?.name || ''),
    'farm-lead': esc(d.farm?.lead || ''),
    'farm-text': paras(d.farm?.body).map((p) => `<p>${esc(p)}</p>`).join(''),
    'farm-facts': (d.farm?.facts || []).map((h) => `<li><p class="stat-figure"><span class="stat-value">${esc(h.value)}</span>${h.unit ? `<span class="stat-unit">${esc(h.unit)}</span>` : ''}</p>${h.label ? `<p class="stat-label">${esc(h.label)}</p>` : ''}</li>`).join(''),
    'farm-shops': (d.farm?.shops || []).filter((x) => x && x.name).map((x) => `<li><p class="shop-no" aria-hidden="true">直営のお店</p><h3>${esc(x.name)}</h3>${x.place ? `<p class="shop-place">${esc(x.place)}</p>` : ''}${x.desc ? `<p class="shop-desc">${esc(x.desc)}</p>` : ''}</li>`).join(''),
    'farm-note': esc(d.farm?.note || ''),
    'farm-links': (d.farm?.links || []).filter((r) => safeUrl(r.url)).map((r) => `<li><a href="${esc(r.url)}" target="_blank" rel="noopener"><span class="sns-label">${esc(r.label)}</span><span class="sns-out" aria-hidden="true"></span></a></li>`).join(''),
    'hero-catch': esc(s.catchphrase || ''),
    'f-tel': s.office_tel ? `<a href="tel:${esc(s.office_tel.replace(/[^\d+]/g, ''))}">${esc(s.office_tel)}</a>` : '準備中',
    'f-fax': esc(s.office_fax || ''),
    'f-mail': s.office_email ? `<a href="mailto:${esc(s.office_email)}">${esc(s.office_email)}</a>` : '準備中',
  };
  // 中身があるときだけ見せる欄（main.js も同じように切り替える）
  const showWhen = {
    pillars: policies.length > 0, message: !!(d.message?.title || d.message?.body), stats: (d.highlights || []).length > 0,
    achievements: achievements.length > 0, farm: !!(d.farm?.title || d.farm?.name), 'f-fax-row': !!s.office_fax,
  };

  /* ---------- 2. 構造化データ（JSON-LD） ---------- */
  function postal(addr) {
    const a = String(addr || '').trim();
    const m = /^〒?\s*(\d{3}-?\d{4})\s*(.*)$/.exec(a);
    const rest = m ? m[2] : a;
    const pref = /^(.{2,3}?[都道府県])(.*)$/.exec(rest);
    return {
      '@type': 'PostalAddress', addressCountry: 'JP',
      ...(m ? { postalCode: m[1] } : {}),
      ...(pref ? { addressRegion: pref[1], streetAddress: pref[2] } : { streetAddress: rest }),
    };
  }
  const facts = Object.fromEntries((d.profile || []).filter((r) => !isTodo(r.value)).map((r) => [r.label, r.value]));
  const person = {
    '@type': 'Person', '@id': SITE + '#person', name: plainName,
    alternateName: [s.candidate_name, s.candidate_kana, 'モリタ浩文'].filter(Boolean),
    ...(s.candidate_title ? { jobTitle: s.candidate_title } : {}),
    description: [s.lead, s.catchphrase].filter(Boolean).join(' '),
    ...(s.photo_url ? { image: abs(s.photo_url) } : {}),
    url: SITE,
    ...(sns.length ? { sameAs: sns.map((r) => r.url) } : {}),
    ...(facts['生まれ'] ? { birthPlace: { '@type': 'Place', name: String(facts['生まれ']).split('／').pop().trim() } } : {}),
    ...(/福岡大学/.test(facts['学歴'] || '') ? { alumniOf: [{ '@type': 'CollegeOrUniversity', name: '福岡大学' }, { '@type': 'HighSchool', name: '佐賀県立神埼高等学校' }] } : {}),
    ...(policies.length ? { knowsAbout: policies.map((p) => p.title) } : {}),
  };
  const office = s.office_name ? {
    '@type': 'Organization', '@id': SITE + '#office', name: s.office_name, url: SITE,
    ...(s.office_address ? { address: postal(s.office_address) } : {}),
    ...(s.office_tel ? { telephone: s.office_tel } : {}),
    ...(s.office_fax ? { faxNumber: s.office_fax } : {}),
    ...(s.office_email ? { email: s.office_email } : {}),
    founder: { '@id': SITE + '#person' },
  } : null;
  // よくある質問（ページに書いてある内容だけで作る）
  const faq = [
    [`${plainName}さんは、どんな人ですか？`, [s.candidate_title, s.lead].filter(Boolean).join('。').replace(/。。/g, '。')],
    s.election_label && s.district && [`${plainName}さんは、どの選挙区から挑戦しますか？`, `${s.election_label}（${s.district}）への挑戦を表明しています。`],
    policies.length && [`${plainName}さんが目指していることは何ですか？`, policies.map((p, i) => `${i + 1}. ${p.title}${p.summary ? '：' + p.summary : ''}`).join(' ')],
    achievements.length && ['これまでの実績は？', achievements.map((a) => a.title).join('、') + '。'],
    (s.office_tel || s.office_email) && ['連絡先は？', [s.office_name, s.office_address, s.office_tel && '電話 ' + s.office_tel, s.office_fax && 'FAX ' + s.office_fax, s.office_email && 'メール ' + s.office_email].filter(Boolean).join('　')],
  ].filter(Boolean).filter(([, a]) => a);
  const jsonld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', '@id': SITE + '#website', url: SITE, name: `${plainName} 活動サイト`, inLanguage: 'ja' },
      { '@type': 'ProfilePage', '@id': SITE + '#webpage', url: SITE, name: `${plainName}（${s.candidate_kana || ''}）｜${s.catchphrase || ''}`, inLanguage: 'ja', isPartOf: { '@id': SITE + '#website' }, mainEntity: { '@id': SITE + '#person' }, dateModified: today },
      person,
      ...(office ? [office] : []),
      { '@type': 'FAQPage', '@id': SITE + '#faq', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    ],
  };


  /* ---------- index.html を書き換える ---------- */
  let html = template;
  // 決まった場所（<!-- build:名前 --> 〜 <!-- /build:名前 -->）の中身を入れ替える
  for (const [id, inner] of Object.entries(blocks)) {
    const re = new RegExp(`(<!-- build:${id} -->)[\\s\\S]*?(<!-- /build:${id} -->)`);
    if (!re.test(html)) throw new Error(`index.html に <!-- build:${id} --> の目印がありません`);
    html = html.replace(re, `$1${inner}$2`);
  }
  // 項目の値をそのまま出す場所（data-bind）
  for (const [key, val] of Object.entries(s)) {
    if (val == null || val === '') continue;
    html = html.replace(new RegExp(`(data-bind="${key}"[^>]*>)[^<]*(<)`, 'g'), `$1${esc(val)}$2`);
  }
  // 中身があるときだけ見せる欄
  for (const [id, show] of Object.entries(showWhen)) {
    html = html.replace(new RegExp(`(<[a-z]+\\b[^>]*\\bid="${id}"[^>]*?)(\\s+hidden)?(\\s*>)`), (all, a, h, b) => a + (show ? '' : ' hidden') + b);
  }
  html = html.replace(/(<span id="year">)[^<]*(<\/span>)/, `$1${new Date().getFullYear()}$2`);
  // 構造化データ
  html = html.replace(/(<!-- build:jsonld -->)[\s\S]*?(<!-- \/build:jsonld -->)/, `$1\n<script type="application/ld+json">\n${JSON.stringify(jsonld, null, 1).replace(/</g, '\\u003c')}\n</script>\n$2`);
  // サイトの住所（canonical・OGP）
  html = html.replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${SITE}$2`)
    .replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${SITE}$2`)
    .replace(/(<meta property="og:image" content=")[^"]*(")/, `$1${SITE}assets/img/ogp.jpg$2`);


  /* ---------- 3. llms.txt ---------- */
  const line = (t) => String(t || '').replace(/\s*\n\s*/g, ' ').trim();
  const md = [];
  md.push(`# ${plainName}（${s.candidate_kana || ''}）`, '');
  md.push(`> ${line([s.candidate_title, s.election_label && s.district ? `${s.election_label}（${s.district}）への挑戦を表明` : '', s.catchphrase].filter(Boolean).join('。'))}`, '');
  md.push(line(s.lead), '');
  md.push('このファイルは、AI や検索エンジンが内容を正しく理解できるように、サイトの要点をまとめたものです。くわしくはサイト本体をご覧ください。', '');
  if (policies.length) {
    md.push(`## 目指すこと${d.policy_heading?.title ? `（${d.policy_heading.title}）` : ''}`, '');
    if (d.policy_heading?.lead) md.push(d.policy_heading.lead, '');
    policies.forEach((p, i) => md.push(`${i + 1}. **${p.title}** — ${line(p.summary)}${p.detail ? ' ' + line(p.detail) : ''}`));
    md.push('');
  }
  if (achievements.length) {
    md.push('## 3期12年の政治実績（吉野ヶ里町議会）', '');
    achievements.forEach((a) => md.push(`- **${a.title}** — ${line(a.text)}`));
    md.push('');
  }
  if ((d.highlights || []).length) {
    md.push('## 数字で見る、これまで', '');
    d.highlights.forEach((h) => md.push(`- ${h.value}${h.unit || ''}：${h.label || ''}`));
    md.push('');
  }
  md.push('## プロフィール', '');
  (d.profile || []).filter((r) => r.label && !isTodo(r.value)).forEach((r) => md.push(`- ${r.label}：${String(r.value).replace(/／/g, '、')}`));
  md.push('');
  if (paras(s.bio).length) { md.push('### どんな人？', ''); paras(s.bio).forEach((p) => md.push(p, '')); }
  if (d.message?.title) { md.push(`## ごあいさつ：${d.message.title}`, ''); paras(d.message.body).forEach((p) => md.push(p, '')); }
  if ((d.history || []).length) {
    md.push('## これまでの歩み', '');
    d.history.forEach((h) => md.push(`- ${h.date}：${h.title}${h.detail ? '（' + line(h.detail) + '）' : ''}`));
    md.push('');
  }
  md.push('## 連絡先', '');
  [[ '名称', s.office_name ], [ '住所', s.office_address ], [ '電話', s.office_tel ], [ 'FAX', s.office_fax ], [ 'メール', s.office_email ]]
    .filter(([, v]) => v).forEach(([k, v]) => md.push(`- ${k}：${v}`));
  md.push('');
  md.push('## リンク', '');
  md.push(`- [${plainName} 活動サイト](${SITE})：目指すこと、実績、プロフィール、活動報告`);
  sns.forEach((r) => md.push(`- [${r.label}](${r.url})`));
  if (d.farm?.links) d.farm.links.filter((r) => safeUrl(r.url)).forEach((r) => md.push(`- [${d.farm.name ? d.farm.name.split('／')[0] + ' ' : ''}${r.label}](${r.url})`));
  md.push('');
  if (d.posts?.length) {
    md.push('## 最近の活動報告', '');
    d.posts.forEach((p) => md.push(`- ${p.date}：${p.title}`));
    md.push('');
  }
  md.push(`最終更新：${today}`, '');
  const llms = md.join('\n');


  /* ---------- 4. robots.txt（AI の巡回ロボットも、サイト本体は読んでよい。作業用の資料は読まない） ---------- */
  const aiBots = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'Bingbot', 'Googlebot'];
  const robots = [
    '# 検索エンジン・AI検索の巡回ロボットむけ（tools/build-static.mjs で作成）',
    ...aiBots.flatMap((b) => [`User-agent: ${b}`]),
    'User-agent: *',
    'Allow: /',
    'Disallow: /docs/',
    'Disallow: /gas/',
    'Disallow: /tools/',
    '',
    `Sitemap: ${SITE}sitemap.xml`,
    '',
  ].join('\n');


  /* ---------- 5. sitemap.xml ---------- */
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${SITE}</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority></url>
  <url><loc>${SITE}llms.txt</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>0.5</priority></url>
</urlset>
`;


  return { html, llms, robots, sitemap, siteUrl: SITE };
}
