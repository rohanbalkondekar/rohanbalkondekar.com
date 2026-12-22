import type { Metadata, Viewport } from "next";
import { WorkoutApp } from "./workout-app";
import "./workout.css";
export const metadata: Metadata = {
  title: "Workout · Rohan Balkondekar", description: "Rohan’s training plan, weekly streak and progress.", manifest: "/workout/manifest.webmanifest",
  icons: { icon: "/favicon.svg", apple: "/apple-touch-icon.png" }, appleWebApp: { capable: true, title: "Workout", statusBarStyle: "black-translucent" },
};
export const viewport: Viewport = { themeColor: "#0F172A", viewportFit: "cover" };
export default function Workout() { return <WorkoutApp />; }
