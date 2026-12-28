import type { Metadata } from "next";
import { ContactForm } from "@/components/site/contact-form";
import { PageHeader } from "@/components/site/shell";
import { MailIcon, PhoneIcon, WhatsAppIcon } from "@/components/icons";
import { CONTACT } from "@/lib/site";
import { Glass } from "@/components/glass";

export const metadata: Metadata = {
  title: "Contact us",
  description:
    "Questions about a course, a payment or a class? Write to us, WhatsApp us or call. A person replies within a working day.",
};

export default function ContactPage() {
  const ways = [
    {
      icon: WhatsAppIcon,
      k: "WhatsApp",
      v: "Fastest. Usually within the hour.",
      href: CONTACT.whatsapp,
      tone: "bg-blush/60",
    },
    {
      icon: MailIcon,
      k: "Email",
      v: CONTACT.email,
      href: `mailto:${CONTACT.email}`,
      tone: "bg-violet-soft",
    },
    {
      icon: PhoneIcon,
      k: "Call",
      v: `${CONTACT.phone} · 10 AM–7 PM IST`,
      href: `tel:${CONTACT.phone.replace(/\s/g, "")}`,
      tone: "bg-brand-soft",
    },
  ];
  return (
    <>
      <PageHeader
        art="chat"
        note="we actually reply"
        title="Say hello"
        body="Stuck on a payment, unsure which course to pick, or just want to talk to a human? Pick whatever is easiest."
      />
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-5 sm:px-8 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="space-y-3">
          {ways.map((w) => (
            <a
              key={w.k}
              href={w.href}
              target={w.k === "WhatsApp" ? "_blank" : undefined}
              rel="noopener noreferrer"
              className={`lift flex items-center gap-4 rounded-[24px] p-5 ${w.tone}`}
            >
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white">
                <w.icon width={22} height={22} />
              </span>
              <span className="min-w-0">
                <span className="block font-extrabold">{w.k}</span>
                <span className="block truncate text-sm text-ink/70">
                  {w.v}
                </span>
              </span>
            </a>
          ))}
          <address className="wob relative rounded-[24px] p-5 not-italic">
            <Glass most={24} />
            <span className="block font-extrabold">Office</span>
            <span className="mt-1 block text-sm text-ink/70">
              {CONTACT.address}
            </span>
            <span className="mt-3 block font-hand text-xl text-brand-deep">
              chai’s on us if you visit
            </span>
          </address>
        </div>
        <ContactForm />
      </div>
    </>
  );
}
