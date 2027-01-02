import { useEffect, useState } from "react";
import axios from "axios";
import mainConfig from "../config/main.config";

export default function useAuth() {
  const [status, setStatus] = useState("checking");

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      setStatus("signed-out");
      return undefined;
    }

    let active = true;

    const validate = async () => {
      const apiBase = (mainConfig.AUTH_API_URL || "/api").replace(/\/$/, "");
      try {
        const response = await axios.post(
          `${apiBase}/auth/validate-token`,
          {},
          {
            headers: { Authorization: `Bearer ${token}` },
            timeout: 15000,
          }
        );

        if (!active) return;

        if (response.data?.valid && response.data?.user?.userId) {
          const user = response.data.user;
          localStorage.setItem("id", user.userId);
          localStorage.setItem("userName", user.userName || "");
          localStorage.setItem("userEmail", user.userEmail || "");
          if (user.role) localStorage.setItem("userRole", user.role);
          setStatus("signed-in");
          return;
        }

        // Only a confirmed invalid session should remove a saved token.
        localStorage.removeItem("token");
        localStorage.removeItem("id");
        localStorage.removeItem("userName");
        localStorage.removeItem("userEmail");
        localStorage.removeItem("userRole");
        setStatus("signed-out");
      } catch (error) {
        if (!active) return;

        // Keep the user's session during temporary network/server failures.
        // Remove it only when the API explicitly rejects the token.
        if (error.response?.status === 401 || error.response?.status === 403) {
          localStorage.removeItem("token");
          localStorage.removeItem("id");
          localStorage.removeItem("userName");
          localStorage.removeItem("userEmail");
          localStorage.removeItem("userRole");
        }
        setStatus("signed-out");
      }
    };

    validate();
    return () => {
      active = false;
    };
  }, []);

  return status;
}
