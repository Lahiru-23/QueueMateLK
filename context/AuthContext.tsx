import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";

import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";

import { auth, db } from "@/constants/firebase";

export type UserRole = "customer" | "admin";

type AuthContextType = {
  user: User | null;
  role: UserRole | null;
  loading: boolean;
  signUp: (email: string, password: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<UserRole>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);

      if (!currentUser) {
        setRole(null);
        setLoading(false);
        return;
      }

      try {
        const userRef = doc(db, "users", currentUser.uid);
        const userSnapshot = await getDoc(userRef);

        if (userSnapshot.exists()) {
          const userData = userSnapshot.data();

          console.log("Logged-in User Role:", userData.role);

          if (userData.role === "admin" || userData.role === "customer") {
            setRole(userData.role);
          } else {
            setRole(null);
          }
        } else {
          await setDoc(userRef, {
            email: currentUser.email,
            role: "customer",
            createdAt: serverTimestamp(),
          });

          setRole("customer");
        }
      } catch (error) {
        console.error("Error loading user role:", error);
        setRole(null);
      } finally {
        setLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  const signUp = async (email: string, password: string) => {
    const credential = await createUserWithEmailAndPassword(
      auth,
      email,
      password,
    );

    const userRef = doc(db, "users", credential.user.uid);

    await setDoc(userRef, {
      email: credential.user.email,
      role: "customer",
      createdAt: serverTimestamp(),
    });
  };

  // Login and get the user's role directly from Firestore
  const signIn = async (email: string, password: string): Promise<UserRole> => {
    const credential = await signInWithEmailAndPassword(auth, email, password);

    const userRef = doc(db, "users", credential.user.uid);
    const userSnapshot = await getDoc(userRef);

    if (!userSnapshot.exists()) {
      await setDoc(userRef, {
        email: credential.user.email,
        role: "customer",
        createdAt: serverTimestamp(),
      });

      setUser(credential.user);
      setRole("customer");

      return "customer";
    }

    const userData = userSnapshot.data();

    if (userData.role !== "admin" && userData.role !== "customer") {
      throw new Error("Invalid user role");
    }

    const userRole = userData.role as UserRole;

    setUser(credential.user);
    setRole(userRole);

    console.log("Login successful. User Role:", userRole);

    return userRole;
  };

  const logout = async () => {
    await signOut(auth);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        loading,
        signUp,
        signIn,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
