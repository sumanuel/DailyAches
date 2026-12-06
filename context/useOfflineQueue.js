import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import RecordsService from "../utils/recordsService";
import { progressFromApi } from "../utils/serverProgress";
import { flushQueue, loadQueue, saveQueue } from "../utils/offlineQueue";

// While something is waiting, try again this often (and when the app comes back
// to the front). There is no connectivity module: a failed try is cheap.
export const RETRY_EVERY_MS = 30000;

// The records of this account that are waiting to be sent, and the sending.
export default function useOfflineQueue({ accountId, onSent }) {
  // The list is kept together with the account it belongs to, so a change of
  // account never shows or sends the previous one's records.
  const [state, setState] = useState({ accountId: null, queue: [] });
  const [flushNotice, setFlushNotice] = useState(null);
  const stateRef = useRef(state);
  const flushing = useRef(false);
  const noticeId = useRef(0);

  const queue = state.accountId === accountId ? state.queue : [];

  const store = useCallback(async (owner, next) => {
    await saveQueue(owner, next);
    stateRef.current = { accountId: owner, queue: next };
    setState(stateRef.current);
  }, []);

  useEffect(() => {
    let active = true;
    loadQueue(accountId).then((list) => {
      if (!active) return;
      stateRef.current = { accountId, queue: list };
      setState(stateRef.current);
    });
    return () => {
      active = false;
    };
  }, [accountId]);

  const current = useCallback(
    () => (stateRef.current.accountId === accountId ? stateRef.current.queue : []),
    [accountId],
  );

  const enqueue = useCallback(
    async (item) => {
      if (!accountId) throw new Error("No account to save the record for");
      await store(accountId, [...current(), item]);
    },
    [accountId, current, store],
  );

  const removePending = useCallback(
    async (clientId) => {
      await store(accountId, current().filter((item) => item.clientId !== clientId));
    },
    [accountId, current, store],
  );

  const flush = useCallback(async () => {
    const waiting = current();
    if (flushing.current || waiting.length === 0) return;
    flushing.current = true;
    try {
      const result = await flushQueue(waiting, (item) =>
        RecordsService.createRecord(item.data),
      );
      const done = new Set(
        [...result.sent, ...result.rejected].map(({ item }) => item.clientId),
      );
      if (done.size === 0) return;
      // Reload first, so a sent record never disappears from the lists.
      const last = result.sent[result.sent.length - 1];
      if (last) await onSent(progressFromApi(last.response.progress));
      await store(
        accountId,
        current().filter((item) => !done.has(item.clientId)),
      );
      noticeId.current += 1;
      setFlushNotice({
        id: noticeId.current,
        sent: result.sent.length,
        rejected: result.rejected.map(({ item, response }) => ({
          pain: item.pain,
          personName: item.personName,
          error: response?.error,
        })),
      });
    } catch (error) {
      console.error("Error sending pending records:", error);
    } finally {
      flushing.current = false;
    }
  }, [accountId, current, onSent, store]);

  const waiting = queue.length > 0;
  useEffect(() => {
    if (!waiting) return undefined;
    // The first try comes shortly after, so a queue found at start is sent.
    const first = setTimeout(flush, 2000);
    const timer = setInterval(flush, RETRY_EVERY_MS);
    const subscription = AppState.addEventListener("change", (next) => {
      if (next === "active") flush();
    });
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      subscription.remove();
    };
  }, [waiting, flush]);

  return { queue, enqueue, removePending, flush, flushNotice };
}
