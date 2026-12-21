import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { IconButton } from './Button';

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

/** Open modals, top-most last: only the top one reacts to Esc / Tab. */
const stack: symbol[] = [];

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  /**
   * 'sheet'  — slides up from the bottom on mobile, centred dialog on desktop.
   * 'dialog' — always a small centred dialog (confirmations).
   */
  variant?: 'sheet' | 'dialog';
  role?: 'dialog' | 'alertdialog';
}

export function Modal({ open, onClose, title, description, children, variant = 'sheet', role = 'dialog' }: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    if (!open) return;
    const token = Symbol('modal');
    stack.push(token);
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const panel = panelRef.current;
    const focusables = () => (panel ? Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)) : []);
    const initial = panel?.querySelector<HTMLElement>('[data-autofocus]') ?? focusables()[1] ?? panel;
    initial?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] !== token) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab') return;
      const els = focusables();
      const first = els[0];
      const last = els[els.length - 1];
      if (!first || !last) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      } else if (!panel?.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      stack.splice(stack.indexOf(token), 1);
      document.body.style.overflow = prevOverflow;
      if (previous?.isConnected) previous.focus();
    };
  }, [open]);

  if (!open) return null;

  const isSheet = variant === 'sheet';
  return createPortal(
    <div className={`fixed inset-0 z-50 flex justify-center ${isSheet ? 'items-end md:items-center' : 'items-center px-4'}`}>
      <div className="absolute inset-0 animate-fade-in bg-[rgba(46,39,35,0.32)]" onClick={onClose} aria-hidden />
      <div
        ref={panelRef}
        role={role}
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className={[
          'relative flex max-h-[92dvh] w-full flex-col overflow-hidden border border-line bg-card shadow-sheet outline-none',
          isSheet
            ? 'animate-sheet-up rounded-t-card md:max-w-lg md:animate-fade-in md:rounded-card'
            : 'max-w-md animate-fade-in rounded-card',
        ].join(' ')}
      >
        {isSheet && <span aria-hidden className="mx-auto mt-2 h-1 w-10 rounded-full bg-line md:hidden" />}
        <div className="flex items-start gap-3 px-5 pb-2 pt-4">
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="font-serif text-xl leading-tight text-ink">
              {title}
            </h2>
            {description && (
              <div id={descId} className="mt-1 text-sm text-ink-soft">
                {description}
              </div>
            )}
          </div>
          <IconButton icon={X} label="Close" onClick={onClose} className="-mr-2 -mt-1" />
        </div>
        <div className="overflow-y-auto px-5 pb-5 pt-2">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
