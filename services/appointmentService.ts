import {
  addDoc,
  collection,
  doc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from "firebase/firestore";

import { auth, db } from "@/constants/firebase";

// Appointment status types
export type AppointmentStatus =
  | "Pending"
  | "Confirmed"
  | "Completed"
  | "Cancelled";

// Appointment data structure
export type AppointmentInput = {
  business: string;
  service: string;
  date: string;
  time: string;
  status: AppointmentStatus;
};

// Get currently logged-in user's ID
function getCurrentUserId(): string {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please login to continue.");
  }

  return user.uid;
}

// Generate a unique Firestore document ID for a time slot
function getSlotId(business: string, date: string, time: string): string {
  const businessKey = encodeURIComponent(business.trim().toLowerCase());

  return `${businessKey}_${date}_${time.replace(":", "-")}`;
}

// Only active appointments should reserve a slot
function shouldReserveSlot(status: AppointmentStatus): boolean {
  return status !== "Cancelled" && status !== "Completed";
}

// CREATE - Add an appointment (legacy method)
export async function addAppointment(appointment: AppointmentInput) {
  const userId = getCurrentUserId();

  const docRef = await addDoc(collection(db, "appointments"), {
    ...appointment,
    userId,
    createdAt: serverTimestamp(),
  });

  return docRef.id;
}

// CREATE - Book appointment and reserve slot atomically
export async function createAppointmentWithSlot(appointment: AppointmentInput) {
  const userId = getCurrentUserId();

  const appointmentRef = doc(collection(db, "appointments"));

  const slotRef = doc(
    db,
    "bookedSlots",
    getSlotId(appointment.business, appointment.date, appointment.time),
  );

  await runTransaction(db, async (transaction) => {
    const slotSnapshot = await transaction.get(slotRef);

    if (slotSnapshot.exists()) {
      throw new Error("SLOT_ALREADY_BOOKED");
    }

    transaction.set(appointmentRef, {
      ...appointment,
      userId,
      createdAt: serverTimestamp(),
    });

    transaction.set(slotRef, {
      business: appointment.business,
      date: appointment.date,
      time: appointment.time,
      appointmentId: appointmentRef.id,
      userId,
      createdAt: serverTimestamp(),
    });
  });

  return appointmentRef.id;
}

// READ - Get appointments belonging to current user
export async function getAppointments() {
  const userId = getCurrentUserId();

  const appointmentsQuery = query(
    collection(db, "appointments"),
    where("userId", "==", userId),
  );

  const snapshot = await getDocs(appointmentsQuery);

  return snapshot.docs.map((document) => ({
    id: document.id,
    ...document.data(),
  }));
}

// READ - Get booked time slots for a business and date
export async function getBookedTimeSlots(
  business: string,
  date: string,
): Promise<string[]> {
  getCurrentUserId();

  const bookedSlotsQuery = query(
    collection(db, "bookedSlots"),
    where("business", "==", business),
    where("date", "==", date),
  );

  const snapshot = await getDocs(bookedSlotsQuery);

  return snapshot.docs.map((document) => {
    return document.data().time as string;
  });
}

// UPDATE - Update appointment and manage its reserved slot
export async function updateAppointment(
  appointmentId: string,
  updates: Partial<AppointmentInput>,
) {
  const userId = getCurrentUserId();

  const appointmentRef = doc(db, "appointments", appointmentId);

  await runTransaction(db, async (transaction) => {
    const appointmentSnapshot = await transaction.get(appointmentRef);

    if (!appointmentSnapshot.exists()) {
      throw new Error("APPOINTMENT_NOT_FOUND");
    }

    const oldAppointment = appointmentSnapshot.data();

    if (oldAppointment.userId !== userId) {
      throw new Error("UNAUTHORIZED_APPOINTMENT");
    }

    const updatedAppointment = {
      ...oldAppointment,
      ...updates,
    } as AppointmentInput;

    const oldSlotRef = doc(
      db,
      "bookedSlots",
      getSlotId(
        oldAppointment.business,
        oldAppointment.date,
        oldAppointment.time,
      ),
    );

    const reserveNewSlot = shouldReserveSlot(updatedAppointment.status);

    const newSlotRef = reserveNewSlot
      ? doc(
          db,
          "bookedSlots",
          getSlotId(
            updatedAppointment.business,
            updatedAppointment.date,
            updatedAppointment.time,
          ),
        )
      : null;

    const slotChanged = oldSlotRef.id !== newSlotRef?.id;

    // Read the new slot before writing
    if (newSlotRef) {
      const newSlotSnapshot = await transaction.get(newSlotRef);

      if (
        newSlotSnapshot.exists() &&
        newSlotSnapshot.data().appointmentId !== appointmentId
      ) {
        throw new Error("SLOT_ALREADY_BOOKED");
      }
    }

    // Update appointment
    transaction.update(appointmentRef, {
      ...updates,
      updatedAt: serverTimestamp(),
    });

    // Release old slot if changed or inactive
    if (slotChanged) {
      transaction.delete(oldSlotRef);
    }

    // Reserve the new slot
    if (newSlotRef) {
      transaction.set(newSlotRef, {
        business: updatedAppointment.business,
        date: updatedAppointment.date,
        time: updatedAppointment.time,
        appointmentId,
        userId,
        createdAt: serverTimestamp(),
      });
    }
  });
}

// DELETE - Delete appointment and release its slot
export async function deleteAppointment(appointmentId: string) {
  const userId = getCurrentUserId();

  const appointmentRef = doc(db, "appointments", appointmentId);

  await runTransaction(db, async (transaction) => {
    // 1. Read appointment
    const appointmentSnapshot = await transaction.get(appointmentRef);

    if (!appointmentSnapshot.exists()) {
      return;
    }

    const appointment = appointmentSnapshot.data();

    if (appointment.userId !== userId) {
      throw new Error("UNAUTHORIZED_APPOINTMENT");
    }

    // 2. Find its reserved slot
    const slotRef = doc(
      db,
      "bookedSlots",
      getSlotId(appointment.business, appointment.date, appointment.time),
    );

    const slotSnapshot = await transaction.get(slotRef);

    // 3. Start writes only after all reads
    if (slotSnapshot.exists()) {
      const slotData = slotSnapshot.data();

      if (
        slotData.appointmentId !== appointmentId ||
        (slotData.userId && slotData.userId !== userId)
      ) {
        throw new Error("SLOT_OWNERSHIP_MISMATCH");
      }

      transaction.delete(slotRef);
    }

    // 4. Delete appointment
    transaction.delete(appointmentRef);
  });
}
