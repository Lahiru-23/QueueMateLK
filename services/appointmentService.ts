import {
    addDoc,
    collection,
    deleteDoc,
    doc,
    getDocs,
    query,
    serverTimestamp,
    updateDoc,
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

// CREATE - Add a new appointment
export async function addAppointment(appointment: AppointmentInput) {
  const userId = getCurrentUserId();

  const docRef = await addDoc(collection(db, "appointments"), {
    ...appointment,
    userId,
    createdAt: serverTimestamp(),
  });

  return docRef.id;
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

// UPDATE - Update an existing appointment
export async function updateAppointment(
  appointmentId: string,
  updates: Partial<AppointmentInput>,
) {
  getCurrentUserId();

  const appointmentRef = doc(db, "appointments", appointmentId);

  await updateDoc(appointmentRef, updates);
}

// DELETE - Delete an existing appointment
export async function deleteAppointment(appointmentId: string) {
  getCurrentUserId();

  const appointmentRef = doc(db, "appointments", appointmentId);

  await deleteDoc(appointmentRef);
}
