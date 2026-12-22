import type { Metadata } from "next";
import { MyWeekView } from "./MyWeek";

export const metadata: Metadata = { title: "My week" };
export default function Page() { return <MyWeekView />; }
