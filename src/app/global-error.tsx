"use client";
import "./globals.css";
import { HelpBar } from "@/components/HelpBar";
import { reloadClean } from "@/lib/client/store";

/** Last resort: replaces the whole page when even the layout fails. 15999 must still be here. */
export default function GlobalError() {
  return (
    <html lang="en">
      <body>
        <HelpBar />
        <main className="mx-auto w-full max-w-xl px-5 py-12">
          <h1 className="text-3xl">SafeNest stopped working</h1>
          <p className="mt-3">Reloading starts a new chat. Your week is kept.</p>
          <button className="btn btn-main mt-5" onClick={reloadClean}>Reload</button>
        </main>
      </body>
    </html>
  );
}
