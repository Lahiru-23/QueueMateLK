import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import theme from "../constants/theme";
import {
  createAppointmentWithSlot,
  getBookedTimeSlots,
  updateAppointment,
  type AppointmentInput,
} from "../services/appointmentService";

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

  const date = new Date(`${value}T12:00:00`);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-LK", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

const formatDisplayTime = (value: string) => {
  if (!value) return "";

  const [hours, minutes] = value.split(":").map(Number);
  const date = new Date();

  date.setHours(hours, minutes, 0, 0);

  return date.toLocaleTimeString("en-LK", {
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
  const [serviceError, setServiceError] = useState("");

  const isSubmittingRef = useRef(false);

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

  // Load booked slots when the selected date changes.
  useEffect(() => {
    let isActive = true;

    const loadBookedSlots = async () => {
      if (!date) {
        setBookedTimes([]);
        setSlotsError(false);
        setSlotsLoading(false);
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

  // Calendar navigation.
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

  // Select appointment date.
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

  // Check whether a time slot has already passed.
  const isTimeSlotPast = (slot: string) => {
    if (!date) return false;

    if (date < todayKey) return true;
    if (date > todayKey) return false;

    const [hours, minutes] = slot.split(":").map(Number);

    const slotDate = new Date();
    slotDate.setHours(hours, minutes, 0, 0);

    return slotDate <= new Date();
  };

  // Keep the original slot available while editing.
  const isOwnOriginalSlot = (slot: string) => {
    return isEditing && date === params.date && slot === params.time;
  };

  // Confirm booking.
  const handleBooking = async () => {
    const trimmedService = service.trim();

    if (!trimmedService) {
      setServiceError("Service name is required.");
      return;
    }

    if (trimmedService.length > 100) {
      setServiceError("Service name cannot exceed 100 characters.");
      return;
    }

    setServiceError("");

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

    if (isSubmittingRef.current) return;

    isSubmittingRef.current = true;
    setLoading(true);

    const appointmentData: AppointmentInput = {
      business,
      service: trimmedService,
      date,
      time,
      status: "Pending",
    };

    try {
      // Update an existing appointment.
      if (isEditing && params.id) {
        await updateAppointment(params.id, appointmentData);

        Alert.alert(
          "Appointment Updated",
          "Your appointment has been updated successfully.",
          [
            {
              text: "View My Bookings",
              onPress: () => router.replace("/(tabs)/two"),
            },
          ],
        );

        return;
      }

      // Create appointment and reserve the selected time slot.
      // Queue tickets are generated later, after QR check-in.
      await createAppointmentWithSlot(appointmentData);

      Alert.alert(
        "Booking Successful!",
        `Your appointment has been booked successfully.\n\nBusiness: ${business}\nService: ${trimmedService}\nDate: ${formatDisplayDate(date)}\nTime: ${formatDisplayTime(time)}\n\nPlease scan the business QR code when you arrive to receive your queue number.`,
        [
          {
            text: "View My Bookings",
            onPress: () => router.replace("/(tabs)/two"),
          },
        ],
      );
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
      isSubmittingRef.current = false;
    }
  };

  const isCurrentMonth =
    calendarMonth.getFullYear() === today.getFullYear() &&
    calendarMonth.getMonth() === today.getMonth();

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* HEADER */}
        <View style={styles.header}>
          <Pressable
            style={styles.backButton}
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="arrow-back" size={21} color={theme.colors.text} />
          </Pressable>

          <View style={styles.headerText}>
            <Text style={styles.headerTitle}>
              {isEditing ? "Edit Appointment" : "Book Appointment"}
            </Text>

            <Text style={styles.headerSubtitle}>
              {isEditing
                ? "Update your appointment details"
                : "Schedule your visit in a few steps"}
            </Text>
          </View>

          <View style={styles.headerIcon}>
            <Ionicons
              name="calendar-outline"
              size={23}
              color={theme.colors.primary}
            />
          </View>
        </View>

        {/* PROGRESS INDICATOR */}
        <View style={styles.progressContainer}>
          <View style={styles.progressLine}>
            <View style={styles.progressActive} />
          </View>

          <Text style={styles.progressText}>
            {isEditing ? "UPDATE YOUR BOOKING" : "APPOINTMENT DETAILS"}
          </Text>
        </View>

        {/* BUSINESS CARD */}
        <View style={styles.businessCard}>
          <View style={styles.businessIcon}>
            <Ionicons name="business" size={27} color={theme.colors.primary} />
          </View>

          <View style={styles.businessInfo}>
            <Text style={styles.smallLabel}>BOOKING AT</Text>
            <Text style={styles.businessName}>{business}</Text>

            <View style={styles.categoryRow}>
              <Ionicons
                name="pricetag-outline"
                size={13}
                color={theme.colors.textSecondary}
              />
              <Text style={styles.category}>{category}</Text>
            </View>
          </View>

          <Ionicons
            name="checkmark-circle"
            size={22}
            color={theme.colors.success}
          />
        </View>

        {/* SERVICE INPUT */}
        <View style={styles.section}>
          <View style={styles.sectionHeading}>
            <View style={styles.sectionNumber}>
              <Text style={styles.sectionNumberText}>01</Text>
            </View>

            <View>
              <Text style={styles.sectionTitle}>Select Your Service</Text>
              <Text style={styles.sectionSubtitle}>
                What service do you need?
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.inputContainer,
              serviceError ? styles.inputError : null,
            ]}
          >
            <Ionicons
              name="medical-outline"
              size={21}
              color={theme.colors.primary}
            />

            <TextInput
              style={styles.input}
              placeholder="Enter required service"
              placeholderTextColor={theme.colors.textSecondary}
              value={service}
              maxLength={100}
              onChangeText={(value) => {
                setService(value);

                if (value.trim()) {
                  setServiceError("");
                }
              }}
              returnKeyType="done"
            />

            {service.length > 0 && (
              <Ionicons
                name="checkmark-circle"
                size={19}
                color={theme.colors.success}
              />
            )}
          </View>

          {serviceError ? (
            <Text style={styles.serviceErrorText}>{serviceError}</Text>
          ) : (
            <Text style={styles.characterCount}>
              {service.length}/100 characters
            </Text>
          )}
        </View>

        {/* CALENDAR */}
        <View style={styles.section}>
          <View style={styles.sectionHeading}>
            <View style={styles.sectionNumber}>
              <Text style={styles.sectionNumberText}>02</Text>
            </View>

            <View>
              <Text style={styles.sectionTitle}>Choose a Date</Text>
              <Text style={styles.sectionSubtitle}>
                Select your preferred appointment date
              </Text>
            </View>
          </View>

          <View style={styles.calendarCard}>
            <View style={styles.calendarHeader}>
              <Pressable
                style={[
                  styles.monthButton,
                  isCurrentMonth && styles.monthButtonDisabled,
                ]}
                onPress={previousMonth}
                disabled={isCurrentMonth}
              >
                <Ionicons
                  name="chevron-back"
                  size={20}
                  color={isCurrentMonth ? "#B8C1D1" : theme.colors.text}
                />
              </Pressable>

              <View style={styles.monthCenter}>
                <Text style={styles.monthTitle}>
                  {MONTH_NAMES[calendarMonth.getMonth()]}
                </Text>
                <Text style={styles.monthYear}>
                  {calendarMonth.getFullYear()}
                </Text>
              </View>

              <Pressable style={styles.monthButton} onPress={nextMonth}>
                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color={theme.colors.text}
                />
              </Pressable>
            </View>

            <View style={styles.calendarGrid}>
              {WEEK_DAYS.map((day) => (
                <View key={day} style={styles.calendarCell}>
                  <Text style={styles.weekDay}>{day}</Text>
                </View>
              ))}
            </View>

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
                const isToday = dateValueKey === todayKey;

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
                        isToday && !isSelected && styles.todayDateText,
                      ]}
                    >
                      {day}
                    </Text>

                    {isToday && !isSelected && <View style={styles.todayDot} />}
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.calendarLegend}>
              <View style={styles.legendItem}>
                <View style={styles.selectedLegend} />
                <Text style={styles.legendText}>Selected</Text>
              </View>

              <View style={styles.legendItem}>
                <View style={styles.todayLegend} />
                <Text style={styles.legendText}>Today</Text>
              </View>

              <View style={styles.legendItem}>
                <View style={styles.disabledLegend} />
                <Text style={styles.legendText}>Unavailable</Text>
              </View>
            </View>

            {date ? (
              <View style={styles.selectedDateContainer}>
                <View style={styles.selectedDateIcon}>
                  <Ionicons
                    name="calendar"
                    size={19}
                    color={theme.colors.primary}
                  />
                </View>

                <View style={styles.selectedDateInfo}>
                  <Text style={styles.selectedDateCaption}>
                    YOUR SELECTED DATE
                  </Text>
                  <Text style={styles.selectedDateLabel}>
                    {formatDisplayDate(date)}
                  </Text>
                </View>

                <Ionicons
                  name="checkmark-circle"
                  size={21}
                  color={theme.colors.success}
                />
              </View>
            ) : (
              <View style={styles.helperContainer}>
                <Ionicons
                  name="information-circle-outline"
                  size={17}
                  color={theme.colors.textSecondary}
                />
                <Text style={styles.helperText}>
                  Select a date from the calendar.
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* TIME SLOTS */}
        <View style={styles.section}>
          <View style={styles.sectionHeading}>
            <View style={styles.sectionNumber}>
              <Text style={styles.sectionNumberText}>03</Text>
            </View>

            <View>
              <Text style={styles.sectionTitle}>Choose a Time</Text>
              <Text style={styles.sectionSubtitle}>
                Select an available time slot
              </Text>
            </View>
          </View>

          {!date ? (
            <View style={styles.timePlaceholder}>
              <View style={styles.placeholderIcon}>
                <Ionicons
                  name="time-outline"
                  size={27}
                  color={theme.colors.primary}
                />
              </View>

              <Text style={styles.placeholderTitle}>Select a date first</Text>

              <Text style={styles.helperText}>
                Available time slots will appear here after selecting a date.
              </Text>
            </View>
          ) : (
            <>
              {slotsLoading && (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator
                    size="small"
                    color={theme.colors.primary}
                  />
                  <Text style={styles.loadingText}>
                    Checking available time slots...
                  </Text>
                </View>
              )}

              {slotsError && !slotsLoading && (
                <View style={styles.errorContainer}>
                  <Ionicons
                    name="alert-circle-outline"
                    size={21}
                    color={theme.colors.error}
                  />

                  <View style={styles.errorInfo}>
                    <Text style={styles.errorTitle}>
                      Unable to load availability
                    </Text>
                    <Text style={styles.errorText}>
                      Please select the date again to retry.
                    </Text>
                  </View>

                  <Pressable
                    onPress={() => {
                      const selectedDate = date;
                      setDate("");
                      setTime("");

                      setTimeout(() => {
                        setDate(selectedDate);
                      }, 0);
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
                        isBooked && styles.bookedTimeSlot,
                        isPast && styles.pastTimeSlot,
                        (slotsLoading || slotsError) && styles.disabledTimeSlot,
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

                      {isSelected && (
                        <Ionicons
                          name="checkmark-circle"
                          size={13}
                          color="#FFFFFF"
                        />
                      )}
                    </Pressable>
                  );
                })}
              </View>

              {!slotsLoading && !slotsError && (
                <View style={styles.slotLegend}>
                  <View style={styles.legendItem}>
                    <View style={styles.availableDot} />
                    <Text style={styles.legendText}>Available</Text>
                  </View>

                  <View style={styles.legendItem}>
                    <View style={styles.selectedDot} />
                    <Text style={styles.legendText}>Selected</Text>
                  </View>

                  <View style={styles.legendItem}>
                    <View style={styles.bookedDot} />
                    <Text style={styles.legendText}>Booked / Past</Text>
                  </View>
                </View>
              )}

              {time && (
                <View style={styles.selectedTimeContainer}>
                  <View style={styles.selectedTimeIcon}>
                    <Ionicons
                      name="time"
                      size={19}
                      color={theme.colors.primary}
                    />
                  </View>

                  <View style={styles.selectedDateInfo}>
                    <Text style={styles.selectedDateCaption}>
                      YOUR SELECTED TIME
                    </Text>
                    <Text style={styles.selectedDateLabel}>
                      {formatDisplayTime(time)}
                    </Text>
                  </View>

                  <Ionicons
                    name="checkmark-circle"
                    size={21}
                    color={theme.colors.success}
                  />
                </View>
              )}
            </>
          )}
        </View>

        {/* INFORMATION */}
        <View style={styles.noteBox}>
          <View style={styles.noteIcon}>
            <Ionicons
              name="information-circle"
              size={23}
              color={theme.colors.primary}
            />
          </View>

          <View style={styles.noteContent}>
            <Text style={styles.noteTitle}>Before You Visit</Text>
            <Text style={styles.noteText}>
              Please arrive 10 minutes before your appointment. Scan the
              business QR code when you arrive to receive your queue number.
            </Text>
          </View>
        </View>

        {/* BOOKING BUTTON */}
        <Pressable
          style={({ pressed }) => [
            styles.bookButton,
            (loading || slotsLoading || slotsError) && styles.disabledButton,
            pressed && styles.bookButtonPressed,
          ]}
          onPress={handleBooking}
          disabled={loading || slotsLoading || slotsError}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Ionicons
                name={isEditing ? "save-outline" : "calendar-outline"}
                size={21}
                color="#FFFFFF"
              />

              <Text style={styles.bookButtonText}>
                {isEditing ? "Update Appointment" : "Confirm Booking"}
              </Text>

              <Ionicons name="arrow-forward" size={19} color="#FFFFFF" />
            </>
          )}
        </Pressable>

        <Text style={styles.footerText}>
          QueueMate LK • Your time. Your turn.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 35,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 22,
    gap: 12,
  },
  backButton: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 21,
    fontWeight: "800",
    color: theme.colors.text,
  },
  headerSubtitle: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    marginTop: 4,
  },
  headerIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: "#EAF1FF",
    alignItems: "center",
    justifyContent: "center",
  },
  progressContainer: {
    marginBottom: 23,
  },
  progressLine: {
    height: 5,
    backgroundColor: "#E4EAF4",
    borderRadius: 5,
    overflow: "hidden",
    marginBottom: 9,
  },
  progressActive: {
    width: "100%",
    height: "100%",
    backgroundColor: theme.colors.primary,
    borderRadius: 5,
  },
  progressText: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.1,
    color: theme.colors.primary,
  },
  businessCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 18,
    padding: 15,
    marginBottom: 28,
    gap: 13,
  },
  businessIcon: {
    width: 53,
    height: 53,
    borderRadius: 16,
    backgroundColor: "#EAF1FF",
    alignItems: "center",
    justifyContent: "center",
  },
  businessInfo: {
    flex: 1,
  },
  smallLabel: {
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1,
    color: theme.colors.textSecondary,
    marginBottom: 5,
  },
  businessName: {
    fontSize: 15,
    fontWeight: "800",
    color: theme.colors.text,
  },
  categoryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 6,
  },
  category: {
    fontSize: 11,
    color: theme.colors.textSecondary,
  },
  section: {
    marginBottom: 27,
  },
  sectionHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    marginBottom: 16,
  },
  sectionNumber: {
    width: 39,
    height: 39,
    borderRadius: 13,
    backgroundColor: "#EAF1FF",
    alignItems: "center",
    justifyContent: "center",
  },
  sectionNumberText: {
    fontSize: 12,
    fontWeight: "800",
    color: theme.colors.primary,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: theme.colors.text,
  },
  sectionSubtitle: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    marginTop: 4,
  },
  inputContainer: {
    minHeight: 55,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 14,
    paddingHorizontal: 15,
    gap: 11,
  },
  input: {
    flex: 1,
    minHeight: 52,
    fontSize: 13,
    color: theme.colors.text,
  },
  inputError: {
    borderColor: theme.colors.error,
  },
  serviceErrorText: {
    color: theme.colors.error,
    fontSize: 11,
    marginTop: 7,
  },
  characterCount: {
    color: theme.colors.textSecondary,
    fontSize: 10,
    textAlign: "right",
    marginTop: 7,
  },
  calendarCard: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 19,
    padding: 14,
  },
  calendarHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 17,
  },
  monthButton: {
    width: 37,
    height: 37,
    borderRadius: 12,
    backgroundColor: theme.colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  monthButtonDisabled: {
    opacity: 0.45,
  },
  monthCenter: {
    alignItems: "center",
  },
  monthTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: theme.colors.text,
  },
  monthYear: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  calendarGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  calendarCell: {
    width: "14.2857%",
    height: 43,
    alignItems: "center",
    justifyContent: "center",
  },
  weekDay: {
    fontSize: 11,
    fontWeight: "700",
    color: theme.colors.textSecondary,
  },
  dateCell: {
    borderRadius: 13,
    position: "relative",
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
    fontWeight: "800",
  },
  disabledDateText: {
    color: theme.colors.textSecondary,
  },
  todayDateText: {
    color: theme.colors.primary,
    fontWeight: "900",
  },
  todayDot: {
    position: "absolute",
    bottom: 4,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.colors.primary,
  },
  calendarLegend: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginTop: 14,
    paddingTop: 13,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  legendText: {
    fontSize: 10,
    color: theme.colors.textSecondary,
  },
  selectedLegend: {
    width: 9,
    height: 9,
    borderRadius: 3,
    backgroundColor: theme.colors.primary,
  },
  todayLegend: {
    width: 9,
    height: 9,
    borderRadius: 3,
    borderWidth: 2,
    borderColor: theme.colors.primary,
  },
  disabledLegend: {
    width: 9,
    height: 9,
    borderRadius: 3,
    backgroundColor: "#D1D5DB",
  },
  selectedDateContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EAF1FF",
    borderRadius: 13,
    padding: 12,
    marginTop: 15,
    gap: 10,
  },
  selectedDateIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  selectedDateInfo: {
    flex: 1,
  },
  selectedDateCaption: {
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.7,
    color: theme.colors.textSecondary,
    marginBottom: 4,
  },
  selectedDateLabel: {
    fontSize: 12,
    fontWeight: "800",
    color: theme.colors.primary,
  },
  helperContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 15,
  },
  helperText: {
    fontSize: 11,
    lineHeight: 17,
    color: theme.colors.textSecondary,
    textAlign: "center",
  },
  timePlaceholder: {
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 17,
    padding: 24,
  },
  placeholderIcon: {
    width: 55,
    height: 55,
    borderRadius: 18,
    backgroundColor: "#EAF1FF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  placeholderTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: theme.colors.text,
    marginBottom: 5,
  },
  loadingContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.surface,
    padding: 14,
    borderRadius: 12,
    marginBottom: 13,
    gap: 9,
  },
  loadingText: {
    fontSize: 11,
    color: theme.colors.textSecondary,
  },
  errorContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FEF2F2",
    padding: 12,
    borderRadius: 12,
    marginBottom: 13,
    gap: 9,
  },
  errorInfo: {
    flex: 1,
  },
  errorTitle: {
    fontSize: 11,
    fontWeight: "800",
    color: theme.colors.error,
  },
  errorText: {
    fontSize: 10,
    color: theme.colors.error,
    marginTop: 4,
  },
  retryText: {
    fontSize: 11,
    fontWeight: "800",
    color: theme.colors.primary,
  },
  timeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 10,
  },
  timeSlot: {
    width: "31.5%",
    minHeight: 45,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    paddingHorizontal: 4,
  },
  selectedTimeSlot: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  bookedTimeSlot: {
    backgroundColor: "#FEF2F2",
    borderColor: "#FECACA",
  },
  pastTimeSlot: {
    backgroundColor: "#F1F5F9",
  },
  disabledTimeSlot: {
    opacity: 0.45,
  },
  timeText: {
    fontSize: 11,
    fontWeight: "700",
    color: theme.colors.text,
  },
  selectedTimeText: {
    color: "#FFFFFF",
  },
  disabledTimeText: {
    color: theme.colors.textSecondary,
  },
  slotLegend: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginTop: 17,
  },
  availableDot: {
    width: 9,
    height: 9,
    borderRadius: 3,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  selectedDot: {
    width: 9,
    height: 9,
    borderRadius: 3,
    backgroundColor: theme.colors.primary,
  },
  bookedDot: {
    width: 9,
    height: 9,
    borderRadius: 3,
    backgroundColor: "#FECACA",
  },
  selectedTimeContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EAF1FF",
    borderRadius: 13,
    padding: 12,
    marginTop: 17,
    gap: 10,
  },
  selectedTimeIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  noteBox: {
    flexDirection: "row",
    backgroundColor: "#EAF1FF",
    borderRadius: 15,
    padding: 14,
    marginTop: 2,
    marginBottom: 23,
    gap: 11,
  },
  noteIcon: {
    marginTop: 1,
  },
  noteContent: {
    flex: 1,
  },
  noteTitle: {
    fontSize: 12,
    fontWeight: "800",
    color: theme.colors.primary,
    marginBottom: 5,
  },
  noteText: {
    fontSize: 11,
    lineHeight: 18,
    color: theme.colors.text,
  },
  bookButton: {
    minHeight: 56,
    backgroundColor: theme.colors.primary,
    borderRadius: 15,
    paddingHorizontal: 17,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 11,
    elevation: 3,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 7,
  },
  bookButtonPressed: {
    opacity: 0.8,
  },
  bookButtonText: {
    flex: 1,
    textAlign: "center",
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
  disabledButton: {
    opacity: 0.55,
    elevation: 0,
  },
  footerText: {
    textAlign: "center",
    fontSize: 10,
    color: theme.colors.textSecondary,
    marginTop: 19,
  },
});
