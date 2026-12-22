import type { Metadata } from "next";
import { Handoff } from "./Handoff";

export const metadata: Metadata = { title: "Counselor hand-off" };
export default function Page() { return <Handoff />; }
