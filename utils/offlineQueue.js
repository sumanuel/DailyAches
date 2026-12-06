import AsyncStorage from "@react-native-async-storage/async-storage";
import { insertRecordSorted } from "./recordFilters";

// Records saved without connection wait here, one list per account, until the
// API accepts them. Each carries a `client_id`, so sending one twice (a retry
// after a lost answer) never creates two records.

const keyFor = (accountId) => `pendingRecords:${accountId}`;

export const newClientId = (now = Date.now(), random = Math.random) =>
  `r-${now.toString(36)}-${random().toString(36).slice(2, 10).padEnd(8, "0")}`;

// True when it makes sense to try again later: no answer at all (no connection
// or timeout), a server error, too many requests or an expired session.
export const isRetryable = (response) => {
  const status = response?.status;
  return !status || status >= 500 || status === 429 || status === 401;
};

// A queued record as the screens show it. `pending` marks it as not sent yet.
export const toPendingRecord = (item) => ({
  id: `pending-${item.clientId}`,
  clientId: item.clientId,
  personId: String(item.data.person_id),
  painTypeId: String(item.data.pain_type_id),
  personName: item.personName,
  pain: item.pain,
  painLevel: item.data.pain_level,
  notes: item.data.notes || "",
  createdAt: item.data.created_at,
  pending: true,
});

export const makeQueueItem = (data, { personName, pain, clientId, now = new Date() }) => ({
  clientId,
  personName: personName || "",
  pain: pain || "",
  data: {
    ...data,
    client_id: clientId,
    // The moment it happened, not the moment it is finally sent.
    created_at: data.created_at || now.toISOString(),
  },
});

// Server records plus the ones still waiting, newest first.
export const mergePending = (records, queue) =>
  (queue || []).reduce(
    (list, item) => insertRecordSorted(list, toPendingRecord(item)),
    records || [],
  );

// Sends the queue in order. Stops at the first one that should be retried (still
// offline), and sets aside the ones the API refuses for good.
export const flushQueue = async (queue, send) => {
  const sent = [];
  const rejected = [];
  let index = 0;
  for (; index < queue.length; index += 1) {
    const item = queue[index];
    let response;
    try {
      response = await send(item);
    } catch {
      response = { success: false };
    }
    if (response?.success) sent.push({ item, response });
    else if (isRetryable(response)) break;
    else rejected.push({ item, response });
  }
  return { sent, rejected, remaining: queue.slice(index) };
};

export const loadQueue = async (accountId) => {
  if (!accountId) return [];
  try {
    const raw = await AsyncStorage.getItem(keyFor(accountId));
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter((item) => item?.clientId && item?.data) : [];
  } catch {
    return [];
  }
};

// Throws when the phone cannot store it: the caller must not claim it was saved.
export const saveQueue = async (accountId, queue) => {
  if (queue.length === 0) await AsyncStorage.removeItem(keyFor(accountId));
  else await AsyncStorage.setItem(keyFor(accountId), JSON.stringify(queue));
};
