import AsyncStorage from "@react-native-async-storage/async-storage";

// Which little animations the person wants, saved on this device.
// `effects`: confetti, hearts and faces. `ambient`: the reaction to the day
// that appears by itself now and then (only makes sense with effects on).

const STORAGE_KEY = "animationSettings";

export const DEFAULT_ANIMATIONS = { effects: true, ambient: true };

export const normalizeAnimations = (value) => ({
  effects: value?.effects !== false,
  ambient: value?.ambient !== false,
});

export const loadAnimations = async () => {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return normalizeAnimations(raw ? JSON.parse(raw) : null);
  } catch {
    return DEFAULT_ANIMATIONS;
  }
};

export const saveAnimations = async (settings) => {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(normalizeAnimations(settings)));
  } catch {
    // Not saved: the choice still holds until the app closes.
  }
};
