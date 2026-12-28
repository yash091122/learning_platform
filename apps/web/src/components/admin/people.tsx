"use client";

/* AD-02 Users, AD-03 User detail, AD-21 Team and roles */

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import {
  allBatches,
  batchLabel,
  getABatch,
  orders,
  PERMS,
  ROLE_LABEL,
  ROLE_PERMS,
  team,
  users,
  type AOrder,
  type AUser,
  type Member,
  type StaffRole,
  type UserStatus,
} from "@/lib/admin";
import { rupees } from "@/lib/site";
import {
  CheckIcon,
  CloseIcon,
  DotsIcon,
  EyeIcon,
  MailIcon,
  PlusIcon,
} from "../icons";
import {
  Button,
  Dialog,
  EmptyState,
  Field,
  Menu,
  SelectField,
  TextArea,
  useToast,
  type MenuItem,
} from "../kit";
import {
  Bar,
  Chip,
  PageHead,
  Panel,
  PillTabs,
  SearchBox,
} from "../student/kit";
import { Avatar, Segmented } from "../ui";
import {
  ago,
  Confirm,
  csv,
  DataTable,
  Guard,
  StatusChip,
  Toolbar,
  useAudit,
  usePatches,
  useStaff,
  type Col,
} from "./kit";
import { Glass } from "../glass";

type User = AUser & { deleted?: boolean; notes?: string[]; manual?: string[] };
const STATUS: Record<UserStatus, ["mint" | "danger" | "butter", string]> = {
  active: ["mint", "Active"],
  suspended: ["danger", "Suspended"],
  unverified: ["butter", "Unverified"],
};
const ROLES = ["student", "tutor", "admin"] as const;
const useUsers = () => usePatches<User>("admin-users", users);
const ORDER_CHIP: Record<
  AOrder["status"],
  ["mint" | "danger" | "muted" | "violet" | "butter", string]
