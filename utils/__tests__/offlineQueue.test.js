import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  flushQueue,
  isRetryable,
  loadQueue,
  makeQueueItem,
  mergePending,
  newClientId,
  saveQueue,
  toPendingRecord,
} from "../offlineQueue";

const item = (id, created = "2026-12-05T10:00:00.000Z") =>
  makeQueueItem(
    { person_id: "3", pain_type_id: "7", pain_level: 6, notes: "", created_at: created },
    { personName: "Ana", pain: "Cabeza", clientId: id },
  );

describe("newClientId", () => {
  it("has the shape the API accepts and does not repeat", () => {
    const ids = new Set(Array.from({ length: 200 }, () => newClientId()));
    expect(ids.size).toBe(200);
    for (const id of ids) expect(id).toMatch(/^[A-Za-z0-9_-]{8,64}$/);
    expect(newClientId(0, () => 0)).toMatch(/^[A-Za-z0-9_-]{8,64}$/);
  });
});

describe("isRetryable", () => {
  it("retries without answer, server errors, 429 and 401", () => {
    for (const status of [undefined, 500, 503, 429, 401]) {
      expect(isRetryable({ status })).toBe(true);
    }
  });

  it("does not retry what the API refuses", () => {
    for (const status of [400, 403, 404, 409]) expect(isRetryable({ status })).toBe(false);
  });
});

describe("queue items", () => {
  it("keep the id and the moment it happened", () => {
    const now = new Date("2026-12-05T12:00:00.000Z");
    const made = makeQueueItem(
      { person_id: 1, pain_type_id: 2, pain_level: 4 },
      { personName: "Ana", pain: "Muela", clientId: "r-abcdefgh", now },
    );
    expect(made.data.client_id).toBe("r-abcdefgh");
    expect(made.data.created_at).toBe(now.toISOString());
  });

  it("show as pending records", () => {
    expect(toPendingRecord(item("r-11111111"))).toMatchObject({
      id: "pending-r-11111111",
      personId: "3",
      painTypeId: "7",
      pain: "Cabeza",
      painLevel: 6,
      pending: true,
    });
  });

  it("mix with the server records by date", () => {
    const server = [
      { id: "2", createdAt: "2026-12-05T11:00:00.000Z" },
      { id: "1", createdAt: "2026-12-05T09:00:00.000Z" },
    ];
    const merged = mergePending(server, [item("r-11111111")]);
    expect(merged.map((r) => r.id)).toEqual(["2", "pending-r-11111111", "1"]);
    expect(mergePending(server, [])).toBe(server);
  });
});

describe("flushQueue", () => {
  const queue = [item("r-aaaaaaaa"), item("r-bbbbbbbb"), item("r-cccccccc")];

  it("sends everything in order", async () => {
    const send = jest.fn().mockResolvedValue({ success: true });
    const result = await flushQueue(queue, send);
    expect(result.sent).toHaveLength(3);
    expect(result.remaining).toEqual([]);
    expect(send.mock.calls.map(([i]) => i.clientId)).toEqual(queue.map((i) => i.clientId));
  });

  it("stops while there is no connection and keeps the rest", async () => {
    const send = jest
      .fn()
      .mockResolvedValueOnce({ success: true })
      .mockResolvedValueOnce({ success: false, error: "sin red" });
    const result = await flushQueue(queue, send);
    expect(result.sent).toHaveLength(1);
    expect(result.remaining).toEqual(queue.slice(1));
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("sets aside a refused record and goes on", async () => {
    const send = jest
      .fn()
      .mockResolvedValueOnce({ success: false, status: 404 })
      .mockResolvedValue({ success: true });
    const result = await flushQueue(queue, send);
    expect(result.rejected.map((r) => r.item.clientId)).toEqual(["r-aaaaaaaa"]);
    expect(result.sent).toHaveLength(2);
    expect(result.remaining).toEqual([]);
  });

  it("treats a thrown error as no connection", async () => {
    const result = await flushQueue(queue, jest.fn().mockRejectedValue(new Error("x")));
    expect(result.remaining).toEqual(queue);
  });
});

describe("storage", () => {
  beforeEach(() => AsyncStorage.clear());

  it("keeps one list per account", async () => {
    await saveQueue("1", [item("r-aaaaaaaa")]);
    expect(await loadQueue("1")).toHaveLength(1);
    expect(await loadQueue("2")).toEqual([]);
    expect(await loadQueue(null)).toEqual([]);
  });

  it("removes the key when the list is empty", async () => {
    await saveQueue("1", [item("r-aaaaaaaa")]);
    await saveQueue("1", []);
    expect(await AsyncStorage.getItem("pendingRecords:1")).toBeNull();
  });

  it("reads damaged data as empty", async () => {
    await AsyncStorage.setItem("pendingRecords:1", "{oops");
    expect(await loadQueue("1")).toEqual([]);
    await AsyncStorage.setItem("pendingRecords:1", JSON.stringify([{ nope: true }]));
    expect(await loadQueue("1")).toEqual([]);
  });
});
