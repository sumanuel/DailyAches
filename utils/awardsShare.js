import { Platform, Share } from "react-native";

export const SHARE_FAILED_MESSAGE = "No se pudo compartir. Inténtalo de nuevo.";

// The capture and sharing modules are native: they are loaded when sharing
// starts, so a build that lacks one cannot crash the app at start-up.
const loadNativeModules = () => {
  try {
    return {
      captureRef: require("react-native-view-shot").captureRef,
      Sharing: require("expo-sharing"),
    };
  } catch (error) {
    console.warn("Image sharing is not available:", error?.message);
    return null;
  }
};

const shareImage = async (viewRef) => {
  if (Platform.OS === "web") return false;
  try {
    const native = loadNativeModules();
    if (!native || !(await native.Sharing.isAvailableAsync())) return false;
    const uri = await native.captureRef(viewRef, { format: "png", result: "tmpfile" });
    await native.Sharing.shareAsync(uri, {
      mimeType: "image/png",
      UTI: "public.png",
      dialogTitle: "Compartir los Premios del Ay",
    });
    return true;
  } catch (error) {
    console.warn("Could not share the image:", error?.message);
    return false;
  }
};

// Shares the card as a picture; where that cannot be done, the same in words.
// Returns { success, error } with the error ready to show.
export const shareAwards = async (viewRef, text) => {
  if (await shareImage(viewRef)) return { success: true };
  try {
    await Share.share({ message: text });
    return { success: true };
  } catch {
    return { success: false, error: SHARE_FAILED_MESSAGE };
  }
};
