"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AwardIcon } from "../icons";
import { Button, Field } from "../kit";

export function VerifyForm({ initial = "" }: { initial?: string }) {
  const router = useRouter();
  const [id, setId] = useState(initial);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      noValidate
      className="flex flex-col gap-3 sm:flex-row sm:items-start"
      onSubmit={(e) => {
        e.preventDefault();
        const v = id.trim().toUpperCase();
        if (!/^CERT-\d{4}-\d{4}$/.test(v)) return setErr("Certificate IDs look like CERT-2026-0042");
        setErr("");
        setBusy(true);
        router.push(`/verify/${v}`);
      }}
    >
      <Field
        label="Certificate ID"
        value={id}
        onChange={(e) => setId(e.target.value)}
        placeholder="CERT-2026-0042"
        autoComplete="off"
        autoCapitalize="characters"
        prefix={<AwardIcon width={18} height={18} />}
        error={err}
        className="flex-1"
      />
      <Button type="submit" loading={busy} className="sm:mt-7">
        Verify
      </Button>
    </form>
  );
}
