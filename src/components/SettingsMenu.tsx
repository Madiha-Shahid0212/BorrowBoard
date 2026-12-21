import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Moon, RotateCcw, Settings, Sun } from 'lucide-react';
import { setTheme, useTheme } from '../lib/theme';
import { useBoard } from '../store/useBoard';
import { toast } from '../store/useUi';
import { ConfirmDialog } from './ui/ConfirmDialog';
import { usePopover } from './ui/usePopover';

export function SettingsMenu() {
  const resetDemo = useBoard((s) => s.resetDemo);
  const navigate = useNavigate();
  const { open, setOpen, close, rootRef, triggerRef } = usePopover();
  const [confirming, setConfirming] = useState(false);
  const theme = useTheme();

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label="Settings"
        title="Settings"
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="inline-flex size-11 items-center justify-center rounded text-ink-soft transition-colors duration-150 hover:bg-sand hover:text-ink md:size-10"
      >
        <Settings aria-hidden size={18} strokeWidth={1.75} />
      </button>
      {open && (
        <div className="absolute right-0 top-full z-40 mt-2 w-64 animate-fade-in rounded-card border border-line bg-card p-1.5 shadow-sheet">
          <p className="px-2.5 py-2 text-xs text-ink-soft">
            Everything is saved in this browser, so it survives a refresh.
          </p>
          <button
            type="button"
            onClick={() => {
              close(false);
              setConfirming(true);
            }}
            className="flex min-h-11 w-full items-center gap-2.5 rounded px-2.5 text-left text-sm font-medium text-ink hover:bg-sand"
          >
            <RotateCcw aria-hidden size={16} className="text-ink-soft" />
            Reset demo data
          </button>
          {/* On narrow screens the theme switch lives here, so the top bar fits at 360px. */}
          <button
            type="button"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="flex min-h-11 w-full items-center gap-2.5 rounded px-2.5 text-left text-sm font-medium text-ink hover:bg-sand md:hidden"
          >
            {theme === 'dark' ? <Sun aria-hidden size={16} className="text-ink-soft" /> : <Moon aria-hidden size={16} className="text-ink-soft" />}
            {theme === 'dark' ? 'Light mode' : 'Dark mode'}
          </button>
        </div>
      )}
      <ConfirmDialog
        open={confirming}
        title="Reset demo data?"
        confirmLabel="Reset everything"
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          resetDemo();
          setConfirming(false);
          navigate('/');
          toast.success('Demo data restored', { body: 'People, items and loans are back to the starting set, dated from today.' });
        }}
      >
        This removes every person, item and request added in this browser and brings back the sample board. It
        can't be undone.
      </ConfirmDialog>
    </div>
  );
}
