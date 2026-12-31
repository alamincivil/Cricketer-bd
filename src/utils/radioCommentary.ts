import { HistoricMatch } from '../data/historicMatches';
import { Player } from '../types/player';
import {
  Language,
  formatNumber,
  getLocalizedPlayerName,
  localizeStatFigure,
  translateDistrict,
  translateFormat,
  translateRole,
} from '../i18n/translations';
import { computeCareerDeeperStats } from '../services/players';
import {
  SimulatedMatchResult,
  SimulatorConditions,
  getOpponentById,
  getVenueById,
} from './matchSimulator';

export type RadioCategory = 'match' | 'milestone' | 'player' | 'bulletin';

export interface RadioScriptItem {
  id: string;
  category: RadioCategory;
  badgeEn: string;
  badgeBn: string;
  headlineEn: string;
  headlineBn: string;
  scriptEn: string;
  scriptBn: string;
  route?: string;
}

export interface SpeechVoiceSelection {
  voice: SpeechSynthesisVoice | null;
  hasNativeVoice: boolean;
  supported: boolean;
}

export function pickBestSpeechVoice(lang: Language): SpeechVoiceSelection {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return { voice: null, hasNativeVoice: false, supported: false };
  }

  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) {
    return { voice: null, hasNativeVoice: false, supported: true };
  }

  const normalizeLang = (tag: string) => tag.toLowerCase().replace(/_/g, '-').trim();

  const targetPrefixes =
    lang === 'bn'
      ? ['bn-bd', 'bn-in', 'bn', 'ben-bd', 'ben-in', 'ben']
      : ['en-gb', 'en-in', 'en-au', 'en-us', 'en'];

  for (const prefix of targetPrefixes) {
    const exact = voices.find((v) => normalizeLang(v.lang) === prefix);
    if (exact) {
      return { voice: exact, hasNativeVoice: true, supported: true };
    }
    const partial = voices.find((v) => normalizeLang(v.lang).startsWith(`${prefix}-`) || normalizeLang(v.lang).startsWith(prefix));
    if (partial) {
      return { voice: partial, hasNativeVoice: true, supported: true };
    }
  }

  if (lang === 'bn') {
    const bnByName = voices.find((v) =>
      /bengali|bangla|বাংলা|nabanita|pradeep|tanishaa|bashkar|kalpana|heera/i.test(v.name)
    );
    if (bnByName) {
      return { voice: bnByName, hasNativeVoice: true, supported: true };
    }
  }

  return { voice: null, hasNativeVoice: false, supported: true };
}

let sharedAudioCtx: AudioContext | null = null;

export function playRadioChime(kind: 'onair' | 'next' | 'boundary' = 'next'): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume();
    }

    const now = sharedAudioCtx.currentTime;
    const notes =
      kind === 'onair'
        ? [523.25, 659.25, 783.99] // C5 - E5 - G5 studio chime
        : kind === 'boundary'
          ? [587.33, 880] // D5 - A5 sting
          : [659.25, 783.99]; // soft transition

    notes.forEach((freq, idx) => {
      if (!sharedAudioCtx) return;
      const osc = sharedAudioCtx.createOscillator();
      const gain = sharedAudioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.085);

      gain.gain.setValueAtTime(0.0001, now + idx * 0.085);
      gain.gain.exponentialRampToValueAtTime(0.045, now + idx * 0.085 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.085 + 0.22);

      osc.connect(gain);
      gain.connect(sharedAudioCtx.destination);
      osc.start(now + idx * 0.085);
      osc.stop(now + idx * 0.085 + 0.24);
    });
  } catch {
    // Ignore audio errors if blocked by browser autoplay policy
  }
}

