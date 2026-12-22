import type { Metadata } from "next";
import { Campus } from "./Campus";

export const metadata: Metadata = { title: "Campus view" };
export default function Page() { return <Campus />; }
