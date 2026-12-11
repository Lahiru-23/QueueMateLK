import { useAuth } from "@/context/AuthContext";
import {
    getAllQueueTickets,
    QueueStatus,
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

  // Admin Logout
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

  // Load all queue tickets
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

  useEffect(() => {
    loadQueueTickets();
  }, []);

  // Update ticket status
  async function handleStatusUpdate(queueId: string, status: QueueStatus) {
    try {
      setUpdatingId(queueId);

      await updateQueueTicketStatus(queueId, status);

      setTickets((previousTickets) =>
        previousTickets.map((ticket) =>
          ticket.id === queueId ? { ...ticket, status } : ticket,
        ),
      );

      Alert.alert("Success", `Queue status updated to ${status}.`);
    } catch (error) {
      console.error("Status update error:", error);

      Alert.alert(
        "Update Failed",
        "Unable to update queue status. Check Firestore Rules.",
      );
    } finally {
      setUpdatingId(null);
    }
  }

  const waitingCount = tickets.filter(
    (ticket) => ticket.status === "Waiting",
  ).length;

  const servingCount = tickets.filter(
    (ticket) => ticket.status === "Serving",
  ).length;

  const completedCount = tickets.filter(
    (ticket) => ticket.status === "Completed",
  ).length;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Admin Dashboard</Text>
          <Text style={styles.subtitle}>Welcome, Business Owner!</Text>
          <Text style={styles.email}>{user?.email}</Text>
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

      <Text style={styles.sectionTitle}>Queue Overview</Text>

      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{waitingCount}</Text>
          <Text style={styles.statLabel}>Waiting</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{servingCount}</Text>
          <Text style={styles.statLabel}>Serving</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{completedCount}</Text>
          <Text style={styles.statLabel}>Completed</Text>
        </View>
      </View>

      <View style={styles.queueHeader}>
        <Text style={styles.sectionTitle}>All Queue Tickets</Text>

        <Pressable
          style={styles.refreshButton}
          onPress={loadQueueTickets}
          disabled={loading}
        >
          <Text style={styles.refreshText}>Refresh</Text>
        </Pressable>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#2563EB" />
      ) : tickets.length === 0 ? (
        <Text style={styles.emptyText}>No queue tickets found.</Text>
      ) : (
        tickets.map((ticket) => (
          <View key={ticket.id} style={styles.ticketCard}>
            <View style={styles.ticketHeader}>
              <Text style={styles.ticketNumber}>
                {ticket.queueNumber || "No Number"}
              </Text>

              <Text style={styles.status}>{ticket.status || "Unknown"}</Text>
            </View>

            <Text style={styles.business}>{ticket.business}</Text>

            <Text style={styles.detail}>Service: {ticket.service}</Text>

            <Text style={styles.detail}>Date: {ticket.queueDate}</Text>

            <Text style={styles.detail}>Position: {ticket.queuePosition}</Text>

            <Text style={styles.detail}>
              Customer ID: {ticket.userId?.slice(0, 8) || "N/A"}
            </Text>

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
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 28,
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
  sectionTitle: {
    fontSize: 19,
    fontWeight: "bold",
    color: "#1E293B",
    marginBottom: 15,
  },
  statsContainer: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 30,
  },
  statCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    paddingVertical: 18,
    borderRadius: 12,
    alignItems: "center",
  },
  statNumber: {
    fontSize: 25,
    fontWeight: "bold",
    color: "#2563EB",
  },
  statLabel: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 5,
  },
  queueHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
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
  emptyText: {
    textAlign: "center",
    color: "#64748B",
    marginTop: 25,
  },
  ticketCard: {
    backgroundColor: "#FFFFFF",
    padding: 18,
    borderRadius: 12,
    marginBottom: 15,
    gap: 8,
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
  status: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#475569",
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
