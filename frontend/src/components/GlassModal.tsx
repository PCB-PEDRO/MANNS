"use client";

import { useEffect, type FormEvent, type ReactNode } from "react";
import { X } from "lucide-react";

interface GlassModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  maxWidthClass?: string;
  zIndexClass?: string;
  onSubmit?: (e: FormEvent<HTMLFormElement>) => void;
  footer?: ReactNode;
  footerLeft?: ReactNode;
  headerActions?: ReactNode;
  bodyClassName?: string;
  children: ReactNode;
}

export default function GlassModal({
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  maxWidthClass = "max-w-md",
  zIndexClass = "z-[60]",
  onSubmit,
  footer,
  footerLeft,
  headerActions,
  bodyClassName = "",
  children,
}: GlassModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const hasFooter = Boolean(footer || footerLeft);

  const bodyElement = (
    <div
      className={`p-5 space-y-4 max-h-[75vh] overflow-y-auto glass-scroll flex-1 min-h-0 ${bodyClassName}`}
    >
      {children}
    </div>
  );

  const footerElement = hasFooter ? (
    <div
      className={`glass-footer px-5 py-3.5 flex items-center gap-2.5 shrink-0 ${footerLeft ? "justify-between flex-wrap" : "justify-end"
        }`}
    >
      {footerLeft ? <div className="flex items-center gap-2">{footerLeft}</div> : null}
      {footer ? <div className="flex items-center gap-2.5 ml-auto">{footer}</div> : null}
    </div>
  ) : null;

  return (
    <div
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      className={`fixed inset-0 ${zIndexClass} flex items-center justify-center p-4 glass-backdrop animate-in fade-in duration-150`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full ${maxWidthClass} glass-panel rounded-2xl overflow-hidden flex flex-col max-h-[90vh]`}
      >
        <div className="glass-header px-5 py-4 flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {icon ? <div className="shrink-0">{icon}</div> : null}
            <div className="min-w-0">
              <h3 className="text-base font-semibold tracking-tight text-white leading-snug">
                {title}
              </h3>
              {subtitle ? (
                <div className="text-xs text-zinc-400 mt-0.5">{subtitle}</div>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {headerActions}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar modal"
              className="glass-close-btn"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {onSubmit ? (
          <form onSubmit={onSubmit} className="flex flex-col flex-1 min-h-0">
            {bodyElement}
            {footerElement}
          </form>
        ) : (
          <>
            {bodyElement}
            {footerElement}
          </>
        )}
      </div>
    </div>
  );
}
