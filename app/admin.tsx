import { useAuth } from "@/context/AuthContext";

import {
  getAllQueueTickets,
  QueueStatus,
  subscribeToAllQueueTickets,
  updateQueueTicketStatus,
} from "@/services/queueService";

import { useRouter } from "expo-router";
import { useEffect, useState } from "react";

import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

type QueueTicket = {
  id: string;
  appointmentId?: string;
  business?: string;
  service?: string;
  userId?: string;
  queueNumber?: string;
  queuePosition?: number;
  queueDate?: string;
  status?: QueueStatus;
};

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const [tickets, setTickets] = useState<QueueTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  // ---------------------------------------------
  // REAL-TIME QUEUE LISTENER
  // ---------------------------------------------

  useEffect(() => {
    const unsubscribe = subscribeToAllQueueTickets(
      (data) => {
        setTickets(data);
        setLoading(false);
      },
      (error) => {
        console.error("Queue subscription error:", error);

        setLoading(false);

        Alert.alert(
          "Queue Error",
          "Unable to receive live queue updates. Please check Firestore Rules.",
        );
      },
    );

    return () => {
      unsubscribe();
    };
  }, []);

  // ---------------------------------------------
  // ADMIN LOGOUT
  // ---------------------------------------------

  async function handleLogout() {
    if (loggingOut) return;

    try {
      setLoggingOut(true);

      await logout();

      router.replace("/(auth)/login");
    } catch (error) {
      console.error("Logout Error:", error);

      Alert.alert("Logout Failed", "Unable to logout. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  }

  // ---------------------------------------------
  // MANUAL REFRESH
  // ---------------------------------------------

  async function loadQueueTickets() {
    try {
      setLoading(true);

      const data = await getAllQueueTickets();

      const sortedTickets = (data as QueueTicket[]).sort((a, b) => {
        const dateComparison = (a.queueDate || "").localeCompare(
          b.queueDate || "",
        );

        if (dateComparison !== 0) {
          return dateComparison;
        }

        return (a.queuePosition || 0) - (b.queuePosition || 0);
      });

      setTickets(sortedTickets);
    } catch (error) {
      console.error("Queue loading error:", error);

      Alert.alert(
        "Error",
        "Unable to load queue tickets. Please check your permissions.",
      );
    } finally {
      setLoading(false);
    }
  }

  // ---------------------------------------------
  // UPDATE QUEUE STATUS
  // ---------------------------------------------

  async function handleStatusUpdate(queueId: string, status: QueueStatus) {
    try {
      setUpdatingId(queueId);

      await updateQueueTicketStatus(queueId, status);

      // Firestore onSnapshot will automatically update tickets.
      Alert.alert("Success", `Queue status updated to ${status}.`);
    } catch (error) {
      console.error("Status update error:", error);

      Alert.alert(
        "Update Failed",
        "Unable to update queue status. Check Firestore Rules and Admin permissions.",
      );
    } finally {
      setUpdatingId(null);
    }
  }

  // ---------------------------------------------
  // QUEUE STATISTICS
  // ---------------------------------------------

  const waitingCount = tickets.filter(
    (ticket) => ticket.status === "Waiting",
  ).length;

  const servingCount = tickets.filter(
    (ticket) => ticket.status === "Serving",
  ).length;

  const completedCount = tickets.filter(
    (ticket) => ticket.status === "Completed",
  ).length;

  const cancelledCount = tickets.filter(
    (ticket) => ticket.status === "Cancelled",
  ).length;

  // ---------------------------------------------
  // UI
  // ---------------------------------------------

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      {/* Dashboard Header */}

      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.title}>Admin Dashboard</Text>

          <Text style={styles.subtitle}>Welcome, Business Owner!</Text>

          <Text style={styles.email}>{user?.email || "Admin"}</Text>
        </View>

        <Pressable
          style={[styles.logoutButton, loggingOut && styles.disabledButton]}
          onPress={handleLogout}
          disabled={loggingOut}
        >
          <Text style={styles.logoutText}>
            {loggingOut ? "Logging out..." : "Logout"}
          </Text>
        </Pressable>
      </View>

      {/* Queue Overview */}

      <Text style={styles.sectionTitle}>Queue Overview</Text>

      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <View style={styles.waitingDot} />

          <Text style={styles.statNumber}>{waitingCount}</Text>

          <Text style={styles.statLabel}>Waiting</Text>
        </View>

        <View style={styles.statCard}>
          <View style={styles.servingDot} />

          <Text style={styles.statNumber}>{servingCount}</Text>

          <Text style={styles.statLabel}>Serving</Text>
        </View>

        <View style={styles.statCard}>
          <View style={styles.completedDot} />

          <Text style={styles.statNumber}>{completedCount}</Text>

          <Text style={styles.statLabel}>Completed</Text>
        </View>
      </View>

      {/* Cancelled Count */}

      <View style={styles.cancelledSummary}>
        <Text style={styles.cancelledLabel}>Cancelled Tickets</Text>

        <Text style={styles.cancelledNumber}>{cancelledCount}</Text>
      </View>

      {/* Queue Tickets Header */}

      <View style={styles.queueHeader}>
        <Text style={styles.sectionTitle}>All Queue Tickets</Text>

        <Pressable
          style={[styles.refreshButton, loading && styles.disabledButton]}
          onPress={loadQueueTickets}
          disabled={loading}
        >
          <Text style={styles.refreshText}>
            {loading ? "Loading..." : "Refresh"}
          </Text>
        </Pressable>
      </View>

      {/* Queue Tickets */}

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2563EB" />

          <Text style={styles.loadingText}>Loading queue tickets...</Text>
        </View>
      ) : tickets.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyTitle}>No Queue Tickets</Text>

          <Text style={styles.emptyText}>
            There are currently no queue tickets available.
          </Text>
        </View>
      ) : (
        tickets.map((ticket) => (
          <View key={ticket.id} style={styles.ticketCard}>
            {/* Ticket Header */}

            <View style={styles.ticketHeader}>
              <Text style={styles.ticketNumber}>
                {ticket.queueNumber || "No Number"}
              </Text>

              {/* Status Badge */}

              <View
                style={[
                  styles.statusBadge,
                  ticket.status === "Waiting" && styles.waitingBadge,
                  ticket.status === "Serving" && styles.servingBadge,
                  ticket.status === "Completed" && styles.completedBadge,
                  ticket.status === "Cancelled" && styles.cancelledBadge,
                ]}
              >
                <Text style={styles.status}>{ticket.status || "Unknown"}</Text>
              </View>
            </View>

            {/* Ticket Details */}

            <Text style={styles.business}>
              {ticket.business || "Unknown Business"}
            </Text>

            <Text style={styles.detail}>
              Service: {ticket.service || "N/A"}
            </Text>

            <Text style={styles.detail}>Date: {ticket.queueDate || "N/A"}</Text>

            <Text style={styles.detail}>
              Position: {ticket.queuePosition ?? "N/A"}
            </Text>

            <Text style={styles.detail}>
              Customer ID: {ticket.userId?.slice(0, 8) || "N/A"}
            </Text>

            {/* Updating Indicator */}

            {updatingId === ticket.id ? (
              <ActivityIndicator style={styles.actionLoading} color="#2563EB" />
            ) : (
              <View style={styles.actions}>
                {ticket.status === "Waiting" && (
                  <>
                    <Pressable
                      style={[styles.actionButton, styles.servingButton]}
                      onPress={() => handleStatusUpdate(ticket.id, "Serving")}
                    >
                      <Text style={styles.actionText}>Start Serving</Text>
                    </Pressable>

                    <Pressable
                      style={[styles.actionButton, styles.cancelButton]}
                      onPress={() => handleStatusUpdate(ticket.id, "Cancelled")}
                    >
                      <Text style={styles.actionText}>Cancel</Text>
                    </Pressable>
                  </>
                )}

                {ticket.status === "Serving" && (
                  <>
                    <Pressable
                      style={[styles.actionButton, styles.completeButton]}
                      onPress={() => handleStatusUpdate(ticket.id, "Completed")}
                    >
                      <Text style={styles.actionText}>Complete</Text>
                    </Pressable>

                    <Pressable
                      style={[styles.actionButton, styles.cancelButton]}
                      onPress={() => handleStatusUpdate(ticket.id, "Cancelled")}
                    >
                      <Text style={styles.actionText}>Cancel</Text>
                    </Pressable>
                  </>
                )}
              </View>
            )}
          </View>
        ))
      )}
    </ScrollView>
  );
}

