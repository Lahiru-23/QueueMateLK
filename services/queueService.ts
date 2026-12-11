import {
    addDoc,
    collection,
    getDocs,
    query,
    serverTimestamp,
    where,
} from "firebase/firestore";

import { auth, db } from "@/constants/firebase";

// Queue status types
export type QueueStatus = "Waiting" | "Serving" | "Completed" | "Cancelled";

// Queue data structure
export type QueueInput = {
  appointmentId: string;
  business: string;
  service: string;
  queueNumber: string;
  peopleAhead: number;
  estimatedWait: number;
  status: QueueStatus;
};

// Get logged-in user's ID
function getCurrentUserId(): string {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please login to continue.");
  }

  return user.uid;
}

// CREATE - Add a queue ticket
export async function addQueueTicket(queue: QueueInput) {
  const userId = getCurrentUserId();

  const docRef = await addDoc(collection(db, "queues"), {
    ...queue,
    userId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return docRef.id;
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
