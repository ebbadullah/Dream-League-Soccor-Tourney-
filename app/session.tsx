"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { User } from "@supabase/supabase-js";
import { db } from "./db";
import { demoSeed, readDemo, saveDemo } from "./demo";
import type { Adjustment, Score, TeamRequest } from "./league";

type SessionContextValue = {
  hasSupabase: boolean;
  user: User | null;
  authLoading: boolean;
  organizer: boolean;
  requests: TeamRequest[];
  ownRequest: TeamRequest | null;
  accountError: string;
  scores: Score[];
  adjustments: Adjustment[];
  dataLoading: boolean;
  dataError: string;
  refreshData: () => Promise<void>;
  refreshAccount: () => Promise<void>;
  saveDemoData: (scores: Score[], points: Adjustment[]) => void;
  signOut: () => Promise<string | null>;
};

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(Boolean(db));
  const [organizer, setOrganizer] = useState(false);
  const [requests, setRequests] = useState<TeamRequest[]>([]);
  const [accountError, setAccountError] = useState("");
  const [scores, setScores] = useState<Score[]>(db ? [] : demoSeed);
  const [adjustments, setAdjustments] = useState<Adjustment[]>([]);
  const [dataLoading, setDataLoading] = useState(Boolean(db));
  const [dataError, setDataError] = useState("");

  const refreshData = useCallback(async () => {
    if (!db) {
      const demo = readDemo();
      setScores(demo.scores);
      setAdjustments(demo.points);
      setDataLoading(false);
      setDataError("");
      return;
    }
    const [result, points] = await Promise.all([
      db.from("results").select("*"),
      db
        .from("point_adjustments")
        .select("id,team,delta,reason,created_at")
        .order("created_at", { ascending: false }),
    ]);

    if (!points.error && points.data) {
      setAdjustments(points.data as Adjustment[]);
    }
    if (result.error) {
      setDataError("Results could not be loaded. Try refreshing the page.");
    } else {
      setScores((result.data ?? []) as Score[]);
      setDataError("");
    }
    setDataLoading(false);
  }, []);

  const loadAccount = useCallback(async (account: User) => {
    if (!db) return;
    setAccountError("");
    const [role, claims] = await Promise.all([
      db.from("organizers").select("user_id").eq("user_id", account.id).maybeSingle(),
      db.from("team_requests").select("user_id,team,status"),
    ]);

    if (role.error || claims.error) {
      setAccountError(
        role.error?.message ?? claims.error?.message ?? "Could not load account permissions."
      );
    }
    setOrganizer(Boolean(role.data));
    setRequests((claims.data ?? []) as TeamRequest[]);
    setAuthLoading(false);
  }, []);

  const refreshAccount = useCallback(async () => {
    if (!user) return;
    await loadAccount(user);
  }, [user, loadAccount]);

  useEffect(() => {
    if (!db) {
      const demo = readDemo();
      setScores(demo.scores);
      setAdjustments(demo.points);
      setDataLoading(false);
      setAuthLoading(false);
      return;
    }

    void refreshData();
    const timer = window.setInterval(() => {
      void refreshData();
    }, 30000);

    let active = true;
    void db.auth.getSession().then(({ data }) => {
      if (!active) return;
      const sessionUser = data.session?.user ?? null;
      setUser(sessionUser);
      if (sessionUser) {
        void loadAccount(sessionUser);
      } else {
        setOrganizer(false);
        setRequests([]);
        setAuthLoading(false);
      }
    });

    const {
      data: { subscription },
    } = db.auth.onAuthStateChange((_event, session) => {
      const sessionUser = session?.user ?? null;
      setUser(sessionUser);
      if (sessionUser) {
        setAuthLoading(true);
        void loadAccount(sessionUser);
      } else {
        setOrganizer(false);
        setRequests([]);
        setAccountError("");
        setAuthLoading(false);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
      window.clearInterval(timer);
    };
  }, [refreshData, loadAccount]);

  const saveDemoData = useCallback((nextScores: Score[], nextPoints: Adjustment[]) => {
    saveDemo(nextScores, nextPoints);
    setScores(nextScores);
    setAdjustments(nextPoints);
  }, []);

  const signOut = useCallback(async () => {
    if (!db) return null;
    const { error } = await db.auth.signOut();
    return error?.message ?? null;
  }, []);

  const ownRequest = requests.find((r) => r.user_id === user?.id) ?? null;

  return (
    <SessionContext.Provider
      value={{
        hasSupabase: Boolean(db),
        user,
        authLoading,
        organizer,
        requests,
        ownRequest,
        accountError,
        scores,
        adjustments,
        dataLoading,
        dataError,
        refreshData,
        refreshAccount,
        saveDemoData,
        signOut,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession must be used within SessionProvider");
  return ctx;
}