> = {
  paid: ["mint", "Paid"],
  failed: ["danger", "Failed"],
  expired: ["muted", "Expired"],
  created: ["butter", "Created"],
  refunded: ["violet", "Refunded"],
};
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/* ═════════ AD-02 Users ═════════ */
export function AdminUsers() {
  const toast = useToast();
  const { log } = useAudit();
  const staff = useStaff();
  const { list, patch, add, ready } = useUsers();
  const [q, setQ] = useState("");
  const [role, setRole] = useState("Any role");
  const [status, setStatus] = useState("Any status");
  const [college, setCollege] = useState("Any college");
  const [joined, setJoined] = useState("Any time");
  const [adding, setAdding] = useState(false);
  const [act, setAct] = useState<{ u: User; kind: "suspend" | "role" } | null>(
    null,
  );
  const [newRole, setNewRole] = useState<User["role"]>("student");
  const colleges = [
    ...new Set(users.filter((u) => u.role === "student").map((u) => u.college)),
  ];
  const within =
    {
      "Any time": Infinity,
      "Last 7 days": 7,
      "Last 30 days": 30,
      "Last 90 days": 90,
    }[joined] ?? Infinity;
  const rows = list
    .filter((u) => !u.deleted)
    .filter(
      (u) =>
        !q ||
        `${u.name} ${u.email} ${u.phone}`
          .toLowerCase()
          .includes(q.toLowerCase()),
    )
    .filter((u) => role === "Any role" || u.role === role.toLowerCase())
    .filter((u) => status === "Any status" || u.status === status.toLowerCase())
    .filter((u) => college === "Any college" || u.college === college)
    .filter((u) => u.joinedDays <= within);

  const cols: Col<User>[] = [
    {
      key: "name",
      label: "User",
      cell: (u) => (
        <span className="flex min-w-0 items-center gap-3">
          <Avatar seed={u.seed} size={36} ring={false} />
          <span className="min-w-0">
            <span className="block truncate">{u.name}</span>
            <span className="block truncate text-xs font-normal text-muted">
              {u.email}
            </span>
          </span>
        </span>
      ),
    },
    {
      key: "phone",
      label: "Phone",
      cell: (u) => (
        <span className="whitespace-nowrap tabular-nums">{u.phone}</span>
      ),
      hideMobile: true,
    },
    {
      key: "role",
      label: "Role",
      cell: (u) => <span className="capitalize">{u.role}</span>,
    },
    {
      key: "status",
      label: "Status",
      cell: (u) => <StatusChip s={u.status} map={STATUS} />,
    },
    { key: "joined", label: "Joined", cell: (u) => ago(u.joinedDays * 24) },
    {
      key: "act",
      label: "Actions",
      className: "text-right",
      cell: (u) => (
        <RowMenu
          u={u}
          canRole={staff.role !== "support"}
          onSuspend={() => setAct({ u, kind: "suspend" })}
          onRole={() => (setNewRole(u.role), setAct({ u, kind: "role" }))}
        />
      ),
    },
  ];

  return (
    <Guard perm="users">
      <PageHead
        title="Users"
        note={`${list.filter((u) => !u.deleted).length} people`}
        action={
          <div className="flex gap-2">
            <Button
              variant="ghost"
              onClick={() =>
                csv(
                  "users.csv",
                  [
                    "Name",
                    "Email",
                    "Phone",
                    "Role",
                    "Status",
                    "College",
                    "Joined (days ago)",
                  ],
                  rows.map((u) => [
                    u.name,
                    u.email,
                    u.phone,
                    u.role,
                    u.status,
                    u.college,
                    u.joinedDays,
                  ]),
                )
              }
            >
              Export CSV
            </Button>
            <Button onClick={() => setAdding(true)}>
              <PlusIcon width={16} height={16} /> Add user
            </Button>
          </div>
        }
      />
      <Toolbar>
        <SearchBox
          value={q}
          onChange={setQ}
          placeholder="Search name, email or phone"
          label="Search users"
        />
        <div className="grid grid-cols-2 gap-3 sm:flex">
          <SelectField
            label="Role"
            options={["Any role", "Student", "Tutor", "Admin"]}
            value={role}
            onChange={(e) => setRole(e.target.value)}
          />
          <SelectField
            label="Status"
            options={["Any status", "Active", "Suspended", "Unverified"]}
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          />
          <SelectField
            label="College"
            options={["Any college", ...colleges]}
            value={college}
            onChange={(e) => setCollege(e.target.value)}
          />
          <SelectField
            label="Joined"
            options={[
              "Any time",
              "Last 7 days",
              "Last 30 days",
              "Last 90 days",
            ]}
            value={joined}
            onChange={(e) => setJoined(e.target.value)}
          />
        </div>
      </Toolbar>
      {ready ? (
        <DataTable
          caption="Users"
          rows={rows}
          cols={cols}
          rowKey={(u) => u.id}
          href={(u) => `/admin/users/${u.id}`}
        />
      ) : (
        <div className="skeleton h-80 rounded-card" />
      )}

      <Confirm
        open={act?.kind === "suspend"}
        onClose={() => setAct(null)}
        title={
          act?.u.status === "suspended"
            ? `Reactivate ${act?.u.name}?`
            : `Suspend ${act?.u.name}?`
        }
        body={
          act?.u.status === "suspended"
            ? "They can log in and join classes again."
            : "They are logged out everywhere and cannot join classes. Payments are not refunded automatically."
        }
        confirmLabel={act?.u.status === "suspended" ? "Reactivate" : "Suspend"}
        danger={act?.u.status !== "suspended"}
        reason="Reason (saved to the audit log)"
        onConfirm={(why) => {
          if (!act) return;
          const next: UserStatus =
            act.u.status === "suspended" ? "active" : "suspended";
          patch(act.u.id, { status: next });
          log({
            action:
              next === "suspended" ? "Suspended user" : "Reactivated user",
            target: act.u.name,
            before: act.u.status,
            after: `${next} (${why})`,
          });
          toast({
            tone: "success",
            text: next === "suspended" ? "User suspended" : "User reactivated",
          });
        }}
      />
      <Confirm
        open={act?.kind === "role"}
        onClose={() => setAct(null)}
        title={`Change role for ${act?.u.name}`}
        confirmLabel="Change role"
        password
        onConfirm={() => {
          if (!act || newRole === act.u.role) return;
          patch(act.u.id, { role: newRole });
          log({
            action: "Changed role",
            target: act.u.name,
            before: act.u.role,
            after: newRole,
          });
          toast({ tone: "success", text: `Now a ${newRole}` });
        }}
      >
        <SelectField
          label="New role"
          options={[...ROLES]}
          value={newRole}
          onChange={(e) => setNewRole(e.target.value as User["role"])}
        />
        <p className="mt-2 text-xs text-muted">
          Admin users also need a staff role in Team and roles.
        </p>
      </Confirm>
      <AddUser
        open={adding}
        onClose={() => setAdding(false)}
        taken={(e) => list.some((u) => u.email === e)}
        onAdd={(u) => {
          add(u);
          log({
            action: "Added user manually",
            target: u.name,
            after: `${u.role}, ${u.email}`,
          });
          toast({
            tone: "success",
            text: "User added. They get an email to set a password.",
          });
        }}
      />
    </Guard>
  );
}

