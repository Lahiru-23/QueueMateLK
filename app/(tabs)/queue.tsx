import theme from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

export default function QueueScreen() {
  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <Text style={styles.heading}>My Queue</Text>
        <Text style={styles.subtitle}>
          Track your appointment in real time.
        </Text>

        <View style={styles.ticketCard}>
          <View style={styles.ticketHeader}>
            <Text style={styles.ticketLabel}>YOUR QUEUE TICKET</Text>
            <View style={styles.activeBadge}>
              <View style={styles.activeDot} />
              <Text style={styles.activeText}>Active</Text>
            </View>
          </View>

          <Text style={styles.queueNumber}>Q025</Text>
          <Text style={styles.ticketBusiness}>Lanka Medical Centre</Text>
          <Text style={styles.ticketService}>General Consultation</Text>

          <View style={styles.ticketDivider} />

          <View style={styles.queueStats}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>04</Text>
              <Text style={styles.statLabel}>People Ahead</Text>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statItem}>
              <Text style={styles.statNumber}>18 min</Text>
              <Text style={styles.statLabel}>Estimated Wait</Text>
            </View>
          </View>
        </View>

        <View style={styles.progressCard}>
          <Text style={styles.sectionTitle}>Queue Progress</Text>

          <View style={styles.progressHeader}>
            <Text style={styles.progressText}>
              Your turn is getting closer!
            </Text>
            <Text style={styles.progressPercent}>75%</Text>
          </View>

          <View style={styles.progressBackground}>
            <View style={styles.progressFill} />
          </View>

          <View style={styles.progressFooter}>
            <Text style={styles.progressSmall}>Queue started</Text>
            <Text style={styles.progressSmall}>Your turn</Text>
          </View>
        </View>

        <View style={styles.detailsCard}>
          <Text style={styles.sectionTitle}>Appointment Details</Text>

          <View style={styles.detailRow}>
            <Ionicons
              name="calendar-outline"
              size={19}
              color={theme.colors.primary}
            />
            <View style={styles.detailInfo}>
              <Text style={styles.detailLabel}>Date</Text>
              <Text style={styles.detailValue}>12 December 2026</Text>
            </View>
          </View>

          <View style={styles.detailRow}>
            <Ionicons
              name="time-outline"
              size={19}
              color={theme.colors.primary}
            />
            <View style={styles.detailInfo}>
              <Text style={styles.detailLabel}>Appointment Time</Text>
              <Text style={styles.detailValue}>10:30 AM</Text>
            </View>
          </View>

          <View style={styles.detailRow}>
            <Ionicons
              name="location-outline"
              size={19}
              color={theme.colors.primary}
            />
            <View style={styles.detailInfo}>
              <Text style={styles.detailLabel}>Location</Text>
              <Text style={styles.detailValue}>Colombo 03</Text>
            </View>
          </View>
        </View>

        <Pressable style={styles.directionButton}>
          <Ionicons
            name="navigate-outline"
            size={19}
            color={theme.colors.white}
          />
          <Text style={styles.directionButtonText}>Get Directions</Text>
        </Pressable>

        <View style={styles.notice}>
          <Ionicons
            name="information-circle-outline"
            size={20}
            color={theme.colors.primary}
          />
          <Text style={styles.noticeText}>
            Queue position and waiting time are sample values for this UI.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    padding: 20,
    paddingTop: 25,
  },
  heading: {
    fontSize: 26,
    fontWeight: "800",
    color: theme.colors.text,
  },
  subtitle: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginTop: 7,
    marginBottom: 25,
  },
  ticketCard: {
    backgroundColor: theme.colors.primary,
    borderRadius: 22,
    padding: 22,
  },
  ticketHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  ticketLabel: {
    color: "#DBEAFE",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
  },
  activeBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  activeDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: theme.colors.success,
  },
  activeText: {
    color: theme.colors.success,
    fontSize: 11,
    fontWeight: "700",
  },
  queueNumber: {
    fontSize: 48,
    fontWeight: "900",
    color: theme.colors.white,
    marginTop: 18,
  },
  ticketBusiness: {
    color: theme.colors.white,
    fontSize: 16,
    fontWeight: "700",
    marginTop: 4,
  },
  ticketService: {
    color: "#DBEAFE",
    fontSize: 13,
    marginTop: 5,
  },
  ticketDivider: {
    height: 1,
    backgroundColor: "#FFFFFF55",
    marginVertical: 22,
  },
  queueStats: {
    flexDirection: "row",
    alignItems: "center",
  },
  statItem: {
    flex: 1,
    alignItems: "center",
  },
  statNumber: {
    fontSize: 22,
    fontWeight: "800",
    color: theme.colors.white,
  },
  statLabel: {
    fontSize: 11,
    color: "#DBEAFE",
    marginTop: 6,
  },
  statDivider: {
    width: 1,
    height: 42,
    backgroundColor: "#FFFFFF55",
  },
  progressCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: 18,
    padding: 18,
    marginTop: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: theme.colors.text,
    marginBottom: 16,
  },
  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  progressText: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  progressPercent: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.colors.primary,
  },
  progressBackground: {
    height: 9,
    backgroundColor: "#E2E8F0",
    borderRadius: 10,
    overflow: "hidden",
  },
  progressFill: {
    width: "75%",
    height: "100%",
    backgroundColor: theme.colors.primary,
    borderRadius: 10,
  },
  progressFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 9,
  },
  progressSmall: {
    fontSize: 10,
    color: theme.colors.textSecondary,
  },
  detailsCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: 18,
    padding: 18,
    marginTop: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    marginBottom: 18,
  },
  detailInfo: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 11,
    color: theme.colors.textSecondary,
  },
  detailValue: {
    fontSize: 13,
    fontWeight: "600",
    color: theme.colors.text,
    marginTop: 4,
  },
  directionButton: {
    height: 52,
    backgroundColor: theme.colors.primary,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    marginTop: 20,
  },
  directionButtonText: {
    color: theme.colors.white,
    fontSize: 14,
    fontWeight: "700",
  },
  notice: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EAF1FF",
    padding: 13,
    borderRadius: 12,
    gap: 9,
    marginTop: 15,
  },
  noticeText: {
    flex: 1,
    fontSize: 11,
    color: theme.colors.text,
    lineHeight: 17,
  },
});
