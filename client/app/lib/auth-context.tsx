"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { api, LoginPayload, RegisterPayload } from "./api";

interface User {
  email: string;
  name: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (payload: LoginPayload) => Promise<{ success: boolean; message?: string }>;
  register: (payload: RegisterPayload) => Promise<{ success: boolean; message?: string }>;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    queueMicrotask(() => {
      // Check for existing auth on mount
      const storedUser = localStorage.getItem("user");
      const token = localStorage.getItem("accessToken");
      let nextUser: User | null = null;

      if (storedUser && token) {
        try {
          nextUser = JSON.parse(storedUser) as User;
        } catch {
          localStorage.clear();
        }
      }

      if (!cancelled) {
        setUser(nextUser);
        setIsLoading(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = async (payload: LoginPayload) => {
    try {
      const response = await api.login(payload);
      if (response.success && response.accessToken) {
        localStorage.setItem("accessToken", response.accessToken);
        if (response.refreshToken) {
          localStorage.setItem("refreshToken", response.refreshToken);
        }
        // Decode basic user info from the email
        const userData: User = { email: payload.email, name: "" };
        localStorage.setItem("user", JSON.stringify(userData));
        setUser(userData);
        return { success: true };
      }
      return { success: false, message: response.message || "Login failed" };
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : "Login failed",
      };
    }
  };

  const register = async (payload: RegisterPayload) => {
    try {
      const response = await api.register(payload);
      if (response.success) {
        return { success: true, message: response.message };
      }
      return { success: false, message: response.message || "Registration failed" };
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : "Registration failed",
      };
    }
  };

  const logout = () => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("user");
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login,
        register,
        logout,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
