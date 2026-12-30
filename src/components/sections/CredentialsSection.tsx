import { ArrowUpRight, Award, Download, FileText, Maximize2, ShieldCheck } from "lucide-react";
import {
  CERTIFICATIONS_DATA,
  EXPERIENCE_TIMELINE,
  PROFILE_DATA,
  STACK_MATRIX,
  type CertificationItem,
} from "@/data/portfolioData";

export interface CredentialsSectionProps {
  onInspectCertificate: (cert: CertificationItem, tab: "image" | "pdf") => void;
}

export function CredentialsSection({ onInspectCertificate }: CredentialsSectionProps) {
  return (
    <section
      id="credentials"
      aria-labelledby="credentials-heading"
      className="border-t border-line-subtle/80 py-16 sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8 lg:px-12">
        {/* Section Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 pb-10 sm:pb-12">
          <div className="max-w-[58ch]">
            <p className="font-mono text-xs font-medium uppercase tracking-[0.09em] text-ink">
              04 / Credentials &amp; Technical Stack
            </p>
            <h2
              id="credentials-heading"
              className="display-heading mt-3 font-display text-[clamp(2rem,3.6vw,3.15rem)] font-bold leading-[1.05] text-ink"
            >
              Verified certifications, engineering history &amp; core stack.
            </h2>
          </div>

          <p className="font-mono text-[11px] uppercase tracking-[0.07em] text-ink-muted">
            Both credentials viewable inline &amp; in PDF reader
          </p>
        </div>

        {/* Top Grid: Compact Engineer Profile & Timeline (5 cols) + Dual Verified Certifications (7 cols) */}
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left Column (5 cols): Profile & Chronological Timeline */}
          <div className="min-w-0 space-y-6 lg:col-span-5">
            {/* Compact Engineer Profile Card */}
            <div className="chrome-panel rounded-2xl p-5 sm:p-6">
              <div className="flex items-start gap-4">
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-line-subtle bg-surface-alt">
                  <img
                    src={PROFILE_DATA.avatar}
                    alt={PROFILE_DATA.fullName}
                    width={80}
                    height={80}
                    loading="lazy"
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                <div className="min-w-0">
                  <p className="font-mono text-[10px] font-medium uppercase tracking-[0.09em] text-ink-muted">
                    Engineer Profile
                  </p>
                  <h3 className="display-heading mt-1 font-display text-lg font-bold leading-tight text-ink">
                    {PROFILE_DATA.fullName}
                  </h3>
                  <p className="mt-1 font-mono text-[11px] text-ink-secondary">
                    {PROFILE_DATA.degree} · {PROFILE_DATA.campus}
                  </p>
                </div>
              </div>

              <p className="mt-4 text-[14.5px] leading-[1.65] text-ink-secondary">
                Based in {PROFILE_DATA.location}, I partner directly with clinic administrators,
                local enterprises, and founders to ship dependable full-stack systems—combining
                relational database rigor with security-conscious implementation.
              </p>
            </div>

            {/* Chronological History Ledger */}
            <div className="chrome-panel rounded-2xl p-5 sm:p-6">
              <h3 className="mb-3 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-ink-muted">
                Verified Milestones &amp; Education
              </h3>
              <ol className="divide-y divide-line-subtle border-t border-line-subtle">
                {EXPERIENCE_TIMELINE.map((row) => (
                  <li key={`${row.year}-${row.role}`} className="py-4 last:pb-0">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-display text-[15px] font-semibold tracking-[-0.015em] text-ink">
                        {row.role}
                      </span>
                      <span className="font-mono text-[11px] font-medium text-ink">
                        {row.year}
                      </span>
                    </div>
                    <p className="mt-0.5 font-mono text-[11px] text-ink-muted">{row.org}</p>
                    <p className="mt-1.5 text-[13.5px] leading-[1.6] text-ink-secondary">
                      {row.detail}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {/* Right Column (7 cols): Dual Verified Certifications Showcase (BOTH 100% Inline) */}
          <div className="min-w-0 space-y-6 lg:col-span-7">
            {CERTIFICATIONS_DATA.map((cert) => (
              <article
                key={cert.id}
                className="chrome-panel overflow-hidden rounded-2xl"
              >
                {/* Certificate Plate Header */}
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line-subtle bg-surface-alt/65 px-5 py-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.07em]">
                      <span className="inline-flex items-center gap-1 font-semibold text-ink">
                        {cert.badgeImage ? (
                          <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
                        ) : (
                          <Award className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
                        )}
                        {cert.issuer}
                      </span>
                      {cert.certNumber && (
                        <>
                          <span className="text-ink-muted" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-ink-secondary">Cert #{cert.certNumber}</span>
                        </>
                      )}
                      {cert.institution && (
                        <>
                          <span className="text-ink-muted" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-ink-secondary">{cert.institution}</span>
                        </>
                      )}
                    </div>

                    <h3 className="display-heading mt-1.5 font-display text-lg font-bold leading-snug text-ink">
                      {cert.title}
                    </h3>

                    <p className="mt-1 font-mono text-[11px] text-ink-secondary">
                      Issued {cert.issuedDate}
                      {cert.expiryDate ? ` · Valid through ${cert.expiryDate}` : ""} · Signed by{" "}
                      {cert.signatory}
                    </p>
                  </div>

                  {/* Official EC-Council Digital Medallion Badge (if present) */}
                  {cert.badgeImage && (
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-line-subtle bg-surface p-1.5 shadow-sm sm:h-[72px] sm:w-[72px]">
                      <img
                        src={cert.badgeImage}
                        alt={`${cert.issuer} ${cert.title} official digital badge`}
                        className="h-full w-full object-contain"
                        loading="lazy"
                      />
                    </div>
                  )}
                </div>

                {/* 100% Inline Uncropped Certificate Preview */}
                <div className="p-4 sm:p-5">
                  <button
                    type="button"
                    onClick={() => onInspectCertificate(cert, "image")}
                    aria-label={`Inspect ${cert.issuer} ${cert.title} fullscreen`}
                    className="group relative block w-full overflow-hidden rounded-lg border border-line-subtle bg-[#FFFFFF] p-2 text-left transition-colors hover:border-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    <img
                      src={cert.previewImage}
                      alt={`${cert.issuer} — ${cert.title} certificate awarded to ${PROFILE_DATA.fullName}`}
                      className="h-auto w-full rounded-[4px] object-contain transition-transform duration-300 group-hover:scale-[1.008]"
                      loading="lazy"
                    />
                    <span className="pointer-events-none absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-[5px] border border-white/20 bg-[#060608]/90 px-2.5 py-1.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-white shadow-sm backdrop-blur-md">
                      <Maximize2 className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                      Inspect Fullscreen
                    </span>
                  </button>

                  <p className="mt-3.5 text-[13.5px] leading-[1.6] text-ink-secondary">
                    {cert.scope}
                  </p>
                </div>

                {/* Action Footer: Fullscreen Image, PDF Reader, Direct Download PDF */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line-subtle bg-surface-alt/45 px-4 py-3 sm:px-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onInspectCertificate(cert, "image")}
                      className="inline-flex items-center gap-1.5 rounded-[5px] border border-line-strong bg-surface px-3 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.05em] text-ink transition-colors hover:border-accent hover:bg-accent hover:text-accent-fg"
                    >
                      <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
                      <span>Fullscreen Image</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onInspectCertificate(cert, "pdf")}
                      className="inline-flex items-center gap-1.5 rounded-[5px] border border-line-subtle bg-surface px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.05em] text-ink-secondary transition-colors hover:border-line-strong hover:text-ink"
                    >
                      <FileText className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
                      <span>PDF Reader</span>
                    </button>
                  </div>

                  <a
                    href={cert.pdfUrl}
                    download
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-ink underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-accent"
                  >
                    <Download className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                    <span>Download PDF</span>
                    <ArrowUpRight className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>

        {/* Full-Width 4-Column Architectural Stack Specification Matrix */}
        <div className="mt-14 border-t border-line-subtle/80 pt-12 sm:mt-16">
          <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-mono text-xs font-medium uppercase tracking-[0.09em] text-ink">
              Architectural Stack Matrix
            </h3>
            <p className="font-mono text-[11px] uppercase tracking-[0.07em] text-ink-muted">
              Production technologies used across shipped systems
            </p>
          </div>

          <div className="chrome-panel grid grid-cols-1 divide-y divide-line-subtle overflow-hidden rounded-2xl sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4">
            {STACK_MATRIX.map((col, idx) => (
              <div
                key={col.id}
                className={`p-5 sm:p-6 ${
                  idx % 2 === 1 ? "sm:border-l sm:border-line-subtle" : ""
                } ${idx >= 2 ? "sm:border-t sm:border-line-subtle lg:border-t-0" : ""} ${
                  idx > 0 ? "lg:border-l lg:border-line-subtle" : ""
                }`}
              >
                <span className="font-mono text-[11px] font-semibold text-ink">{col.index}</span>
                <h4 className="display-heading mt-2 font-display text-[16px] font-bold text-ink">
                  {col.title}
                </h4>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">{col.focus}</p>

                <ul className="mt-4 space-y-2 border-t border-line-subtle pt-4">
                  {col.items.map((tech) => (
                    <li
                      key={tech}
                      className="flex items-center gap-2 font-mono text-[12px] text-ink-secondary"
                    >
                      <span
                        className="h-1 w-1 shrink-0 rounded-full bg-accent"
                        aria-hidden="true"
                      />
                      <span>{tech}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
