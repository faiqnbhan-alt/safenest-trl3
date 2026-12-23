import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="mx-auto w-full max-w-xl px-5 py-12 sm:px-6">
      <h1 className="text-3xl">There&apos;s nothing at this address</h1>
      <p className="mt-3">The link may be old or mistyped.</p>
      <Link href="/" className="btn btn-main mt-5">Go to the start page</Link>
    </div>
  );
}
