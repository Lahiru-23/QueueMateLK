import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  where,
  type Unsubscribe,
} from "firebase/firestore";

import { auth, db } from "@/constants/firebase";

export type QueueStatus = "Waiting" | "Serving" | "Completed" | "Cancelled";

export type QueueInput = {
  appointmentId: string;
  business: string;
  service: string;
  appointmentDate: string;
  businessTimeZone?: string;
};

export type QueueTicket = {
  id: string;
  appointmentId: string;
  business: string;
  service: string;
  userId: string;
  queueNumber: string;
  queuePosition: number;
  queueDate: string;
  businessTimeZone: string;
  status: QueueStatus;
  createdAt?: {
    toMillis?: () => number;
  };
  updatedAt?: unknown;
  checkInAt?: unknown;
};

function getCurrentUserId(): string {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please login to continue.");
  }

  return user.uid;
}

function getBusinessKey(business: string): string {
  const key = business
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return key || "business";
}

function getTodayInTimeZone(timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;

  if (!year || !month || !day) {
    throw new Error("Unable to determine today's date.");
  }

  return `${year}-${month}-${day}`;
}

// CHECK-IN - Validate appointment and generate one queue ticket.
export async function checkInAppointment(
  appointmentId: string,
  qrBusiness: string,
) {
  const userId = getCurrentUserId();

  if (!appointmentId.trim() || !qrBusiness.trim()) {
    throw new Error("Invalid check-in information.");
  }

  const businessTimeZone = "Asia/Colombo";
  const today = getTodayInTimeZone(businessTimeZone);

  const appointmentRef = doc(db, "appointments", appointmentId);

  // One queue ticket per appointment.
  const queueRef = doc(db, "queues", appointmentId);

  const result = await runTransaction(db, async (transaction) => {
    const appointmentSnapshot = await transaction.get(appointmentRef);

    if (!appointmentSnapshot.exists()) {
      throw new Error("APPOINTMENT_NOT_FOUND");
    }

    const appointment = appointmentSnapshot.data();

    if (appointment.userId !== userId) {
      throw new Error("UNAUTHORIZED_APPOINTMENT");
    }

    if (
      appointment.business.trim().toLowerCase() !==
      qrBusiness.trim().toLowerCase()
    ) {
      throw new Error("BUSINESS_MISMATCH");
    }

    if (appointment.date !== today) {
      throw new Error("CHECK_IN_DATE_MISMATCH");
    }

    if (
      appointment.status !== "Pending" &&
      appointment.status !== "Confirmed"
    ) {
      throw new Error("APPOINTMENT_NOT_ACTIVE");
    }

    // Prevent duplicate check-ins.
    const existingTicket = await transaction.get(queueRef);

    if (existingTicket.exists()) {
      throw new Error("ALREADY_CHECKED_IN");
    }

    const businessKey = getBusinessKey(appointment.business);
    const counterId = `${businessKey}_${today}`;
    const counterRef = doc(db, "queueCounters", counterId);

    const counterSnapshot = await transaction.get(counterRef);

    const lastNumber = counterSnapshot.exists()
      ? Number(counterSnapshot.data().lastNumber) || 0
      : 0;

    const nextNumber = lastNumber + 1;
    const queueNumber = `Q${String(nextNumber).padStart(3, "0")}`;

    // All reads are complete. Start writes.
    transaction.set(counterRef, {
      business: appointment.business,
      queueDate: today,
      businessTimeZone,
      lastNumber: nextNumber,
      updatedAt: serverTimestamp(),
    });

    transaction.set(queueRef, {
      appointmentId,
      business: appointment.business,
      service: appointment.service,
      userId,
      queueNumber,
      queuePosition: nextNumber,
      queueDate: today,
      businessTimeZone,
      status: "Waiting" as QueueStatus,
      checkInAt: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return {
      id: queueRef.id,
      appointmentId,
      queueNumber,
      queuePosition: nextNumber,
      status: "Waiting" as QueueStatus,
    };
  });

  return result;
}

// READ - Get current user's queue tickets.
export async function getMyQueueTickets(): Promise<QueueTicket[]> {
  const userId = getCurrentUserId();

  const queuesQuery = query(
    collection(db, "queues"),
    where("userId", "==", userId),
  );

  const snapshot = await getDocs(queuesQuery);

  return snapshot.docs.map((document) => ({
    id: document.id,
    ...document.data(),
  })) as QueueTicket[];
}

// REAL-TIME - Listen for queue ticket changes.
export function subscribeToMyQueueTickets(
  onUpdate: (tickets: QueueTicket[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  const userId = getCurrentUserId();

  const queuesQuery = query(
    collection(db, "queues"),
    where("userId", "==", userId),
  );

  return onSnapshot(
    queuesQuery,
    (snapshot) => {
      const tickets = snapshot.docs.map((document) => ({
        id: document.id,
        ...document.data(),
      })) as QueueTicket[];

      onUpdate(tickets);
    },
    (error) => {
      onError?.(error);
    },
  );
}

// Estimated average service duration in minutes.
export function getAverageServiceTime(business: string): number {
  const businessName = business.trim().toLowerCase();

  if (businessName === "lanka medical centre") {
    return 10;
  }

  if (businessName === "glow beauty salon") {
    return 30;
  }

  return 10;
}

// Estimated waiting time in minutes.
export function getEstimatedWaitingTime(
  business: string,
  queuePosition: number,
): number {
  if (queuePosition <= 1) {
    return 0;
  }

  return (queuePosition - 1) * getAverageServiceTime(business);
}

// READ - Get all queue tickets (Admin only).
export async function getAllQueueTickets() {
  const queuesQuery = query(collection(db, "queues"));
  const snapshot = await getDocs(queuesQuery);

  return snapshot.docs.map((document) => ({
    id: document.id,
    ...document.data(),
  }));
}

// UPDATE - Change queue ticket status (Admin only).
export async function updateQueueTicketStatus(
  queueId: string,
  status: QueueStatus,
) {
  const queueRef = doc(db, "queues", queueId);

  await runTransaction(db, async (transaction) => {
    const queueSnapshot = await transaction.get(queueRef);

    if (!queueSnapshot.exists()) {
      throw new Error("QUEUE_TICKET_NOT_FOUND");
    }

    transaction.update(queueRef, {
      status,
      updatedAt: serverTimestamp(),
    });
  });
}
