"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface Tenant {
  website: string;
  phone: string;
  address: string;
}

interface Role {
  name: string;
}

interface User {
  id: number;
  name: string;
  email: string;
  login: string;
  user_type: string;
  role: Role;
  tenant: Tenant;
  avatarUrl?:string;
  "role."?: {
    name: string;
    id: number;
  };
  "tenant."?: {
    phone: string;
    address: string;
    website: string;
    id: number;
  };
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (user: User, token: string, sessionId: string, userName: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Initialize user state from localStorage on mount
  useEffect(() => {
    const token = localStorage.getItem('authToken');
    const userId = localStorage.getItem('userId');
    const storedUser = localStorage.getItem('user');
    const sessionId = localStorage.getItem('sessionId');
    const isAuth = localStorage.getItem('isAuthenticated') === 'true';

    if (token && userId && storedUser && sessionId && isAuth) {
      setUser(JSON.parse(storedUser));
      setIsAuthenticated(true);
    }
  }, []);

  const login = (userData: User, token: string, sessionId: string, userName: string) => {
 
    
    setUser(userData);
    setIsAuthenticated(true);

    // Persist to localStorage
    localStorage.setItem('authToken', token);
    localStorage.setItem('userId', String(userData.id));
    localStorage.setItem('sessionId', sessionId);
    localStorage.setItem('isAuthenticated', 'true');
    localStorage.setItem('user', JSON.stringify(userData));

    // Store email
    const userEmail = userData.email || userData.login || userName;
    localStorage.setItem('userEmail', userEmail);

     // Extract and save student ID if this user is a parent
      if (userData.user_type === "SCHOOL_PARENT") {
        const parentData = (userData as any)["parent."]; // parent. is nested
        const studentId = parentData?.["students.id"]?.[0] || null;

        if (studentId) {
          localStorage.setItem("student", String(studentId));
        }
      }
  };

  const logout = () => {
    setUser(null);
    setIsAuthenticated(false);
    localStorage.removeItem('authToken');
    localStorage.removeItem('userId');
    localStorage.removeItem('sessionId');
    localStorage.removeItem('user');
    localStorage.removeItem('isAuthenticated');
    localStorage.removeItem('role');
    localStorage.removeItem('userEmail');
    localStorage.removeItem("productRole")
    localStorage.removeItem("schoolName")
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};