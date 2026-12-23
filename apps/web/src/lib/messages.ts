/* Messages the platform sends (guide Part G). The API's notification worker (BullMQ) renders these
   with the same placeholders; WhatsApp copy is fixed by the provider-approved template. */

export type Channel = "Email" | "WhatsApp" | "In-app";

export type Message = {
  id: string;
  name: string;
  channels: Channel[];
  when: string;
  subject: string; // email subject
  body: string; // email body; first line doubles as the in-app text
  wa?: string; // approved WhatsApp template name
};

export const MESSAGES: Message[] = [
  {
    id: "welcome",
    name: "Welcome and verify email",
    channels: ["Email"],
    when: "After signup",
    subject: "Welcome to {product}, {first_name}",
    body: "Confirm your email to finish setting up.\n\nTap the button below to verify. The link works for 24 hours.\n\nTeam {product}",
  },
  {
    id: "receipt",
    name: "Payment receipt and invoice",
    channels: ["Email", "WhatsApp"],
    when: "After payment",
    subject: "Receipt for {course}",
    body: "We received {amount} for {course}.\n\nYour GST invoice is attached. Keep it for your records.\n\nTeam {product}",
    wa: "payment_received_v1",
  },
  {
    id: "enrolled",
    name: "Enrollment confirmed",
    channels: ["Email", "WhatsApp", "In-app"],
    when: "After payment",
    subject: "You are in: {course}",
    body: "You are enrolled in {course}. First class: {class_time}.\n\nJoin opens 10 minutes before class from your dashboard.\n\nTeam {product}",
    wa: "enrollment_confirmed_v1",
  },
  {
    id: "reminder",
    name: "Class reminder",
    channels: ["Email", "WhatsApp", "In-app"],
    when: "24 hours and 1 hour before",
    subject: "Reminder: {class_title} at {class_time}",
    body: "{class_title} starts at {class_time}.\n\nJoin from your dashboard. Keep your notes ready.\n\nTeam {product}",
    wa: "class_reminder_v2",
  },
  {
    id: "live",
    name: "Class starting now",
    channels: ["In-app", "WhatsApp"],
    when: "When the tutor goes live",
    subject: "{class_title} is live",
    body: "{tutor} is live now in {class_title}. Tap to join.",
    wa: "class_live_v1",
  },
  {
    id: "rescheduled",
    name: "Class rescheduled or cancelled",
    channels: ["Email", "WhatsApp", "In-app"],
    when: "Immediately",
    subject: "Change to {class_title}",
    body: "{class_title} has moved to {class_time}.\n\nThe recording from any missed class will be in your course.\n\nTeam {product}",
    wa: "class_changed_v1",
  },
  {
    id: "recording",
    name: "Recording ready",
    channels: ["Email", "In-app"],
    when: "After processing",
    subject: "Recording ready: {class_title}",
    body: "The recording of {class_title} is ready to watch.\n\nTeam {product}",
  },
  {
    id: "due",
    name: "Assignment due soon",
    channels: ["Email", "In-app"],
    when: "24 hours before",
    subject: "Due tomorrow: {assignment}",
    body: "{assignment} is due {due_time}.\n\nLate submissions may lose marks.\n\nTeam {product}",
  },
  {
    id: "graded",
    name: "Grade published",
    channels: ["In-app", "Email"],
    when: "After grading",
    subject: "Your grade for {assignment}",
    body: "{tutor} graded {assignment}. Open it to see your marks and feedback.\n\nTeam {product}",
  },
  {
    id: "certificate",
    name: "Certificate issued",
    channels: ["Email", "In-app"],
    when: "When criteria are met",
    subject: "Your certificate for {course}",
    body: "Congratulations! Your certificate for {course} is ready to download and share.\n\nTeam {product}",
  },
  {
    id: "refund",
    name: "Refund status",
    channels: ["Email", "In-app"],
    when: "On each change",
    subject: "Refund update for {course}",
    body: "Your refund of {amount} is now {refund_status}.\n\nBanks take 5 to 7 working days to show it.\n\nTeam {product}",
  },
  {
    id: "application",
    name: "Tutor application result",
    channels: ["Email"],
    when: "After review",
    subject: "Your application to teach on {product}",
    body: "Hi {first_name},\n\nThanks for applying to teach. {application_result}\n\nTeam {product}",
  },
];

export const SAMPLE: Record<string, string> = {
  first_name: "Aarav",
  course: "DSA mastery",
  amount: "₹4,999",
  class_title: "Graphs: BFS and DFS",
  class_time: "Mon 15 Dec, 7:00 PM IST",
  tutor: "Neha Kapoor",
  assignment: "Sliding window set",
  due_time: "tomorrow, 11:59 PM",
  refund_status: "approved",
  application_result:
    "You are approved. Set up your first course from the tutor dashboard.",
};

export const fill = (t: string, vars: Record<string, string>) =>
  t.replace(/\{(\w+)\}/g, (m, k: string) => vars[k] ?? m);
