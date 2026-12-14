import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import theme from "@/constants/theme";
import {
  deleteAppointment,
  getAppointments,
  updateAppointment,
} from "@/services/appointmentService";
import { demoCheckInAppointment } from "@/services/queueService";

type Booking = {
  id: string;
  business: string;
  service: string;
  date: string;
  time: string;
  status: string;
};

type BookingFilter = "Upcoming" | "Completed" | "Cancelled";

export default function BookingsScreen() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<BookingFilter>("Upcoming");
  const [checkingInId, setCheckingInId] = useState<string | null>(null);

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

  const counts = useMemo(
    () => ({
      Upcoming: bookings.filter(
        (item) => item.status === "Pending" || item.status === "Confirmed",
      ).length,
      Completed: bookings.filter((item) => item.status === "Completed").length,
      Cancelled: bookings.filter((item) => item.status === "Cancelled").length,
    }),
    [bookings],
  );

  const filteredBookings = useMemo(() => {
    return bookings.filter((booking) => {
      if (activeFilter === "Upcoming") {
        return booking.status === "Pending" || booking.status === "Confirmed";
      }

      return booking.status === activeFilter;
    });
  }, [bookings, activeFilter]);

  // DEMO CHECK-IN
  const handleDemoCheckIn = (booking: Booking) => {
    Alert.alert(
      "Demo Check-in",
      `Check in for your appointment at ${booking.business}?\n\nThis demo option generates a queue number without scanning the business QR code.`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Check In",
          onPress: async () => {
            try {
              setCheckingInId(booking.id);

              const ticket = await demoCheckInAppointment(booking.id);

              Alert.alert(
                "Check-in Successful!",
                `Your queue ticket has been created.\n\nQueue Number: ${ticket.queueNumber}\nQueue Position: ${ticket.queuePosition}\nStatus: ${ticket.status}`,
                [
                  {
                    text: "View My Queue",
                    onPress: () => router.push("/(tabs)/queue"),
                  },
                ],
              );
            } catch (error) {
              console.error("Demo check-in error:", error);

              const errorMessage = error instanceof Error ? error.message : "";

              let message = "Unable to check in. Please try again.";

              switch (errorMessage) {
                case "APPOINTMENT_NOT_FOUND":
                  message = "This appointment could not be found.";
                  break;

                case "UNAUTHORIZED_APPOINTMENT":
                  message =
                    "You are not authorized to check in for this appointment.";
                  break;

                case "CHECK_IN_DATE_MISMATCH":
                  message = "You can only check in on your appointment date.";
                  break;

                case "APPOINTMENT_NOT_ACTIVE":
                  message =
                    "Only Pending or Confirmed appointments can check in.";
                  break;

                case "ALREADY_CHECKED_IN":
                  message =
                    "You have already checked in for this appointment. Please view My Queue.";
                  break;

                case "Please login to continue.":
                  message = "Please login to continue.";
                  break;
              }

              Alert.alert("Check-in Failed", message);
            } finally {
              setCheckingInId(null);
            }
          },
        },
      ],
    );
  };

  // DELETE APPOINTMENT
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

              setBookings((current) =>
                current.filter((item) => item.id !== booking.id),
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

  // CANCEL APPOINTMENT
  const handleStatusUpdate = (booking: Booking) => {
    Alert.alert(
      "Cancel Appointment",
      `Are you sure you want to cancel your appointment at ${booking.business}?`,
      [
        {
          text: "Keep Appointment",
          style: "cancel",
        },
        {
          text: "Yes, Cancel",
          style: "destructive",
          onPress: async () => {
            try {
              await updateAppointment(booking.id, {
                status: "Cancelled",
              });

              setBookings((current) =>
                current.map((item) =>
                  item.id === booking.id
                    ? { ...item, status: "Cancelled" }
                    : item,
                ),
              );

              Alert.alert(
                "Appointment Cancelled",
                "Your appointment has been cancelled successfully.",
              );
            } catch (error) {
              console.error("Status update error:", error);
              Alert.alert("Error", "Unable to cancel this appointment.");
            }
          },
        },
      ],
    );
  };

  // COMPLETE APPOINTMENT
  const handleComplete = (booking: Booking) => {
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

              setBookings((current) =>
                current.map((item) =>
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

  // EDIT APPOINTMENT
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

  // STATUS BADGE STYLING
  const getStatusStyle = (status: string) => {
    switch (status) {
      case "Confirmed":
        return {
          badge: styles.confirmedBadge,
          text: styles.confirmedText,
          icon: "checkmark-circle" as const,
          iconColor: theme.colors.success,
        };

      case "Cancelled":
        return {
          badge: styles.cancelledBadge,
          text: styles.cancelledText,
          icon: "close-circle" as const,
          iconColor: theme.colors.error,
        };

      case "Completed":
        return {
          badge: styles.completedBadge,
          text: styles.completedText,
          icon: "checkmark-done-circle" as const,
          iconColor: theme.colors.success,
        };

      default:
        return {
          badge: styles.pendingBadge,
          text: styles.pendingText,
          icon: "time" as const,
          iconColor: theme.colors.warning,
        };
    }
  };

  const filters: BookingFilter[] = ["Upcoming", "Completed", "Cancelled"];

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* HEADER */}
        <View style={styles.header}>
          <View>
            <Text style={styles.heading}>My Bookings</Text>
            <Text style={styles.subtitle}>
              Manage your appointments in one place.
            </Text>
          </View>

          <Pressable
            style={styles.refreshIconButton}
            onPress={loadBookings}
            disabled={loading}
            accessibilityRole="button"
            accessibilityLabel="Refresh bookings"
          >
            <Ionicons
              name="refresh-outline"
              size={21}
              color={theme.colors.primary}
            />
          </Pressable>
        </View>

        {/* BOOKING SUMMARY */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryIcon}>
            <Ionicons name="calendar" size={25} color="#FFFFFF" />
          </View>

          <View style={styles.summaryInfo}>
            <Text style={styles.summaryLabel}>Total Appointments</Text>
            <Text style={styles.summaryNumber}>{bookings.length}</Text>
          </View>

          <View style={styles.summaryRight}>
            <Text style={styles.summarySmallLabel}>Upcoming</Text>
            <Text style={styles.summarySmallNumber}>{counts.Upcoming}</Text>
          </View>
        </View>

        {/* FILTERS */}
        <View style={styles.filterHeader}>
          <Text style={styles.sectionTitle}>Your Appointments</Text>
          <Text style={styles.resultCount}>
            {filteredBookings.length} found
          </Text>
        </View>

        <View style={styles.filterRow}>
          {filters.map((filter) => {
            const selected = activeFilter === filter;

            return (
              <Pressable
                key={filter}
                style={[styles.filterButton, selected && styles.activeFilter]}
                onPress={() => setActiveFilter(filter)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
              >
                <Text
                  style={[
                    styles.filterText,
                    selected && styles.activeFilterText,
                  ]}
                >
                  {filter}
                </Text>

                <View
                  style={[
                    styles.filterCount,
                    selected && styles.activeFilterCount,
                  ]}
                >
                  <Text
                    style={[
                      styles.filterCountText,
                      selected && styles.activeFilterCountText,
                    ]}
                  >
                    {counts[filter]}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        {/* LOADING / EMPTY STATE / BOOKINGS */}
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text style={styles.loadingText}>Loading your bookings...</Text>
          </View>
        ) : filteredBookings.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Ionicons
                name="calendar-outline"
                size={35}
                color={theme.colors.primary}
              />
            </View>

            <Text style={styles.emptyTitle}>
              No {activeFilter.toLowerCase()} bookings
            </Text>

            <Text style={styles.emptyMessage}>
              {activeFilter === "Upcoming"
                ? "Your upcoming appointments will appear here after you make a booking."
                : `You don't have any ${activeFilter.toLowerCase()} appointments yet.`}
            </Text>

            {activeFilter === "Upcoming" && (
              <Pressable
                style={styles.bookNowButton}
                onPress={() => router.push("/")}
              >
                <Text style={styles.bookNowText}>Explore Services</Text>
                <Ionicons name="arrow-forward" size={17} color="#FFFFFF" />
              </Pressable>
            )}
          </View>
        ) : (
          filteredBookings.map((booking) => {
            const statusStyle = getStatusStyle(booking.status);

            // SHOW BUTTON FOR PENDING OR CONFIRMED BOOKINGS
            const canCheckIn =
              booking.status === "Pending" || booking.status === "Confirmed";

            const isCheckingIn = checkingInId === booking.id;

            return (
              <View key={booking.id} style={styles.bookingCard}>
                {/* BUSINESS INFORMATION */}
                <View style={styles.cardTop}>
                  <View style={styles.businessIcon}>
                    <Ionicons
                      name="calendar-outline"
                      size={26}
                      color={theme.colors.primary}
                    />
                  </View>

                  <View style={styles.businessInfo}>
                    <Text style={styles.businessName}>{booking.business}</Text>

                    <Text style={styles.serviceName}>{booking.service}</Text>
                  </View>

                  <View style={[styles.statusBadge, statusStyle.badge]}>
                    <Ionicons
                      name={statusStyle.icon}
                      size={13}
                      color={statusStyle.iconColor}
                    />
                    <Text style={[styles.statusText, statusStyle.text]}>
                      {booking.status}
                    </Text>
                  </View>
                </View>

                <View style={styles.divider} />

                {/* DATE AND TIME */}
                <View style={styles.detailsContainer}>
                  <View style={styles.detailItem}>
                    <View style={styles.detailIcon}>
                      <Ionicons
                        name="calendar-outline"
                        size={17}
                        color={theme.colors.primary}
                      />
                    </View>

                    <View>
                      <Text style={styles.detailLabel}>DATE</Text>
                      <Text style={styles.detailText}>{booking.date}</Text>
                    </View>
                  </View>

                  <View style={styles.detailItem}>
                    <View style={styles.detailIcon}>
                      <Ionicons
                        name="time-outline"
                        size={17}
                        color={theme.colors.primary}
                      />
                    </View>

                    <View>
                      <Text style={styles.detailLabel}>TIME</Text>
                      <Text style={styles.detailText}>{booking.time}</Text>
                    </View>
                  </View>
                </View>

                {/* BOOKING ID */}
                <View style={styles.bookingIdRow}>
                  <Text style={styles.bookingIdLabel}>BOOKING ID</Text>
                  <Text style={styles.bookingId} numberOfLines={1}>
                    {booking.id}
                  </Text>
                </View>

                {/* DEMO CHECK-IN */}
                {canCheckIn && (
                  <View style={styles.demoSection}>
                    <View style={styles.demoInfo}>
                      <Ionicons
                        name="information-circle-outline"
                        size={17}
                        color={theme.colors.primary}
                      />
                      <Text style={styles.demoInfoText}>
                        Demo check-in is available for this appointment.
                        Check-in is only accepted on the appointment date.
                      </Text>
                    </View>

                    <Pressable
                      style={[
                        styles.demoCheckInButton,
                        isCheckingIn && styles.disabledButton,
                      ]}
                      onPress={() => handleDemoCheckIn(booking)}
                      disabled={checkingInId !== null}
                      accessibilityRole="button"
                    >
                      {isCheckingIn ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <Ionicons
                          name="ticket-outline"
                          size={19}
                          color="#FFFFFF"
                        />
                      )}

                      <Text style={styles.demoCheckInText}>
                        {isCheckingIn ? "Checking In..." : "Demo Check-in"}
                      </Text>
                    </Pressable>
                  </View>
                )}

                {/* ACTIONS */}
                <View style={styles.actionRow}>
                  {booking.status !== "Cancelled" &&
                    booking.status !== "Completed" && (
                      <>
                        <Pressable
                          style={styles.editButton}
                          onPress={() => handleEdit(booking)}
                          accessibilityRole="button"
                        >
                          <Ionicons
                            name="create-outline"
                            size={17}
                            color={theme.colors.primary}
                          />
                          <Text style={styles.editText}>Edit</Text>
                        </Pressable>

                        <Pressable
                          style={styles.cancelButton}
                          onPress={() => handleStatusUpdate(booking)}
                          accessibilityRole="button"
                        >
                          <Ionicons
                            name="close-circle-outline"
                            size={17}
                            color={theme.colors.warning}
                          />
                          <Text style={styles.cancelText}>Cancel</Text>
                        </Pressable>

                        <Pressable
                          style={styles.completeButton}
                          onPress={() => handleComplete(booking)}
                          accessibilityRole="button"
                        >
                          <Ionicons
                            name="checkmark-circle-outline"
                            size={17}
                            color={theme.colors.success}
                          />
                          <Text style={styles.completeText}>Complete</Text>
                        </Pressable>
                      </>
                    )}

                  <Pressable
                    style={styles.deleteButton}
                    onPress={() => handleDelete(booking)}
                    accessibilityRole="button"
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
            );
          })
        )}

        {/* REFRESH BUTTON */}
        {!loading && (
          <Pressable
            style={styles.refreshButton}
            onPress={loadBookings}
            accessibilityRole="button"
          >
            <Ionicons
              name="refresh-outline"
              size={17}
              color={theme.colors.primary}
            />
            <Text style={styles.refreshText}>Refresh Bookings</Text>
          </Pressable>
        )}

        <View style={styles.bottomSpace} />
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
    paddingHorizontal: 20,
    paddingTop: 25,
    paddingBottom: 35,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 23,
  },

  heading: {
    fontSize: 26,
    fontWeight: "800",
    color: theme.colors.text,
  },

  subtitle: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginTop: 6,
  },

  refreshIconButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: "center",
    justifyContent: "center",
  },

  summaryCard: {
    backgroundColor: theme.colors.primary,
    borderRadius: 20,
    padding: 19,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 28,
  },

  summaryIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },

  summaryInfo: {
    flex: 1,
    marginLeft: 13,
  },

  summaryLabel: {
    color: "#DCE7FF",
    fontSize: 12,
    fontWeight: "600",
  },

  summaryNumber: {
    color: "#FFFFFF",
    fontSize: 27,
    fontWeight: "800",
    marginTop: 3,
  },

  summaryRight: {
    alignItems: "flex-end",
    borderLeftWidth: 1,
    borderLeftColor: "rgba(255,255,255,0.25)",
    paddingLeft: 17,
  },

  summarySmallLabel: {
    color: "#DCE7FF",
    fontSize: 11,
  },

  summarySmallNumber: {
    color: "#FFFFFF",
    fontSize: 23,
    fontWeight: "800",
    marginTop: 3,
  },

  filterHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: theme.colors.text,
  },

  resultCount: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },

  filterRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 22,
  },

  filterButton: {
    flex: 1,
    minHeight: 43,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: theme.colors.surface,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: 5,
  },

  activeFilter: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },

  filterText: {
    fontSize: 11,
    fontWeight: "700",
    color: theme.colors.textSecondary,
  },

  activeFilterText: {
    color: "#FFFFFF",
  },

  filterCount: {
    minWidth: 19,
    height: 19,
    borderRadius: 10,
    backgroundColor: "#EAF1FF",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },

  activeFilterCount: {
    backgroundColor: "rgba(255,255,255,0.2)",
  },

  filterCountText: {
    fontSize: 10,
    fontWeight: "800",
    color: theme.colors.primary,
  },

  activeFilterCountText: {
    color: "#FFFFFF",
  },

  loadingContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 55,
  },

  loadingText: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    marginTop: 13,
  },

  bookingCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: 19,
    padding: 16,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },

  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },

  businessIcon: {
    width: 49,
    height: 49,
    borderRadius: 15,
    backgroundColor: "#EAF1FF",
    alignItems: "center",
    justifyContent: "center",
  },

  businessInfo: {
    flex: 1,
  },

  businessName: {
    fontSize: 14,
    fontWeight: "800",
    color: theme.colors.text,
  },

  serviceName: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 5,
  },

  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 9,
  },

  statusText: {
    fontSize: 10,
    fontWeight: "800",
  },

  confirmedBadge: {
    backgroundColor: "#ECFDF3",
  },

  confirmedText: {
    color: theme.colors.success,
  },

  pendingBadge: {
    backgroundColor: "#FFF7E6",
  },

  pendingText: {
    color: theme.colors.warning,
  },

  cancelledBadge: {
    backgroundColor: "#FEF2F2",
  },

  cancelledText: {
    color: theme.colors.error,
  },

  completedBadge: {
    backgroundColor: "#EAF1FF",
  },

  completedText: {
    color: theme.colors.primary,
  },

  divider: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginVertical: 16,
  },

  detailsContainer: {
    flexDirection: "row",
    gap: 20,
  },

  detailItem: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },

  detailIcon: {
    width: 35,
    height: 35,
    borderRadius: 11,
    backgroundColor: "#EAF1FF",
    alignItems: "center",
    justifyContent: "center",
  },

  detailLabel: {
    fontSize: 9,
    fontWeight: "800",
    color: theme.colors.textSecondary,
    letterSpacing: 0.7,
  },

  detailText: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.colors.text,
    marginTop: 4,
  },

  bookingIdRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
    marginTop: 17,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },

  bookingIdLabel: {
    fontSize: 9,
    fontWeight: "800",
    color: theme.colors.textSecondary,
    letterSpacing: 0.7,
  },

  bookingId: {
    flex: 1,
    textAlign: "right",
    fontSize: 10,
    color: theme.colors.textSecondary,
  },

  demoSection: {
    marginTop: 15,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "#F0F5FF",
    gap: 10,
  },

  demoInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },

  demoInfoText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 16,
    color: theme.colors.primary,
  },

  demoCheckInButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: theme.colors.primary,
    paddingVertical: 13,
    borderRadius: 10,
  },

  demoCheckInText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#FFFFFF",
  },

  disabledButton: {
    opacity: 0.6,
  },

  actionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 15,
  },

  editButton: {
    flex: 1,
    minWidth: "40%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#EAF1FF",
    paddingVertical: 11,
    borderRadius: 10,
  },

  editText: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.colors.primary,
  },

  cancelButton: {
    flex: 1,
    minWidth: "40%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#FFF7E6",
    paddingVertical: 11,
    borderRadius: 10,
  },

  cancelText: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.colors.warning,
  },

  completeButton: {
    flex: 1,
    minWidth: "40%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#ECFDF3",
    paddingVertical: 11,
    borderRadius: 10,
  },

  completeText: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.colors.success,
  },

  deleteButton: {
    flex: 1,
    minWidth: "40%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#FEF2F2",
    paddingVertical: 11,
    borderRadius: 10,
  },

  deleteText: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.colors.error,
  },

  emptyState: {
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: 25,
    paddingVertical: 35,
  },

  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 23,
    backgroundColor: "#EAF1FF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },

  emptyTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: theme.colors.text,
    textAlign: "center",
  },

  emptyMessage: {
    fontSize: 12,
    lineHeight: 19,
    color: theme.colors.textSecondary,
    textAlign: "center",
    marginTop: 8,
  },

  bookNowButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 19,
    paddingVertical: 12,
    borderRadius: 11,
    marginTop: 20,
  },

  bookNowText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },

  refreshButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 14,
    marginTop: 8,
  },

  refreshText: {
    color: theme.colors.primary,
    fontSize: 13,
    fontWeight: "700",
  },

  bottomSpace: {
    height: 20,
  },
});
