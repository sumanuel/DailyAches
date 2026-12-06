import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import AuthService from "../utils/authService";
import { useAuth } from "./AuthContext";
import { UNKNOWN_ERROR } from "../utils/apiErrors";
import { toDateInput } from "../utils/validation";
import useRemoteData from "./useRemoteData";
import useOfflineQueue from "./useOfflineQueue";
import { isRetryable, mergePending, saveQueue } from "../utils/offlineQueue";
import {
  levels,
  getDefaultAchievements,
  mergeAchievements,
  defaultPainTypes,
  defaultProfile,
  computeLevel,
  getLevelMeta,
  getNextLevelRequirement,
  applyAutomaticAchievements,
  buildProgressState,
  isSameDay,
  getUserStorageKey,
} from "../utils/gamification";
import { withProgressEvent } from "../utils/progressEvents";
import ProgressService from "../utils/progressService";
import { applyServerProgress, pendingManualAchievements } from "../utils/serverProgress";

// Progress saved before it was kept per user lived under this single key.
const LEGACY_STORAGE_KEY = getUserStorageKey(null);
// Who was signed in last, to show their saved data when starting offline.
const LAST_ACCOUNT_KEY = "lastUserId";

const UserContext = createContext();

export const useUser = () => useContext(UserContext);

const getInitialUser = () => ({
  points: 0,
  level: 1,
  recordsCount: 0,
  achievements: getDefaultAchievements(),
  profile: defaultProfile,
  people: [],
  painTypes: defaultPainTypes,
  records: [],
});

