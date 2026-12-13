"use client";

import { useRouter } from "next/navigation";
import { TOUR_KEY } from "@/data/tour";
import { writeStore } from "../client-store";

export function StartTour() {
  const router = useRouter();
  return (
    <button
      type="button"
      className="button"
      onClick={() => {
        writeStore(TOUR_KEY, "on");
        router.push("/");
      }}
    >
      Start the guided demo
    </button>
  );
}