export function buildMatchRadioQueue(match: HistoricMatch): RadioScriptItem[] {
  const items: RadioScriptItem[] = [
    {
      id: `match-${match.id}-intro`,
      category: 'match',
      badgeEn: 'ON AIR · INTRO',
      badgeBn: 'সরাসরি · সূচনা',
      headlineEn: match.titleEn,
      headlineBn: match.titleBn,
      scriptEn: `Welcome back to Cricketer.bd Live Radio! We are revisiting a classic ${match.format} showdown: ${match.titleEn}, played at ${match.venueEn} during the ${match.tournamentEn}. ${match.tossEn}.`,
      scriptBn: `ক্রিকেটার.বিডি লাইভ রেডিওতে আপনাদের স্বাগতম! আজ আমরা ফিরে যাচ্ছি একটি ঐতিহাসিক ${translateFormat(match.format, 'bn')} ম্যাচে: ${match.titleBn}, ভেন্যু ${match.venueBn}, টুর্নামেন্ট ${match.tournamentBn}। ${match.tossBn}।`,
      route: `/matches/${match.id}`,
    },
  ];

  match.innings.forEach((inn, idx) => {
    const topBatter = inn.topBatters[0];
    const topBowler = inn.topBowlers[0];
    const batterLineEn = topBatter
      ? `${topBatter.nameEn} led with ${topBatter.runs} off ${topBatter.balls} balls`
      : '';
    const batterLineBn = topBatter
      ? `${topBatter.nameBn} দলের হয়ে সর্বোচ্চ ${formatNumber(topBatter.balls, 'bn')} বলে ${formatNumber(topBatter.runs, 'bn')} রান করেন`
      : '';
    const bowlerLineEn = topBowler
      ? `while ${topBowler.nameEn} struck with ${topBowler.wickets} for ${topBowler.runs} in ${topBowler.overs} overs`
      : '';
    const bowlerLineBn = topBowler
      ? `এবং বোলিংয়ে ${topBowler.nameBn} ${localizeStatFigure(topBowler.overs, 'bn')} ওভারে ${formatNumber(topBowler.runs, 'bn')} রানে ${formatNumber(topBowler.wickets, 'bn')} উইকেট নেন`
      : '';

    items.push({
      id: `match-${match.id}-inn-${idx}`,
      category: 'match',
      badgeEn: `INNINGS ${idx + 1}`,
      badgeBn: `ইনিংস ${formatNumber(idx + 1, 'bn')}`,
      headlineEn: `${inn.teamEn}: ${inn.score} (${inn.overs} ov)`,
      headlineBn: `${inn.teamBn}: ${localizeStatFigure(inn.score, 'bn')} (${localizeStatFigure(inn.overs, 'bn')} ওভার)`,
      scriptEn: `${inn.teamEn} finished on ${inn.score} in ${inn.overs} overs${batterLineEn ? `. ${batterLineEn}` : ''}${bowlerLineEn ? `, ${bowlerLineEn}` : ''}.`,
      scriptBn: `${inn.teamBn} ${localizeStatFigure(inn.overs, 'bn')} ওভারে সংগ্রহ করে ${localizeStatFigure(inn.score, 'bn')}। ${batterLineBn}${bowlerLineBn ? `, ${bowlerLineBn}` : ''}।`,
      route: `/matches/${match.id}`,
    });
  });

  items.push({
    id: `match-${match.id}-turning`,
    category: 'milestone',
    badgeEn: 'TURNING POINT',
    badgeBn: 'ম্যাচের মোড়',
    headlineEn: `Player of the Match: ${match.playerOfMatchEn}`,
    headlineBn: `ম্যাচসেরা: ${match.playerOfMatchBn}`,
    scriptEn: `Here was the decisive moment! ${match.turningPointEn}. Player of the Match went to ${match.playerOfMatchEn} with ${match.playerOfMatchFiguresEn}.`,
    scriptBn: `এবার ম্যাচের মোড় ঘোরানো মুহূর্ত! ${match.turningPointBn}। ম্যাচসেরার পুরস্কার জেতেন ${match.playerOfMatchBn} (${match.playerOfMatchFiguresBn})।`,
    route: match.playerOfMatchId ? `/players/${match.playerOfMatchId}` : `/matches/${match.id}`,
  });

  items.push({
    id: `match-${match.id}-result`,
    category: 'match',
    badgeEn: 'FULL TIME',
    badgeBn: 'ম্যাচ সমাপ্তি',
    headlineEn: match.resultEn,
    headlineBn: match.resultBn,
    scriptEn: `Final whistle from ${match.venueEn}: ${match.resultEn}! ${match.legacyEn}.`,
    scriptBn: `${match.venueBn} থেকে শেষ খবর: ${match.resultBn}! ${match.legacyBn}।`,
    route: `/matches/${match.id}`,
  });

  return items;
}