function RowMenu({
  u,
  canRole,
  onSuspend,
  onRole,
}: {
  u: User;
  canRole: boolean;
  onSuspend: () => void;
  onRole: () => void;
}) {
  const items: MenuItem[] = [
    { label: "Open", href: `/admin/users/${u.id}` },
    {
      label: u.status === "suspended" ? "Reactivate" : "Suspend",
      onSelect: onSuspend,
      danger: u.status !== "suspended",
    },
    ...(canRole ? [{ label: "Change role", onSelect: onRole }] : []),
  ];
  return (
    <Menu
      label={`Actions for ${u.name}`}
      items={items}
      trigger={<DotsIcon width={18} height={18} />}
      className="grid h-11 w-11 place-items-center rounded-full hover:bg-ink/5"
    />
  );
}

function AddUser({
  open,
  onClose,
  onAdd,
  taken,
}: {
  open: boolean;
  onClose: () => void;
  onAdd: (u: User) => void;
  taken: (email: string) => boolean;
}) {
  const blank = {
    name: "",
    email: "",
    phone: "",
    role: "student" as User["role"],
    college: "",
  };
  const [v, setV] = useState(blank);
  const [err, setErr] = useState<Record<string, string>>({});
  const submit = () => {
    const e: Record<string, string> = {};
    if (v.name.trim().length < 2) e.name = "Enter their full name";
    if (!EMAIL.test(v.email.trim())) e.email = "Enter a valid email";
    else if (taken(v.email.trim().toLowerCase()))
      e.email = "Someone already uses this email";
    if (!/^\+?[\d\s]{10,15}$/.test(v.phone.trim()))
      e.phone = "Enter a 10-digit mobile number";
    setErr(e);
    if (Object.keys(e).length) return;
    onAdd({
      id: `ux${Date.now()}`,
      name: v.name.trim(),
      email: v.email.trim().toLowerCase(),
      phone: v.phone.trim(),
      role: v.role,
      status: "unverified",
      college: v.college.trim() || "—",
      joinedDays: 0,
      activeDays: 0,
      seed: v.name.length,
    });
    setV(blank);
    onClose();
  };
  const set = (k: keyof typeof blank) => (e: { target: { value: string } }) => (
    setV({ ...v, [k]: e.target.value }),
    setErr((x) => ({ ...x, [k]: "" }))
  );
  return (
    <Dialog open={open} onClose={onClose} title="Add a user">
      <div className="space-y-3">
        <Field
          label="Full name"
          autoFocus
          autoComplete="off"
          value={v.name}
          onChange={set("name")}
          error={err.name}
        />
        <Field
          label="Email"
          type="email"
          autoComplete="off"
          value={v.email}
          onChange={set("email")}
          error={err.email}
        />
        <Field
          label="Mobile"
          type="tel"
          inputMode="tel"
          autoComplete="off"
          value={v.phone}
          onChange={set("phone")}
          error={err.phone}
        />
        <div className="grid grid-cols-2 gap-3">
          <SelectField
            label="Role"
            options={["student", "tutor"]}
            value={v.role}
            onChange={set("role")}
          />
          <Field
            label="College"
            optional
            value={v.college}
            onChange={set("college")}
          />
        </div>
      </div>
      <Button className="mt-5 w-full" onClick={submit}>
        Add and send invite
      </Button>
    </Dialog>
  );
}

/* ═════════ AD-03 User detail ═════════ */
const TABS = [
  "Profile",
  "Enrollments",
  "Payments",
  "Activity",
  "Devices",
  "Notes",
] as const;
type Action = "enroll" | "refund" | "suspend" | "reset" | "delete" | null;

