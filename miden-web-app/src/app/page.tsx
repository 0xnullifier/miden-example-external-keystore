"use client"

import { createMintConsume } from "@/lib/createMintConsume";

export default function Home() {

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
    <button onClick={createMintConsume} className="p-6 bg-white text-black rounded-2xl cursor-pointer hover:bg-white/90">Click Me!</button>
    </div>
  );
}