export function buildPlayerMilestoneRadioQueue(player: Player): RadioScriptItem[] {
  const nameEn = player.knownAs;
  const nameBn = getLocalizedPlayerName(player, 'bn', 'short');
  const districtEn = player.district ? translateDistrict(player.district, 'en') : 'Bangladesh';
  const districtBn = player.district ? translateDistrict(player.district, 'bn') : 'বাংলাদেশ';
  const roleEn = translateRole(player.role, 'en');
  const roleBn = translateRole(player.role, 'bn');
  const agg = computeCareerDeeperStats(player.statsSummary);

  const items: RadioScriptItem[] = [
    {
      id: `player-${player.id}-intro`,
      category: 'player',
      badgeEn: 'TIGER SPOTLIGHT',
      badgeBn: 'টাইগার স্পটলাইট',
      headlineEn: `${nameEn} · ${roleEn}`,
      headlineBn: `${nameBn} · ${roleBn}`,
      scriptEn: `Coming to you live on Cricketer.bd Radio, it is a Tiger career spotlight on ${nameEn}, the ${roleEn.toLowerCase()} hailing from ${districtEn}.`,
      scriptBn: `ক্রিকেটার.বিডি রেডিওতে আজকের টাইগার স্পটলাইটে রয়েছেন ${districtBn} থেকে উঠে আসা ${roleBn} ${nameBn}।`,
      route: `/players/${player.id}`,
    },
  ];

  if (agg.matches > 0) {
    items.push({
      id: `player-${player.id}-career`,
      category: 'milestone',
      badgeEn: 'CAREER NUMBERS',
      badgeBn: 'ক্যারিয়ার পরিসংখ্যান',
      headlineEn: `${agg.runs.toLocaleString()} Runs · ${agg.wickets} Wickets`,
      headlineBn: `${formatNumber(agg.runs, 'bn')} রান · ${formatNumber(agg.wickets, 'bn')} উইকেট`,
      scriptEn: `Across ${agg.matches} international appearances, ${nameEn} has piled up ${agg.runs.toLocaleString()} runs${agg.hundreds > 0 ? ` including ${agg.hundreds} centuries` : ''}${agg.highScore ? ` with a top score of ${agg.highScore}` : ''}, and captured ${agg.wickets} wickets${agg.bestBowling ? ` with best figures of ${agg.bestBowling}` : ''}.`,
      scriptBn: `মোট ${formatNumber(agg.matches, 'bn')}টি আন্তর্জাতিক ম্যাচে ${nameBn} সংগ্রহ করেছেন ${formatNumber(agg.runs, 'bn')} রান${agg.hundreds > 0 ? `, যার মধ্যে রয়েছে ${formatNumber(agg.hundreds, 'bn')}টি সেঞ্চুরি` : ''}${agg.highScore ? ` এবং সর্বোচ্চ ইনিংস ${localizeStatFigure(agg.highScore, 'bn')}` : ''}। বোলিংয়ে তার ঝুলিতে রয়েছে ${formatNumber(agg.wickets, 'bn')} উইকেট${agg.bestBowling ? ` এবং সেরা বোলিং ${localizeStatFigure(agg.bestBowling, 'bn')}` : ''}।`,
      route: `/players/${player.id}`,
    });
  }

  (['test', 'odi', 't20i'] as const).forEach((fmtKey) => {
    const stat = player.statsSummary[fmtKey];
    if (!stat || stat.matches === 0) return;
    const fmtLabelEn = fmtKey === 'test' ? 'Test' : fmtKey === 'odi' ? 'ODI' : 'T20I';
    const fmtLabelBn = translateFormat(fmtLabelEn, 'bn');
    items.push({
      id: `player-${player.id}-${fmtKey}`,
      category: 'player',
      badgeEn: `${fmtLabelEn.toUpperCase()} RECORD`,
      badgeBn: `${fmtLabelBn} রেকর্ড`,
      headlineEn: `${fmtLabelEn}: ${stat.runs.toLocaleString()} runs, ${stat.wickets} wkts`,
      headlineBn: `${fmtLabelBn}: ${formatNumber(stat.runs, 'bn')} রান, ${formatNumber(stat.wickets, 'bn')} উইকেট`,
      scriptEn: `In ${fmtLabelEn} cricket, ${nameEn} has played ${stat.matches} matches, scoring ${stat.runs.toLocaleString()} runs${stat.battingAvg ? ` at an average of ${stat.battingAvg.toFixed(2)}` : ''}, and taking ${stat.wickets} wickets.`,
      scriptBn: `${fmtLabelBn} ক্রিকেটে ${formatNumber(stat.matches, 'bn')} ম্যাচ খেলে ${nameBn} করেছেন ${formatNumber(stat.runs, 'bn')} রান${stat.battingAvg ? `, গড় ${localizeStatFigure(stat.battingAvg.toFixed(2), 'bn')}` : ''} এবং নিয়েছেন ${formatNumber(stat.wickets, 'bn')} উইকেট।`,
      route: `/players/${player.id}`,
    });
  });

  if (player.achievementsEn?.length || player.awards?.length) {
    const achEn =
      player.achievementsEn?.[0] ||
      (player.awards?.[0] ? `${player.awards[0].name} (${player.awards[0].year})` : '');
    const achBn =
      player.achievementsBn?.[0] ||
      (player.awards?.[0]
        ? `${player.awards[0].nameBn || player.awards[0].name} (${formatNumber(player.awards[0].year, 'bn')})`
        : achEn);
    if (achEn) {
      items.push({
        id: `player-${player.id}-honor`,
        category: 'milestone',
        badgeEn: 'HONOR & LEGACY',
        badgeBn: 'অর্জন ও গৌরব',
        headlineEn: achEn,
        headlineBn: achBn,
        scriptEn: `A signature milestone in ${nameEn}'s journey: ${achEn}. What a servant of Bangladesh cricket!`,
        scriptBn: `${nameBn}-এর ক্যারিয়ারের অন্যতম স্মরণীয় অর্জন: ${achBn}। বাংলাদেশ ক্রিকেটের এক অনন্য সম্পদ!`,
        route: `/players/${player.id}`,
      });
    }
  }

  return items;
}

