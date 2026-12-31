"use client";

import { useId, useState, FormEvent } from "react";
import { FieldLabel, TextInput, TextArea } from "@/components/forms/FormElements";
import Button from "@/components/ui/Button";
import { siteConfig } from "@/lib/config/site";

// The one form used everywhere on the site: name, email or phone, message.
// Leads go to Netlify Forms. Success is only shown when the host confirms it
// stored the lead; otherwise the visitor is given Brent's phone and email.

function isReachable(value: string): boolean {
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  const digits = value.replace(/\D/g, "").length;
  return isEmail || (!value.includes("@") && digits >= 10 && digits <= 15);
}

export default function LeadForm({
  topic,
  property = "",
  messageLabel = "How can I help?",
  messagePlaceholder,
  buttonLabel = "Send Message",
  compact = false,
}: {
  topic: string;
  property?: string;
  messageLabel?: string;
  messagePlaceholder?: string;
  buttonLabel?: string;
  compact?: boolean;
}) {
  const id = useId();
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const [contactError, setContactError] = useState("");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const contact = String(data.get("contact") ?? "").trim();
    if (!isReachable(contact)) {
      setContactError("Please enter an email address or a phone number with area code.");
      return;
    }
    setContactError("");
    setStatus("sending");

    const fields = new URLSearchParams({
      "form-name": "lead",
      subject: `Website lead: ${topic}`,
      topic,
      property,
      page: window.location.pathname,
      name: String(data.get("name") ?? "").trim(),
      contact,
      message: String(data.get("message") ?? "").trim(),
      company: String(data.get("company") ?? ""),
    });

    try {
      const res = await fetch("/__forms.html", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: fields.toString(),
      });
      setStatus(res.ok ? "sent" : "failed");
    } catch {
      setStatus("failed");
    }
  }

  if (status === "sent") {
    return (
      <div role="status" className="py-10 text-center">
        <p className="font-display text-2xl text-snow">Thanks, I&apos;ve got your message.</p>
        <p className="mt-2 text-ash">I&apos;ll be in touch soon. If it&apos;s urgent, call {siteConfig.contact.phone}.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className={compact ? "space-y-3" : "space-y-5"}>
      <div>
        <FieldLabel htmlFor={`${id}-name`}>Name</FieldLabel>
        <TextInput id={`${id}-name`} name="name" autoComplete="name" required maxLength={120} />
      </div>
      <div>
        <FieldLabel htmlFor={`${id}-contact`}>Email or phone</FieldLabel>
        <TextInput
          id={`${id}-contact`}
          name="contact"
          required
          maxLength={160}
          aria-invalid={contactError ? true : undefined}
          aria-describedby={contactError ? `${id}-contact-error` : undefined}
        />
        {contactError && (
          <p id={`${id}-contact-error`} role="alert" className="mt-1.5 text-sm text-ember">
            {contactError}
          </p>
        )}
      </div>
      <div>
        <FieldLabel htmlFor={`${id}-message`}>{messageLabel}</FieldLabel>
        <TextArea id={`${id}-message`} name="message" rows={compact ? 3 : 5} maxLength={4000} placeholder={messagePlaceholder} />
      </div>

      {/* Spam trap: hidden from people, filled in by bots. */}
      <div className="hidden" aria-hidden="true">
        <input name="company" tabIndex={-1} autoComplete="off" />
      </div>

      {status === "failed" && (
        <p role="alert" className="text-sm text-ember">
          Your message didn&apos;t go through. Please call{" "}
          <a className="underline" href={siteConfig.contact.phoneHref}>{siteConfig.contact.phone}</a> or email{" "}
          <a className="underline" href={siteConfig.contact.emailHref}>{siteConfig.contact.email}</a>.
        </p>
      )}

      <Button type="submit" size="lg" className="w-full" disabled={status === "sending"}>
        {status === "sending" ? "Sending..." : buttonLabel}
      </Button>
      <p className="text-xs text-ash">I&apos;ll only use your details to reply to you.</p>
    </form>
  );
}
