import { useEffect, useState } from "react";
import axios from "axios";
import mainConfig from "../config/main.config";

export default function useAuth() {
  const [status, setStatus] = useState("checking");

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      setStatus("signed-out");
      return;
    }

    let active = true;
    const validate = async () => {
      try {
        const baseUrl = mainConfig.BACKEND_URL.replace(/\/$/, "");
        const response = await axios.post(
          `${baseUrl}/auth/validate-token`,
          {},
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (!active) return;
        if (response.data.valid) {
          const user = response.data.user;
          localStorage.setItem("id", user.userId);
          localStorage.setItem("userName", user.userName);
          localStorage.setItem("userEmail", user.userEmail);
          setStatus("signed-in");
        } else {
          throw new Error("Invalid session");
        }
      } catch {
        if (!active) return;
        localStorage.removeItem("token");
        localStorage.removeItem("id");
        localStorage.removeItem("userName");
        localStorage.removeItem("userEmail");
        setStatus("signed-out");
      }
    };

    validate();
    return () => { active = false; };
  }, []);

  return status;
}