export function buildSimulatedMatchRadioQueue(
  sim: SimulatedMatchResult,
  conditions: SimulatorConditions
): RadioScriptItem[] {
  const opponent = getOpponentById(conditions.opponentId);
  const venue = getVenueById(conditions.venueId);
  const firstTeamEn = sim.firstBattingTeam === 'bangladesh' ? 'Bangladesh' : opponent.opponentEn;
  const firstTeamBn = sim.firstBattingTeam === 'bangladesh' ? 'বাংলাদেশ' : opponent.opponentBn;
  const secondTeamEn = sim.firstBattingTeam === 'bangladesh' ? opponent.opponentEn : 'Bangladesh';
  const secondTeamBn = sim.firstBattingTeam === 'bangladesh' ? opponent.opponentBn : 'বাংলাদেশ';
  const winnerEn =
    sim.winner === 'bangladesh'
      ? 'Bangladesh'
      : sim.winner === 'opponent'
        ? opponent.opponentEn
        : 'Match Tied';
  const winnerBn =
    sim.winner === 'bangladesh'
      ? 'বাংলাদেশ'
      : sim.winner === 'opponent'
        ? opponent.opponentBn
        : 'ম্যাচ টাই';

  const items: RadioScriptItem[] = [
    {
      id: `sim-${sim.id}-intro`,
      category: 'match',
      badgeEn: `SIM ${conditions.format}`,
      badgeBn: `সিম ${translateFormat(conditions.format, 'bn')}`,
      headlineEn: `Bangladesh vs ${opponent.opponentEn} · ${venue.labelEn}`,
      headlineBn: `বাংলাদেশ বনাম ${opponent.opponentBn} · ${venue.labelBn}`,
      scriptEn: `Live from our match simulator desk at ${venue.labelEn}! It is a ${conditions.format} contest between Bangladesh and ${opponent.opponentEn}. ${firstTeamEn} won the initiative to bat first.`,
      scriptBn: `${venue.labelBn} থেকে আমাদের সিমুলেটেড লাইভ ধারাভাষ্যে স্বাগতম! আজ মুখোমুখি বাংলাদেশ ও ${opponent.opponentBn}, ${translateFormat(conditions.format, 'bn')} লড়াই। প্রথমে ব্যাট করেছে ${firstTeamBn}।`,
      route: '/predictor',
    },
    {
      id: `sim-${sim.id}-inn1`,
      category: 'match',
      badgeEn: '1ST INNINGS',
      badgeBn: '১ম ইনিংস',
      headlineEn: `${firstTeamEn}: ${sim.firstScore}/${sim.firstWickets}`,
      headlineBn: `${firstTeamBn}: ${formatNumber(sim.firstScore, 'bn')}/${formatNumber(sim.firstWickets, 'bn')}`,
      scriptEn: `${firstTeamEn} post ${sim.firstScore} for ${sim.firstWickets} in ${sim.firstOvers} overs! ${secondTeamEn} now need ${sim.target} runs to win.`,
      scriptBn: `${localizeStatFigure(sim.firstOvers, 'bn')} ওভারে ${firstTeamBn}-এর সংগ্রহ ${formatNumber(sim.firstWickets, 'bn')} উইকেটে ${formatNumber(sim.firstScore, 'bn')} রান! জয়ের জন্য ${secondTeamBn}-এর লক্ষ্য ${formatNumber(sim.target, 'bn')}।`,
      route: '/predictor',
    },
  ];

  const deathSplit = sim.phaseSplits.find((p) => p.phase === 'death');
  if (deathSplit) {
    items.push({
      id: `sim-${sim.id}-death`,
      category: 'milestone',
      badgeEn: 'DEATH OVERS',
      badgeBn: 'ডেথ ওভার',
      headlineEn: `Late drama (${deathSplit.oversLabel} ov)`,
      headlineBn: `শেষের উত্তেজনা (${localizeStatFigure(deathSplit.oversLabel, 'bn')} ওভার)`,
      scriptEn: `Electric finish in the death overs! ${secondTeamEn} scored ${deathSplit.secondRuns} runs losing ${deathSplit.secondWickets} wickets in the closing stretch.`,
      scriptBn: `ডেথ ওভারে টানটান উত্তেজনা! শেষ পর্বে ${secondTeamBn} তুলেছে ${formatNumber(deathSplit.secondRuns, 'bn')} রান, হারিয়েছে ${formatNumber(deathSplit.secondWickets, 'bn')}টি উইকেট।`,
      route: '/predictor',
    });
  }

  items.push({
    id: `sim-${sim.id}-result`,
    category: 'match',
    badgeEn: 'FINAL CALL',
    badgeBn: 'চূড়ান্ত ফলাফল',
    headlineEn: `${winnerEn} · ${sim.marginTextEn}`,
    headlineBn: `${winnerBn} · ${sim.marginTextBn}`,
    scriptEn: `And that is the match! ${secondTeamEn} finish on ${sim.secondScore} for ${sim.secondWickets} in ${sim.secondOvers} overs. ${sim.marginTextEn}!`,
    scriptBn: `এবং ম্যাচ শেষ! ${localizeStatFigure(sim.secondOvers, 'bn')} ওভারে ${secondTeamBn} থেমেছে ${formatNumber(sim.secondWickets, 'bn')} উইকেটে ${formatNumber(sim.secondScore, 'bn')} রানে। ${sim.marginTextBn}!`,
    route: '/predictor',
  });

  return items;
}

