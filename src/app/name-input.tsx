"use client";

// The "Your name" field on every signed form (usability #5). The name is still required and still sent with the form;
// this only remembers it per browser so a scheduler does not retype it, and one person is not split by a typo.

import { useState } from "react";
import { useStored, writeStore } from "./client-store";

const KEY = "plr.name";

export function NameInput({ name, maxLength }: { name: string; maxLength: number }) {
  const saved = useStored(KEY);
  const [typed, setTyped] = useState<string | null>(null);
  return (
    <input
      type="text"
      name={name}
      required
      maxLength={maxLength}
      autoComplete="name"
      value={typed ?? saved ?? ""}
      onChange={(e) => {
        setTyped(e.target.value);
        writeStore(KEY, e.target.value.trim() || null);
      }}
    />
  );
}
