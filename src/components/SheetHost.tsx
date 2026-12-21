import { useBoard } from '../store/useBoard';
import { useUi } from '../store/useUi';
import { ItemForm } from './ItemForm';
import { LendSheet } from './LendSheet';
import { RequestSheet } from './RequestSheet';

/**
 * One place renders whichever sheet is open, so toasts and cards can open sheets.
 * Keyed by item so form state never leaks between items.
 */
export function SheetHost() {
  const sheet = useUi((s) => s.sheet);
  const close = useUi((s) => s.closeSheet);
  const item = useBoard((s) => (sheet && 'itemId' in sheet ? s.items.find((i) => i.id === sheet.itemId) : undefined));

  if (!sheet) return null;
  // The item may have been deleted (e.g. by another tab) while the sheet was open.
  if ('itemId' in sheet && sheet.itemId !== undefined && !item) return null;
  if (sheet.kind === 'item-form') return <ItemForm key={sheet.itemId ?? 'new'} item={item} onClose={close} />;
  if (!item) return null;
  if (sheet.kind === 'request') return <RequestSheet key={item.id} item={item} onClose={close} />;
  return <LendSheet key={item.id} item={item} onClose={close} />;
}