export function buildLiveBulletinQueue(
  matches: HistoricMatch[],
  players: Player[]
): RadioScriptItem[] {
  const bulletin: RadioScriptItem[] = [
    {
      id: 'bulletin-welcome',
      category: 'bulletin',
      badgeEn: 'LIVE RADIO',
      badgeBn: 'লাইভ রেডিও',
      headlineEn: 'Cricketer.bd Tigers Radio Bulletin',
      headlineBn: 'ক্রিকেটার.বিডি টাইগার্স রেডিও বুলেটিন',
      scriptEn:
        'Good day cricket fans! You are tuned in to Cricketer.bd Live Radio, bringing you classic Bangladesh victories, iconic player milestones, and simulated match updates in English and Bengali.',
      scriptBn:
        'সুপ্রিয় ক্রিকেটপ্রেমীরা, ক্রিকেটার.বিডি লাইভ রেডিওতে আপনাদের স্বাগতম! এখানে শুনতে পাবেন বাংলাদেশের ঐতিহাসিক জয়, তারকা ক্রিকেটারদের মাইলফলক ও ম্যাচ আপডেট বাংলা ও ইংরেজিতে।',
    },
  ];

  // Interleave top 4 historic matches and top 4 players with high stats
  const topMatches = matches.slice(0, 4);
  const topPlayers = [...players]
    .filter((p) => (p.statsSummary.odi?.runs || 0) > 1000 || (p.statsSummary.odi?.wickets || 0) > 50)
    .slice(0, 4);

  const maxLen = Math.max(topMatches.length, topPlayers.length);
  for (let i = 0; i < maxLen; i++) {
    const match = topMatches[i];
    if (match) {
      bulletin.push({
        id: `bulletin-match-${match.id}`,
        category: 'match',
        badgeEn: `CLASSIC ${match.format.toUpperCase()}`,
        badgeBn: `ক্লাসিক ${translateFormat(match.format, 'bn')}`,
        headlineEn: match.titleEn,
        headlineBn: match.titleBn,
        scriptEn: `Match Flashback from ${match.year}! ${match.titleEn} at ${match.venueEn}. ${match.resultEn}. Player of the Match: ${match.playerOfMatchEn}, ${match.playerOfMatchFiguresEn}.`,
        scriptBn: `${formatNumber(match.year, 'bn')} সালের স্মরণীয় ম্যাচ! ${match.titleBn}, ভেন্যু ${match.venueBn}। ${match.resultBn}। ম্যাচসেরা: ${match.playerOfMatchBn} (${match.playerOfMatchFiguresBn})।`,
        route: `/matches/${match.id}`,
      });
    }

    const player = topPlayers[i];
    if (player) {
      const agg = computeCareerDeeperStats(player.statsSummary);
      const nameBn = getLocalizedPlayerName(player, 'bn', 'short');
      bulletin.push({
        id: `bulletin-player-${player.id}`,
        category: 'milestone',
        badgeEn: 'MILESTONE',
        badgeBn: 'মাইলফলক',
        headlineEn: `${player.knownAs}: ${agg.runs.toLocaleString()} runs, ${agg.wickets} wkts`,
        headlineBn: `${nameBn}: ${formatNumber(agg.runs, 'bn')} রান, ${formatNumber(agg.wickets, 'bn')} উইকেট`,
        scriptEn: `Tiger Milestone check: ${player.knownAs} stands at ${agg.runs.toLocaleString()} international runs and ${agg.wickets} wickets across ${agg.matches} matches${agg.hundreds > 0 ? `, featuring ${agg.hundreds} hundreds` : ''}.`,
        scriptBn: `টাইগার মাইলফলক আপডেট: ${formatNumber(agg.matches, 'bn')}টি আন্তর্জাতিক ম্যাচে ${nameBn}-এর সংগ্রহ ${formatNumber(agg.runs, 'bn')} রান ও ${formatNumber(agg.wickets, 'bn')} উইকেট${agg.hundreds > 0 ? `, সঙ্গে রয়েছে ${formatNumber(agg.hundreds, 'bn')}টি সেঞ্চুরি` : ''}।`,
        route: `/players/${player.id}`,
      });
    }
  }

  return bulletin;
}
