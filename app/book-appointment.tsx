import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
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

import theme from "../constants/theme";
import {
  createAppointmentWithSlot,
  getBookedTimeSlots,
  updateAppointment,
  type AppointmentInput,
} from "../services/appointmentService";
import { addQueueTicket } from "../services/queueService";

const WEEK_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const TIME_SLOTS = [
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "12:30",
  "13:00",
  "13:30",
  "14:00",
  "14:30",
  "15:00",
  "15:30",
  "16:00",
  "16:30",
];

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const formatDateKey = (value: Date) => {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const formatDisplayDate = (value: string) => {
  if (!value) return "";

  const dateValue = new Date(`${value}T12:00:00`);

  if (Number.isNaN(dateValue.getTime())) return value;

  return dateValue.toLocaleDateString("en-LK", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

const formatDisplayTime = (value: string) => {
  if (!value) return "";

  const [hours, minutes] = value.split(":").map(Number);

  const dateValue = new Date();
  dateValue.setHours(hours, minutes, 0, 0);

  return dateValue.toLocaleTimeString("en-LK", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
};

export default function BookAppointmentScreen() {
  const params = useLocalSearchParams<{
    id?: string;
    business?: string;
    category?: string;
    service?: string;
    date?: string;
    time?: string;
  }>();

  const business = params.business || "Selected Business";
  const category = params.category || "Appointment";

  const isEditing = Boolean(params.id);

  const [service, setService] = useState(params.service || "");
  const [date, setDate] = useState(params.date || "");
  const [time, setTime] = useState(params.time || "");
  const [loading, setLoading] = useState(false);

  // Real-time availability states
  const [bookedTimes, setBookedTimes] = useState<string[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState(false);

  const [calendarMonth, setCalendarMonth] = useState(() => {
    const initialDate = params.date
      ? new Date(`${params.date}T12:00:00`)
      : new Date();

    if (Number.isNaN(initialDate.getTime())) {
      return new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    }

    return new Date(initialDate.getFullYear(), initialDate.getMonth(), 1);
  });

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const todayKey = formatDateKey(today);

  // Generate calendar dates
  const calendarDays = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    return [
      ...Array(firstDay).fill(null),
      ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
    ];
  }, [calendarMonth]);

  // Load booked slots whenever the selected date changes
  useEffect(() => {
    let isActive = true;

    const loadBookedSlots = async () => {
      if (!date) {
        setBookedTimes([]);
        setSlotsError(false);
        return;
      }

      setSlotsLoading(true);
      setSlotsError(false);
      setBookedTimes([]);

      try {
        const booked = await getBookedTimeSlots(business, date);

        if (isActive) {
          setBookedTimes(booked);
        }
      } catch (error) {
        console.error("Load booked slots error:", error);

        if (isActive) {
          setSlotsError(true);
        }
      } finally {
        if (isActive) {
          setSlotsLoading(false);
        }
      }
    };

    loadBookedSlots();

    return () => {
      isActive = false;
    };
  }, [business, date]);

  const previousMonth = () => {
    setCalendarMonth(
      new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1),
    );
  };

  const nextMonth = () => {
    setCalendarMonth(
      new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1),
    );
  };

  const selectDate = (day: number) => {
    const selected = new Date(
      calendarMonth.getFullYear(),
      calendarMonth.getMonth(),
      day,
    );

    const selectedKey = formatDateKey(selected);

    if (selectedKey < todayKey) return;

    setDate(selectedKey);
    setTime("");
  };

  const isTimeSlotPast = (slot: string) => {
    if (!date) return false;

    if (date < todayKey) return true;
    if (date > todayKey) return false;

    const [hours, minutes] = slot.split(":").map(Number);

    const slotDate = new Date();
    slotDate.setHours(hours, minutes, 0, 0);

    return slotDate <= new Date();
  };

  // Check whether this is the original appointment's slot
  const isOwnOriginalSlot = (slot: string) => {
    return isEditing && date === params.date && slot === params.time;
  };

  const handleBooking = async () => {
    if (!service.trim()) {
      Alert.alert("Missing Information", "Please enter a service name.");
      return;
    }

    if (!date) {
      Alert.alert("Select Date", "Please select an appointment date.");
      return;
    }

    if (!time) {
      Alert.alert("Select Time", "Please select an appointment time.");
      return;
    }

    if (slotsLoading || slotsError) {
      Alert.alert(
        "Availability Not Ready",
        "Please wait until available time slots are loaded.",
      );
      return;
    }

    const validDate =
      /^\d{4}-\d{2}-\d{2}$/.test(date) &&
      !Number.isNaN(new Date(`${date}T12:00:00`).getTime()) &&
      formatDateKey(new Date(`${date}T12:00:00`)) === date;

    const validTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(time);

    if (!validDate || !validTime) {
      Alert.alert(
        "Invalid Selection",
        "Please select a valid appointment date and time.",
      );
      return;
    }

    if (date < todayKey || (date === todayKey && isTimeSlotPast(time))) {
      Alert.alert(
        "Invalid Selection",
        "Please select a future appointment date and time.",
      );
      return;
    }

    if (bookedTimes.includes(time) && !isOwnOriginalSlot(time)) {
      Alert.alert(
        "Time Slot Unavailable",
        "This time has already been booked. Please select another time.",
      );
      setTime("");
      return;
    }

    const appointmentData: AppointmentInput = {
      business,
      service: service.trim(),
      date,
      time,
      status: "Pending",
    };

    setLoading(true);

    try {
      if (isEditing && params.id) {
        await updateAppointment(params.id, appointmentData);

        Alert.alert(
          "Appointment Updated",
          "Your appointment has been updated successfully.",
          [
            {
              text: "OK",
              onPress: () => router.replace("/(tabs)/two"),
            },
          ],
        );

        return;
      }

      // Create appointment and reserve its slot atomically
      const appointmentId = await createAppointmentWithSlot(appointmentData);

      try {
        const queueTicket = await addQueueTicket({
          appointmentId,
          business,
          service: service.trim(),
          appointmentDate: date,
          businessTimeZone: "Asia/Colombo",
        });

        Alert.alert(
          "Booking Successful!",
          `Your appointment has been booked.\n\nQueue Number: ${queueTicket.queueNumber}\nBusiness: ${business}\nDate: ${formatDisplayDate(date)}\nTime: ${formatDisplayTime(time)}`,
          [
            {
              text: "View My Queue",
              onPress: () => router.replace("/(tabs)/queue"),
            },
          ],
        );
      } catch (queueError) {
        console.error("Queue ticket error:", queueError);

        Alert.alert(
          "Appointment Saved",
          "Your appointment was saved, but the queue ticket could not be generated. You can view your appointment in My Bookings.",
          [
            {
              text: "View Bookings",
              onPress: () => router.replace("/(tabs)/two"),
            },
          ],
        );
      }
    } catch (error) {
      console.error("Appointment error:", error);

      if (error instanceof Error && error.message === "SLOT_ALREADY_BOOKED") {
        setTime("");

        Alert.alert(
          "Time Slot Unavailable",
          "Sorry, another customer has already booked this time. Please select another available time.",
        );
      } else {
        Alert.alert(
          "Booking Failed",
          "Something went wrong. Please try again.",
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Back Button */}
      <Pressable style={styles.backButton} onPress={() => router.back()}>
        <Ionicons name="arrow-back" size={21} color={theme.colors.text} />
        <Text style={styles.backText}>Back</Text>
      </Pressable>

      {/* Heading */}
      <Text style={styles.heading}>
        {isEditing ? "Edit Appointment" : "Book Appointment"}
      </Text>

      <Text style={styles.subtitle}>
        Choose your service, preferred date and available time.
      </Text>

      {/* Business Information */}
      <View style={styles.businessCard}>
        <View style={styles.businessIcon}>
          <Ionicons
            name="business-outline"
            size={25}
            color={theme.colors.primary}
          />
        </View>

        <View style={styles.businessInfo}>
          <Text style={styles.businessName}>{business}</Text>
          <Text style={styles.category}>{category}</Text>
        </View>
      </View>

      {/* Service Input */}
      <Text style={styles.label}>Service Name</Text>

      <TextInput
        style={styles.input}
        placeholder="Enter required service"
        placeholderTextColor={theme.colors.textSecondary}
        value={service}
        onChangeText={setService}
      />

      {/* Calendar */}
      <Text style={styles.sectionTitle}>Select Appointment Date</Text>

      <View style={styles.calendarCard}>
        <View style={styles.calendarHeader}>
          <Pressable
            style={styles.monthButton}
            onPress={previousMonth}
            disabled={
              calendarMonth.getFullYear() === today.getFullYear() &&
              calendarMonth.getMonth() === today.getMonth()
            }
          >
            <Ionicons name="chevron-back" size={21} color={theme.colors.text} />
          </Pressable>

          <Text style={styles.monthTitle}>
            {MONTH_NAMES[calendarMonth.getMonth()]}{" "}
            {calendarMonth.getFullYear()}
          </Text>

          <Pressable style={styles.monthButton} onPress={nextMonth}>
            <Ionicons
              name="chevron-forward"
              size={21}
              color={theme.colors.text}
            />
          </Pressable>
        </View>

        {/* Weekday Names */}
        <View style={styles.calendarGrid}>
          {WEEK_DAYS.map((day) => (
            <View key={day} style={styles.calendarCell}>
              <Text style={styles.weekDay}>{day}</Text>
            </View>
          ))}
        </View>

        {/* Calendar Dates */}
        <View style={styles.calendarGrid}>
          {calendarDays.map((day, index) => {
            if (day === null) {
              return (
                <View key={`empty-${index}`} style={styles.calendarCell} />
              );
            }

            const dateValue = new Date(
              calendarMonth.getFullYear(),
              calendarMonth.getMonth(),
              day,
            );

            const dateValueKey = formatDateKey(dateValue);
            const isSelected = dateValueKey === date;
            const isPast = dateValueKey < todayKey;

            return (
              <Pressable
                key={dateValueKey}
                disabled={isPast}
                onPress={() => selectDate(day)}
                style={[
                  styles.calendarCell,
                  styles.dateCell,
                  isSelected && styles.selectedDateCell,
                  isPast && styles.disabledDateCell,
                ]}
              >
                <Text
                  style={[
                    styles.dateText,
                    isSelected && styles.selectedDateText,
                    isPast && styles.disabledDateText,
                  ]}
                >
                  {day}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {date ? (
          <View style={styles.selectedDateContainer}>
            <Ionicons name="calendar" size={17} color={theme.colors.primary} />
            <Text style={styles.selectedDateLabel}>
              {formatDisplayDate(date)}
            </Text>
          </View>
        ) : (
          <Text style={styles.helperText}>
            Select a date from the calendar.
          </Text>
        )}
      </View>

      {/* Time Selection */}
      <Text style={styles.sectionTitle}>Select Appointment Time</Text>

      {date ? (
        <>
          {slotsLoading && (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color={theme.colors.primary} />
              <Text style={styles.loadingText}>
                Checking available time slots...
              </Text>
            </View>
          )}

          {slotsError && !slotsLoading && (
            <View style={styles.errorContainer}>
              <Ionicons
                name="alert-circle-outline"
                size={19}
                color={theme.colors.error}
              />
              <Text style={styles.errorText}>
                Unable to load available slots. Please select the date again.
              </Text>

              <Pressable
                onPress={() => {
                  setDate("");
                  setTime("");
                }}
              >
                <Text style={styles.retryText}>Retry</Text>
              </Pressable>
            </View>
          )}

          <View style={styles.timeGrid}>
            {TIME_SLOTS.map((slot) => {
              const isSelected = time === slot;
              const isPast = isTimeSlotPast(slot);
              const isBooked =
                bookedTimes.includes(slot) && !isOwnOriginalSlot(slot);

              const isDisabled =
                isPast || isBooked || slotsLoading || slotsError;

              return (
                <Pressable
                  key={slot}
                  disabled={isDisabled}
                  onPress={() => setTime(slot)}
                  style={[
                    styles.timeSlot,
                    isSelected && styles.selectedTimeSlot,
                    isDisabled && styles.disabledTimeSlot,
                  ]}
                >
                  <Text
                    style={[
                      styles.timeText,
                      isSelected && styles.selectedTimeText,
                      isDisabled && styles.disabledTimeText,
                    ]}
                  >
                    {isBooked ? "Booked" : formatDisplayTime(slot)}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {time && (
            <View style={styles.selectedTimeContainer}>
              <Ionicons
                name="time-outline"
                size={17}
                color={theme.colors.primary}
              />
              <Text style={styles.selectedDateLabel}>
                Selected Time: {formatDisplayTime(time)}
              </Text>
            </View>
          )}

          {!time && !slotsLoading && !slotsError && (
            <Text style={styles.helperText}>
              Choose an available time slot.
            </Text>
          )}

          {!slotsLoading && !slotsError && bookedTimes.length > 0 && (
            <Text style={styles.bookedInfo}>
              Booked time slots are disabled.
            </Text>
          )}
        </>
      ) : (
        <View style={styles.timePlaceholder}>
          <Ionicons
            name="time-outline"
            size={22}
            color={theme.colors.textSecondary}
          />
          <Text style={styles.helperText}>
            Please select a date first to view time slots.
          </Text>
        </View>
      )}

      {/* Information Note */}
      <View style={styles.noteBox}>
        <Ionicons
          name="information-circle-outline"
          size={20}
          color={theme.colors.primary}
        />

        <Text style={styles.noteText}>
          Please arrive 10 minutes before your appointment. Your queue ticket
          will be generated after successful booking.
        </Text>
      </View>

      {/* Confirm Button */}
      <Pressable
        style={[
          styles.bookButton,
          (loading || slotsLoading || slotsError) && styles.disabledButton,
        ]}
        onPress={handleBooking}
        disabled={loading || slotsLoading || slotsError}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <>
            <Text style={styles.bookButtonText}>
              {isEditing ? "Update Appointment" : "Confirm Booking"}
            </Text>

            <Ionicons name="arrow-forward" size={19} color="#FFFFFF" />
          </>
        )}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },

  content: {
    padding: 20,
    paddingBottom: 40,
  },

  backButton: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 22,
  },

  backText: {
    fontSize: 14,
    fontWeight: "600",
    color: theme.colors.text,
    marginLeft: 8,
  },

  heading: {
    fontSize: 25,
    fontWeight: "800",
    color: theme.colors.text,
    marginBottom: 7,
  },

  subtitle: {
    fontSize: 13,
    lineHeight: 20,
    color: theme.colors.textSecondary,
    marginBottom: 22,
  },

  businessCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: 15,
    marginBottom: 22,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },

  businessIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 13,
  },

  businessInfo: {
    flex: 1,
  },

  businessName: {
    fontSize: 16,
    fontWeight: "700",
    color: theme.colors.text,
  },

  category: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 4,
  },

  label: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.text,
    marginBottom: 9,
  },

  input: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 14,
    color: theme.colors.text,
    marginBottom: 22,
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: theme.colors.text,
    marginBottom: 12,
  },

  calendarCard: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 16,
    padding: 14,
    marginBottom: 24,
  },

  calendarHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 15,
  },

  monthButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: theme.colors.background,
    alignItems: "center",
    justifyContent: "center",
  },

  monthTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: theme.colors.text,
  },

  calendarGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },

  calendarCell: {
    width: "14.2857%",
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },

  weekDay: {
    fontSize: 11,
    fontWeight: "700",
    color: theme.colors.textSecondary,
  },

  dateCell: {
    borderRadius: 12,
  },

  selectedDateCell: {
    backgroundColor: theme.colors.primary,
  },

  disabledDateCell: {
    opacity: 0.3,
  },

  dateText: {
    fontSize: 13,
    fontWeight: "600",
    color: theme.colors.text,
  },

  selectedDateText: {
    color: "#FFFFFF",
  },

  disabledDateText: {
    color: theme.colors.textSecondary,
  },

  selectedDateContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
    gap: 7,
  },

  selectedDateLabel: {
    fontSize: 13,
    color: theme.colors.primary,
    fontWeight: "700",
  },

  helperText: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 8,
    lineHeight: 18,
  },

  loadingContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },

  loadingText: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginLeft: 8,
  },

  errorContainer: {
    backgroundColor: "#FEF2F2",
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
    gap: 6,
  },

  errorText: {
    fontSize: 12,
    color: theme.colors.error,
    lineHeight: 18,
  },

  retryText: {
    color: theme.colors.primary,
    fontSize: 13,
    fontWeight: "700",
    marginTop: 4,
  },

  timeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 5,
  },

  timeSlot: {
    width: "22%",
    minHeight: 43,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },

  selectedTimeSlot: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },

  disabledTimeSlot: {
    backgroundColor: "#F1F5F9",
    opacity: 0.4,
  },

  timeText: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.colors.text,
  },

  selectedTimeText: {
    color: "#FFFFFF",
  },

  disabledTimeText: {
    color: theme.colors.textSecondary,
  },

  selectedTimeContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 10,
  },

  bookedInfo: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    marginTop: 8,
  },

  timePlaceholder: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
  },

  noteBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "#EFF6FF",
    padding: 14,
    borderRadius: 12,
    marginTop: 25,
    marginBottom: 22,
    gap: 9,
  },

  noteText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 19,
    color: theme.colors.text,
  },

  bookButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.md,
    paddingVertical: 16,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },

  bookButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },

  disabledButton: {
    opacity: 0.6,
  },
});
