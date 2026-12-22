import Link from "next/link";
import { Bird } from "@/components/Bird";

export default function Home() {
  return (
    <>
      <section className="on-plum flex flex-1 items-center bg-plum text-white">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-2 px-6 py-8 md:grid-cols-2 md:gap-12 md:py-14">
          <Bird className="mx-auto w-60 md:order-2 md:w-full md:max-w-md" />
          <div>
            <h1 className="text-3xl leading-tight sm:text-4xl lg:text-5xl">Your thoughts deserve a home, not a judge.</h1>
            <p className="mt-5 max-w-md text-lg text-lavender">
              SafeNest is an AI companion for students. Talk in English, Malay or both, at any hour. If a hard week keeps getting harder, it helps you reach a counselor.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/chat" className="btn bg-lavender text-plum hover:bg-white">Start talking</Link>
              <Link href="/demo" className="btn text-white shadow-[inset_0_0_0_1.5px_var(--color-blush)] hover:bg-white/10">See Khyra&apos;s week</Link>
            </div>
          </div>
        </div>
      </section>
      <section aria-label="How SafeNest treats you" className="mx-auto grid max-w-6xl gap-6 px-6 py-10 sm:grid-cols-3 sm:gap-10">
        <div>
          <h2 className="text-lg">No name, no login</h2>
          <p className="mt-1 text-plum-soft">Your device gets a random token. You can delete everything linked to it at any time.</p>
        </div>
        <div>
          <h2 className="text-lg">Your words aren&apos;t saved</h2>
          <p className="mt-1 text-plum-soft">SafeNest&apos;s database keeps mood, topics and a level for each message. It never keeps what you wrote.</p>
        </div>
        <div>
          <h2 className="text-lg">You decide what&apos;s shared</h2>
          <p className="mt-1 text-plum-soft">Nothing goes to a counselor unless you see it first and agree. In this prototype, that step is simulated.</p>
        </div>
      </section>
    </>
  );
}
