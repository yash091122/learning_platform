"use client";

/* Admin menu: every screen the signed-in role can open, all in sight at once on a wide screen. */

import { Liquid } from "../liquid-glass";
import Link from "next/link";
import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ROLE_LABEL } from "@/lib/admin";
import { ChevronRight, LogoutIcon } from "../icons";
import { Button, Dialog } from "../kit";
import { A_SIDE } from "../shell";
import { Avatar } from "../ui";
import { useStaff } from "./kit";
import { Glass } from "../glass";

export function AdminMenu() {
  const router = useRouter();
  const staff = useStaff();
  const [out, setOut] = useState(false);
  const items = A_SIDE.filter((i) => !i.perm || staff.can(i.perm));
  const groups = [...new Set(items.map((i) => i.group))];
  return (
    <div className="space-y-5">
      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-4 rounded-[32px] border-[1.5px] border-violet-deep bg-violet-soft p-5">
        <Avatar seed={staff.seed} size={64} />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl font-extrabold">{staff.name}</h1>
          <p className="text-sm text-muted">{ROLE_LABEL[staff.role]}</p>
        </div>
        <button onClick={() => setOut(true)} aria-label="Log out" className="grid h-12 w-12 place-items-center rounded-full bg-white/70 hover:bg-white"><Liquid clear />
          <LogoutIcon width={18} height={18} />
        </button>
      </motion.section>
      <div className="columns-1 gap-5 sm:columns-2 xl:columns-3">
      {groups.map((g, gi) => (
        <section key={g} aria-labelledby={`ag-${gi}`} className="mb-5 break-inside-avoid">
          <h2 id={`ag-${gi}`} className="mb-2 px-1 text-xs font-bold uppercase tracking-wider text-muted">
            {g}
          </h2>
          <div className="wob relative">
            <Glass most={28} />
            <motion.ul initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.03, delayChildren: 0.05 + gi * 0.05 } } }} className="overflow-hidden rounded-[28px]">
              {items
                .filter((i) => i.group === g)
                .map(({ href, label, Icon }) => (
                  <motion.li key={href} variants={{ hidden: { opacity: 0, x: 16 }, show: { opacity: 1, x: 0 } }} className="border-b border-line last:border-0">
                    <Link href={href} className="group flex min-h-14 items-center gap-4 px-4 hover:bg-white">
                      <span className="grid h-10 w-10 place-items-center rounded-2xl bg-ink/5">
                        <Icon width={18} height={18} />
                      </span>
                      <span className="flex-1 font-bold">{label}</span>
                      <ChevronRight width={18} height={18} className="text-muted transition-transform group-hover:translate-x-1" />
                    </Link>
                  </motion.li>
                ))}
            </motion.ul>
          </div>
        </section>
      ))}
      </div>
      <Dialog open={out} onClose={() => setOut(false)} title="Log out?">
        <p className="text-muted">You will need your password to come back.</p>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={() => setOut(false)}>
            Stay
          </Button>
          <Button variant="dark" onClick={() => router.push("/login")}>
            Log out
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
