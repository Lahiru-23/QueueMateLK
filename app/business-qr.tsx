import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import {
    Pressable,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import QRCode from "react-native-qrcode-svg";

export default function BusinessQRScreen() {
  const params = useLocalSearchParams<{ business?: string }>();

  const business = String(params.business || "").trim();

  // The QR code contains the business identity.
  const qrValue = JSON.stringify({
    type: "queuemate-business",
    business,
  });

  if (!business) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centerContainer}>
          <Ionicons name="alert-circle-outline" size={48} color="#DC2626" />
          <Text style={styles.errorTitle}>Business Not Found</Text>
          <Text style={styles.description}>
            No business name was provided. Please open this screen with a valid
            business name.
          </Text>

          <Pressable style={styles.button} onPress={() => router.back()}>
            <Text style={styles.buttonText}>Go Back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Pressable style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color="#172033" />
          </Pressable>

          <View style={styles.headerText}>
            <Text style={styles.title}>Business QR Code</Text>
            <Text style={styles.subtitle}>QueueMate LK Check-In</Text>
          </View>
        </View>

        <View style={styles.businessCard}>
          <View style={styles.businessIcon}>
            <Ionicons name="business" size={27} color="#2563EB" />
          </View>

          <Text style={styles.businessLabel}>BUSINESS</Text>
          <Text style={styles.businessName}>{business}</Text>
        </View>

        <View style={styles.qrCard}>
          <Text style={styles.qrTitle}>Scan to Check In</Text>

          <Text style={styles.qrDescription}>
            Ask customers to scan this QR code when they arrive for their
            appointment.
          </Text>

          <View style={styles.qrContainer}>
            <QRCode
              value={qrValue}
              size={220}
              color="#111827"
              backgroundColor="#FFFFFF"
              ecl="H"
            />
          </View>

          <View style={styles.scanBadge}>
            <Ionicons name="scan-outline" size={18} color="#2563EB" />
            <Text style={styles.scanBadgeText}>
              Ready for customer scanning
            </Text>
          </View>
        </View>

        <View style={styles.informationCard}>
          <Ionicons
            name="information-circle-outline"
            size={23}
            color="#2563EB"
          />

          <View style={styles.informationContent}>
            <Text style={styles.informationTitle}>How does it work?</Text>

            <Text style={styles.informationText}>
              1. Display this QR code at your business.
              {"\n"}
              2. Customer opens QueueMate LK and selects Check In.
              {"\n"}
              3. Customer scans this QR code.
              {"\n"}
              4. QueueMate LK verifies the appointment and generates a queue
              number.
            </Text>
          </View>
        </View>

        <Text style={styles.footer}>
          QueueMate LK • Smart Appointment & Live Queue Management
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F5F7FC",
  },
  container: {
    padding: 20,
    paddingBottom: 35,
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 25,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    marginBottom: 25,
  },
  backButton: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 21,
    fontWeight: "800",
    color: "#172033",
  },
  subtitle: {
    fontSize: 12,
    color: "#718096",
    marginTop: 4,
  },
  businessCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 20,
    alignItems: "center",
    marginBottom: 20,
  },
  businessIcon: {
    width: 55,
    height: 55,
    borderRadius: 17,
    backgroundColor: "#EAF1FF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  businessLabel: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
    color: "#718096",
  },
  businessName: {
    fontSize: 18,
    fontWeight: "800",
    color: "#172033",
    textAlign: "center",
    marginTop: 6,
  },
  qrCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 22,
    alignItems: "center",
  },
  qrTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: "#172033",
  },
  qrDescription: {
    fontSize: 12,
    lineHeight: 19,
    color: "#718096",
    textAlign: "center",
    marginTop: 8,
    marginBottom: 22,
  },
  qrContainer: {
    padding: 17,
    borderWidth: 1,
    borderColor: "#E5EAF2",
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
  },
  scanBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: "#EAF1FF",
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 20,
    marginTop: 20,
  },
  scanBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#2563EB",
  },
  informationCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 11,
    backgroundColor: "#EAF1FF",
    borderRadius: 15,
    padding: 15,
    marginTop: 20,
  },
  informationContent: {
    flex: 1,
  },
  informationTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: "#1D4ED8",
    marginBottom: 7,
  },
  informationText: {
    fontSize: 11,
    lineHeight: 21,
    color: "#334155",
  },
  errorTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: "#172033",
    marginTop: 12,
  },
  description: {
    fontSize: 13,
    lineHeight: 20,
    color: "#718096",
    textAlign: "center",
    marginTop: 8,
    marginBottom: 20,
  },
  button: {
    backgroundColor: "#2563EB",
    paddingHorizontal: 25,
    paddingVertical: 13,
    borderRadius: 12,
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "800",
  },
  footer: {
    fontSize: 10,
    color: "#94A3B8",
    textAlign: "center",
    marginTop: 22,
  },
});
