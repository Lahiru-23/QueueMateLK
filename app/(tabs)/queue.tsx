import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import theme from "@/constants/theme";
import { getAppointments } from "@/services/appointmentService";
import {
  getEstimatedWaitingTime,
  getMyQueueTickets,
} from "@/services/queueService";

type QueueTicket = {
  id: string;
  appointmentId: string;
  business: string;
  service: string;
  queueNumber: string;
  queuePosition: number;
  queueDate: string;
  status: "Waiting" | "Serving" | "Completed" | "Cancelled";
  createdAt?: {
    toMillis?: () => number;
  };
};

type Appointment = {
  id: string;
  date: string;
  time: string;
};

export default function QueueScreen() {
  const [ticket, setTicket] = useState<QueueTicket | null>(null);
  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Load the user's latest queue ticket whenever this tab is opened.
  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      async function loadQueue() {
        try {
          setLoading(true);
          setError("");

          const [queueTickets, appointments] = await Promise.all([
            getMyQueueTickets(),
            getAppointments(),
          ]);

          const tickets = queueTickets as QueueTicket[];

          // Prefer an active ticket. Otherwise, show the latest ticket.
          const activeTickets = tickets.filter(
            (item) => item.status === "Waiting" || item.status === "Serving",
          );

          const availableTickets =
            activeTickets.length > 0 ? activeTickets : tickets;

          // Sort tickets by creation time, newest first.
          availableTickets.sort((a, b) => {
            const timeA = a.createdAt?.toMillis?.() ?? 0;
            const timeB = b.createdAt?.toMillis?.() ?? 0;
            return timeB - timeA;
          });

          const latestTicket = availableTickets[0] ?? null;

          const matchingAppointment = latestTicket
            ? ((appointments as Appointment[]).find(
                (item) => item.id === latestTicket.appointmentId,
              ) ?? null)
            : null;

          if (isActive) {
            setTicket(latestTicket);
            setAppointment(matchingAppointment);
          }
        } catch (err) {
          console.error("Queue loading error:", err);

          if (isActive) {
            setError(
              err instanceof Error
                ? err.message
                : "Unable to load your queue ticket.",
            );
          }
        } finally {
          if (isActive) {
            setLoading(false);
          }
        }
      }

      loadQueue();

      return () => {
        isActive = false;
      };
    }, []),
  );

  function formatDate(dateString: string) {
    const [year, month, day] = dateString.split("-").map(Number);

    if (!year || !month || !day) {
      return dateString;
    }

    const date = new Date(year, month - 1, day);

    return date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }

  function formatTime(timeString: string) {
    const [hours, minutes] = timeString.split(":").map(Number);

    if (
      !Number.isInteger(hours) ||
      !Number.isInteger(minutes) ||
      hours < 0 ||
      hours > 23 ||
      minutes < 0 ||
      minutes > 59
    ) {
      return timeString;
    }

    const period = hours >= 12 ? "PM" : "AM";
    const displayHours = hours % 12 || 12;

    return `${displayHours}:${String(minutes).padStart(2, "0")} ${period}`;
  }

  const status = ticket?.status ?? "Waiting";
  const isActive = status === "Waiting" || status === "Serving";

  // Calculate estimated waiting time.
  const estimatedWaitingTime = ticket
    ? getEstimatedWaitingTime(ticket.business, ticket.queuePosition)
    : 0;

  const statusColor =
    status === "Completed"
      ? theme.colors.success
      : status === "Cancelled"
        ? theme.colors.error
        : theme.colors.success;

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.stateText}>Loading your queue...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centerContainer}>
        <Ionicons
          name="alert-circle-outline"
          size={42}
          color={theme.colors.error}
        />
        <Text style={styles.stateTitle}>Unable to load queue</Text>
        <Text style={styles.stateText}>{error}</Text>

        <Pressable
          style={styles.retryButton}
          onPress={() => {
            setLoading(true);
            setError("");
          }}
        >
          <Text style={styles.retryButtonText}>Please reopen My Queue</Text>
        </Pressable>
      </View>
    );
  }

  if (!ticket) {
    return (
      <View style={styles.centerContainer}>
        <Ionicons
          name="ticket-outline"
          size={55}
          color={theme.colors.primary}
        />
        <Text style={styles.stateTitle}>No Queue Ticket Yet</Text>
        <Text style={styles.stateText}>
          You haven't generated a queue ticket. Book an appointment to get your
          queue number.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <Text style={styles.heading}>My Queue</Text>
        <Text style={styles.subtitle}>
          Track your appointment and queue ticket.
        </Text>

        {/* Queue Ticket */}
        <View style={styles.ticketCard}>
          <View style={styles.ticketHeader}>
            <Text style={styles.ticketLabel}>YOUR QUEUE TICKET</Text>

            <View style={styles.activeBadge}>
              <View
                style={[styles.activeDot, { backgroundColor: statusColor }]}
              />
              <Text style={[styles.activeText, { color: statusColor }]}>
                {status}
              </Text>
            </View>
          </View>

          <Text style={styles.queueNumber}>{ticket.queueNumber}</Text>
          <Text style={styles.ticketBusiness}>{ticket.business}</Text>
          <Text style={styles.ticketService}>{ticket.service}</Text>

          <View style={styles.ticketDivider} />

          <View style={styles.queueStats}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>#{ticket.queuePosition}</Text>
              <Text style={styles.statLabel}>Queue Position</Text>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{status}</Text>
              <Text style={styles.statLabel}>Current Status</Text>
            </View>
          </View>
        </View>

        {/* Estimated Waiting Time */}
        {isActive && (
          <View style={styles.waitingTimeCard}>
            <View style={styles.waitingTimeIcon}>
              <Ionicons
                name="time-outline"
                size={25}
                color={theme.colors.primary}
              />
            </View>

            <View style={styles.waitingTimeInfo}>
              <Text style={styles.waitingTimeLabel}>
                Estimated Waiting Time
              </Text>

              <Text style={styles.waitingTimeValue}>
                {status === "Serving"
                  ? "Your turn now"
                  : estimatedWaitingTime === 0
                    ? "You are next"
                    : `About ${estimatedWaitingTime} minutes`}
              </Text>

              <Text style={styles.waitingTimeDescription}>
                Based on average service duration.
              </Text>
            </View>
          </View>
        )}

        {/* Queue Status */}
        <View style={styles.progressCard}>
          <Text style={styles.sectionTitle}>Queue Status</Text>

          <View style={styles.statusRow}>
            <Ionicons
              name={
                status === "Completed"
                  ? "checkmark-circle"
                  : status === "Cancelled"
                    ? "close-circle"
                    : status === "Serving"
                      ? "time"
                      : "hourglass-outline"
              }
              size={27}
              color={statusColor}
            />

            <View style={styles.statusInfo}>
              <Text style={styles.statusTitle}>
                {status === "Waiting"
                  ? "You are in the waiting queue"
                  : status === "Serving"
                    ? "It is your turn!"
                    : status === "Completed"
                      ? "Appointment completed"
                      : "Appointment cancelled"}
              </Text>

              <Text style={styles.statusDescription}>
                {status === "Waiting"
                  ? "Please wait until the business calls your queue number."
                  : status === "Serving"
                    ? "Please proceed to the service counter."
                    : status === "Completed"
                      ? "Your queue appointment has been completed."
                      : "This queue ticket is no longer active."}
              </Text>
            </View>
          </View>
        </View>

        {/* Appointment Details */}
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
              <Text style={styles.detailValue}>
                {formatDate(appointment?.date ?? ticket.queueDate)}
              </Text>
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
              <Text style={styles.detailValue}>
                {appointment?.time
                  ? formatTime(appointment.time)
                  : "Not available"}
              </Text>
            </View>
          </View>

          <View style={styles.detailRow}>
            <Ionicons
              name="business-outline"
              size={19}
              color={theme.colors.primary}
            />
            <View style={styles.detailInfo}>
              <Text style={styles.detailLabel}>Business</Text>
              <Text style={styles.detailValue}>{ticket.business}</Text>
            </View>
          </View>
        </View>

        {/* Information Notice */}
        <View style={styles.notice}>
          <Ionicons
            name="information-circle-outline"
            size={20}
            color={theme.colors.primary}
          />
          <Text style={styles.noticeText}>
            Estimated waiting time is calculated using the average service
            duration for this business. Actual waiting time may vary.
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
    paddingBottom: 30,
  },
  centerContainer: {
    flex: 1,
    backgroundColor: theme.colors.background,
    justifyContent: "center",
    alignItems: "center",
    padding: 30,
  },
  stateTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: theme.colors.text,
    marginTop: 16,
    textAlign: "center",
  },
  stateText: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginTop: 10,
    textAlign: "center",
    lineHeight: 21,
  },
  retryButton: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 20,
  },
  retryButtonText: {
    color: theme.colors.white,
    fontWeight: "700",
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
  },
  activeText: {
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
    fontSize: 18,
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
  waitingTimeCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderRadius: 18,
    padding: 18,
    marginTop: 15,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  waitingTimeIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: "#EAF1FF",
    justifyContent: "center",
    alignItems: "center",
  },
  waitingTimeInfo: {
    flex: 1,
    marginLeft: 14,
  },
  waitingTimeLabel: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  waitingTimeValue: {
    fontSize: 20,
    fontWeight: "800",
    color: theme.colors.primary,
    marginTop: 4,
  },
  waitingTimeDescription: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    marginTop: 4,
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
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  statusInfo: {
    flex: 1,
  },
  statusTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.text,
  },
  statusDescription: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 5,
    lineHeight: 18,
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
