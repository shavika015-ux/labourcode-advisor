import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export interface LocalUser {
  id: string;
  emailAddress: string;
  firstName: string | null;
  lastName: string | null;
  fullName: string;
  role: string;
  assignedClientIds: string[];
}

interface AuthState {
  isLoaded: boolean;
  isSignedIn: boolean;
  user: LocalUser | null;
  sessionId: string | null;
  refresh: () => Promise<void>;
  signOut: (options?: { redirectUrl?: string }) => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

async function readSession() {
  const response = await fetch("/api/auth/session", { credentials: "same-origin" });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error("Could not check the sign-in session.");
  return response.json() as Promise<{
    sessionId: string;
    user: LocalUser;
  }>;
}

export function LocalAuthProvider({ children }: { children: ReactNode }) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [user, setUser] = useState<LocalUser | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const session = await readSession();
      setUser(session?.user ?? null);
      setSessionId(session?.sessionId ?? null);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  useEffect(() => {
    void refresh().catch((error: unknown) => console.error("Could not load the local account session.", error));
  }, [refresh]);

  const signOut = useCallback(async (options?: { redirectUrl?: string }) => {
    await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
    setUser(null);
    setSessionId(null);
    if (options?.redirectUrl) window.location.assign(options.redirectUrl);
  }, []);

  const value = useMemo<AuthState>(() => ({
    isLoaded,
    isSignedIn: Boolean(user),
    user,
    sessionId,
    refresh,
    signOut,
  }), [isLoaded, user, sessionId, refresh, signOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

function useAuthState() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("Authentication hooks must be used within LocalAuthProvider.");
  return context;
}

export function useUser() {
  const { isLoaded, isSignedIn, user } = useAuthState();
  return { isLoaded, isSignedIn, user };
}

export function useAuth() {
  const { isLoaded, isSignedIn, refresh } = useAuthState();
  return { isLoaded, isSignedIn, refresh };
}

export function useSession() {
  const { isLoaded, isSignedIn, sessionId } = useAuthState();
  return { isLoaded, isSignedIn, session: sessionId ? { id: sessionId } : null };
}

export function useAppAuth() {
  const { signOut, refresh } = useAuthState();
  return { signOut, refresh };
}
