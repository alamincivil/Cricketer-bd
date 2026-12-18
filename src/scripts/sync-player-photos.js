import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PLAYERS_PATH = path.resolve(__dirname, '../data/players.json');

const HEADERS = {
  'User-Agent': 'CricketerBD/1.0 (https://cricketer.bd; contact@cricketer.bd)',
};

const BLOCKED_IMAGE_PATTERNS = [
  '.svg',
  'flag_of_',
  'pictogram',
  'placeholder',
  'no_image',
  'replace_this_image',
  'cricket_ball',
  'question_book',
  'ambox',
];

const SUFFIX_TOKENS = new Set(['jr', 'jr.', 'sr', 'sr.', 'ii', 'iii']);

function cleanImageUrl(rawUrl) {
  if (!rawUrl) return '';
  try {
    const parsed = new URL(rawUrl);
    parsed.searchParams.delete('utm_source');
    parsed.searchParams.delete('utm_campaign');
    parsed.searchParams.delete('utm_content');
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

function isUsablePortraitUrl(url) {
  if (!url || url.length > 500) return false;
  const lower = url.toLowerCase();
  return !BLOCKED_IMAGE_PATTERNS.some((pat) => lower.includes(pat));
}

function hasJrToken(text) {
  return /\bjr\.?\b/i.test(text || '');
}

function buildNameCandidates(player) {
  const names = [player.fullName, player.knownAs].filter(Boolean);
  const expanded = [];

  for (const raw of names) {
    const clean = raw.trim();
    if (!clean) continue;
    expanded.push(`${clean} (cricketer)`);
    expanded.push(clean);

    // Derive two-word name only when there are >= 3 words and NOT stripping a Jr/Sr suffix
    const words = clean.split(/\s+/);
    const lastWordLower = (words[words.length - 1] || '').toLowerCase();
    if (words.length >= 3 && !SUFFIX_TOKENS.has(lastWordLower)) {
      const firstTwo = words.slice(0, 2).join(' ');
      expanded.push(`${firstTwo} (cricketer)`);
      expanded.push(firstTwo);
    }
  }

  return Array.from(new Set(expanded));
}

function matchesCricketerMetadata(page, player, { requireThumbnail = true } = {}) {
  if (!page || page.missing !== undefined) return false;
  if (requireThumbnail && !page.thumbnail?.source) return false;

  const titleLower = (page.title || '').toLowerCase();
  if (titleLower.startsWith('list of ')) return false;

  // Enforce Jr/Sr distinction so junior players never collide with senior namesakes
  const playerIsJr = hasJrToken(player.fullName) || hasJrToken(player.knownAs) || /\bjr\b/i.test(player.id);
  const desc = (page.description || '').toLowerCase();
  const extract = (page.extract || '').toLowerCase();
  if (playerIsJr && !hasJrToken(page.title) && !hasJrToken(extract) && !hasJrToken(desc)) {
    return false;
  }

  const nameTokens = `${player.fullName} ${player.knownAs}`
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter(
      (w) =>
        w.length >= 4 &&
        !['khan', 'ahmed', 'hossain', 'islam', 'rahman', 'hasan', 'akter', 'begum', 'khatun'].includes(w)
    );
  if (nameTokens.length > 0 && !nameTokens.some((tok) => titleLower.includes(tok))) {
    return false;
  }

  const birthYear = (player.dob || '').slice(0, 4);
  const firstSentence = extract.split(/[.!?]\s/)[0] || '';
  const hasBangladeshSignal =
    desc.includes('bangladesh') ||
    /\bbangladeshi\b/i.test(firstSentence) ||
    /\bbangladesh\s+(national\s+)?(women'?s\s+)?cricket(er|\s+team)/i.test(extract);
  if (!hasBangladeshSignal) return false;

  const hasCricketSignal =
    desc.includes('cricket') || (extract.includes('cricketer') && hasBangladeshSignal);
  if (!hasCricketSignal) return false;

  // Reject foreign cricketers who happen to mention Bangladesh in their bio
  const foreignNations = [
    'indian',
    'pakistani',
    'sri lankan',
    'australian',
    'english',
    'south african',
    'new zealand',
    'west indian',
    'zimbabwean',
    'afghan',
    'irish',
    'scottish',
  ];
  if (
    !desc.includes('bangladesh') &&
    foreignNations.some((nat) => desc.includes(nat) || firstSentence.includes(nat))
  ) {
    return false;
  }

  if (birthYear && /^\d{4}$/.test(birthYear)) {
    const descYearMatch = desc.match(/born\s+(\d{4})/);
    if (descYearMatch && descYearMatch[1] !== birthYear) {
      return false;
    }
    const extractYearMatch = extract.match(/born[^.\n]{0,40}?(\b(?:19|20)\d{2}\b)/i);
    if (extractYearMatch && extractYearMatch[1] !== birthYear) {
      return false;
    }
    const yearMentioned = desc.includes(birthYear) || extract.includes(birthYear);
    if (!desc.includes('bangladesh') && !yearMentioned) {
      return false;
    }
  }

  if (requireThumbnail) {
    return isUsablePortraitUrl(cleanImageUrl(page.thumbnail.source));
  }
  return true;
}

async function fetchWikipediaPages(titles, lang = 'en') {
  if (!titles || titles.length === 0) return {};
  const url =
    `https://${lang}.wikipedia.org/w/api.php?action=query&prop=pageimages|description|extracts|pageprops|langlinks` +
    '&exintro=1&explaintext=1&exchars=500&piprop=thumbnail&pithumbsize=500&lllang=bn&redirects=1&format=json' +
    `&titles=${encodeURIComponent(titles.join('|'))}`;
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) return {};
  const data = await res.json();
  return data?.query?.pages || {};
}

async function searchWikipediaTitle(query, lang = 'en') {
  const url =
    `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srlimit=4&format=json` +
    `&srsearch=${encodeURIComponent(query)}`;
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) return [];
  const data = await res.json();
  return (data?.query?.search || []).map((item) => item.title);
}

async function fetchWikidataP18Url(wikidataId) {
  if (!wikidataId) return null;
  try {
    const wdUrl =
      `https://www.wikidata.org/w/api.php?action=wbgetclaims&entity=${encodeURIComponent(wikidataId)}` +
      '&property=P18&format=json';
    const res = await fetch(wdUrl, { headers: HEADERS });
    if (!res.ok) return null;
    const data = await res.json();
    const filename = data?.claims?.P18?.[0]?.mainsnak?.datavalue?.value;
    if (!filename || typeof filename !== 'string') return null;

    const commonsUrl =
      'https://commons.wikimedia.org/w/api.php?action=query&prop=imageinfo&iiprop=url&iiurlwidth=500&format=json' +
      `&titles=${encodeURIComponent(`File:${filename}`)}`;
    const cRes = await fetch(commonsUrl, { headers: HEADERS });
    if (!cRes.ok) return null;
    const cData = await cRes.json();
    const pages = Object.values(cData?.query?.pages || {});
    const info = pages[0]?.imageinfo?.[0];
    const resolved = cleanImageUrl(info?.thumburl || info?.url || '');
    return isUsablePortraitUrl(resolved) ? resolved : null;
  } catch {
    return null;
  }
}

async function fetchBnWikipediaThumbnail(bnTitle) {
  if (!bnTitle) return null;
  try {
    const pages = await fetchWikipediaPages([bnTitle], 'bn');
    for (const page of Object.values(pages)) {
      const thumb = cleanImageUrl(page?.thumbnail?.source || '');
      if (thumb && isUsablePortraitUrl(thumb)) {
        return thumb;
      }
    }
    return null;
  } catch {
    return null;
  }
}

async function verifyImageReachable(url) {
  if (!url) return false;
  try {
    const res = await fetch(url, { method: 'HEAD', headers: HEADERS });
    if (res.ok) {
      const ct = res.headers.get('content-type') || '';
      return ct.startsWith('image/');
    }
    const getRes = await fetch(url, { method: 'GET', headers: HEADERS });
    const ct = getRes.headers.get('content-type') || '';
    return getRes.ok && ct.startsWith('image/');
  } catch {
    return false;
  }
}

async function tryResolveFromMatchedPage(page, player) {
  if (!matchesCricketerMetadata(page, player, { requireThumbnail: false })) {
    return null;
  }

  // 1. Direct English Wikipedia infobox thumbnail
  if (page.thumbnail?.source) {
    const thumb = cleanImageUrl(page.thumbnail.source);
    if (isUsablePortraitUrl(thumb) && (await verifyImageReachable(thumb))) {
      return { url: thumb, title: page.title };
    }
  }

  // 2. Bengali Wikipedia langlink thumbnail
  const bnTitle = page.langlinks?.[0]?.['*'];
  if (bnTitle) {
    const bnThumb = await fetchBnWikipediaThumbnail(bnTitle);
    if (bnThumb && (await verifyImageReachable(bnThumb))) {
      return { url: bnThumb, title: `${page.title} (bnwiki)` };
    }
  }

  // 3. Wikidata P18 image claim
  const wikidataId = page.pageprops?.wikibase_item;
  if (wikidataId) {
    const wdThumb = await fetchWikidataP18Url(wikidataId);
    if (wdThumb && (await verifyImageReachable(wdThumb))) {
      return { url: wdThumb, title: `${page.title} (wikidata:${wikidataId})` };
    }
  }

  return null;
}

async function findPortraitForPlayer(player) {
  const candidates = buildNameCandidates(player);

  // Batch up to 10 titles per MediaWiki query
  const pages = await fetchWikipediaPages(candidates.slice(0, 10), 'en');
  for (const page of Object.values(pages)) {
    const match = await tryResolveFromMatchedPage(page, player);
    if (match) return match;
  }

  // Fallback English Wikipedia search for Bangladeshi cricketer
  const searchTitles = await searchWikipediaTitle(`"${player.fullName}" Bangladeshi cricketer`, 'en');
  if (searchTitles.length > 0) {
    const searchPages = await fetchWikipediaPages(searchTitles, 'en');
    for (const page of Object.values(searchPages)) {
      const match = await tryResolveFromMatchedPage(page, player);
      if (match) return match;
    }
  }

  return null;
}

async function main() {
  const players = JSON.parse(fs.readFileSync(PLAYERS_PATH, 'utf-8'));
  let updated = 0;
  let alreadyHas = 0;
  const missing = [];

  for (let i = 0; i < players.length; i += 1) {
    const player = players[i];
    if (player.imageUrl && player.imageUrl.trim() && !player.imageUrl.includes('picsum.photos')) {
      alreadyHas += 1;
      continue;
    }

    const match = await findPortraitForPlayer(player);
    if (match) {
      player.imageUrl = match.url;
      updated += 1;
      console.log(`[OK] ${player.id} -> ${match.title} (${match.url})`);
    } else {
      missing.push(player.id);
      console.log(`[--] ${player.id} (no verified portrait found)`);
    }
  }

  fs.writeFileSync(PLAYERS_PATH, JSON.stringify(players, null, 2) + '\n', 'utf-8');
  console.log(`\nDone: ${updated} portraits added, ${alreadyHas} kept, ${missing.length} left with initials fallback.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
