import { useCallback, useState } from "react";

import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";

import theme from "@/constants/theme";
import {
  deleteAppointment,
  getAppointments,
  updateAppointment,
} from "@/services/appointmentService";

type Booking = {
  id: string;
  business: string;
  service: string;
  date: string;
  time: string;
  status: string;
};

export default function BookingsScreen() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<
    "Upcoming" | "Completed" | "Cancelled"
  >("Upcoming");

  const loadBookings = async () => {
    try {
      setLoading(true);

      const data = await getAppointments();

      setBookings(data as Booking[]);
    } catch (error) {
      console.error("Load bookings error:", error);

      Alert.alert("Error", "Unable to load your appointments.");
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadBookings();
    }, []),
  );

  const handleDelete = (booking: Booking) => {
    Alert.alert(
      "Delete Appointment",
      `Are you sure you want to delete your appointment at ${booking.business}?`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteAppointment(booking.id);

              setBookings((currentBookings) =>
                currentBookings.filter((item) => item.id !== booking.id),
              );

              Alert.alert("Deleted", "Appointment deleted successfully.");
            } catch (error) {
              console.error("Delete error:", error);

              Alert.alert("Error", "Unable to delete this appointment.");
            }
          },
        },
      ],
    );
  };

  const handleStatusUpdate = async (booking: Booking) => {
    try {
      await updateAppointment(booking.id, {
        status: "Cancelled",
      });

      setBookings((currentBookings) =>
        currentBookings.map((item) =>
          item.id === booking.id ? { ...item, status: "Cancelled" } : item,
        ),
      );

      Alert.alert(
        "Appointment Cancelled",
        "Your appointment status has been updated.",
      );
    } catch (error) {
      console.error("Status update error:", error);

      Alert.alert("Error", "Unable to update appointment status.");
    }
  };

  const handleComplete = async (booking: Booking) => {
    Alert.alert(
      "Complete Appointment",
      "Are you sure you want to mark this appointment as completed?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Complete",
          onPress: async () => {
            try {
              await updateAppointment(booking.id, {
                status: "Completed",
              });

              setBookings((currentBookings) =>
                currentBookings.map((item) =>
                  item.id === booking.id
                    ? { ...item, status: "Completed" }
                    : item,
                ),
              );

              Alert.alert(
                "Completed",
                "Appointment marked as completed successfully.",
              );
            } catch (error) {
              console.error("Complete appointment error:", error);

              Alert.alert("Error", "Unable to complete this appointment.");
            }
          },
        },
      ],
    );
  };

  const handleEdit = (booking: Booking) => {
    router.push({
      pathname: "/book-appointment",
      params: {
        id: booking.id,
        business: booking.business,
        service: booking.service,
        date: booking.date,
        time: booking.time,
      },
    });
  };
  const filteredBookings = bookings.filter((booking) => {
    if (activeFilter === "Upcoming") {
      return booking.status === "Pending" || booking.status === "Confirmed";
    }

    if (activeFilter === "Completed") {
      return booking.status === "Completed";
    }

    if (activeFilter === "Cancelled") {
      return booking.status === "Cancelled";
    }

    return true;
  });
  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <Text style={styles.heading}>My Bookings</Text>

        <Text style={styles.subtitle}>Manage your upcoming appointments.</Text>

        <View style={styles.filterRow}>
          <Pressable
            style={
              activeFilter === "Upcoming"
                ? styles.activeFilter
                : styles.inactiveFilter
            }
            onPress={() => setActiveFilter("Upcoming")}
          >
            <Text
              style={
                activeFilter === "Upcoming"
                  ? styles.activeFilterText
                  : styles.inactiveFilterText
              }
            >
              Upcoming
            </Text>
          </Pressable>

          <Pressable
            style={
              activeFilter === "Completed"
                ? styles.activeFilter
                : styles.inactiveFilter
            }
            onPress={() => setActiveFilter("Completed")}
          >
            <Text
              style={
                activeFilter === "Completed"
                  ? styles.activeFilterText
                  : styles.inactiveFilterText
              }
            >
              Completed
            </Text>
          </Pressable>

          <Pressable
            style={
              activeFilter === "Cancelled"
                ? styles.activeFilter
                : styles.inactiveFilter
            }
            onPress={() => setActiveFilter("Cancelled")}
          >
            <Text
              style={
                activeFilter === "Cancelled"
                  ? styles.activeFilterText
                  : styles.inactiveFilterText
              }
            >
              Cancelled
            </Text>
          </Pressable>
        </View>

        <Text style={styles.sectionTitle}>My Appointments</Text>

        {loading ? (
          <ActivityIndicator
            size="large"
            color={theme.colors.primary}
            style={styles.loader}
          />
        ) : filteredBookings.length === 0 ? (
          <View style={styles.infoBox}>
            <Ionicons
              name="information-circle-outline"
              size={20}
              color={theme.colors.primary}
            />

            <Text style={styles.infoText}>
              No appointments yet. Your bookings will appear here after you make
              a booking.
            </Text>
          </View>
        ) : (
          filteredBookings.map((booking) => (
            <View key={booking.id} style={styles.bookingCard}>
              <View style={styles.cardTop}>
                <View style={styles.businessIcon}>
                  <Ionicons
                    name="calendar-outline"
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
                      : booking.status === "Cancelled"
                        ? styles.cancelledBadge
                        : booking.status === "Completed"
                          ? styles.completedBadge
                          : styles.pendingBadge,
                  ]}
                >
                  <Text
                    style={[
                      styles.statusText,
                      booking.status === "Confirmed"
                        ? styles.confirmedText
                        : booking.status === "Cancelled"
                          ? styles.cancelledText
                          : booking.status === "Completed"
                            ? styles.completedText
                            : styles.pendingText,
                    ]}
                  >
                    {booking.status}
                  </Text>
                </View>
              </View>

              <View style={styles.actionRow}>
                <Pressable
                  style={styles.editButton}
                  onPress={() => handleEdit(booking)}
                >
                  <Ionicons
                    name="create-outline"
                    size={17}
                    color={theme.colors.primary}
                  />
                  <Text style={styles.editText}>Edit</Text>
                </Pressable>

                {booking.status !== "Cancelled" &&
                  booking.status !== "Completed" && (
                    <Pressable
                      style={styles.cancelButton}
                      onPress={() => handleStatusUpdate(booking)}
                    >
                      <Ionicons
                        name="close-circle-outline"
                        size={17}
                        color={theme.colors.warning}
                      />
                      <Text style={styles.cancelText}>Cancel</Text>
                    </Pressable>
                  )}
                {booking.status !== "Cancelled" &&
                  booking.status !== "Completed" && (
                    <Pressable
                      style={styles.completeButton}
                      onPress={() => handleComplete(booking)}
                    >
                      <Ionicons
                        name="checkmark-circle-outline"
                        size={17}
                        color={theme.colors.success}
                      />
                      <Text style={styles.completeText}>Complete</Text>
                    </Pressable>
                  )}
                <Pressable
                  style={styles.deleteButton}
                  onPress={() => handleDelete(booking)}
                >
                  <Ionicons
                    name="trash-outline"
                    size={17}
                    color={theme.colors.error}
                  />
                  <Text style={styles.deleteText}>Delete</Text>
                </Pressable>
              </View>
            </View>
          ))
        )}

        {!loading && (
          <Pressable style={styles.refreshButton} onPress={loadBookings}>
            <Ionicons
              name="refresh-outline"
              size={17}
              color={theme.colors.primary}
            />

            <Text style={styles.refreshText}>Refresh Bookings</Text>
          </Pressable>
        )}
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
    paddingBottom: 35,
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

  loader: {
    marginTop: 30,
    marginBottom: 30,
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

  cancelledBadge: {
    backgroundColor: "#FEF2F2",
  },

  completedBadge: {
    backgroundColor: "#EAF1FF",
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

  cancelledText: {
    color: theme.colors.error,
  },

  completedText: {
    color: theme.colors.primary,
  },

  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 16,
    paddingTop: 13,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },

  editButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: "#EAF1FF",
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 9,
  },

  editText: {
    color: theme.colors.primary,
    fontSize: 12,
    fontWeight: "700",
  },

  cancelButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: "#FFF7E6",
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 9,
  },

  cancelText: {
    color: theme.colors.warning,
    fontSize: 12,
    fontWeight: "700",
  },

  completeButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: "#ECFDF3",
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 9,
  },

  completeText: {
    color: theme.colors.success,
    fontSize: 12,
    fontWeight: "700",
  },

  deleteButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: "#FEF2F2",
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 9,
  },

  deleteText: {
    color: theme.colors.error,
    fontSize: 12,
    fontWeight: "700",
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

  refreshButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 13,
    marginTop: 10,
  },

  refreshText: {
    color: theme.colors.primary,
    fontSize: 13,
    fontWeight: "700",
  },
});
