import { useState, type FormEvent } from "react";
import { ArrowUpRight, Check, Copy, Mail, MapPin, Phone } from "lucide-react";
import {
  INQUIRY_PROJECT_TYPES,
  PROFILE_DATA,
  type InquiryProjectType,
} from "@/data/portfolioData";
import { cn } from "@/lib/utils";

export function ContactSection() {
  const [projectType, setProjectType] = useState<InquiryProjectType>(INQUIRY_PROJECT_TYPES[0]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [organization, setOrganization] = useState("");
  const [brief, setBrief] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [emailCopied, setEmailCopied] = useState(false);
  const [briefCopied, setBriefCopied] = useState(false);
  const [statusAnnouncement, setStatusAnnouncement] = useState("");

  const buildFormattedBrief = () => {
    const lines = [
      `Project Type: ${projectType}`,
      `Name: ${name.trim() || "(Not provided)"}`,
      `Email: ${email.trim() || "(Not provided)"}`,
      `Business / Organization: ${organization.trim() || "(Not provided)"}`,
      "",
      "Workflow / Project Brief:",
      brief.trim() || "(Please describe the system or workflow you want to build.)",
    ];
    return lines.join("\n");
  };

  const copyTextWithFallback = async (text: string): Promise<boolean> => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // fall through to textarea fallback
    }
    try {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand("copy");
      textarea.remove();
      return copied;
    } catch {
      return false;
    }
  };

  const handleCopyEmail = async () => {
    const ok = await copyTextWithFallback(PROFILE_DATA.email);
    if (ok) {
      setEmailCopied(true);
      setStatusAnnouncement(`Email address ${PROFILE_DATA.email} copied to clipboard.`);
      window.setTimeout(() => setEmailCopied(false), 2400);
    }
  };

  const handleCopyBrief = async () => {
    const ok = await copyTextWithFallback(buildFormattedBrief());
    if (ok) {
      setBriefCopied(true);
      setStatusAnnouncement("Structured project brief copied to clipboard.");
      window.setTimeout(() => setBriefCopied(false), 2400);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim() || !email.trim() || !brief.trim()) {
      setFormError(
        "Please enter your name, email address, and a short description of your project."
      );
      setStatusAnnouncement(
        "Form incomplete. Please fill in your name, email, and project brief."
      );
      return;
    }
    setFormError(null);
    const subject = encodeURIComponent(
      `[${projectType}] Project Inquiry — ${organization.trim() || name.trim()}`
    );
    const body = encodeURIComponent(buildFormattedBrief());
    setStatusAnnouncement("Opening your email client with your structured project inquiry.");
    window.location.href = `mailto:${PROFILE_DATA.email}?subject=${subject}&body=${body}`;
  };

  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="border-t border-line-subtle/80 py-16 sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8 lg:px-12">
        <div className="chrome-panel rounded-2xl p-6 sm:p-10 lg:p-12">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Column (5 cols): Direct Channels & Expectations */}
            <div className="min-w-0 lg:col-span-5">
              <p className="font-mono text-xs font-medium uppercase tracking-[0.09em] text-ink">
                05 / Project Inquiry
              </p>

              <h2
                id="contact-heading"
                className="display-heading mt-3 font-display text-[clamp(2rem,3.4vw,2.9rem)] font-bold leading-[1.06] text-ink"
              >
                Have a manual workflow to replace or a product to ship?
              </h2>

              <p className="mt-4 max-w-[44ch] text-[15px] leading-[1.68] text-ink-secondary">
                Share the operational problem you want to solve or the software you&apos;re
                planning. You speak directly with me—no intermediaries—and I reply personally within
                24 hours.
              </p>

              {/* Hairline Direct Contact List */}
              <div className="mt-8 divide-y divide-line-subtle border-y border-line-subtle">
                <div className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Mail className="h-4 w-4 shrink-0 text-ink" strokeWidth={1.65} aria-hidden="true" />
                    <a
                      href={`mailto:${PROFILE_DATA.email}`}
                      className="truncate font-mono text-[12.5px] text-ink transition-colors hover:underline"
                    >
                      {PROFILE_DATA.email}
                    </a>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-[5px] border border-line-strong bg-surface-alt px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.05em] text-ink transition-colors hover:border-accent hover:bg-accent hover:text-accent-fg"
                  >
                    {emailCopied ? (
                      <>
                        <Check className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" strokeWidth={1.6} aria-hidden="true" />
                        <span>Copy Email</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-2.5 py-3.5">
                  <Phone className="h-4 w-4 shrink-0 text-ink" strokeWidth={1.65} aria-hidden="true" />
                  <a
                    href={`tel:${PROFILE_DATA.phone}`}
                    className="font-mono text-[12.5px] text-ink transition-colors hover:underline"
                  >
                    {PROFILE_DATA.phone}
                  </a>
                  <span className="font-mono text-[11px] text-ink-muted">(SMS / Call / Viber)</span>
                </div>

                <div className="flex items-center gap-2.5 py-3.5">
                  <MapPin className="h-4 w-4 shrink-0 text-ink" strokeWidth={1.65} aria-hidden="true" />
                  <span className="text-[13.5px] text-ink-secondary">
                    {PROFILE_DATA.location} · Local &amp; Remote
                  </span>
                </div>
              </div>

              {/* External Profile & Code Links */}
              <div className="mt-6 flex flex-wrap items-center gap-4 font-mono text-xs uppercase tracking-[0.06em]">
                <a
                  href={PROFILE_DATA.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-ink-secondary transition-colors hover:text-ink"
                >
                  <span>GitHub</span>
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
                </a>
                <a
                  href={PROFILE_DATA.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-ink-secondary transition-colors hover:text-ink"
                >
                  <span>Facebook</span>
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
                </a>
                <a
                  href={PROFILE_DATA.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-ink-secondary transition-colors hover:text-ink"
                >
                  <span>Instagram</span>
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
                </a>
              </div>
            </div>

            {/* Right Column (7 cols): Accessible Structured Scoping Form */}
            <form onSubmit={handleSubmit} noValidate className="min-w-0 space-y-5 lg:col-span-7">
              {/* Project Type Radio Chips */}
              <fieldset>
                <legend className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-ink-muted">
                  Project Type
                </legend>
                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {INQUIRY_PROJECT_TYPES.map((typeOption) => {
                    const checked = projectType === typeOption;
                    const inputId = `inquiry-type-${typeOption.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
                    return (
                      <label
                        key={typeOption}
                        htmlFor={inputId}
                        className={cn(
                          "flex cursor-pointer items-center justify-between gap-2 rounded-[6px] border px-3.5 py-2.5 text-[13px] font-medium transition-colors",
                          checked
                            ? "border-accent bg-accent text-accent-fg"
                            : "border-line-strong bg-surface-alt/60 text-ink hover:border-accent"
                        )}
                      >
                        <input
                          id={inputId}
                          type="radio"
                          name="projectType"
                          value={typeOption}
                          checked={checked}
                          onChange={() => setProjectType(typeOption)}
                          className="sr-only"
                        />
                        <span>{typeOption}</span>
                        <span
                          aria-hidden="true"
                          className={cn(
                            "h-2 w-2 shrink-0 rounded-full border",
                            checked
                              ? "border-accent-fg bg-accent-fg"
                              : "border-line-strong bg-transparent"
                          )}
                        />
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              {/* Name & Email Row */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="inquiry-name"
                    className="block font-mono text-[11px] font-medium uppercase tracking-[0.07em] text-ink-secondary"
                  >
                    Full Name <span className="text-ink">*</span>
                  </label>
                  <input
                    id="inquiry-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Maria Santos"
                    className="mt-1.5 h-11 w-full rounded-[6px] border border-line-strong bg-canvas/85 px-3.5 text-sm text-ink placeholder:text-ink-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  />
                </div>

                <div>
                  <label
                    htmlFor="inquiry-email"
                    className="block font-mono text-[11px] font-medium uppercase tracking-[0.07em] text-ink-secondary"
                  >
                    Email Address <span className="text-ink">*</span>
                  </label>
                  <input
                    id="inquiry-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="mt-1.5 h-11 w-full rounded-[6px] border border-line-strong bg-canvas/85 px-3.5 text-sm text-ink placeholder:text-ink-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  />
                </div>
              </div>

              {/* Organization Field */}
              <div>
                <label
                  htmlFor="inquiry-organization"
                  className="block font-mono text-[11px] font-medium uppercase tracking-[0.07em] text-ink-secondary"
                >
                  Business / Organization{" "}
                  <span className="font-normal text-ink-muted">(Optional)</span>
                </label>
                <input
                  id="inquiry-organization"
                  name="organization"
                  type="text"
                  autoComplete="organization"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  placeholder="Clinic, local business, LGU office, or startup name"
                  className="mt-1.5 h-11 w-full rounded-[6px] border border-line-strong bg-canvas/85 px-3.5 text-sm text-ink placeholder:text-ink-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                />
              </div>

              {/* Problem / Scope Textarea */}
              <div>
                <label
                  htmlFor="inquiry-brief"
                  className="block font-mono text-[11px] font-medium uppercase tracking-[0.07em] text-ink-secondary"
                >
                  What problem are we solving? <span className="text-ink">*</span>
                </label>
                <textarea
                  id="inquiry-brief"
                  name="brief"
                  rows={4}
                  required
                  value={brief}
                  onChange={(e) => setBrief(e.target.value)}
                  placeholder="e.g., We need a patient record and cashiering portal for our diagnostic clinic, or a mobile booking app with QR check-in..."
                  className="mt-1.5 w-full rounded-[6px] border border-line-strong bg-canvas/85 px-3.5 py-2.5 text-sm leading-relaxed text-ink placeholder:text-ink-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                />
              </div>

              {formError && (
                <p role="alert" className="font-mono text-xs text-ink">
                  {formError}
                </p>
              )}

              {/* Actions: Mailto Draft + One-Click Copy Brief */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="submit"
                  className="inline-flex h-11 items-center gap-2 rounded-[6px] bg-accent px-5 text-sm font-semibold text-accent-fg transition-transform duration-150 ease-architectural hover:-translate-y-[1px] hover:bg-accent-hover"
                >
                  <span>Draft Email Inquiry</span>
                  <ArrowUpRight className="h-4 w-4" strokeWidth={1.85} aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={handleCopyBrief}
                  className="inline-flex h-11 items-center gap-2 rounded-[6px] border border-line-strong bg-surface-alt px-4 text-sm font-medium text-ink transition-colors hover:border-accent"
                >
                  {briefCopied ? (
                    <>
                      <Check className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                      <span>Brief Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
                      <span>Copy Brief</span>
                    </>
                  )}
                </button>
              </div>

              {/* Polite Screen-Reader & Visual Feedback Region */}
              <p
                aria-live="polite"
                className="min-h-[1.25rem] font-mono text-[11px] text-ink-muted"
              >
                {statusAnnouncement ||
                  "Opens your default email app with a pre-filled brief, or copy the brief in one click."}
              </p>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
