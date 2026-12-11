import { api } from "../services/api";
import { createContext, useEffect, useState } from "react";
import axios from "axios";

export const AuthContext = createContext<any>(null);

export const AuthProvider = ({ children }: { children: any }) => {  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  async function logout() {
    if (localStorage.getItem("token")) {
      try {
        await api.post("/api/auth/logout", {}, { timeout: 10000 });
      } catch (error) {
        // لو الجلسة منتهية أو الحساب محظور، نكمل الخروج المحلي.
        if (!axios.isAxiosError(error) || ![401, 403].includes(error.response?.status ?? 0)) {
          throw error;
        }
      }
    }
    localStorage.removeItem("token");
    setUser(null);
  }
  useEffect(() => {
    const getMe = async () => {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          setLoading(false);
          return;
        }
        const me = await api.get("/api/users/me", {
          headers: { Authorization: `Bearer ${token}` },
        });


        // الطلب القديم ما يرجعش المستخدم بعد ما يعمل خروج.
        if (localStorage.getItem("token") === token) setUser(me.data.user);
      } catch (error) {
        console.error("Error:", error);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    getMe();
  }, []);

  return (
    <>
      <AuthContext.Provider value={{ user, setUser, loading, logout }}>
        {children}
      </AuthContext.Provider>
    </>
  );
};
