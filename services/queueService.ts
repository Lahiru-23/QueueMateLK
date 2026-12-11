import {
  collection,
  doc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";

import { auth, db } from "@/constants/firebase";

// Queue status types
export type QueueStatus = "Waiting" | "Serving" | "Completed" | "Cancelled";

// Input required to generate a queue ticket
export type QueueInput = {
  appointmentId: string;
  business: string;
  service: string;
  appointmentDate: string; // YYYY-MM-DD
  businessTimeZone?: string;
};

// Get logged-in user's ID
function getCurrentUserId(): string {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please login to continue.");
  }

  return user.uid;
}

// Generate a safe business key
function getBusinessKey(business: string): string {
  const key = business
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return key || "business";
}

// CREATE - Generate a daily queue ticket
export async function addQueueTicket(queue: QueueInput) {
  const userId = getCurrentUserId();

  if (!queue.business.trim()) {
    throw new Error("Business name is required.");
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(queue.appointmentDate)) {
    throw new Error("Appointment date must use YYYY-MM-DD format.");
  }

  const businessKey = getBusinessKey(queue.business);

  // Each business gets a separate counter for each date
  const counterId = `${businessKey}_${queue.appointmentDate}`;

  const counterRef = doc(db, "queueCounters", counterId);

  // Generate a unique queue document reference
  const queueRef = doc(collection(db, "queues"));

  const businessTimeZone = queue.businessTimeZone || "Asia/Colombo";

  // Transaction prevents duplicate queue numbers
  const result = await runTransaction(db, async (transaction) => {
    const counterSnapshot = await transaction.get(counterRef);

    const lastNumber = counterSnapshot.exists()
      ? counterSnapshot.data().lastNumber
      : 0;

    const nextNumber = lastNumber + 1;

    const queueNumber = `Q${String(nextNumber).padStart(3, "0")}`;

    // Update daily business counter
    transaction.set(counterRef, {
      business: queue.business,
      queueDate: queue.appointmentDate,
      businessTimeZone,
      lastNumber: nextNumber,
      updatedAt: serverTimestamp(),
    });

    // Save queue ticket
    transaction.set(queueRef, {
      appointmentId: queue.appointmentId,
      business: queue.business,
      service: queue.service,
      userId,
      queueNumber,
      queuePosition: nextNumber,
      queueDate: queue.appointmentDate,
      businessTimeZone,
      status: "Waiting" as QueueStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return {
      id: queueRef.id,
      queueNumber,
      queuePosition: nextNumber,
    };
  });

  return result;
}

// READ - Get current user's queue tickets
export async function getMyQueueTickets() {
  const userId = getCurrentUserId();

  const queuesQuery = query(
    collection(db, "queues"),
    where("userId", "==", userId),
  );

  const snapshot = await getDocs(queuesQuery);

  return snapshot.docs.map((document) => ({
    id: document.id,
    ...document.data(),
  }));
}

// Get average service duration based on business
export function getAverageServiceTime(business: string): number {
  const businessName = business.trim().toLowerCase();

  if (businessName === "lanka medical centre") {
    return 10;
  }

  if (businessName === "glow beauty salon") {
    return 30;
  }

  // Default service duration
  return 10;
}

// Calculate estimated waiting time in minutes
export function getEstimatedWaitingTime(
  business: string,
  queuePosition: number,
): number {
  if (queuePosition <= 1) {
    return 0;
  }

  const averageServiceTime = getAverageServiceTime(business);

  return (queuePosition - 1) * averageServiceTime;
}
// READ - Get all queue tickets (Admin only)
export async function getAllQueueTickets() {
  const queuesQuery = query(collection(db, "queues"));

  const snapshot = await getDocs(queuesQuery);

  return snapshot.docs.map((document) => ({
    id: document.id,
    ...document.data(),
  }));
}

// UPDATE - Change queue ticket status (Admin only)
export async function updateQueueTicketStatus(
  queueId: string,
  status: QueueStatus,
) {
  const queueRef = doc(db, "queues", queueId);

  await updateDoc(queueRef, {
    status,
    updatedAt: serverTimestamp(),
  });
}
