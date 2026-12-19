import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ROOT_DIR = path.resolve(__dirname, '../..');
const PLAYERS_PATH = path.join(ROOT_DIR, 'src/data/players.json');
const ERAS_PATH = path.join(ROOT_DIR, 'src/data/eras.json');
const GEO_PATH = path.join(ROOT_DIR, 'src/data/bangladeshGeo.ts');
const MATCHES_PATH = path.join(ROOT_DIR, 'src/data/historicMatches.ts');
const SITEMAP_PATH = path.join(ROOT_DIR, 'public/sitemap.xml');

const BASE_URL = (process.env.SITEMAP_BASE_URL || 'https://cricketer.bd').replace(/\/+$/, '');
const TODAY = new Date().toISOString().slice(0, 10);

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildEntry(loc, changefreq, priority) {
  return [
    '  <url>',
    `    <loc>${escapeXml(loc)}</loc>`,
    `    <lastmod>${TODAY}</lastmod>`,
    `    <changefreq>${changefreq}</changefreq>`,
    `    <priority>${priority}</priority>`,
    '  </url>',
  ].join('\n');
}

function loadCanonicalDistrictGeo() {
  const canonicalIds = new Set();
  const aliasToCanonical = new Map();

  if (!fs.existsSync(GEO_PATH)) {
    return { canonicalIds, aliasToCanonical };
  }

  const geoSource = fs.readFileSync(GEO_PATH, 'utf-8');
  const marker = 'export const BANGLADESH_DISTRICTS';
  const startIdx = geoSource.indexOf(marker);
  if (startIdx === -1) {
    return { canonicalIds, aliasToCanonical };
  }

  const districtSection = geoSource.slice(startIdx);
  const blockRegex = /\{[^{}]*id:\s*'([^']+)'[^{}]*division:\s*'[^']+'[^{}]*\}/g;
  let match;
  while ((match = blockRegex.exec(districtSection)) !== null) {
    const block = match[0];
    const id = match[1].trim();
    if (!id) continue;
    canonicalIds.add(id);
    aliasToCanonical.set(id.toLowerCase(), id);

    const nameEnMatch = block.match(/nameEn:\s*'([^']+)'/);
    if (nameEnMatch) {
      aliasToCanonical.set(nameEnMatch[1].trim().toLowerCase(), id);
    }

    const aliasesMatch = block.match(/aliases:\s*\[([^\]]+)\]/);
    if (aliasesMatch) {
      const aliasRegex = /'([^']+)'|"([^"]+)"/g;
      let aMatch;
      while ((aMatch = aliasRegex.exec(aliasesMatch[1])) !== null) {
        const alias = (aMatch[1] || aMatch[2] || '').trim();
        if (alias) {
          aliasToCanonical.set(alias.toLowerCase(), id);
        }
      }
    }
  }

  return { canonicalIds, aliasToCanonical };
}

function generateSitemap() {
  const players = JSON.parse(fs.readFileSync(PLAYERS_PATH, 'utf-8'));
  const eras = JSON.parse(fs.readFileSync(ERAS_PATH, 'utf-8'));
  const { canonicalIds, aliasToCanonical } = loadCanonicalDistrictGeo();

  const publishedPlayers = players.filter((p) => p.status !== 'draft' && p.id);
  const activeDistricts = new Set();

  publishedPlayers.forEach((p) => {
    const raw = (p.district || '').trim();
    if (!raw) return;
    const canonical = aliasToCanonical.get(raw.toLowerCase()) || raw;
    activeDistricts.add(canonical);
  });

  const allDistricts = Array.from(new Set([...canonicalIds, ...activeDistricts])).sort((a, b) =>
    a.localeCompare(b)
  );

  const entries = [
    buildEntry(`${BASE_URL}/`, 'weekly', '1.0'),
    buildEntry(`${BASE_URL}/players`, 'daily', '0.9'),
    buildEntry(`${BASE_URL}/captains`, 'monthly', '0.8'),
    buildEntry(`${BASE_URL}/leaders`, 'weekly', '0.8'),
    buildEntry(`${BASE_URL}/milestones`, 'monthly', '0.8'),
    buildEntry(`${BASE_URL}/matches`, 'monthly', '0.85'),
    buildEntry(`${BASE_URL}/tournaments`, 'monthly', '0.8'),
    buildEntry(`${BASE_URL}/domestic`, 'monthly', '0.8'),
    buildEntry(`${BASE_URL}/venues`, 'monthly', '0.8'),
    buildEntry(`${BASE_URL}/districts`, 'weekly', '0.8'),
    buildEntry(`${BASE_URL}/compare`, 'monthly', '0.7'),
    buildEntry(`${BASE_URL}/games`, 'monthly', '0.7'),
    buildEntry(`${BASE_URL}/quiz`, 'monthly', '0.7'),
    buildEntry(`${BASE_URL}/fanzone`, 'weekly', '0.6'),
    buildEntry(`${BASE_URL}/about`, 'monthly', '0.5'),
  ];

  eras.forEach((era) => {
    if (era.slug) {
      entries.push(buildEntry(`${BASE_URL}/era/${encodeURIComponent(era.slug)}`, 'monthly', '0.8'));
    }
  });

  allDistricts.forEach((district) => {
    const hasPlayers = activeDistricts.has(district);
    entries.push(
      buildEntry(
        `${BASE_URL}/districts/${encodeURIComponent(district)}`,
        hasPlayers ? 'weekly' : 'monthly',
        hasPlayers ? '0.7' : '0.6'
      )
    );
  });

  publishedPlayers.forEach((player) => {
    const isMajor =
      player.featured ||
      Object.values(player.statsSummary || {}).reduce((acc, s) => acc + (s?.matches || 0), 0) >= 50;
    entries.push(
      buildEntry(
        `${BASE_URL}/players/${encodeURIComponent(player.id)}`,
        'monthly',
        isMajor ? '0.9' : '0.8'
      )
    );
  });

  const historicMatchIds = [];
  if (fs.existsSync(MATCHES_PATH)) {
    const matchesSource = fs.readFileSync(MATCHES_PATH, 'utf-8');
    const idRegex = /^\s*id:\s*'([^']+)'/gm;
    let m;
    while ((m = idRegex.exec(matchesSource)) !== null) {
      if (m[1]) historicMatchIds.push(m[1]);
    }
  }
  historicMatchIds.forEach((matchId) => {
    entries.push(buildEntry(`${BASE_URL}/matches/${encodeURIComponent(matchId)}`, 'monthly', '0.8'));
  });

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    '</urlset>',
    '',
  ].join('\n');

  fs.writeFileSync(SITEMAP_PATH, xml, 'utf-8');
  console.log(
    `Generated sitemap.xml with ${entries.length} URLs (${publishedPlayers.length} players, ${historicMatchIds.length} historic matches, ${allDistricts.length} districts [${activeDistricts.size} active], ${eras.length} eras).`
  );
}

generateSitemap();
