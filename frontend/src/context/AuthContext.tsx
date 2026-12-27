import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { authApi, userApi } from "@/api/auth";
import { setSessionExpiredHandler, tokenStorage } from "@/api/client";
import type { User } from "@/types";

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [hasToken, setHasToken] = useState(!!tokenStorage.getAccess());
  const queryClient = useQueryClient();

  const {
    data: user,
    isLoading,
    isFetching,
  } = useQuery({
    queryKey: ["profile"],
    queryFn: async () => {
      const { data } = await userApi.profile();
      return data.data as User;
    },
    enabled: hasToken,
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    setSessionExpiredHandler(() => {
      setHasToken(false);
      queryClient.setQueryData(["profile"], null);
    });
  }, [queryClient]);

  const login = async (email: string, password: string) => {
    const { data } = await authApi.login({ email, password });
    tokenStorage.set(data.data.access_token, data.data.refresh_token);
    setHasToken(true);
    await queryClient.invalidateQueries({ queryKey: ["profile"] });
  };

  const logout = async () => {
    try {
      await userApi.logout(1);
    } catch {
      // ignore network errors on logout — clear the client side regardless
    }
    tokenStorage.clear();
    setHasToken(false);
    queryClient.setQueryData(["profile"], null);
    queryClient.clear();
  };

  return (
    <AuthContext.Provider
      value={{
        user: user ?? null,
        isAuthenticated: hasToken && !!user,
        isAdmin: user?.role === "admin",
        isLoading: hasToken && (isLoading || isFetching) && !user,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
