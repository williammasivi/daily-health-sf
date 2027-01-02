import express from "express";
import cookieParser from "cookie-parser";
import compress from "compression";
import cors from "cors";
import helmet from "helmet";
import notFound from "./controllers/notfound.controller.js";
import userRouter from "./routes/user.routes.js";
import authRouter from "./routes/auth.routes.js";
import doctorRouter from "./routes/doctor.routes.js";
import horaireRouter from "./routes/horaire.routes.js";
import patientRouter from "./routes/patient.routes.js";
import healthFacilityRouter from "./routes/healthFacility.routes.js";
import appointmentRouter from "./routes/appointment.routes.js";
import medicalRecordRouter from "./routes/medicalRecord.routes.js";
import pushRouter from "./routes/push.routes.js";
import searchRouter from "./routes/search.routes.js";
import notificationRouter from "./routes/notification.routes.js";

const app = express();

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    // Permit the official Dealhelp/Daily Health Vercel deployments, including
    // preview aliases, while retaining any explicitly configured origins.
    if (!origin) return callback(null, true);
    const configuredOrigins = (process.env.FRONTEND_URL || "")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);
    const isDailyHealthVercel = /^https:\/\/daily-health(?:-[a-z0-9-]+)*\.vercel\.app$/i.test(origin);
    callback(null, isDailyHealthVercel || configuredOrigins.includes(origin));
  },
  credentials: true,
}));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use(compress());

app.get("/health", (_, res) => res.status(200).json({ status: "ok", service: "daily-health-api" }));
app.use("/", authRouter);
app.use("/", userRouter);
app.use("/", doctorRouter);
app.use("/", horaireRouter);
app.use("/", patientRouter);
app.use("/", healthFacilityRouter);
app.use("/", appointmentRouter);
app.use("/", medicalRecordRouter);
app.use("/", pushRouter);
app.use("/", searchRouter);
app.use("/", notificationRouter);
app.use("*", notFound);

export default app;