export const UserProvider = ({ children }) => {
  const [user, setUser] = useState(getInitialUser);
  const [hydrated, setHydrated] = useState(false);
  const wasAuthenticated = useRef(false);
  const [accountId, setAccountId] = useState(null);
  // Where this session's progress is saved: one key per user, so a second
  // account on the same device does not inherit the first one's points.
  const storageKeyRef = useRef(LEGACY_STORAGE_KEY);
  const auth = useAuth();

  const loadUserData = useCallback(async (userId) => {
    try {
      const key = getUserStorageKey(userId);
      storageKeyRef.current = key;
      let data = await AsyncStorage.getItem(key);
      if (!data && userId) {
        // One-time move of progress saved before it was kept per user.
        const legacy = await AsyncStorage.getItem(LEGACY_STORAGE_KEY);
        if (legacy) {
          data = legacy;
          await AsyncStorage.setItem(key, legacy);
          await AsyncStorage.removeItem(LEGACY_STORAGE_KEY);
        }
      }
      if (data) {
        const parsed = JSON.parse(data);
        const loaded = {
          points: typeof parsed.points === "number" ? parsed.points : 0,
          level:
            typeof parsed.level === "number"
              ? parsed.level
              : computeLevel(
                  typeof parsed.points === "number" ? parsed.points : 0,
                ),
          recordsCount:
            typeof parsed.recordsCount === "number" ? parsed.recordsCount : 0,
          achievements: mergeAchievements(parsed.achievements),
          profile: parsed.profile
            ? { ...defaultProfile, ...parsed.profile }
            : defaultProfile,
          people: Array.isArray(parsed.people) ? parsed.people : [],
          painTypes: Array.isArray(parsed.painTypes)
            ? parsed.painTypes.map((p) =>
                typeof p === "string" ? { name: p, image: null } : p,
              )
            : defaultPainTypes,
          records: Array.isArray(parsed.records) ? parsed.records : [],
        };
        setUser(loaded);
        return loaded;
      }
    } catch (error) {
      console.error("Error loading user data:", error);
    }
    return undefined;
  }, []);

  // Stable: it only reads a ref, and useRemoteData depends on it.
  const saveUserData = useCallback(async (userData) => {
    try {
      // progressEvent is a one-off celebration, not part of the saved account.
      const persisted = { ...userData };
      delete persisted.progressEvent;
      await AsyncStorage.setItem(
        storageKeyRef.current,
        JSON.stringify(persisted),
      );
    } catch (error) {
      console.error("Error saving user data:", error);
    }
  }, []);

  // Puts the server's progress in the state. `celebrate` also stamps the
  // banner event (a record was saved, an achievement unlocked); a plain sync
  // on login stays quiet.
  const applyProgress = useCallback(
    (progress, { celebrate = false } = {}) => {
      setUser((prevUser) => {
        const synced = applyServerProgress(prevUser, progress);
        const newUser = celebrate ? withProgressEvent(prevUser, synced) : synced;
        saveUserData(newUser);
        return newUser;
      });
    },
    [saveUserData],
  );

  // Reads the progress the server keeps. Achievements only this device had
  // (sharing, from before the server kept them) are claimed first. Returns
  // false when the server could not be reached: the local progress stays.
  const loadProgressFromAPI = useCallback(
    async (localAchievements) => {
      try {
        let response = await ProgressService.getProgress();
        if (!response.success) return false;
        const pending = pendingManualAchievements(
          localAchievements,
          response.progress,
        );
        for (const id of pending) {
          const claimed = await ProgressService.claimAchievement(id);
          if (claimed.success) response = claimed;
        }
        applyProgress(response.progress);
        return true;
      } catch (error) {
        console.error("Error loading progress from API:", error);
        return false;
      }
    },
    [applyProgress],
  );

  const addPoints = (points) => {
    setUser((prevUser) => {
      const automatic = applyAutomaticAchievements({
        achievements: prevUser.achievements,
        recordsCount: prevUser.recordsCount,
        points: prevUser.points + points,
      });
      const newUser = withProgressEvent(prevUser, {
        ...prevUser,
        achievements: automatic.achievements,
        points: automatic.points,
        level: automatic.level,
      });
      saveUserData(newUser);
      return newUser;
    });
  };

  const incrementRecords = (basePoints = 0) => {
    setUser((prevUser) => {
      const newUser = withProgressEvent(
        prevUser,
        buildProgressState(prevUser, { recordsAdded: 1, basePoints }),
      );
      saveUserData(newUser);
      return newUser;
    });
  };

  const unlockAchievement = async (id) => {
    if (auth.isAuthenticated) {
      const response = await ProgressService.claimAchievement(id);
      if (response.success) {
        applyProgress(response.progress, { celebrate: true });
        return;
      }
      // No answer from the server: it is kept on this device and claimed at
      // the next login.
    }
    setUser((prevUser) => {
      let pointsDelta = 0;
      const newAchievements = prevUser.achievements.map((ach) => {
        if (ach.id !== id) return ach;
        if (ach.unlocked) return ach;
        pointsDelta += ach.points;
        return { ...ach, unlocked: true };
      });
      const automatic = applyAutomaticAchievements({
        achievements: newAchievements,
        recordsCount: prevUser.recordsCount,
        points: prevUser.points + pointsDelta,
      });
      const newUser = withProgressEvent(prevUser, {
        ...prevUser,
        achievements: automatic.achievements,
        points: automatic.points,
        level: automatic.level,
      });
      saveUserData(newUser);
      return newUser;
    });
  };

  // Returns { success, error }; the profile only changes when the API accepts it.
  const updateProfile = async (partial) => {
    try {
      const response = await AuthService.updateProfile(partial);
      if (!response.success) {
        return { success: false, error: response.error };
      }
      setUser((prevUser) => {
        const newUser = {
          ...prevUser,
          profile: {
            ...prevUser.profile,
            name: response.user.name ?? prevUser.profile.name,
            email: response.user.email || prevUser.profile.email,
            phone: response.user.phone ?? "",
            birth_date: toDateInput(response.user.birth_date),
          },
        };
        saveUserData(newUser);
        return newUser;
      });
      return { success: true };
    } catch (error) {
      console.error("Error updating profile:", error);
      return { success: false, error: UNKNOWN_ERROR };
    }
  };

  // Set below, once the queue exists: saving a record may need to queue it.
  const enqueueRef = useRef(null);

  const {
    loadPeopleFromAPI,
    loadPainTypesFromAPI,
    loadRecordsFromAPI,
    ...remoteActions
  } = useRemoteData({
    user,
    setUser,
    saveUserData,
    incrementRecords,
    applyProgress,
    enqueueRef,
  });

  // After pending records are accepted: fetch them and show the new progress.
  const onQueueSent = useCallback(
    async (progress) => {
      await loadRecordsFromAPI();
      if (progress) applyProgress(progress, { celebrate: true });
    },
    [loadRecordsFromAPI, applyProgress],
  );

  const offline = useOfflineQueue({ accountId, onSent: onQueueSent });
  useEffect(() => {
    enqueueRef.current = offline.enqueue;
  }, [offline.enqueue]);

  // What the screens see: the records of the server plus the ones waiting.
  const visibleUser = useMemo(
    () =>
      offline.queue.length === 0
        ? user
        : { ...user, records: mergePending(user.records, offline.queue) },
    [user, offline.queue],
  );

  // A record still waiting is only on this phone: it is removed right away.
  const scheduleDeleteRecord = (record) =>
    record.pending
      ? offline.removePending(record.clientId)
      : remoteActions.scheduleDeleteRecord(record);

  const loadUserProfile = useCallback(async () => {
    try {
      const response = await AuthService.getCurrentUser();
      if (response.success && response.user) {
        // Load local data and merge with API user data
        setAccountId(String(response.user.id));
        AsyncStorage.setItem(LAST_ACCOUNT_KEY, String(response.user.id)).catch(() => {});
        const localData = await loadUserData(response.user.id);
        setUser((prevUser) => ({
          ...prevUser,
          profile: {
            name: response.user.name || prevUser.profile.name,
            email: response.user.email || prevUser.profile.email,
            phone: response.user.phone || prevUser.profile.phone,
            birth_date:
              toDateInput(response.user.birth_date) || prevUser.profile.birth_date,
          },
        }));
        // Load API data
        await loadPeopleFromAPI();
        await loadPainTypesFromAPI();
        // Counting the records here first keeps a sensible progress if the
        // server cannot answer; its own progress then replaces it.
        await loadRecordsFromAPI({ reconcile: true });
        await loadProgressFromAPI(localData?.achievements);
      } else if (isRetryable(response)) {
        // Started without connection: show what this phone saved for the
        // last account, and let the screens offer to retry.
        const lastId = await AsyncStorage.getItem(LAST_ACCOUNT_KEY);
        if (!lastId) return;
        setAccountId(lastId);
        await loadUserData(lastId);
        await Promise.all([
          loadPeopleFromAPI(),
          loadPainTypesFromAPI(),
          loadRecordsFromAPI(),
        ]);
      }
    } catch (error) {
      console.error("Error loading user profile:", error);
    }
  }, [
    loadUserData,
    loadPeopleFromAPI,
    loadPainTypesFromAPI,
    loadRecordsFromAPI,
    loadProgressFromAPI,
  ]);

  // Hydrate state whenever the session changes: remote data when logged in,
  // local data when not, and a reset right after logging out.
  useEffect(() => {
    if (auth.authLoading) return;
    let active = true;
    (async () => {
      if (auth.isAuthenticated) {
        wasAuthenticated.current = true;
        await loadUserProfile();
      } else if (wasAuthenticated.current) {
        wasAuthenticated.current = false;
        storageKeyRef.current = LEGACY_STORAGE_KEY;
        setAccountId(null);
        setUser(getInitialUser());
      } else {
        await loadUserData();
      }
      if (active) setHydrated(true);
    })();
    return () => {
      active = false;
    };
  }, [auth.isAuthenticated, auth.authLoading, loadUserData, loadUserProfile]);

  const getLevelProgress = () => {
    const next = getNextLevelRequirement(user.level);
    if (!next) return { progress: 1, nextLevel: null, remaining: 0 };
    const currentReq =
      levels.find((l) => l.level === user.level)?.pointsRequired ?? 0;
    const span = next.pointsRequired - currentReq;
    const progress =
      span <= 0 ? 1 : Math.min(1, (user.points - currentReq) / span);
    const remaining = Math.max(0, next.pointsRequired - user.points);
    return { progress, nextLevel: next.level, remaining };
  };

  const getTodayRecords = useCallback(() => {
    const today = new Date();
    return visibleUser.records.filter((r) => {
      const d = new Date(r.createdAt);
      return isSameDay(d, today);
    });
  }, [visibleUser.records]);

  // Also forgets this account's data on the device: nothing of it should stay
  // behind once the account no longer exists.
  const deleteAccount = async (password) => {
    const storageKey = storageKeyRef.current;
    const result = await auth.deleteAccount(password);
    if (result.success) {
      AsyncStorage.removeItem(storageKey).catch((error) =>
        console.error("Error clearing user data:", error),
      );
      if (accountId) saveQueue(accountId, []).catch(() => {});
      AsyncStorage.removeItem(LAST_ACCOUNT_KEY).catch(() => {});
    }
    return result;
  };

  return (
    <UserContext.Provider
      value={{
        user: visibleUser,
        isAuthenticated: auth.isAuthenticated,
        authLoading: auth.authLoading || !hydrated,
        login: auth.login,
        register: auth.register,
        logout: auth.logout,
        changePassword: AuthService.changePassword.bind(AuthService),
        deleteAccount,
        addPoints,
        incrementRecords,
        unlockAchievement,
        updateProfile,
        ...remoteActions,
        scheduleDeleteRecord,
        flushNotice: offline.flushNotice,
        loadPeopleFromAPI,
        loadPainTypesFromAPI,
        loadRecordsFromAPI,
        getLevelProgress,
        getLevelMeta,
        levels,
        getTodayRecords,
      }}
    >
      {children}
    </UserContext.Provider>
  );
};
