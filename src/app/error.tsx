"use client";
import { HELPLINE } from "@/config/replies";
import { reloadClean } from "@/lib/client/store";

/** Shown inside the normal layout, so the 15999 bar stays on screen. The error is not displayed, because it could contain message text. */
export default function PageError() {
  return (
    <div className="mx-auto w-full max-w-xl px-5 py-12 sm:px-6">
      <h1 className="text-3xl">This page stopped working</h1>
      <p className="mt-3">Reloading starts a new chat. Your week is kept.</p>
      <p className="mt-3">If you need someone right now, call {HELPLINE.name} {HELPLINE.number}.</p>
      <button className="btn btn-main mt-5" onClick={reloadClean}>Reload</button>
    </div>
  );
}
