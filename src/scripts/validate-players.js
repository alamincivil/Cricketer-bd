import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, '../data');
const PLAYERS_FILE = path.join(DATA_DIR, 'players.json');
const CAPTAINS_FILE = path.join(DATA_DIR, 'captains.json');
const MILESTONES_FILE = path.join(DATA_DIR, 'milestones.json');
const ERAS_FILE = path.join(DATA_DIR, 'eras.json');

function loadJson(filePath, label, errors) {
  if (!fs.existsSync(filePath)) {
    errors.push(`Missing file: ${label} (${filePath})`);
    return null;
  }
  try {
    const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    if (!Array.isArray(data)) {
      errors.push(`${label}: Root element must be an array`);
      return null;
    }
    return data;
  } catch (err) {
    errors.push(`${label}: Invalid JSON (${err.message})`);
    return null;
  }
}

function validate() {
  console.log('Validating Cricketer.bd datasets...');

  const errors = [];
  const warnings = [];

  const players = loadJson(PLAYERS_FILE, 'players.json', errors);
  const captains = loadJson(CAPTAINS_FILE, 'captains.json', errors);
  const milestones = loadJson(MILESTONES_FILE, 'milestones.json', errors);
  const eras = loadJson(ERAS_FILE, 'eras.json', errors);

  if (!players) {
    errors.forEach((e) => console.error(`  - ${e}`));
    process.exit(1);
  }

  console.log(`Loaded ${players.length} players`);

  const requiredFields = [
    'id',
    'fullName',
    'knownAs',
    'dob',
    'birthPlace',
    'role',
    'formats',
    'eraTags',
    'statsSummary',
    'bioEn',
    'bioBn',
    'sourceUrls',
  ];

  const playerIds = new Set();
  const divisionCounts = { men: 0, women: 0, domestic: 0, unset: 0 };
  let awardsPlayerCount = 0;
  let totalAwardsCount = 0;
  let achEnCount = 0;
  let achBnCount = 0;
  let placeholderImgCount = 0;
  let missingImgCount = 0;
  let missingDistrictCount = 0;
  let zeroStatCount = 0;
  let unlocalizedBnCount = 0;

  players.forEach((player, index) => {
    const name = player.fullName || `Player at index ${index}`;

    requiredFields.forEach((field) => {
      const val = player[field];
      if (val === undefined || val === null || val === '') {
        errors.push(`[players.json] ${name}: Missing required field "${field}"`);
      }
    });

    if (player.division === undefined || player.division === null || player.division === '') {
      divisionCounts.unset += 1;
      errors.push(`[players.json] ${name}: Missing "division" (expected men | women | domestic)`);
    } else if (!['men', 'women', 'domestic'].includes(player.division)) {
      errors.push(`[players.json] ${name}: Invalid division "${player.division}"`);
    } else {
      divisionCounts[player.division] += 1;
    }

    if (player.id) {
      if (!/^[a-z0-9_-]+$/.test(player.id)) {
        errors.push(`[players.json] ${name}: Invalid slug ID "${player.id}"`);
      }
      if (playerIds.has(player.id)) {
        errors.push(`[players.json] ${name}: Duplicate ID "${player.id}"`);
      }
      playerIds.add(player.id);
    }

    if (player.dob && !/^\d{4}-\d{2}-\d{2}$/.test(player.dob)) {
      errors.push(`[players.json] ${name}: Invalid dob "${player.dob}" (expected YYYY-MM-DD)`);
    }

    if (!player.district || !String(player.district).trim()) {
      missingDistrictCount += 1;
    }

    if (!player.imageUrl || !String(player.imageUrl).trim()) {
      missingImgCount += 1;
    } else if (String(player.imageUrl).includes('picsum.photos')) {
      placeholderImgCount += 1;
    }

    if (player.featured !== undefined && typeof player.featured !== 'boolean') {
      errors.push(`[players.json] ${name}: "featured" must be a boolean`);
    }

    if (player.status !== undefined && !['published', 'draft'].includes(player.status)) {
      errors.push(`[players.json] ${name}: Invalid status "${player.status}" (expected "published" or "draft")`);
    }

    if (Array.isArray(player.achievementsEn) && player.achievementsEn.length > 0) {
      achEnCount += 1;
    }
    if (Array.isArray(player.achievementsBn) && player.achievementsBn.length > 0) {
      achBnCount += 1;
      if (player.achievementsBn.some((item) => /[A-Za-z0-9]/.test(String(item)))) {
        unlocalizedBnCount += 1;
      }
    }
    if (typeof player.bioBn === 'string' && /[A-Za-z0-9]/.test(player.bioBn)) {
      unlocalizedBnCount += 1;
    }
    if (player.birthPlaceBn !== undefined && typeof player.birthPlaceBn !== 'string') {
      errors.push(`[players.json] ${name}: "birthPlaceBn" must be a string`);
    } else if (typeof player.birthPlaceBn === 'string' && /[A-Za-z0-9]/.test(player.birthPlaceBn)) {
      unlocalizedBnCount += 1;
    }
    if (Array.isArray(player.awards) && player.awards.length > 0) {
      awardsPlayerCount += 1;
      totalAwardsCount += player.awards.length;
      player.awards.forEach((aw, awIdx) => {
        if (!aw || typeof aw.name !== 'string' || !aw.name.trim()) {
          errors.push(`[players.json] ${name}: Award #${awIdx + 1} missing name`);
        }
        if (typeof aw?.year !== 'number' || aw.year < 1970 || aw.year > 2035) {
          errors.push(`[players.json] ${name}: Award "${aw?.name || awIdx + 1}" has invalid year "${aw?.year}"`);
        }
        if (typeof aw?.significance !== 'string' || !aw.significance.trim()) {
          errors.push(`[players.json] ${name}: Award "${aw?.name || awIdx + 1}" missing significance`);
        }
        if (aw?.nameBn !== undefined && typeof aw.nameBn !== 'string') {
          errors.push(`[players.json] ${name}: Award "${aw?.name || awIdx + 1}" invalid nameBn`);
        } else if (typeof aw?.nameBn === 'string' && /[A-Za-z0-9]/.test(aw.nameBn)) {
          unlocalizedBnCount += 1;
        }
        if (aw?.significanceBn !== undefined && typeof aw.significanceBn !== 'string') {
          errors.push(`[players.json] ${name}: Award "${aw?.name || awIdx + 1}" invalid significanceBn`);
        } else if (typeof aw?.significanceBn === 'string' && /[A-Za-z0-9]/.test(aw.significanceBn)) {
          unlocalizedBnCount += 1;
        }
      });
    }

    let totalMatches = 0;
    let totalRuns = 0;
    let totalWickets = 0;

    if (player.statsSummary && typeof player.statsSummary === 'object') {
      Object.entries(player.statsSummary).forEach(([format, stats]) => {
        if (!stats || typeof stats !== 'object') {
          errors.push(`[players.json] ${name}: Invalid statsSummary.${format}`);
          return;
        }
        ['matches', 'runs', 'wickets'].forEach((metric) => {
          if (typeof stats[metric] !== 'number' || stats[metric] < 0) {
            errors.push(`[players.json] ${name}: Invalid ${format}.${metric}`);
          }
        });
        if (stats.battingAvg !== undefined && (typeof stats.battingAvg !== 'number' || stats.battingAvg < 0 || stats.battingAvg > 200)) {
          errors.push(`[players.json] ${name}: Invalid ${format}.battingAvg`);
        }
        if (stats.strikeRate !== undefined && (typeof stats.strikeRate !== 'number' || stats.strikeRate < 0 || stats.strikeRate > 500)) {
          errors.push(`[players.json] ${name}: Invalid ${format}.strikeRate`);
        }
        if (stats.highScore !== undefined && (typeof stats.highScore !== 'string' || !/^([0-9]{1,3}\*?)?$/.test(stats.highScore))) {
          errors.push(`[players.json] ${name}: Invalid ${format}.highScore "${stats.highScore}"`);
        }
        if (stats.hundreds !== undefined && (!Number.isInteger(stats.hundreds) || stats.hundreds < 0 || stats.hundreds > 200)) {
          errors.push(`[players.json] ${name}: Invalid ${format}.hundreds`);
        }
        if (stats.fifties !== undefined && (!Number.isInteger(stats.fifties) || stats.fifties < 0 || stats.fifties > 300)) {
          errors.push(`[players.json] ${name}: Invalid ${format}.fifties`);
        }
        if (stats.economy !== undefined && (typeof stats.economy !== 'number' || stats.economy < 0 || stats.economy > 36)) {
          errors.push(`[players.json] ${name}: Invalid ${format}.economy`);
        }
        if (stats.fiveWickets !== undefined && (!Number.isInteger(stats.fiveWickets) || stats.fiveWickets < 0 || stats.fiveWickets > 100)) {
          errors.push(`[players.json] ${name}: Invalid ${format}.fiveWickets`);
        }
        if (stats.bestBowling !== undefined && (typeof stats.bestBowling !== 'string' || !/^([0-9]{1,2}\/[0-9]{1,3})?$/.test(stats.bestBowling))) {
          errors.push(`[players.json] ${name}: Invalid ${format}.bestBowling "${stats.bestBowling}"`);
        }
        totalMatches += stats.matches || 0;
        totalRuns += stats.runs || 0;
        totalWickets += stats.wickets || 0;
      });
    }

    if (totalMatches === 0 && totalRuns === 0 && totalWickets === 0) {
      zeroStatCount += 1;
    }
  });

  // Validate eras.json & highlightPlayer references
  const eraSlugs = new Set();
  if (eras) {
    console.log(`Loaded ${eras.length} eras`);
    eras.forEach((era) => {
      if (!era.slug) {
        errors.push('[eras.json] Era missing slug');
        return;
      }
      eraSlugs.add(era.slug);
      if (era.highlightPlayer && !playerIds.has(era.highlightPlayer)) {
        errors.push(
          `[eras.json] Era "${era.slug}" references unknown highlightPlayer "${era.highlightPlayer}"`
        );
      }
    });
  }

  // Validate captains.json cross-references
  if (captains) {
    console.log(`Loaded ${captains.length} captain format entries`);
    const seenCaptainFormats = new Set();
    captains.forEach((cap) => {
      if (!cap.id || !cap.format) {
        errors.push(`[captains.json] Missing id or format for "${cap.name || 'unknown'}"`);
        return;
      }
      if (!playerIds.has(cap.id)) {
        errors.push(`[captains.json] "${cap.name}" (${cap.format}) references unknown player "${cap.id}"`);
      }
      const key = `${cap.id}__${cap.format}`;
      if (seenCaptainFormats.has(key)) {
        errors.push(`[captains.json] Duplicate captain+format key "${key}"`);
      }
      seenCaptainFormats.add(key);
    });
  }

  // Validate milestones.json cross-references
  if (milestones) {
    console.log(`Loaded ${milestones.length} milestones`);
    const seenMilestoneIds = new Set();
    milestones.forEach((m) => {
      if (!m.id) {
        errors.push('[milestones.json] Milestone missing id');
        return;
      }
      if (seenMilestoneIds.has(m.id)) {
        errors.push(`[milestones.json] Duplicate milestone ID "${m.id}"`);
      }
      seenMilestoneIds.add(m.id);

      if (eraSlugs.size > 0 && !eraSlugs.has(m.era)) {
        errors.push(`[milestones.json] "${m.id}" references unknown era "${m.era}"`);
      }
      if (Array.isArray(m.players)) {
        m.players.forEach((pid) => {
          if (!playerIds.has(pid)) {
            errors.push(`[milestones.json] "${m.id}" references unknown player "${pid}"`);
          }
        });
      }
    });
  }

  console.log(
    `Divisions: ${divisionCounts.men} men, ${divisionCounts.women} women, ${divisionCounts.domestic} domestic`
  );
  console.log(
    `Honours & Achievements: ${awardsPlayerCount} players with ${totalAwardsCount} awards; EN achievements ${achEnCount}/${players.length}, BN ${achBnCount}/${players.length}`
  );

  if (placeholderImgCount > 0) {
    warnings.push(`${placeholderImgCount}/${players.length} players still use placeholder image URLs`);
  }
  if (missingImgCount > 0) {
    warnings.push(
      `${missingImgCount}/${players.length} players do not have a portrait photo yet (using monogram fallback)`
    );
  }
  if (missingDistrictCount > 0) {
    warnings.push(`${missingDistrictCount}/${players.length} players are missing "district"`);
  }
  if (zeroStatCount > 0) {
    warnings.push(`${zeroStatCount}/${players.length} players have all-zero stats`);
  }
  if (unlocalizedBnCount > 0) {
    warnings.push(`${unlocalizedBnCount} Bangla bio/achievement field(s) still contain ASCII digits or Latin characters`);
  }

  if (warnings.length > 0) {
    console.log('\nData quality warnings (non-blocking):');
    warnings.forEach((w) => console.log(`  - ${w}`));
  }

  if (errors.length > 0) {
    console.error(`\nValidation failed with ${errors.length} error(s):`);
    errors.forEach((err) => console.error(`  - ${err}`));
    process.exit(1);
  }

  console.log('\nValidation passed with 0 broken links or schema errors.');
}

validate();
