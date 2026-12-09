import theme from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

const bookings = [
  {
    id: "BK001",
    business: "Lanka Medical Centre",
    service: "General Consultation",
    date: "12 December 2026",
    time: "10:30 AM",
    status: "Confirmed",
    icon: "medkit-outline" as const,
  },
  {
    id: "BK002",
    business: "Glow Beauty Salon",
    service: "Haircut",
    date: "15 December 2026",
    time: "02:00 PM",
    status: "Pending",
    icon: "cut-outline" as const,
  },
];

export default function BookingsScreen() {
  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <Text style={styles.heading}>My Bookings</Text>
        <Text style={styles.subtitle}>Manage your upcoming appointments.</Text>

        <View style={styles.filterRow}>
          <Pressable style={styles.activeFilter}>
            <Text style={styles.activeFilterText}>Upcoming</Text>
          </Pressable>

          <Pressable style={styles.inactiveFilter}>
            <Text style={styles.inactiveFilterText}>Completed</Text>
          </Pressable>

          <Pressable style={styles.inactiveFilter}>
            <Text style={styles.inactiveFilterText}>Cancelled</Text>
          </Pressable>
        </View>

        <Text style={styles.sectionTitle}>Upcoming Appointments</Text>

        {bookings.map((booking) => (
          <View key={booking.id} style={styles.bookingCard}>
            <View style={styles.cardTop}>
              <View style={styles.businessIcon}>
                <Ionicons
                  name={booking.icon}
                  size={25}
                  color={theme.colors.primary}
                />
              </View>

              <View style={styles.businessInfo}>
                <Text style={styles.businessName}>{booking.business}</Text>
                <Text style={styles.serviceName}>{booking.service}</Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.detailRow}>
              <Ionicons
                name="calendar-outline"
                size={17}
                color={theme.colors.textSecondary}
              />
              <Text style={styles.detailText}>{booking.date}</Text>
            </View>

            <View style={styles.detailRow}>
              <Ionicons
                name="time-outline"
                size={17}
                color={theme.colors.textSecondary}
              />
              <Text style={styles.detailText}>{booking.time}</Text>
            </View>

            <View style={styles.cardBottom}>
              <Text style={styles.bookingId}>ID: {booking.id}</Text>

              <View
                style={[
                  styles.statusBadge,
                  booking.status === "Confirmed"
                    ? styles.confirmedBadge
                    : styles.pendingBadge,
                ]}
              >
                <Text
                  style={[
                    styles.statusText,
                    booking.status === "Confirmed"
                      ? styles.confirmedText
                      : styles.pendingText,
                  ]}
                >
                  {booking.status}
                </Text>
              </View>
            </View>
          </View>
        ))}

        <View style={styles.infoBox}>
          <Ionicons
            name="information-circle-outline"
            size={20}
            color={theme.colors.primary}
          />
          <Text style={styles.infoText}>
            Your appointments will appear here after you make a booking.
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
  },
  filterRow: {
    flexDirection: "row",
    gap: 9,
    marginTop: 25,
    marginBottom: 25,
  },
  activeFilter: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 17,
    paddingVertical: 10,
    borderRadius: 20,
  },
  activeFilterText: {
    color: theme.colors.white,
    fontSize: 12,
    fontWeight: "700",
  },
  inactiveFilter: {
    backgroundColor: theme.colors.surface,
    paddingHorizontal: 17,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  inactiveFilterText: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    fontWeight: "600",
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: theme.colors.text,
    marginBottom: 15,
  },
  bookingCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: 16,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
  },
  businessIcon: {
    width: 52,
    height: 52,
    borderRadius: 15,
    backgroundColor: "#EAF1FF",
    alignItems: "center",
    justifyContent: "center",
  },
  businessInfo: {
    flex: 1,
  },
  businessName: {
    fontSize: 15,
    fontWeight: "700",
    color: theme.colors.text,
  },
  serviceName: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 5,
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginVertical: 15,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginBottom: 10,
  },
  detailText: {
    fontSize: 13,
    color: theme.colors.text,
  },
  cardBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 5,
  },
  bookingId: {
    fontSize: 11,
    color: theme.colors.textSecondary,
  },
  statusBadge: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
  },
  confirmedBadge: {
    backgroundColor: "#ECFDF3",
  },
  pendingBadge: {
    backgroundColor: "#FFF7E6",
  },
  statusText: {
    fontSize: 11,
    fontWeight: "700",
  },
  confirmedText: {
    color: theme.colors.success,
  },
  pendingText: {
    color: theme.colors.warning,
  },
  infoBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EAF1FF",
    padding: 13,
    borderRadius: 12,
    gap: 9,
    marginTop: 5,
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    color: theme.colors.text,
    lineHeight: 18,
  },
});
