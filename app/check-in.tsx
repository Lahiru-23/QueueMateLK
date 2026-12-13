import { Ionicons } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import { router, useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import {
    ActivityIndicator,
    Pressable,
    SafeAreaView,
    StyleSheet,
    Text,
    View,
} from "react-native";

import { checkInAppointment } from "../services/queueService";

type BusinessQRData = {
  type: "queuemate-business";
  business: string;
};

export default function CheckInScreen() {
  const params = useLocalSearchParams<{
    appointmentId?: string;
  }>();

  const appointmentId = String(params.appointmentId || "").trim();

  const [permission, requestPermission] = useCameraPermissions();

  const [scanning, setScanning] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const [queueResult, setQueueResult] = useState<{
    queueNumber: string;
    queuePosition: number;
  } | null>(null);

  const scannedRef = useRef(false);

  const handleQRScan = async ({ data }: { data: string }) => {
    if (scannedRef.current || processing || queueResult) {
      return;
    }

    scannedRef.current = true;
    setScanning(false);
    setProcessing(true);
    setErrorMessage("");

    try {
      if (!appointmentId) {
        throw new Error("APPOINTMENT_ID_MISSING");
      }

      let qrData: BusinessQRData;

      try {
        qrData = JSON.parse(data) as BusinessQRData;
      } catch {
        throw new Error("INVALID_QR_CODE");
      }

      if (
        qrData.type !== "queuemate-business" ||
        typeof qrData.business !== "string" ||
        !qrData.business.trim()
      ) {
        throw new Error("INVALID_QR_CODE");
      }

      const result = await checkInAppointment(appointmentId, qrData.business);

      setQueueResult({
        queueNumber: result.queueNumber,
        queuePosition: result.queuePosition,
      });
    } catch (error) {
      console.error("Check-in error:", error);

      const message = error instanceof Error ? error.message : "UNKNOWN_ERROR";

      const messages: Record<string, string> = {
        APPOINTMENT_ID_MISSING:
          "Appointment information is missing. Please open Check In from My Bookings.",
        INVALID_QR_CODE: "This is not a valid QueueMate LK business QR code.",
        APPOINTMENT_NOT_FOUND: "We could not find your appointment.",
        UNAUTHORIZED_APPOINTMENT:
          "This appointment does not belong to your account.",
        BUSINESS_MISMATCH: "This QR code belongs to a different business.",
        CHECK_IN_DATE_MISMATCH:
          "You can only check in on your appointment date.",
        APPOINTMENT_NOT_ACTIVE:
          "This appointment is not active and cannot be checked in.",
        ALREADY_CHECKED_IN: "You have already checked in for this appointment.",
      };

      setErrorMessage(
        messages[message] || "Check-in failed. Please try again.",
      );
    } finally {
      setProcessing(false);
    }
  };

  const retryScanning = () => {
    scannedRef.current = false;
    setErrorMessage("");
    setScanning(true);
  };

  if (!appointmentId) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centerContainer}>
          <Ionicons name="alert-circle-outline" size={48} color="#DC2626" />

          <Text style={styles.resultTitle}>Appointment Required</Text>

          <Text style={styles.resultDescription}>
            Please open My Bookings and select Check In on your appointment.
          </Text>

          <Pressable
            style={styles.primaryButton}
            onPress={() => router.replace("/(tabs)/two")}
          >
            <Text style={styles.primaryButtonText}>View My Bookings</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  if (!permission) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#2563EB" />
          <Text style={styles.loadingText}>Checking camera permission...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centerContainer}>
          <View style={styles.permissionIcon}>
            <Ionicons name="camera-outline" size={35} color="#2563EB" />
          </View>

          <Text style={styles.resultTitle}>Camera Permission Required</Text>

          <Text style={styles.resultDescription}>
            QueueMate LK needs camera access to scan the business QR code and
            check you into the queue.
          </Text>

          {permission.canAskAgain ? (
            <Pressable style={styles.primaryButton} onPress={requestPermission}>
              <Text style={styles.primaryButtonText}>Allow Camera Access</Text>
            </Pressable>
          ) : (
            <Text style={styles.permissionHint}>
              Camera access is disabled. Please enable it in your device
              settings.
            </Text>
          )}

          <Pressable
            style={styles.secondaryButton}
            onPress={() => router.back()}
          >
            <Text style={styles.secondaryButtonText}>Go Back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  if (queueResult) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.successContainer}>
          <View style={styles.successIcon}>
            <Ionicons name="checkmark" size={43} color="#FFFFFF" />
          </View>

          <Text style={styles.successTitle}>Check-In Successful!</Text>

          <Text style={styles.resultDescription}>
            Your appointment has been verified. Your queue ticket is ready.
          </Text>

          <View style={styles.ticketCard}>
            <Text style={styles.ticketLabel}>YOUR QUEUE NUMBER</Text>

            <Text style={styles.ticketNumber}>{queueResult.queueNumber}</Text>

            <View style={styles.ticketDivider} />

            <Text style={styles.positionLabel}>Queue Position</Text>

            <Text style={styles.positionNumber}>
              {queueResult.queuePosition}
            </Text>
          </View>

          <Pressable
            style={styles.primaryButton}
            onPress={() => router.replace("/(tabs)/queue")}
          >
            <Text style={styles.primaryButtonText}>View My Queue</Text>

            <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color="#172033" />
        </Pressable>

        <View>
          <Text style={styles.headerTitle}>Business Check-In</Text>
          <Text style={styles.headerSubtitle}>Scan the business QR code</Text>
        </View>
      </View>

      <View style={styles.instructionContainer}>
        <Ionicons name="information-circle-outline" size={20} color="#2563EB" />

        <Text style={styles.instructionText}>
          Position the business QR code inside the scanning frame.
        </Text>
      </View>

      <View style={styles.cameraContainer}>
        {scanning && (
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            barcodeScannerSettings={{
              barcodeTypes: ["qr"],
            }}
            onBarcodeScanned={handleQRScan}
          />
        )}

        <View pointerEvents="none" style={styles.scanOverlay}>
          <View style={styles.scanFrame}>
            <View style={[styles.corner, styles.topLeft]} />
            <View style={[styles.corner, styles.topRight]} />
            <View style={[styles.corner, styles.bottomLeft]} />
            <View style={[styles.corner, styles.bottomRight]} />
          </View>

          <Text style={styles.scanHint}>Align QR code inside the frame</Text>
        </View>
      </View>

      {processing && (
        <View style={styles.processingContainer}>
          <ActivityIndicator size="small" color="#2563EB" />
          <Text style={styles.processingText}>
            Verifying appointment and generating queue number...
          </Text>
        </View>
      )}

      {errorMessage !== "" && !processing && (
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle-outline" size={22} color="#DC2626" />

          <Text style={styles.errorText}>{errorMessage}</Text>
        </View>
      )}

      {!processing && errorMessage !== "" && (
        <Pressable style={styles.retryButton} onPress={retryScanning}>
          <Ionicons name="refresh" size={18} color="#FFFFFF" />
          <Text style={styles.primaryButtonText}>Scan Again</Text>
        </Pressable>
      )}

      <Text style={styles.bottomHint}>
        Only scan the official QueueMate LK QR code displayed by the business.
      </Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F5F7FC",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    padding: 20,
  },
  backButton: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: "#172033",
  },
  headerSubtitle: {
    fontSize: 11,
    color: "#718096",
    marginTop: 4,
  },
  instructionContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginHorizontal: 20,
    marginBottom: 17,
    padding: 13,
    borderRadius: 12,
    backgroundColor: "#EAF1FF",
  },
  instructionText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 17,
    color: "#334155",
  },
  cameraContainer: {
    flex: 1,
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 22,
    overflow: "hidden",
    backgroundColor: "#111827",
    minHeight: 280,
  },
  scanOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
  },
  scanFrame: {
    width: 235,
    height: 235,
    position: "relative",
  },
  corner: {
    position: "absolute",
    width: 38,
    height: 38,
    borderColor: "#FFFFFF",
  },
  topLeft: {
    top: 0,
    left: 0,
    borderTopWidth: 5,
    borderLeftWidth: 5,
    borderTopLeftRadius: 12,
  },
  topRight: {
    top: 0,
    right: 0,
    borderTopWidth: 5,
    borderRightWidth: 5,
    borderTopRightRadius: 12,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 5,
    borderLeftWidth: 5,
    borderBottomLeftRadius: 12,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 5,
    borderRightWidth: 5,
    borderBottomRightRadius: 12,
  },
  scanHint: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 24,
    backgroundColor: "rgba(0,0,0,0.55)",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  processingContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 15,
  },
  processingText: {
    flex: 1,
    fontSize: 11,
    color: "#475569",
  },
  errorContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    backgroundColor: "#FEF2F2",
    padding: 13,
    marginHorizontal: 20,
    borderRadius: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 17,
    color: "#B91C1C",
  },
  retryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    backgroundColor: "#2563EB",
    marginHorizontal: 20,
    marginTop: 12,
    padding: 15,
    borderRadius: 13,
  },
  bottomHint: {
    textAlign: "center",
    fontSize: 10,
    lineHeight: 16,
    color: "#718096",
    paddingHorizontal: 25,
    paddingBottom: 20,
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 25,
  },
  permissionIcon: {
    width: 70,
    height: 70,
    borderRadius: 22,
    backgroundColor: "#EAF1FF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },
  resultTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#172033",
    textAlign: "center",
    marginTop: 12,
  },
  resultDescription: {
    fontSize: 12,
    lineHeight: 19,
    color: "#718096",
    textAlign: "center",
    marginTop: 9,
    marginBottom: 20,
  },
  permissionHint: {
    fontSize: 12,
    lineHeight: 19,
    color: "#DC2626",
    textAlign: "center",
    marginBottom: 15,
  },
  primaryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: "#2563EB",
    paddingHorizontal: 23,
    paddingVertical: 15,
    borderRadius: 13,
    minWidth: 190,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },
  secondaryButton: {
    padding: 14,
    marginTop: 10,
  },
  secondaryButtonText: {
    color: "#475569",
    fontWeight: "700",
    fontSize: 12,
  },
  loadingText: {
    color: "#718096",
    marginTop: 12,
    fontSize: 12,
  },
  successContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 25,
  },
  successIcon: {
    width: 75,
    height: 75,
    borderRadius: 25,
    backgroundColor: "#16A34A",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 19,
  },
  successTitle: {
    fontSize: 23,
    fontWeight: "900",
    color: "#172033",
  },
  ticketCard: {
    width: "100%",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 25,
    marginBottom: 25,
    borderWidth: 1,
    borderColor: "#E5EAF2",
  },
  ticketLabel: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
    color: "#718096",
  },
  ticketNumber: {
    fontSize: 48,
    fontWeight: "900",
    color: "#2563EB",
    marginTop: 10,
  },
  ticketDivider: {
    height: 1,
    width: "100%",
    backgroundColor: "#E5EAF2",
    marginVertical: 17,
  },
  positionLabel: {
    fontSize: 11,
    color: "#718096",
  },
  positionNumber: {
    fontSize: 22,
    fontWeight: "800",
    color: "#172033",
    marginTop: 5,
  },
});
