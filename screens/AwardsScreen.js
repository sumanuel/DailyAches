import React, { useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Chip } from "react-native-paper";
import AppScreen from "../components/AppScreen";
import AwardsCard from "../components/AwardsCard";
import EmptyState from "../components/EmptyState";
import LoadStatusNotice from "../components/LoadStatusNotice";
import { useUser } from "../context/UserContext";
import { buildAwardsShareText, getWeeklyAwards } from "../utils/awards";
import { shareAwards } from "../utils/awardsShare";
import { showMessage } from "../utils/confirm";
import { SHARE_ACHIEVEMENT_ID } from "../utils/gamification";

const WEEKS = [
  { offset: 0, label: "Esta semana" },
  { offset: -1, label: "Semana pasada" },
];

const AwardsScreen = ({ navigation }) => {
  const { user, loadPeopleFromAPI, loadRecordsFromAPI, remoteStatus, unlockAchievement } =
    useUser();
  const [offset, setOffset] = useState(0);
  const [sharing, setSharing] = useState(false);
  const cardRef = useRef(null);

  useEffect(() => {
    loadPeopleFromAPI();
    loadRecordsFromAPI();
  }, [loadPeopleFromAPI, loadRecordsFromAPI]);

  const gala = useMemo(
    () => getWeeklyAwards(user.records, user.people, offset),
    [user.records, user.people, offset],
  );

  const handleShare = async () => {
    setSharing(true);
    const result = await shareAwards(cardRef, buildAwardsShareText(gala));
    setSharing(false);
    if (result.success) unlockAchievement(SHARE_ACHIEVEMENT_ID);
    else showMessage("No se pudo compartir", result.error);
  };

  return (
    <AppScreen>
      <LoadStatusNotice
        sources={[
          {
            status: remoteStatus.records,
            hasData: (user.records || []).length > 0,
            label: "los registros",
            onRetry: loadRecordsFromAPI,
          },
          {
            status: remoteStatus.people,
            hasData: (user.people || []).length > 0,
            label: "las personas",
            onRetry: loadPeopleFromAPI,
          },
        ]}
      />

      <View style={styles.weeks}>
        {WEEKS.map((week) => (
          <Chip
            key={week.offset}
            selected={offset === week.offset}
            showSelectedOverlay
            onPress={() => setOffset(week.offset)}
          >
            {week.label}
          </Chip>
        ))}
      </View>

      {gala.count === 0 ? (
        <EmptyState
          illustration="Zen.png"
          title="Gala cancelada"
          description="Nadie se quejó en esa semana: no hay a quién premiar."
          actionLabel="Anotar un achaque"
          onAction={() => navigation.getParent()?.navigate("Registro")}
        />
      ) : (
        <>
          <AwardsCard ref={cardRef} awards={gala.awards} rangeLabel={gala.range.label} />
          <Button
            mode="contained"
            icon="share-variant-outline"
            loading={sharing}
            disabled={sharing}
            onPress={handleShare}
            style={styles.share}
          >
            Compartir los premios
          </Button>
        </>
      )}
    </AppScreen>
  );
};

const styles = StyleSheet.create({
  weeks: { flexDirection: "row", gap: 8, marginBottom: 12 },
  share: { marginTop: 14 },
});

export default AwardsScreen;
