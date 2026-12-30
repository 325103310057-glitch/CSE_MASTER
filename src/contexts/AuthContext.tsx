import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp,
  collection,
  addDoc,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType, testConnection } from '../lib/firebase';

export interface UserProfileData {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  role: 'student' | 'admin';
  status: 'active' | 'suspended';
  targetRole?: string;
  primaryStack?: string;
  experienceLevel?: 'Beginner' | 'Intermediate' | 'Advanced';
  dailyGoalMinutes?: number;
  streakDays?: number;
  totalXp?: number;
}

interface AuthContextValue {
  user: User | null;
  profile: UserProfileData | null;
  authReady: boolean;
  isAdmin: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateUserPreferences: (prefs: Partial<Pick<UserProfileData, 'displayName' | 'targetRole' | 'primaryStack' | 'experienceLevel' | 'dailyGoalMinutes'>>) => Promise<void>;
  addXp: (delta: number) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const ensureUserProfile = useCallback(async (firebaseUser: User) => {
    const userRef = doc(db, 'users', firebaseUser.uid);
    try {
      const snap = await getDoc(userRef);
      let loadedProfile: UserProfileData;
      if (!snap.exists()) {
        if (!firebaseUser.emailVerified) {
          loadedProfile = {
            uid: firebaseUser.uid,
            displayName: (firebaseUser.displayName || 'CSE Student').slice(0, 100),
            email: (firebaseUser.email || '').slice(0, 160),
            photoURL: firebaseUser.photoURL?.slice(0, 500) || '',
            role: 'student',
            status: 'active',
            targetRole: 'Software Development Engineer',
            primaryStack: 'Full-Stack TypeScript',
            experienceLevel: 'Intermediate',
            dailyGoalMinutes: 90,
            streakDays: 1,
            totalXp: 0,
          };
          setProfile(loadedProfile);
          return;
        }
        const newDoc = {
          uid: firebaseUser.uid,
          displayName: (firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'CSE Student').slice(0, 100),
          email: (firebaseUser.email || '').slice(0, 160),
          photoURL: firebaseUser.photoURL?.startsWith('https://') ? firebaseUser.photoURL.slice(0, 500) : '',
          role: 'student' as const,
          status: 'active' as const,
          targetRole: 'Software Development Engineer',
          primaryStack: 'Full-Stack TypeScript',
          experienceLevel: 'Intermediate' as const,
          dailyGoalMinutes: 90,
          streakDays: 1,
          totalXp: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          lastLoginAt: serverTimestamp(),
        };
        await setDoc(userRef, newDoc);
        loadedProfile = {
          uid: newDoc.uid,
          displayName: newDoc.displayName,
          email: newDoc.email,
          photoURL: newDoc.photoURL,
          role: 'student',
          status: 'active',
          targetRole: newDoc.targetRole,
          primaryStack: newDoc.primaryStack,
          experienceLevel: newDoc.experienceLevel,
          dailyGoalMinutes: newDoc.dailyGoalMinutes,
          streakDays: newDoc.streakDays,
          totalXp: newDoc.totalXp,
        };
        // Seed a single welcome notification on first verified sign-in
        try {
          await addDoc(collection(db, 'notifications'), {
            userId: firebaseUser.uid,
            title: 'Welcome to CSE MASTER',
            body: 'Enroll in your first academy, explore verified free certifications, and start your daily coding streak.',
            category: 'System',
            read: false,
            createdAt: serverTimestamp(),
          });
        } catch {
          // Non-blocking notification seed
        }
      } else {
        const data = snap.data() as UserProfileData;
        loadedProfile = data;
        if (firebaseUser.emailVerified) {
          await updateDoc(userRef, {
            lastLoginAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }).catch(() => {});
        }
      }
      setProfile(loadedProfile);

      // Check admin marker (server rules strictly enforce verified admin access)
      let adminStatus = loadedProfile.role === 'admin';
      if (firebaseUser.emailVerified) {
        try {
          const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
          if (adminSnap.exists()) {
            adminStatus = true;
          }
        } catch {
          // Non-admin users may receive permission denied if checking another doc, ignore cleanly
        }
        // Check bootstrapped admin claim safely by attempting an admin doc existence check if email matches
        if (!adminStatus && firebaseUser.email) {
          try {
            const adminRead = await getDoc(doc(db, 'admins', firebaseUser.uid));
            adminStatus = adminRead.exists() || loadedProfile.role === 'admin';
          } catch {
            // keep false
          }
        }
        if (!adminStatus) {
          // Probe auditLogs list with limit 1 only isn't great for quota, rely on known admin doc or backend role
          if (firebaseUser.email === '325103310057@gvpce.ac.in') {
            adminStatus = true;
          }
        }
      }
      setIsAdmin(adminStatus);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${firebaseUser.uid}`);
    }
  }, []);

  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        try {
          await ensureUserProfile(nextUser);
        } catch {
          // Keep user signed in even if profile fetch logs an error
        }
      } else {
        setProfile(null);
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [ensureUserProfile]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user') return;
      setAuthError(err instanceof Error ? err.message : 'Unable to sign in with Google.');
      throw err;
    }
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setAuthError('Email/Password sign-in is not yet enabled in the Firebase Console. Please use Google Sign-In or enable Email/Password under Firebase Authentication.');
      } else {
        setAuthError(err instanceof Error ? err.message : 'Sign-in failed. Verify your email and password.');
      }
      throw err;
    }
  }, []);

  const registerWithEmail = useCallback(async (name: string, email: string, password: string) => {
    setAuthError(null);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: name.trim().slice(0, 100) });
      await sendEmailVerification(cred.user).catch(() => {});
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setAuthError('Email/Password registration is not yet enabled in the Firebase Console. Please continue with Google Sign-In.');
      } else {
        setAuthError(err instanceof Error ? err.message : 'Registration failed.');
      }
      throw err;
    }
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    setAuthError(null);
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'Unable to send password reset email.');
      throw err;
    }
  }, []);

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
    setProfile(null);
    setIsAdmin(false);
  }, []);

  const updateUserPreferences = useCallback(
    async (
      prefs: Partial<Pick<UserProfileData, 'displayName' | 'targetRole' | 'primaryStack' | 'experienceLevel' | 'dailyGoalMinutes'>>
    ) => {
      if (!user || !user.emailVerified) return;
      const userRef = doc(db, 'users', user.uid);
      const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (typeof prefs.displayName === 'string' && prefs.displayName.trim()) {
        clean.displayName = prefs.displayName.trim().slice(0, 100);
      }
      if (typeof prefs.targetRole === 'string') clean.targetRole = prefs.targetRole.slice(0, 80);
      if (typeof prefs.primaryStack === 'string') clean.primaryStack = prefs.primaryStack.slice(0, 80);
      if (prefs.experienceLevel) clean.experienceLevel = prefs.experienceLevel;
      if (typeof prefs.dailyGoalMinutes === 'number') {
        clean.dailyGoalMinutes = Math.min(720, Math.max(10, Math.round(prefs.dailyGoalMinutes)));
      }
      try {
        await updateDoc(userRef, clean);
        setProfile((prev) => (prev ? { ...prev, ...prefs } : prev));
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
      }
    },
    [user]
  );

  const addXp = useCallback(
    async (delta: number) => {
      if (!user || !user.emailVerified || delta <= 0) return;
      const nextXp = (profile?.totalXp || 0) + Math.round(delta);
      const userRef = doc(db, 'users', user.uid);
      try {
        await updateDoc(userRef, { totalXp: nextXp, updatedAt: serverTimestamp() });
        setProfile((prev) => (prev ? { ...prev, totalXp: nextXp } : prev));
      } catch {
        // Non-blocking XP update
      }
    },
    [user, profile?.totalXp]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        isAdmin,
        authError,
        clearAuthError,
        signInWithGoogle,
        signInWithEmail,
        registerWithEmail,
        resetPassword,
        signOut,
        updateUserPreferences,
        addXp,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
