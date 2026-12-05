import AsyncStorage from "@react-native-async-storage/async-storage";

// A short log of crashes kept on the phone, so a failure on a real device can be
// looked at afterwards. Nothing is sent anywhere: the person can share it from
// Settings if they want to.

const STORAGE_KEY = "errorLog";
export const MAX_ENTRIES = 20;
const MAX_TEXT = 1500;

const clip = (value) => String(value || "").slice(0, MAX_TEXT);

export const makeEntry = (error, where, now = new Date()) => ({
  at: now.toISOString(),
  where: String(where || "app"),
  message: clip(error?.message || error),
  stack: clip(error?.stack),
});

// Newest first, never more than MAX_ENTRIES.
export const addEntry = (entries, entry) => [entry, ...(entries || [])].slice(0, MAX_ENTRIES);

export const formatLog = (entries) =>
  (entries || [])
    .map((e) => `${e.at} [${e.where}] ${e.message}${e.stack ? `\n${e.stack}` : ""}`)
    .join("\n\n");

export const getErrorLog = async () => {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

// Never throws: logging a failure must not cause another one.
export const recordError = async (error, where) => {
  try {
    const next = addEntry(await getErrorLog(), makeEntry(error, where));
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage unavailable: nothing else to do.
  }
};

export const clearErrorLog = async () => {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch {
    // Same: nothing else to do.
  }
};

// Records errors thrown outside rendering (timers, handlers) on a phone, and
// then lets the previous handler do what it did. Safe to call once at start.
let installed = false;
export const installGlobalErrorLogger = (errorUtils = global.ErrorUtils) => {
  if (installed || !errorUtils?.setGlobalHandler) return false;
  installed = true;
  const previous = errorUtils.getGlobalHandler?.();
  errorUtils.setGlobalHandler((error, isFatal) => {
    recordError(error, isFatal ? "fatal" : "global");
    previous?.(error, isFatal);
  });
  return true;
};
