import { useEffect, type MouseEvent, type RefObject } from "react";
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Laptop,
  Smartphone,
  X,
} from "lucide-react";
import type { CertificationItem, ProjectItem } from "@/data/portfolioData";
import { cn } from "@/lib/utils";

export type InspectionModalState =
  | {
      type: "project";
      project: ProjectItem;
      imageIndex: number;
    }
  | {
      type: "certificate";
      certificate: CertificationItem;
      tab: "image" | "pdf";
    };

export interface InspectionDialogProps {
  dialogRef: RefObject<HTMLDialogElement>;
  modalState: InspectionModalState | null;
  onChangeProjectImage: (nextIndex: number) => void;
  onChangeCertTab: (tab: "image" | "pdf") => void;
  onClose: () => void;
  onNativeClose: () => void;
}

export function InspectionDialog({
  dialogRef,
  modalState,
  onChangeProjectImage,
  onChangeCertTab,
  onClose,
  onNativeClose,
}: InspectionDialogProps) {
  // Keyboard Left/Right navigation for multi-screen project inspection
  useEffect(() => {
    if (!modalState || modalState.type !== "project") return;
    const total = modalState.project.images.length;
    if (total <= 1) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!dialogRef.current?.open) return;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        onChangeProjectImage((modalState.imageIndex + 1) % total);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        onChangeProjectImage((modalState.imageIndex - 1 + total) % total);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [dialogRef, modalState, onChangeProjectImage]);

  // Safari / non-closedby click-outside backdrop fallback
  const handleDialogClick = (event: MouseEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if ("closedBy" in HTMLDialogElement.prototype) return;

    const rect = dialog.getBoundingClientRect();
    const clickedOutside =
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom;

    if (clickedOutside || event.target === dialog) {
      onClose();
    }
  };

  const closedByProps = { closedby: "any" } as Record<string, string>;

  return (
    <dialog
      ref={dialogRef}
      {...closedByProps}
      onClick={handleDialogClick}
      onClose={onNativeClose}
      aria-label={
        modalState?.type === "project"
          ? `${modalState.project.title} inspection`
          : modalState?.type === "certificate"
            ? `${modalState.certificate.issuer} ${modalState.certificate.title}`
            : "Inspection dialog"
      }
      className="case-study-dialog"
    >
      {modalState?.type === "project" && (
        <ProjectModalBody
          project={modalState.project}
          imageIndex={modalState.imageIndex}
          onChangeImage={onChangeProjectImage}
          onClose={onClose}
        />
      )}

      {modalState?.type === "certificate" && (
        <CertificateModalBody
          certificate={modalState.certificate}
          tab={modalState.tab}
          onChangeTab={onChangeCertTab}
          onClose={onClose}
        />
      )}
    </dialog>
  );
}

