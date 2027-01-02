import React from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider, createBrowserRouter } from "react-router-dom";
import Layout from "./components/layouts/Layout";
import AuthLayout from "./components/layouts/AuthLayout";
import ProtectedRoute from "./components/layouts/ProtectedRoute";
import LoginPage from "./pages/LoginPage";
import Consultation from "./pages/Consultation";
import NotFound from "./pages/NotFound";
import Contact from "./pages/Contact";
import Home from "./pages/Home";
import Patients from "./pages/Patients";
import Appointments from "./pages/Appointments";
import MedicalRecords from "./pages/MedicalRecords";
import PharmacyLocator from "./pages/PharmacyLocator";
import MedicationReminder from "./pages/MedicationReminder";
import DailyHealthAI from "./pages/DailyHealthAI";
import DailyHealthOrientation from "./pages/DailyHealthOrientation";
import RegisterPage from "./pages/RegisterPage";
import Settings from "./pages/Settings";
import "./css/index.css";
import "./css/auth.css";
import Test from "./components/ui/Test";

const router = createBrowserRouter([
  {
    path: "/",
    element: <ProtectedRoute><Layout /></ProtectedRoute>,
    children: [
      { index: true, element: <Home /> },
      { path: "patients", element: <Patients /> },
      { path: "appointments", element: <Appointments /> },
      { path: "medical-records", element: <MedicalRecords /> },
      { path: "pharmacylocator", element: <PharmacyLocator /> },
      { path: "medicationreminder", element: <MedicationReminder /> },
      { path: "daily-health-ai", element: <DailyHealthAI /> },
      { path: "daily-health-orientation", element: <DailyHealthOrientation /> },
      { path: "consultation", element: <Consultation /> },
      { path: "settings", element: <Settings /> },
      { path: "contacts", element: <Contact /> },
      { path: "test", element: <Test /> },
    ],
  },
  {
    path: "/",
    element: <AuthLayout />,
    children: [
      { path: "login", element: <LoginPage /> },
      { path: "register", element: <RegisterPage /> },
    ],
  },
  { path: "*", element: <NotFound /> },
]);

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode><RouterProvider router={router} /></React.StrictMode>
);