// ---------------------------------------------
// STYLES
// ---------------------------------------------

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#F1F5F9",
  },

  container: {
    padding: 20,
    paddingTop: 55,
    paddingBottom: 40,
  },

  // Header

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 28,
    gap: 10,
  },

  headerContent: {
    flex: 1,
  },

  title: {
    fontSize: 25,
    fontWeight: "bold",
    color: "#1E293B",
  },

  subtitle: {
    fontSize: 15,
    marginTop: 6,
    color: "#475569",
  },

  email: {
    fontSize: 12,
    marginTop: 5,
    color: "#64748B",
  },

  logoutButton: {
    backgroundColor: "#DC2626",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
  },

  disabledButton: {
    opacity: 0.6,
  },

  logoutText: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },

  // Section Titles

  sectionTitle: {
    fontSize: 19,
    fontWeight: "bold",
    color: "#1E293B",
    marginBottom: 15,
  },

  // Statistics

  statsContainer: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 15,
  },

  statCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    paddingVertical: 18,
    borderRadius: 12,
    alignItems: "center",
    elevation: 2,
  },

  statNumber: {
    fontSize: 25,
    fontWeight: "bold",
    color: "#1E293B",
  },

  statLabel: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 5,
  },

  waitingDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: "#D97706",
    marginBottom: 8,
  },

  servingDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: "#2563EB",
    marginBottom: 8,
  },

  completedDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: "#16A34A",
    marginBottom: 8,
  },

  cancelledSummary: {
    backgroundColor: "#FFFFFF",
    padding: 15,
    borderRadius: 12,
    marginBottom: 28,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    elevation: 1,
  },

  cancelledLabel: {
    fontSize: 14,
    color: "#64748B",
    fontWeight: "600",
  },

  cancelledNumber: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#DC2626",
  },

  // Queue Header

  queueHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 5,
  },

  refreshButton: {
    backgroundColor: "#DBEAFE",
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 8,
  },

  refreshText: {
    color: "#1D4ED8",
    fontWeight: "bold",
  },

  // Loading

  loadingContainer: {
    alignItems: "center",
    paddingVertical: 35,
  },

  loadingText: {
    marginTop: 12,
    color: "#64748B",
    fontSize: 13,
  },

  // Empty State

  emptyContainer: {
    backgroundColor: "#FFFFFF",
    padding: 25,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 10,
  },

  emptyTitle: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#1E293B",
  },

  emptyText: {
    textAlign: "center",
    color: "#64748B",
    marginTop: 8,
    fontSize: 13,
  },

  // Ticket Card

  ticketCard: {
    backgroundColor: "#FFFFFF",
    padding: 18,
    borderRadius: 12,
    marginBottom: 15,
    gap: 8,
    elevation: 2,
  },

  ticketHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  ticketNumber: {
    fontSize: 21,
    fontWeight: "bold",
    color: "#2563EB",
  },

  // Status Badges

  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },

  status: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#FFFFFF",
  },

  waitingBadge: {
    backgroundColor: "#D97706",
  },

  servingBadge: {
    backgroundColor: "#2563EB",
  },

  completedBadge: {
    backgroundColor: "#16A34A",
  },

  cancelledBadge: {
    backgroundColor: "#DC2626",
  },

  business: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#1E293B",
  },

  detail: {
    fontSize: 13,
    color: "#64748B",
  },

  // Action Buttons

  actions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
  },

  actionButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
  },

  servingButton: {
    backgroundColor: "#2563EB",
  },

  completeButton: {
    backgroundColor: "#16A34A",
  },

  cancelButton: {
    backgroundColor: "#DC2626",
  },

  actionText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 12,
  },

  actionLoading: {
    marginTop: 15,
  },
});