function ProjectModalBody({
  project,
  imageIndex,
  onChangeImage,
  onClose,
}: {
  project: ProjectItem;
  imageIndex: number;
  onChangeImage: (idx: number) => void;
  onClose: () => void;
}) {
  const images = project.images;
  const safeIndex = images.length > 0 ? Math.min(Math.max(imageIndex, 0), images.length - 1) : 0;
  const activeImage = images[safeIndex];

  return (
    <>
      {/* Modal Header */}
      <div className="flex items-start justify-between gap-4 border-b border-line-subtle bg-surface px-5 py-4 sm:px-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-[0.07em]">
            <span className="font-semibold text-ink">CASE {project.num}</span>
            <span className="text-ink-muted" aria-hidden="true">
              /
            </span>
            <span className="text-ink-secondary">{project.domain}</span>
            <span className="text-ink-muted" aria-hidden="true">
              ·
            </span>
            <span className="text-ink-muted">{project.year}</span>
          </div>
          <h3 className="display-heading mt-1 font-display text-lg font-bold leading-snug text-ink sm:text-xl">
            {project.title}
          </h3>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close inspection dialog"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] border border-line-strong bg-surface-alt text-ink transition-colors hover:border-accent"
        >
          <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto bg-canvas p-5 sm:p-6">
        {/* Image Viewer Stage (if project has screenshots) */}
        {activeImage && (
          <div className="overflow-hidden rounded-xl border border-line-subtle bg-surface">
            <div className="relative flex min-h-[260px] items-center justify-center bg-[#060608] p-3 sm:min-h-[420px] sm:p-5">
              {activeImage.deviceTarget === "phone" ? (
                <div className="relative overflow-hidden rounded-[26px] border-2 border-zinc-300/35 bg-[#050608] p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.8)]">
                  <img
                    src={activeImage.src}
                    alt={`${project.title} — ${activeImage.label}`}
                    className="max-h-[58vh] w-auto max-w-full rounded-[20px] object-contain"
                  />
                </div>
              ) : (
                <img
                  src={activeImage.src}
                  alt={`${project.title} — ${activeImage.label}`}
                  className="max-h-[58vh] w-auto max-w-full rounded object-contain"
                />
              )}

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => onChangeImage((safeIndex - 1 + images.length) % images.length)}
                    aria-label="Previous screen"
                    className="absolute left-3 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-[#0E0F13]/90 text-white shadow-sm backdrop-blur-md transition-colors hover:border-white hover:bg-white hover:text-[#060608]"
                  >
                    <ChevronLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeImage((safeIndex + 1) % images.length)}
                    aria-label="Next screen"
                    className="absolute right-3 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-[#0E0F13]/90 text-white shadow-sm backdrop-blur-md transition-colors hover:border-white hover:bg-white hover:text-[#060608]"
                  >
                    <ChevronRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </>
              )}
            </div>

            {/* Screen Tabs + Caption */}
            <div className="border-t border-line-subtle bg-surface px-4 py-3">
              {images.length > 1 && (
                <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
                  {images.map((img, idx) => (
                    <button
                      key={`${img.src}-${idx}`}
                      type="button"
                      onClick={() => onChangeImage(idx)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded px-2.5 py-1 font-mono text-[11px] transition-colors",
                        idx === safeIndex
                          ? "bg-accent font-medium text-accent-fg"
                          : "bg-surface-alt text-ink-secondary hover:text-ink"
                      )}
                    >
                      {img.deviceTarget === "phone" ? (
                        <Smartphone className="h-3 w-3" strokeWidth={1.65} aria-hidden="true" />
                      ) : img.deviceTarget === "laptop" ? (
                        <Laptop className="h-3 w-3" strokeWidth={1.65} aria-hidden="true" />
                      ) : null}
                      <span>
                        {String(idx + 1).padStart(2, "0")} · {img.label}
                      </span>
                    </button>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary">
                <span>{activeImage.caption}</span>
                {images.length > 1 && (
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-ink-muted">
                    Use ← / → keys · {safeIndex + 1} / {images.length}
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Structured Case Study Specification */}
        <div className={cn("grid grid-cols-1 gap-6 lg:grid-cols-12", activeImage && "mt-6")}>
          <div className="space-y-4 lg:col-span-7">
            <div className="chrome-panel rounded-xl p-5">
              <h4 className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                01 · Operational Problem
              </h4>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
                {project.problem}
              </p>

              <h4 className="mt-4 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                02 · Engineered Solution
              </h4>
              <p className="mt-1.5 text-sm leading-relaxed text-ink">{project.solution}</p>

              <h4 className="mt-4 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                03 · Architecture Notes
              </h4>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
                {project.architectureNote}
              </p>
            </div>
          </div>

          <div className="space-y-4 lg:col-span-5">
            <div className="chrome-panel rounded-xl p-5">
              <h4 className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-ink-muted">
                Verified Capabilities
              </h4>
              <ul className="mt-3 space-y-2">
                {project.capabilities.map((cap) => (
                  <li
                    key={cap}
                    className="flex items-start gap-2 text-[13px] leading-snug text-ink-secondary"
                  >
                    <Check
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <span>{cap}</span>
                  </li>
                ))}
              </ul>

              {project.architectureSummary.length > 0 && (
                <dl className="mt-4 divide-y divide-line-subtle border-t border-line-subtle pt-3">
                  {project.architectureSummary.map((row) => (
                    <div key={row.label} className="py-2">
                      <dt className="font-mono text-[10px] uppercase tracking-[0.07em] text-ink-muted">
                        {row.label}
                      </dt>
                      <dd className="mt-0.5 text-xs font-medium text-ink">{row.value}</dd>
                    </div>
                  ))}
                </dl>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line-subtle pt-4">
                {project.liveUrl && (
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-[6px] bg-accent px-3.5 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-accent-fg hover:bg-accent-hover"
                  >
                    <span>Open Live App</span>
                    <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  </a>
                )}
                <a
                  href="#contact"
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 rounded-[6px] border border-line-strong bg-surface-alt px-3.5 py-2 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-ink hover:border-accent"
                >
                  <span>Build Similar System</span>
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function CertificateModalBody({
  certificate,
  tab,
  onChangeTab,
  onClose,
}: {
  certificate: CertificationItem;
  tab: "image" | "pdf";
  onChangeTab: (tab: "image" | "pdf") => void;
  onClose: () => void;
}) {
  return (
    <>
      {/* Header */}
      <div className="flex items-start justify-between gap-4 border-b border-line-subtle bg-surface px-5 py-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          {certificate.badgeImage && (
            <img
              src={certificate.badgeImage}
              alt={`${certificate.issuer} badge`}
              className="hidden h-11 w-11 shrink-0 rounded border border-line-subtle bg-surface-alt p-1 object-contain sm:block"
            />
          )}
          <div className="min-w-0">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.07em] text-ink">
              {certificate.issuer}
              {certificate.certNumber ? ` · Cert #${certificate.certNumber}` : ""}
            </p>
            <h3 className="display-heading mt-0.5 font-display text-lg font-bold leading-snug text-ink">
              {certificate.title}
            </h3>
            <p className="mt-0.5 font-mono text-[11px] text-ink-secondary">
              Issued {certificate.issuedDate}
              {certificate.expiryDate ? ` · Valid through ${certificate.expiryDate}` : ""} · Signed
              by {certificate.signatory}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close certificate viewer"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] border border-line-strong bg-surface-alt text-ink transition-colors hover:border-accent"
        >
          <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>

      {/* Mode Switcher Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line-subtle bg-surface-alt px-5 py-2.5 sm:px-6">
        <div
          role="tablist"
          aria-label="Certificate viewing mode"
          className="flex items-center gap-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "image"}
            onClick={() => onChangeTab("image")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-[5px] px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.06em] transition-colors",
              tab === "image"
                ? "bg-accent font-medium text-accent-fg"
                : "bg-surface text-ink-secondary hover:text-ink"
            )}
          >
            <ImageIcon className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
            <span>High-Res Image</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === "pdf"}
            onClick={() => onChangeTab("pdf")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-[5px] px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.06em] transition-colors",
              tab === "pdf"
                ? "bg-accent font-medium text-accent-fg"
                : "bg-surface text-ink-secondary hover:text-ink"
            )}
          >
            <FileText className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
            <span>PDF Reader</span>
          </button>
        </div>

        <a
          href={certificate.pdfUrl}
          download
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-ink underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-accent"
        >
          <Download className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          <span>Download Official PDF</span>
          <ArrowUpRight className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
        </a>
      </div>

      {/* Viewer Surface */}
      <div className="flex-1 overflow-y-auto bg-[#060608] p-4 sm:p-6">
        {tab === "image" ? (
          <div className="mx-auto flex max-w-4xl items-center justify-center rounded-lg bg-[#FFFFFF] p-2 shadow-lg">
            <img
              src={certificate.previewImage}
              alt={`${certificate.issuer} ${certificate.title} high-resolution preview`}
              className="max-h-[68vh] w-auto max-w-full object-contain"
            />
          </div>
        ) : (
          <div className="mx-auto h-[66vh] w-full max-w-4xl overflow-hidden rounded-lg border border-line-subtle bg-surface">
            <iframe
              src={certificate.pdfUrl}
              title={`${certificate.issuer} ${certificate.title} PDF`}
              className="h-full w-full border-0"
            />
          </div>
        )}
      </div>
    </>
  );
}
