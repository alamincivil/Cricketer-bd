# Data files (served from /data/*.json, loaded with fetch at runtime)

Source: Cricsheet (cricsheet.org), ODC-By licence. Credit it on the site.

## players.json: array of players
{ id, n (name), g ('m'|'f'), f: { Test|ODI|T20I|BPL: stats }, y: { format: [[year, matches, runs, wickets], ...] } }
stats keys: m matches, i innings, no not-outs, r runs, b balls faced, x4 fours, x6 sixes, h fifties, c hundreds, d ducks,
hs highest score (string, * = not out), a batting avg, sr strike rate, bi bowling innings, bl balls bowled, ob overs (string),
br runs conceded, w wickets, bb best figures (string), e economy, ba bowling avg, fw five-wicket hauls, ct catches, st stumpings,
fd first match date, ld last match date. Averages can be null.

## matches.json: { matches: [...], names: [[name, playerIdOrEmpty], ...] }
match: { i id, d date, g gender, f format, t [team1, team2], v venue, w winner ('' if none), by (margin text), x ('tie'|'no result'|'draw'|''),
pm player of the match, ev series/season, s: [innings] }
innings: { t team, r runs, w wickets, o overs, e extras, b: batting rows, bw: bowling rows }
batting row: [nameIndex, runs, balls, fours, sixes, howOutKind ('' = not out), fielderNameIndex or -1, bowlerNameIndex or -1]
bowling row: [nameIndex, legalBalls, runsConceded, wickets]
nameIndex points into names[]; names[i][1] is a player id (link to the player page) or ''.

## records.json: { 'm|ODI' | 'f|T20I' | 'm|BPL' ...: { hs, f50, bb, tt, ps } } (gender|format)
hs [name, runs, balls, notOut(0/1), opponent, date, matchId]; f50 [name, balls, runs, opponent, date, matchId];
bb [name, wickets, runs, opponent, date, matchId]; tt [team, runs, wickets, overs, opponent, date, matchId];
ps [batterA, batterB, runs, wicketNumber, opponent, date, matchId]

## bio.json: { playerId: { born, place, bat, bowl, role, text?, photo?, src } } (only a few players filled so far)