export function UserDetail({ id }: { id: string }) {
  const toast = useToast();
  const { log } = useAudit();
  const staff = useStaff();
  const { list, patch, ready } = useUsers();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Profile");
  const [view, setView] = useState<"Admin view" | "View as student">(
    "Admin view",
  );
  const [action, setAction] = useState<Action>(null);
  const [batch, setBatch] = useState("");
  const [refundOrder, setRefundOrder] = useState("");
  const [partial, setPartial] = useState("");
  const [note, setNote] = useState("");
  const [loggedOut, setLoggedOut] = useState(false);
  const u = list.find((x) => x.id === id);
  if (!ready) return <div className="skeleton h-96 rounded-card" />;
  if (!u)
    return (
      <EmptyState title="User not found" body="They may have been deleted." />
    );

  const mine = orders.filter((o) => o.userId === u.id);
  const paid = mine.filter((o) => o.status === "paid");
  const enrolled = [...paid.map((o) => o.batchId), ...(u.manual ?? [])];
  const attendance = 55 + ((u.seed * 13 + u.name.length * 7) % 44);
  const refundable = paid.find((o) => o.id === refundOrder) ?? paid[0];
  const readOnly = view === "View as student";

  const actions: {
    key: Exclude<Action, null>;
    label: string;
    show: boolean;
  }[] = [
    { key: "enroll", label: "Enroll manually", show: u.role === "student" },
    { key: "refund", label: "Refund", show: paid.length > 0 },
    {
      key: "suspend",
      label: u.status === "suspended" ? "Reactivate" : "Suspend",
      show: true,
    },
    { key: "reset", label: "Reset access", show: true },
    {
      key: "delete",
      label: "Delete on request",
      show: staff.role !== "support",
    },
  ];

  return (
    <Guard perm="users">
      <PageHead title="" back={{ href: "/admin/users", label: "Users" }} />
      {u.deleted && (
        <p className="mb-4 rounded-2xl bg-danger/10 p-4 text-sm font-semibold text-danger">
          Deleted on request. Personal data is removed within 30 days; invoices
          are kept for tax records.
        </p>
      )}
      <section className="flex flex-wrap items-center gap-4 rounded-card border-[1.5px] border-violet-deep bg-violet-soft p-5 sm:p-6">
        <Avatar seed={u.seed} size={72} />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            {u.name}
          </h1>
          <p className="truncate text-sm text-muted">
            {u.email} · {u.phone}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <StatusChip s={u.status} map={STATUS} />
            <Chip tone="ink">{u.role}</Chip>
            <Chip>Joined {ago(u.joinedDays * 24)}</Chip>
          </div>
        </div>
        {u.role === "student" && (
          <Segmented
            label="View mode"
            options={["Admin view", "View as student"] as const}
            value={view}
            onChange={setView}
          />
        )}
      </section>

      {readOnly ? (
        <StudentPreview u={u} enrolled={enrolled} attendance={attendance} />
      ) : (
        <>
          <div className="mt-4 flex flex-wrap gap-2">
            {actions
              .filter((a) => a.show && !u.deleted)
              .map((a) => (
                <Button
                  key={a.key}
                  variant={
                    a.key === "delete"
                      ? "ghost"
                      : a.key === "enroll"
                        ? "primary"
                        : "ghost"
                  }
                  className={a.key === "delete" ? "!text-danger" : ""}
                  onClick={() => setAction(a.key)}
                >
                  {a.label}
                </Button>
              ))}
            {u.status === "unverified" && (
              <Button
                variant="ghost"
                onClick={() => (
                  log({ action: "Resent verification email", target: u.name }),
                  toast({
                    tone: "success",
                    text: `Verification email sent to ${u.email}`,
                  })
                )}
              >
                <MailIcon width={15} height={15} /> Resend verification
              </Button>
            )}
          </div>

          <PillTabs
            tabs={TABS}
            value={tab}
            onChange={setTab}
            label="User sections"
            className="mb-4 mt-5"
          />
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              {tab === "Profile" && (
                <Panel>
                  <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {[
                      ["Full name", u.name],
                      ["Email", u.email],
                      ["Mobile", u.phone],
                      [
                        u.role === "student" ? "College" : "Headline",
                        u.college,
                      ],
                      [
                        "Last active",
                        u.activeDays === 0 ? "Today" : ago(u.activeDays * 24),
                      ],
                      ["User ID", u.id],
                    ].map(([k, val]) => (
                      <div key={k}>
                        <dt className="text-xs font-bold uppercase tracking-wider text-muted">
                          {k}
                        </dt>
                        <dd className="mt-0.5 break-words font-semibold">
                          {val}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </Panel>
              )}
              {tab === "Enrollments" &&
                (enrolled.length ? (
                  <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {enrolled.map((bid, i) => {
                      const b = getABatch(bid);
                      return (
                        <li
                          key={bid + i}
                          className="wob relative rounded-card p-5"
                        >
                          <Glass most={32} />
                          <p className="font-extrabold">{b?.course.title}</p>
                          <p className="text-sm text-muted">
                            {b && batchLabel(b)}
                          </p>
                          {u.manual?.includes(bid) && (
                            <Chip tone="butter" className="mt-2">
                              Manual enrollment
                            </Chip>
                          )}
                          <Bar
                            value={(30 + i * 23) / 100}
                            className="mt-3"
                            label="Course progress"
                          />
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <EmptyState
                    title="No enrollments"
                    body="They have not joined a batch yet."
                  />
                ))}
              {tab === "Payments" && (
                <DataTable
                  caption="Payments"
                  rows={mine}
                  rowKey={(o) => o.id}
                  empty="No payments yet."
                  cols={[
                    {
                      key: "id",
                      label: "Order",
                      cell: (o) => (
                        <span className="font-mono text-xs">{o.id}</span>
                      ),
                    },
                    {
                      key: "c",
                      label: "Course",
                      cell: (o) => getABatch(o.batchId)?.course.title,
                    },
                    {
                      key: "amt",
                      label: "Amount",
                      cell: (o) => rupees(o.amountPaise),
                    },
                    {
                      key: "st",
                      label: "Status",
                      cell: (o) => <StatusChip s={o.status} map={ORDER_CHIP} />,
                    },
                    {
                      key: "when",
                      label: "When",
                      cell: (o) => ago(o.hoursAgo),
                    },
                  ]}
                />
              )}
              {tab === "Activity" && (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <Panel>
                    <p className="text-sm text-muted">
                      Attendance across batches
                    </p>
                    <p className="text-4xl font-extrabold">{attendance}%</p>
                    <Bar
                      value={attendance / 100}
                      tone={attendance >= 60 ? "mint" : "danger"}
                      className="mt-2"
                      label="Attendance"
                    />
                    <p className="mt-2 text-xs text-muted">
                      Present means 60% or more of a class watched.
                    </p>
                  </Panel>
                  <Panel>
                    <ul className="space-y-2 text-sm">
                      {[
                        "Joined a live class",
                        "Watched a recording",
                        "Submitted an assignment",
                        "Logged in",
                        "Asked the AI a doubt",
                      ].map((a, i) => (
                        <li key={a} className="flex justify-between gap-2">
                          <span>{a}</span>
                          <span className="shrink-0 text-muted">
                            {ago(u.activeDays * 24 + i * 9 + 1)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </Panel>
                </div>
              )}
              {tab === "Devices" && (
                <Panel>
                  {loggedOut ? (
                    <p className="text-muted">Logged out of every device.</p>
                  ) : (
                    <ul className="space-y-2">
                      {[
                        ["Chrome on Windows", "Pune · active now"],
                        ["App on Android", "Pune · 1 day ago"],
                      ].map(([d, w]) => (
                        <li key={d} className="rounded-2xl bg-white p-3">
                          <b className="block">{d}</b>
                          <span className="text-sm text-muted">{w}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {!loggedOut && (
                    <Button
                      variant="ghost"
                      className="mt-3"
                      onClick={() => (
                        setLoggedOut(true),
                        log({
                          action: "Logged user out of all devices",
                          target: u.name,
                        }),
                        toast({
                          tone: "success",
                          text: "Logged out everywhere",
                        })
                      )}
                    >
                      Log out of all devices
                    </Button>
                  )}
                </Panel>
              )}
              {tab === "Notes" && (
                <Panel>
                  <p className="text-sm text-muted">
                    Only staff see these notes.
                  </p>
                  <ul className="mt-3 space-y-2">
                    {(u.notes ?? []).map((n, i) => (
                      <li
                        key={i}
                        className="rounded-2xl bg-butter/30 p-3 text-sm"
                      >
                        {n}
                      </li>
                    ))}
                  </ul>
                  <TextArea
                    label="Add a note"
                    rows={2}
                    className="mt-3"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                  <Button
                    variant="dark"
                    className="mt-2"
                    disabled={note.trim().length < 3}
                    onClick={() => (
                      patch(u.id, {
                        notes: [
                          `${staff.name}: ${note.trim()}`,
                          ...(u.notes ?? []),
                        ],
                      }),
                      setNote("")
                    )}
                  >
                    Save note
                  </Button>
                </Panel>
              )}
            </motion.div>
          </AnimatePresence>
        </>
      )}

      <Confirm
        open={action === "enroll"}
        onClose={() => setAction(null)}
        title="Enroll manually"
        body="Use this for payments made outside the app, scholarships or batch moves. No invoice is created."
        confirmLabel="Enroll"
        reason="Reason"
        onConfirm={(why) => {
          const b = getABatch(batch || allBatches[0].id)!;
          patch(u.id, { manual: [...(u.manual ?? []), b.id] });
          log({
            action: "Manual enrollment",
            target: `${u.name} → ${b.id}`,
            before: "—",
            after: `enrolled (reason: ${why})`,
          });
          toast({ tone: "success", text: `Enrolled in ${b.course.title}` });
        }}
      >
        <SelectField
          label="Batch"
          options={allBatches
            .filter((b) => b.course.status === "active" && b.seatsLeft > 0)
            .map((b) => batchLabel(b))}
          value={batch ? batchLabel(getABatch(batch)!) : undefined}
          onChange={(e) =>
            setBatch(
              allBatches.find((b) => batchLabel(b) === e.target.value)?.id ??
                "",
            )
          }
        />
      </Confirm>
      <Confirm
        open={action === "refund"}
        onClose={() => setAction(null)}
        title="Refund a payment"
        confirmLabel="Start refund"
        reason="Reason (shown to the student)"
        password
        onConfirm={(why) => {
          if (!refundable) return;
          const amt = partial
            ? Math.round(Number(partial) * 100)
            : refundable.amountPaise;
          log({
            action: "Started refund",
            target: `${u.name} · ${refundable.id}`,
            before: rupees(refundable.amountPaise) + " paid",
            after: `${rupees(amt)} (${why})`,
          });
          toast({
            tone: "success",
            text: `${rupees(amt)} refund sent to the gateway`,
          });
          setPartial("");
        }}
      >
        <div className="mt-3 space-y-3">
          <SelectField
            label="Payment"
            options={paid.map((o) => `${o.id} · ${rupees(o.amountPaise)}`)}
            onChange={(e) => setRefundOrder(e.target.value.split(" ")[0])}
          />
          <Field
            label="Amount in ₹ (leave empty for full)"
            type="number"
            min={1}
            max={refundable ? refundable.amountPaise / 100 : undefined}
            optional
            value={partial}
            onChange={(e) => setPartial(e.target.value)}
          />
        </div>
      </Confirm>
      <Confirm
        open={action === "suspend"}
        onClose={() => setAction(null)}
        title={
          u.status === "suspended"
            ? "Reactivate this user?"
            : "Suspend this user?"
        }
        confirmLabel={u.status === "suspended" ? "Reactivate" : "Suspend"}
        danger={u.status !== "suspended"}
        reason="Reason"
        onConfirm={(why) => {
          const next: UserStatus =
            u.status === "suspended" ? "active" : "suspended";
          patch(u.id, { status: next });
          log({
            action:
              next === "suspended" ? "Suspended user" : "Reactivated user",
            target: u.name,
            before: u.status,
            after: `${next} (${why})`,
          });
        }}
      />
      <Confirm
        open={action === "reset"}
        onClose={() => setAction(null)}
        title="Reset access?"
        body="They are logged out everywhere and get an email with a link to set a new password."
        confirmLabel="Reset access"
        onConfirm={() => {
          setLoggedOut(true);
          log({ action: "Reset access", target: u.name });
          toast({ tone: "success", text: "Reset link sent" });
        }}
      />
      <Confirm
        open={action === "delete"}
        onClose={() => setAction(null)}
        title="Delete this account?"
        body="Use only when the user asks. Their profile, progress and messages are removed. Invoices are kept for tax records. This cannot be undone."
        confirmLabel="Delete account"
        danger
        typed={u.email}
        password
        onConfirm={() => {
          patch(u.id, { deleted: true, status: "suspended" });
          log({
            action: "Deleted account on request",
            target: u.name,
            before: "active",
            after: "deleted",
          });
          toast({ tone: "success", text: "Account deleted" });
        }}
      />
    </Guard>
  );
}

function StudentPreview({
  u,
  enrolled,
  attendance,
}: {
  u: User;
  enrolled: string[];
  attendance: number;
}) {
  return (
    <div className="mt-4 rounded-card border-[1.5px] border-dashed border-violet-deep p-4 sm:p-6">
      <p className="mb-4 flex items-center gap-2 text-sm font-bold text-violet-deep">
        <EyeIcon width={16} height={16} /> Read only. This is what{" "}
        {u.name.split(" ")[0]} sees. Nothing here can be changed.
      </p>
      <div className="pointer-events-none select-none">
        <p className="text-2xl font-extrabold">
          Hello, {u.name.split(" ")[0]} 👋
        </p>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="rounded-card bg-ink p-5 text-white md:col-span-2">
            <p className="text-sm text-white/60">Next live class</p>
            <p className="mt-1 text-xl font-extrabold">
              {enrolled[0]
                ? getABatch(enrolled[0])?.course.title
                : "No class booked"}
            </p>
            {enrolled[0] && (
              <p className="text-sm text-white/60">
                {getABatch(enrolled[0])?.time} IST
              </p>
            )}
          </div>
          <div className="rounded-card bg-brand p-5">
            <p className="text-sm">Attendance</p>
            <p className="text-3xl font-extrabold">{attendance}%</p>
          </div>
        </div>
        <ul className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
          {enrolled.map((b, i) => (
            <li key={b + i} className="wob relative rounded-card p-4">
              <Glass most={32} />
              <b>{getABatch(b)?.course.title}</b>
              <Bar
                value={(30 + i * 23) / 100}
                className="mt-2"
                label="Progress"
              />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/* ═════════ AD-21 Team and roles ═════════ */
const PERM_LABEL: Record<(typeof PERMS)[number], string> = {
  dashboard: "Dashboard",
  live: "Live monitor",
  users: "Users",
  applications: "Tutor applications",
  tutors: "Tutors",
  courses: "Courses",
  batches: "Batches",
  payments: "Payments",
  refunds: "Refunds",
  coupons: "Coupons",
  payouts: "Payouts",
  reviews: "Reviews",
  content: "Content",
  broadcasts: "Broadcasts",
  analytics: "Analytics",
  support: "Support",
  settings: "Settings",
  audit: "Audit log",
  team: "Team",
};
const M_STATUS: Record<
  Member["status"],
  ["mint" | "butter" | "muted", string]
> = {
  active: ["mint", "Active"],
  invited: ["butter", "Invited"],
  deactivated: ["muted", "Deactivated"],
};

export function TeamRoles() {
  const toast = useToast();
  const { log } = useAudit();
  const { list, patch, add } = usePatches<Member>("admin-team", team);
  const [invite, setInvite] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<StaffRole>("support");
  const [err, setErr] = useState("");
  const [act, setAct] = useState<{ m: Member; kind: "role" | "status" } | null>(
    null,
  );
  const [newRole, setNewRole] = useState<StaffRole>("support");
  const sendInvite = () => {
    const e = email.trim().toLowerCase();
    if (!EMAIL.test(e)) return setErr("Enter a valid work email");
    if (list.some((m) => m.email === e)) return setErr("Already on the team");
    add({
      id: `m${Date.now()}`,
      name: e.split("@")[0],
      email: e,
      role,
      status: "invited",
      seed: e.length,
    });
    log({ action: "Invited team member", target: e, after: ROLE_LABEL[role] });
    toast({ tone: "success", text: "Invite sent. It expires in 7 days." });
    setEmail("");
    setInvite(false);
  };
  return (
    <Guard perm="team">
      <PageHead
        title="Team and roles"
        note="Who can open the admin panel"
        action={<Button onClick={() => setInvite(true)}>Invite</Button>}
      />
      <DataTable
        caption="Team"
        rows={list}
        rowKey={(m) => m.id}
        cols={[
          {
            key: "n",
            label: "Member",
            cell: (m) => (
              <span className="flex items-center gap-3">
                <Avatar seed={m.seed} size={36} ring={false} />
                <span className="min-w-0">
                  <span className="block truncate font-bold">{m.name}</span>
                  <span className="block truncate text-xs text-muted">
                    {m.email}
                  </span>
                </span>
              </span>
            ),
          },
          { key: "r", label: "Role", cell: (m) => ROLE_LABEL[m.role] },
          {
            key: "s",
            label: "Status",
            cell: (m) => <StatusChip s={m.status} map={M_STATUS} />,
          },
          {
            key: "l",
            label: "Last login",
            cell: (m) =>
              m.lastLoginHours === undefined ? "Never" : ago(m.lastLoginHours),
          },
          {
            key: "a",
            label: "Actions",
            className: "text-right",
            cell: (m) =>
              m.role === "owner" ? (
                <span className="text-xs text-muted">Owner</span>
              ) : (
                <span className="flex flex-wrap justify-end gap-1">
                  <button
                    onClick={() => (
                      setNewRole(m.role),
                      setAct({ m, kind: "role" })
                    )}
                    className="min-h-11 rounded-pill px-3 text-sm font-bold hover:bg-ink/5"
                  >
                    Change role
                  </button>
                  <button
                    onClick={() => setAct({ m, kind: "status" })}
                    className={`min-h-11 rounded-pill px-3 text-sm font-bold ${m.status === "deactivated" ? "text-success" : "text-danger"} hover:bg-ink/5`}
                  >
                    {m.status === "deactivated" ? "Reactivate" : "Deactivate"}
                  </button>
                </span>
              ),
          },
        ]}
      />

      <Panel className="mt-6 overflow-x-auto" aria-labelledby="perm-h">
        <h2 id="perm-h" className="text-lg font-extrabold">
          What each role can open
        </h2>
        <table className="mt-3 w-full min-w-[420px] text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wider text-muted">
              <th scope="col" className="py-2">
                Screen
              </th>
              {(Object.keys(ROLE_LABEL) as StaffRole[]).map((r) => (
                <th key={r} scope="col" className="py-2 text-center">
                  {ROLE_LABEL[r]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {PERMS.map((p) => (
              <tr key={p}>
                <th scope="row" className="py-2 text-left font-semibold">
                  {PERM_LABEL[p]}
                </th>
                {(Object.keys(ROLE_LABEL) as StaffRole[]).map((r) => (
                  <td key={r} className="py-2 text-center">
                    {ROLE_PERMS[r].includes(p) ? (
                      <CheckIcon
                        width={16}
                        height={16}
                        className="mx-auto text-success"
                        aria-label="Yes"
                      />
                    ) : (
                      <CloseIcon
                        width={14}
                        height={14}
                        className="mx-auto text-ink/25"
                        aria-label="No"
                      />
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Dialog
        open={invite}
        onClose={() => setInvite(false)}
        title="Invite to the team"
      >
        <Field
          label="Work email"
          type="email"
          autoFocus
          value={email}
          onChange={(e) => (setEmail(e.target.value), setErr(""))}
          error={err}
        />
        <div className="mt-3">
          <SelectField
            label="Role"
            options={["manager", "support"]}
            value={role}
            onChange={(e) => setRole(e.target.value as StaffRole)}
          />
        </div>
        <Button className="mt-5 w-full" onClick={sendInvite}>
          Send invite
        </Button>
      </Dialog>
      <Confirm
        open={act?.kind === "role"}
        onClose={() => setAct(null)}
        title={`Change role for ${act?.m.name}`}
        confirmLabel="Change role"
        password
        onConfirm={() => {
          if (!act) return;
          patch(act.m.id, { role: newRole });
          log({
            action: "Changed staff role",
            target: act.m.email,
            before: ROLE_LABEL[act.m.role],
            after: ROLE_LABEL[newRole],
          });
        }}
      >
        <SelectField
          label="Role"
          options={["manager", "support"]}
          value={newRole}
          onChange={(e) => setNewRole(e.target.value as StaffRole)}
        />
      </Confirm>
      <Confirm
        open={act?.kind === "status"}
        onClose={() => setAct(null)}
        title={
          act?.m.status === "deactivated"
            ? "Give access back?"
            : `Remove ${act?.m.name}'s access?`
        }
        body={
          act?.m.status === "deactivated"
            ? undefined
            : "They are logged out now and cannot open the admin panel."
        }
        confirmLabel={
          act?.m.status === "deactivated" ? "Reactivate" : "Deactivate"
        }
        danger={act?.m.status !== "deactivated"}
        onConfirm={() => {
          if (!act) return;
          const next =
            act.m.status === "deactivated" ? "active" : "deactivated";
          patch(act.m.id, { status: next });
          log({
            action:
              next === "active" ? "Reactivated staff" : "Deactivated staff",
            target: act.m.email,
            before: act.m.status,
            after: next,
          });
        }}
      />
    </Guard>
  );
}
