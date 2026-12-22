import type { Metadata, Viewport } from "next";
import { WorkoutApp } from "./workout-app";
import "./workout.css";
export const metadata: Metadata = {
  title: "Workout · Rohan Balkondekar", description: "Rohan’s training plan, weekly streak and progress.", manifest: "/workout/manifest.webmanifest",
  icons: { icon: "/workout/icon.svg", apple: "/workout/apple-touch-icon.png" }, appleWebApp: { capable: true, title: "Workout", statusBarStyle: "default" },
};
export const viewport: Viewport = { themeColor: "#F4F1E9", viewportFit: "cover" };
export default function Workout() { return <WorkoutApp />; }
