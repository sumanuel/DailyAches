import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { lightColors } from "../constants/palettes";
import { recordError } from "../utils/errorLog";

// If a screen fails while drawing, show this instead of closing the app, and
// keep a note of what happened. It uses plain React Native and the light
// palette on purpose: the theme or Paper may be what failed.
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    recordError(error, "render");
  }

  retry = () => this.setState({ failed: false });

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <View style={styles.screen}>
        <Text style={styles.icon}>🤕</Text>
        <Text style={styles.title} accessibilityRole="header">
          A la app le dio un achaque
        </Text>
        <Text style={styles.text}>
          Algo falló al mostrar esta pantalla. Tus registros guardados siguen ahí.
        </Text>
        <Pressable
          style={styles.button}
          onPress={this.retry}
          accessibilityRole="button"
          accessibilityLabel="Intentar de nuevo"
        >
          <Text style={styles.buttonText}>Intentar de nuevo</Text>
        </Pressable>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    gap: 12,
    backgroundColor: lightColors.background,
  },
  icon: { fontSize: 64 },
  title: {
    fontSize: 22,
    fontWeight: "800",
    textAlign: "center",
    color: lightColors.onSurface,
  },
  text: { fontSize: 15, textAlign: "center", color: lightColors.onSurfaceVariant },
  button: {
    marginTop: 8,
    minHeight: 48,
    justifyContent: "center",
    paddingHorizontal: 28,
    borderRadius: 16,
    backgroundColor: lightColors.primary,
  },
  buttonText: { color: lightColors.onPrimary, fontWeight: "700", fontSize: 16 },
});

export default ErrorBoundary;
