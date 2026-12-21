import { describe, expect, it } from 'vitest';
import { dueSoonLoans, dueSoonPhrase, nudgeMessage } from './reminders';
import type { BorrowRequest } from './types';

const TODAY = '2026-12-21';
const req = (id: string, dueDate: string, status: BorrowRequest['status'] = 'approved', ownerId = 'a', borrowerId = 'b'): BorrowRequest => ({
  id, itemId: 'i', ownerId, borrowerId, dueDate, status, createdAt: '',
});

describe('due-soon reminders', () => {
  it('includes loans due within 2 days or overdue, for owner and borrower, soonest first', () => {
    const rs = [req('far', '2026-12-24'), req('in2', '2026-12-23'), req('late', '2026-12-18'), req('done', '2026-12-18', 'returned'), req('other', '2026-12-21', 'approved', 'x', 'y')];
    expect(dueSoonLoans(rs, 'a', TODAY).map((r) => r.id)).toEqual(['late', 'in2']);
    expect(dueSoonLoans(rs, 'b', TODAY).map((r) => r.id)).toEqual(['late', 'in2']);
    expect(dueSoonLoans(rs, 'c', TODAY)).toEqual([]);
  });

  it('phrases and nudge text', () => {
    expect(dueSoonPhrase('2026-12-22', TODAY)).toBe('is due tomorrow');
    expect(dueSoonPhrase('2026-12-18', TODAY)).toBe('is 3 days late');
    expect(dueSoonPhrase('2026-12-20', TODAY)).toBe('is 1 day late');
    const msg = nudgeMessage('Faraz', 'Lab coat (M)', '2026-12-18', TODAY, 'Mehwish');
    expect(msg).toContain('Hi Faraz');
    expect(msg).toContain('Lab coat (M)');
    expect(msg).toContain('18 Dec');
  });
});
