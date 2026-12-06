// "Premios del Ay": the joke awards of a week of complaints. Pure functions; the
// screen only draws the result. Notes are never used: the card gets shared.

import { computeSummary, getPeriodRange } from "./periodStats";

// How many times the same person must repeat a pain to be a broken record.
export const REPEAT_MIN = 3;

const NIGHT_FROM = 22;
const NIGHT_UNTIL = 6;

const joinNames = (names) =>
  names.length > 1
    ? `${names.slice(0, -1).join(", ")} y ${names[names.length - 1]}`
    : names[0];

const times = (count) => (count === 1 ? "1 vez" : `${count} veces`);

// Entries grouped by `keyOf`, keeping the first record of each group.
const groupBy = (records, keyOf) => {
  const groups = new Map();
  for (const record of records) {
    const key = keyOf(record);
    if (!key) continue;
    const group = groups.get(key) || { key, first: record, count: 0 };
    group.count += 1;
    groups.set(key, group);
  }
  return [...groups.values()];
};

// Every group with the highest count: a tie shares the award.
const leaders = (groups) => {
  const best = Math.max(0, ...groups.map((group) => group.count));
  return { best, winners: groups.filter((group) => group.count === best) };
};

const painKey = (record) => String(record.painTypeId || record.pain || "");
const personKey = (record) => String(record.personId || record.personName || "");

// `offset` 0 is the current week, -1 the one before.
export const getWeeklyAwards = (records, people, offset = 0, now = new Date()) => {
  const range = getPeriodRange("week", offset, now);
  const week = computeSummary(records || [], range).records;
  const before = computeSummary(records || [], getPeriodRange("week", offset - 1, now)).records;

  const names = new Map((people || []).map((p) => [String(p.id), p.name]));
  const nameOf = (record) =>
    names.get(String(record.personId)) || record.personName || "Alguien";
  const sortedNames = (list) =>
    [...new Set(list)].sort((a, b) => a.localeCompare(b, "es"));

  const awards = [];
  if (week.length === 0) return { range, count: 0, awards };

  const complainers = leaders(groupBy(week, personKey));
  if (complainers.best > 0) {
    awards.push({
      id: "golden",
      emoji: "🏆",
      title: "Quejido de oro",
      winner: joinNames(sortedNames(complainers.winners.map((g) => nameOf(g.first)))),
      reason: `Se quejó ${times(complainers.best)}. Un talento que no se improvisa.`,
    });
  }

  const levels = week.map((r) => Number(r.painLevel) || 0);
  const top = Math.max(...levels);
  if (top > 0) {
    const dramatic = week.filter((r) => Number(r.painLevel) === top);
    awards.push({
      id: "drama",
      emoji: "🎭",
      title: "Mejor actuación dramática",
      winner: joinNames(sortedNames(dramatic.map(nameOf))),
      reason: `${top} de 10 por ${joinNames(sortedNames(dramatic.map((r) => r.pain)))}. El público lloró.`,
    });
  }

  const pains = leaders(groupBy(week, painKey));
  if (pains.best > 0) {
    awards.push({
      id: "star",
      emoji: "⭐",
      title: "Achaque estrella",
      winner: joinNames(sortedNames(pains.winners.map((g) => g.first.pain))),
      reason: `Salió a escena ${times(pains.best)}. Ya pide camerino propio.`,
    });
  }

  // A pain that did not show up the week before. Without a week before there is
  // nothing to be new against.
  if (before.length > 0) {
    const known = new Set(before.map(painKey));
    const fresh = week.filter((r) => !known.has(painKey(r)));
    if (fresh.length > 0) {
      awards.push({
        id: "newcomer",
        emoji: "🌱",
        title: "Achaque revelación",
        winner: joinNames(sortedNames(fresh.map((r) => r.pain))),
        reason: "La semana pasada ni existía. Una carrera meteórica.",
      });
    }
  }

  const repeats = leaders(
    groupBy(week, (r) => (personKey(r) && painKey(r) ? `${personKey(r)}|${painKey(r)}` : "")),
  );
  if (repeats.best >= REPEAT_MIN) {
    awards.push({
      id: "repeat",
      emoji: "💿",
      title: "Disco rayado",
      winner: joinNames(
        sortedNames(repeats.winners.map((g) => `${nameOf(g.first)} (${g.first.pain})`)),
      ),
      reason: `El mismo cuento ${times(repeats.best)}. Pedimos guion nuevo.`,
    });
  }

  const night = week.filter((r) => {
    const hour = new Date(r.createdAt).getHours();
    return hour >= NIGHT_FROM || hour < NIGHT_UNTIL;
  });
  if (night.length > 0) {
    awards.push({
      id: "owl",
      emoji: "🦉",
      title: "Lamento nocturno",
      winner: joinNames(sortedNames(night.map(nameOf))),
      reason: "Quejarse a deshoras también es vocación.",
    });
  }

  const complained = new Set(week.map(personKey));
  const quiet = (people || []).filter((p) => !complained.has(String(p.id)));
  if (quiet.length > 0) {
    awards.push({
      id: "stoic",
      emoji: "🗿",
      title: "Premio a la resistencia",
      winner: joinNames(sortedNames(quiet.map((p) => p.name))),
      reason: "Ni un ay en toda la semana. Sospechoso.",
    });
  }

  return { range, count: week.length, awards };
};

// The same gala in words, for where an image cannot be shared.
export const buildAwardsShareText = ({ range, awards }) =>
  [
    `Premios del Ay (${range.label})`,
    ...awards.map((a) => `${a.emoji} ${a.title}: ${a.winner}`),
    "#DailyAches",
  ].join("\n");
