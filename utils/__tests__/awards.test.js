import { buildAwardsShareText, getWeeklyAwards } from "../awards";

// Wednesday; the week runs from Monday the 9th to Sunday the 15th.
const now = new Date(2026, 10, 11, 18, 0);
const at = (day, hour = 12) => new Date(2026, 10, day, hour).toISOString();

const people = [
  { id: "1", name: "Ana" },
  { id: "2", name: "Luis" },
  { id: "3", name: "Marta" },
];

const record = (personId, painTypeId, pain, painLevel, createdAt, extra = {}) => ({
  personId,
  painTypeId,
  pain,
  painLevel,
  createdAt,
  ...extra,
});

const winners = (result) =>
  Object.fromEntries(result.awards.map((a) => [a.id, a.winner]));

describe("weekly awards", () => {
  it("has nobody to award in a week without records", () => {
    const result = getWeeklyAwards([record("1", "7", "Cabeza", 5, at(2))], people, 0, now);
    expect(result.count).toBe(0);
    expect(result.awards).toEqual([]);
  });

  it("gives each prize to who earned it", () => {
    const records = [
      record("1", "7", "Cabeza", 4, at(9)),
      record("1", "7", "Cabeza", 5, at(10)),
      record("1", "7", "Cabeza", 3, at(11, 9)),
      record("2", "8", "Espalda", 9, at(10, 23)),
      record("2", "7", "Cabeza", 2, at(3)), // the week before
    ];
    expect(winners(getWeeklyAwards(records, people, 0, now))).toEqual({
      golden: "Ana",
      drama: "Luis",
      star: "Cabeza",
      newcomer: "Espalda",
      repeat: "Ana (Cabeza)",
      owl: "Luis",
      stoic: "Marta",
    });
  });

  it("shares a prize on a tie", () => {
    const records = [
      record("2", "7", "Cabeza", 6, at(9)),
      record("1", "8", "Espalda", 6, at(10)),
    ];
    const result = winners(getWeeklyAwards(records, people, 0, now));
    expect(result.golden).toBe("Ana y Luis");
    expect(result.drama).toBe("Ana y Luis");
    expect(result.star).toBe("Cabeza y Espalda");
  });

  it("skips the newcomer without a week before and the repeat under three", () => {
    const records = [record("1", "7", "Cabeza", 5, at(9)), record("1", "7", "Cabeza", 5, at(10))];
    const result = winners(getWeeklyAwards(records, people, 0, now));
    expect(result.newcomer).toBeUndefined();
    expect(result.repeat).toBeUndefined();
    expect(result.owl).toBeUndefined();
    expect(result.stoic).toBe("Luis y Marta");
  });

  it("can look at the week before", () => {
    const records = [record("2", "7", "Cabeza", 2, at(3)), record("1", "7", "Cabeza", 5, at(10))];
    expect(winners(getWeeklyAwards(records, people, -1, now)).golden).toBe("Luis");
  });

  it("shares names and pains but never the notes", () => {
    const records = [record("1", "7", "Cabeza", 5, at(9), { notes: "secreto" })];
    const text = buildAwardsShareText(getWeeklyAwards(records, people, 0, now));
    expect(text).toContain("Quejido de oro: Ana");
    expect(text).toContain("#DailyAches");
    expect(text).not.toContain("secreto");
  });
});
