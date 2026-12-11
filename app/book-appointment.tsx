import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";

import theme from "@/constants/theme";
import {
    addAppointment,
    updateAppointment,
    type AppointmentInput,
} from "@/services/appointmentService";

export default function BookAppointmentScreen() {
  const params = useLocalSearchParams<{
    id?: string;
    business?: string;
    category?: string;
    service?: string;
    date?: string;
    time?: string;
  }>();

  const isEditing = Boolean(params.id);

  const [service, setService] = useState(params.service ?? "");
  const [date, setDate] = useState(params.date ?? "");
  const [time, setTime] = useState(params.time ?? "");
  const [loading, setLoading] = useState(false);

  const handleBooking = async () => {
    if (!service.trim() || !date.trim() || !time.trim()) {
      Alert.alert("Missing Details", "Please fill in all fields.");
      return;
    }

    const appointment: AppointmentInput = {
      business: params.business || "Unknown Business",
      service: service.trim(),
      date: date.trim(),
      time: time.trim(),
      status: "Pending",
    };

    try {
      setLoading(true);

      if (isEditing && params.id) {
        await updateAppointment(params.id, {
          service: service.trim(),
          date: date.trim(),
          time: time.trim(),
        });

        Alert.alert(
          "Updated Successfully",
          "Your appointment has been updated.",
          [
            {
              text: "OK",
              onPress: () => router.replace("/(tabs)/two"),
            },
          ],
        );
      } else {
        await addAppointment(appointment);

        Alert.alert(
          "Booking Successful",
          "Your appointment has been saved successfully.",
          [
            {
              text: "OK",
              onPress: () => router.replace("/(tabs)/two"),
            },
          ],
        );
      }
    } catch (error) {
      console.error("Appointment Error:", error);

      Alert.alert(
        "Operation Failed",
        "Unable to save your appointment. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={theme.colors.text} />
          <Text style={styles.backText}>Back</Text>
        </Pressable>

        <Text style={styles.heading}>
          {isEditing ? "Edit Appointment" : "Book Appointment"}
        </Text>

        <Text style={styles.subtitle}>
          {isEditing
            ? "Update your appointment details below."
            : "Complete the details below to reserve your appointment."}
        </Text>

        <View style={styles.businessCard}>
          <View style={styles.businessIcon}>
            <Ionicons
              name="business-outline"
              size={27}
              color={theme.colors.primary}
            />
          </View>

          <View style={styles.businessInfo}>
            <Text style={styles.businessName}>
              {params.business || "Selected Business"}
            </Text>
            <Text style={styles.category}>{params.category || "Service"}</Text>
          </View>
        </View>

        <Text style={styles.label}>Service Name</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. General Consultation"
          placeholderTextColor={theme.colors.textSecondary}
          value={service}
          onChangeText={setService}
        />

        <Text style={styles.label}>Appointment Date</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. 15 December 2026"
          placeholderTextColor={theme.colors.textSecondary}
          value={date}
          onChangeText={setDate}
        />

        <Text style={styles.label}>Appointment Time</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. 10:30 AM"
          placeholderTextColor={theme.colors.textSecondary}
          value={time}
          onChangeText={setTime}
        />

        <View style={styles.noteBox}>
          <Ionicons
            name="information-circle-outline"
            size={20}
            color={theme.colors.primary}
          />
          <Text style={styles.noteText}>
            {isEditing
              ? "Check your details before updating the appointment."
              : "Your appointment will initially have Pending status."}
          </Text>
        </View>

        <Pressable
          style={[styles.bookButton, loading && styles.disabledButton]}
          onPress={handleBooking}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={theme.colors.white} />
          ) : (
            <>
              <Text style={styles.bookButtonText}>
                {isEditing ? "Update Appointment" : "Confirm Booking"}
              </Text>
              <Ionicons
                name="arrow-forward"
                size={19}
                color={theme.colors.white}
              />
            </>
          )}
        </Pressable>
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
    paddingBottom: 40,
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 25,
  },
  backText: {
    color: theme.colors.text,
    fontSize: 14,
    fontWeight: "600",
  },
  heading: {
    fontSize: 26,
    fontWeight: "800",
    color: theme.colors.text,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 21,
    color: theme.colors.textSecondary,
    marginTop: 7,
    marginBottom: 25,
  },
  businessCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 15,
    gap: 13,
    marginBottom: 25,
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
  category: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 5,
  },
  label: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.text,
    marginBottom: 9,
    marginTop: 15,
  },
  input: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    height: 52,
    paddingHorizontal: 15,
    fontSize: 14,
    color: theme.colors.text,
  },
  noteBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EAF1FF",
    padding: 13,
    borderRadius: 12,
    gap: 9,
    marginTop: 25,
  },
  noteText: {
    flex: 1,
    fontSize: 12,
    color: theme.colors.text,
    lineHeight: 18,
  },
  bookButton: {
    height: 54,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    marginTop: 25,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
  },
  bookButtonText: {
    color: theme.colors.white,
    fontSize: 15,
    fontWeight: "700",
  },
  disabledButton: {
    opacity: 0.6,
  },
});
