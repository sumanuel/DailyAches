const load = () => {
  jest.resetModules();
  const storage = require("@react-native-async-storage/async-storage");
  return {
    log: require("../errorLog"),
    settings: require("../animationSettings"),
    AsyncStorage: storage.default || storage,
  };
};

describe("error log", () => {
  it("keeps the newest first and drops the oldest", () => {
    const { log } = load();
    let list = [];
    for (let i = 0; i < log.MAX_ENTRIES + 5; i += 1) {
      list = log.addEntry(list, { message: String(i) });
    }
    expect(list).toHaveLength(log.MAX_ENTRIES);
    expect(list[0].message).toBe(String(log.MAX_ENTRIES + 4));
  });

  it("clips long texts and accepts a thrown string", () => {
    const { log } = load();
    const entry = log.makeEntry("x".repeat(5000), "render", new Date("2026-12-05T10:00:00Z"));
    expect(entry.at).toBe("2026-12-05T10:00:00.000Z");
    expect(entry.message.length).toBe(1500);
    expect(entry.stack).toBe("");
  });

  it("records, reads back, formats and clears", async () => {
    const { log, AsyncStorage } = load();
    await AsyncStorage.clear();
    await log.recordError(new Error("boom"), "render");
    const list = await log.getErrorLog();
    expect(list).toHaveLength(1);
    expect(log.formatLog(list)).toContain("[render] boom");
    await log.clearErrorLog();
    expect(await log.getErrorLog()).toEqual([]);
  });

  it("reads a damaged log as empty", async () => {
    const { log, AsyncStorage } = load();
    await AsyncStorage.setItem("errorLog", "{not json");
    expect(await log.getErrorLog()).toEqual([]);
  });

  it("chains the previous global handler, and installs only once", () => {
    const { log } = load();
    const previous = jest.fn();
    let handler;
    const errorUtils = {
      getGlobalHandler: () => previous,
      setGlobalHandler: (next) => {
        handler = next;
      },
    };
    expect(log.installGlobalErrorLogger(errorUtils)).toBe(true);
    expect(log.installGlobalErrorLogger(errorUtils)).toBe(false);
    const error = new Error("late");
    handler(error, true);
    expect(previous).toHaveBeenCalledWith(error, true);
  });

  it("does nothing where there is no global handler (web)", () => {
    expect(load().log.installGlobalErrorLogger(null)).toBe(false);
  });
});

describe("animation settings", () => {
  it("defaults to everything on", async () => {
    const { settings, AsyncStorage } = load();
    await AsyncStorage.clear();
    expect(await settings.loadAnimations()).toEqual({ effects: true, ambient: true });
  });

  it("remembers what was turned off", async () => {
    const { settings, AsyncStorage } = load();
    await AsyncStorage.clear();
    await settings.saveAnimations({ effects: true, ambient: false });
    expect(await settings.loadAnimations()).toEqual({ effects: true, ambient: false });
  });

  it("falls back to the defaults with damaged data", async () => {
    const { settings, AsyncStorage } = load();
    await AsyncStorage.setItem("animationSettings", "nope");
    expect(await settings.loadAnimations()).toEqual(settings.DEFAULT_ANIMATIONS);
  });
});
