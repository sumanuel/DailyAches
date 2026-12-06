import React from "react";
import { StyleSheet, View } from "react-native";
import { Text, useTheme as usePaperTheme } from "react-native-paper";

// The gala as one picture: this view is what gets shared, so it carries its own
// background, title and signature. `collapsable={false}` keeps it capturable on
// Android.
const AwardsCard = React.forwardRef(({ awards, rangeLabel }, ref) => {
  const { colors } = usePaperTheme();

  return (
    <View ref={ref} collapsable={false} style={[styles.card, { backgroundColor: colors.surface }]}>
      <View style={[styles.header, { backgroundColor: colors.accentSun }]}>
        <Text style={styles.headerEmoji}>🏆</Text>
        <Text
          variant="headlineSmall"
          accessibilityRole="header"
          style={[styles.title, { color: colors.onSurface }]}
        >
          Premios del Ay
        </Text>
        <Text style={{ color: colors.onSurface }}>{rangeLabel}</Text>
      </View>

      {awards.map((award) => (
        <View key={award.id} style={[styles.award, { backgroundColor: colors.surfaceVariant }]}>
          <Text style={styles.emoji}>{award.emoji}</Text>
          <View style={styles.copy}>
            <Text style={[styles.category, { color: colors.primary }]}>{award.title}</Text>
            <Text variant="titleMedium" style={[styles.winner, { color: colors.onSurface }]}>
              {award.winner}
            </Text>
            <Text style={[styles.reason, { color: colors.onSurfaceVariant }]}>
              {award.reason}
            </Text>
          </View>
        </View>
      ))}

      <Text style={[styles.signature, { color: colors.onSurfaceVariant }]}>
        DailyAches · jurado nada imparcial
      </Text>
    </View>
  );
});
AwardsCard.displayName = "AwardsCard";

const styles = StyleSheet.create({
  card: { borderRadius: 24, padding: 12, gap: 8 },
  header: { borderRadius: 18, alignItems: "center", paddingVertical: 14, gap: 2 },
  headerEmoji: { fontSize: 34, lineHeight: 44 },
  title: { fontWeight: "900" },
  award: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 16, padding: 12 },
  emoji: { fontSize: 28, lineHeight: 36 },
  copy: { flex: 1, gap: 2 },
  category: { fontSize: 12, fontWeight: "800" },
  winner: { fontWeight: "800" },
  reason: { fontSize: 13, lineHeight: 18 },
  signature: { textAlign: "center", fontSize: 11, paddingTop: 2 },
});

export default AwardsCard;
