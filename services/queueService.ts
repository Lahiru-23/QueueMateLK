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

// --------------------------------------------------
// TYPES
// --------------------------------------------------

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
  createdAt?: { toMillis?: () => number };
  updatedAt?: unknown;
  checkInAt?: unknown;
};

// --------------------------------------------------
// HELPER FUNCTIONS
// --------------------------------------------------

function getCurrentUserId(): string {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please login to continue.");
  }

  return user.uid;
}

function getBusinessKey(business: string): string {
  return business
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function getTodayInTimeZone(timeZone: string = "Asia/Colombo"): string {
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
    throw new Error("Unable to get today's date.");
  }

  return `${year}-${month}-${day}`;
}

// --------------------------------------------------
// INTERNAL CHECK-IN FUNCTION
// --------------------------------------------------

async function createQueueTicket(appointmentId: string, qrBusiness?: string) {
  const userId = getCurrentUserId();

  if (!appointmentId.trim()) {
    throw new Error("Invalid appointment information.");
  }

  const businessTimeZone = "Asia/Colombo";
  const today = getTodayInTimeZone(businessTimeZone);

  const appointmentRef = doc(db, "appointments", appointmentId);
  const queueRef = doc(db, "queues", appointmentId);

  return runTransaction(db, async (transaction) => {
    const appointmentSnapshot = await transaction.get(appointmentRef);

    if (!appointmentSnapshot.exists()) {
      throw new Error("APPOINTMENT_NOT_FOUND");
    }

    const appointment = appointmentSnapshot.data();

    if (appointment.userId !== userId) {
      throw new Error("UNAUTHORIZED_APPOINTMENT");
    }

    if (qrBusiness !== undefined) {
      if (
        !qrBusiness.trim() ||
        String(appointment.business).trim().toLowerCase() !==
          qrBusiness.trim().toLowerCase()
      ) {
        throw new Error("BUSINESS_MISMATCH");
      }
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
      service: appointment.service || "",
      userId,
      queueNumber,
      queuePosition: nextNumber,
      queueDate: today,
      businessTimeZone,
      status: "Waiting" as QueueStatus,
      checkInAt: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      checkInMethod: qrBusiness !== undefined ? "qr" : "demo",
    });

    return {
      id: queueRef.id,
      appointmentId,
      queueNumber,
      queuePosition: nextNumber,
      status: "Waiting" as QueueStatus,
    };
  });
}

// --------------------------------------------------
// QR CHECK-IN
// --------------------------------------------------

export async function checkInAppointment(
  appointmentId: string,
  qrBusiness: string,
) {
  if (!qrBusiness?.trim()) {
    throw new Error("Invalid business QR code.");
  }

  return createQueueTicket(appointmentId, qrBusiness);
}

// --------------------------------------------------
// DEMO CHECK-IN
// --------------------------------------------------

export async function demoCheckInAppointment(appointmentId: string) {
  return createQueueTicket(appointmentId);
}

// --------------------------------------------------
// GET MY QUEUE TICKETS
// --------------------------------------------------

export async function getMyQueueTickets(): Promise<QueueTicket[]> {
  const userId = getCurrentUserId();

  const queueQuery = query(
    collection(db, "queues"),
    where("userId", "==", userId),
  );

  const snapshot = await getDocs(queueQuery);

  const tickets: QueueTicket[] = snapshot.docs.map((item) => ({
    id: item.id,
    ...(item.data() as Omit<QueueTicket, "id">),
  }));

  return tickets.sort((a, b) => b.queueDate.localeCompare(a.queueDate));
}

// --------------------------------------------------
// REAL-TIME CUSTOMER QUEUE SUBSCRIPTION
// --------------------------------------------------

export function subscribeToMyQueueTickets(
  onUpdate: (tickets: QueueTicket[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  const userId = getCurrentUserId();

  const queueQuery = query(
    collection(db, "queues"),
    where("userId", "==", userId),
  );

  return onSnapshot(
    queueQuery,
    (snapshot) => {
      const tickets: QueueTicket[] = snapshot.docs.map((item) => ({
        id: item.id,
        ...(item.data() as Omit<QueueTicket, "id">),
      }));

      tickets.sort((a, b) => b.queueDate.localeCompare(a.queueDate));

      onUpdate(tickets);
    },
    (error) => {
      if (onError) {
        onError(error);
      } else {
        console.error("Queue subscription error:", error);
      }
    },
  );
}

// --------------------------------------------------
// AVERAGE SERVICE TIME
// --------------------------------------------------

export function getAverageServiceTime(business: string): number {
  const normalizedBusiness = business.trim().toLowerCase();

  if (normalizedBusiness === "lanka medical centre") {
    return 10;
  }

  if (normalizedBusiness === "glow beauty salon") {
    return 30;
  }

  return 10;
}

// --------------------------------------------------
// ESTIMATED WAITING TIME
// --------------------------------------------------

export function getEstimatedWaitingTime(
  business: string,
  queuePosition: number,
): number {
  if (queuePosition <= 1) {
    return 0;
  }

  return (queuePosition - 1) * getAverageServiceTime(business);
}

// --------------------------------------------------
// GET ALL QUEUE TICKETS - ADMIN
// --------------------------------------------------

export async function getAllQueueTickets(): Promise<QueueTicket[]> {
  const snapshot = await getDocs(collection(db, "queues"));

  const tickets: QueueTicket[] = snapshot.docs.map((item) => ({
    id: item.id,
    ...(item.data() as Omit<QueueTicket, "id">),
  }));

  return tickets;
}

// --------------------------------------------------
// REAL-TIME ADMIN QUEUE SUBSCRIPTION
// --------------------------------------------------

export function subscribeToAllQueueTickets(
  onUpdate: (tickets: QueueTicket[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    collection(db, "queues"),
    (snapshot) => {
      const tickets: QueueTicket[] = snapshot.docs.map((item) => ({
        id: item.id,
        ...(item.data() as Omit<QueueTicket, "id">),
      }));

      tickets.sort((a, b) => {
        const dateComparison = a.queueDate.localeCompare(b.queueDate);

        if (dateComparison !== 0) {
          return dateComparison;
        }

        return a.queuePosition - b.queuePosition;
      });

      onUpdate(tickets);
    },
    (error) => {
      if (onError) {
        onError(error);
      } else {
        console.error("Admin queue subscription error:", error);
      }
    },
  );
}

// --------------------------------------------------
// UPDATE QUEUE AND APPOINTMENT STATUS
// --------------------------------------------------

export async function updateQueueTicketStatus(
  queueId: string,
  status: QueueStatus,
): Promise<void> {
  if (!queueId.trim()) {
    throw new Error("Invalid queue ticket.");
  }

  const queueRef = doc(db, "queues", queueId);

  await runTransaction(db, async (transaction) => {
    const ticketSnapshot = await transaction.get(queueRef);

    if (!ticketSnapshot.exists()) {
      throw new Error("QUEUE_TICKET_NOT_FOUND");
    }

    transaction.update(queueRef, {
      status,
      updatedAt: serverTimestamp(),
    });
  });
}
