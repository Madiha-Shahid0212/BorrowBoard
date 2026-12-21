/**
 * Demo data, generated RELATIVE TO TODAY by replaying real transitions, so it can
 * never contain a state the rules would reject. Always includes: 1 overdue loan,
 * 3 active loans, 3 pending requests, returned history and a declined request.
 */
import { addDaysISO, atLocalHour } from '../lib/dates';
import {
  addItem,
  addUser,
  approveRequest,
  declineRequest,
  markReturned,
  requestItem,
  type ItemInput,
  type Outcome,
} from '../domain/transitions';
import type { BoardData, Ctx, ID } from '../domain/types';

export interface Seed extends BoardData {
  currentUserId: ID;
}

const EMPTY: BoardData = { users: [], items: [], requests: [], waitlist: [], activity: [] };

export function createSeed(base: Ctx): Seed {
  const T = base.today;
  /** Ctx whose clock reads `offset` days from today at a local hour. */
  const at = (offset: number, hour = 10): Ctx => ({
    ...base,
    now: atLocalHour(addDaysISO(T, offset), hour),
  });

  let data = EMPTY;
  const run = (outcome: Outcome): ID => {
    if (!outcome.ok) throw new Error(`Seed step failed: ${outcome.reason}`);
    data = outcome.data;
    return outcome.id;
  };

  const ayesha = run(addUser(data, { name: 'Ayesha Khan', dept: 'Computer Science' }, at(-30)));
  const bilal = run(addUser(data, { name: 'Bilal Ahmed', dept: 'Electrical Eng.' }, at(-30)));
  const hamza = run(addUser(data, { name: 'Hamza Raza', dept: 'Mechanical Eng.' }, at(-30)));
  const zainab = run(addUser(data, { name: 'Zainab Ali', dept: 'Chemistry' }, at(-30)));
  const usman = run(addUser(data, { name: 'Usman Tariq', dept: 'Computer Science' }, at(-30)));
  const madiha = run(addUser(data, { name: 'Madiha Shahid', dept: 'Physics' }, at(-28)));
  const wariha = run(addUser(data, { name: 'Wariha', dept: 'Mathematics' }, at(-28)));

  const list = (input: ItemInput, offset: number) => run(addItem(data, input, at(offset)));
  const casio = list({ name: 'Casio fx-991ES Plus', category: 'Electronics', ownerId: ayesha, condition: 'Good', description: 'Scientific calculator, allowed in most exams. Fresh battery.' }, -25);
  const labCoat = list({ name: 'Lab coat (M)', category: 'Lab Gear', ownerId: zainab, condition: 'Good', description: 'Medium size, washed and ironed.' }, -24);
  const arduino = list({ name: 'Arduino Uno starter kit', category: 'Electronics', ownerId: bilal, condition: 'Used', description: 'Board, breadboard, jumper wires, LEDs and a few sensors.' }, -24);
  const cleanCode = list({ name: 'Clean Code by Robert C. Martin', category: 'Books', ownerId: ayesha, condition: 'Used', description: 'Some pencil notes in chapter 3.' }, -23);
  const umbrella = list({ name: 'Umbrella', category: 'Everyday', ownerId: hamza, condition: 'Good' }, -22);
  const powerBank = list({ name: '20,000 mAh power bank', category: 'Electronics', ownerId: usman, condition: 'Good', description: 'USB-C and USB-A, cable included.' }, -21);
  const hdmi = list({ name: 'HDMI cable 2 m', category: 'Electronics', ownerId: bilal, condition: 'Good' }, -20);
  list({ name: 'Engineering drawing set', category: 'Stationery', ownerId: hamza, condition: 'Good', description: 'Compass, set squares, protractor and scale.' }, -19);
  const bat = list({ name: 'Cricket bat', category: 'Sports', ownerId: usman, condition: 'Used' }, -18);
  list({ name: 'Extension board', category: 'Everyday', ownerId: zainab, condition: 'Good', description: '4 sockets, 3 m cable.' }, -17);
  list({ name: 'Scientific notebook pack', category: 'Stationery', ownerId: bilal, condition: 'New', description: 'Three unused graph-ruled notebooks.' }, -16);
  const racket = list({ name: 'Badminton racket', category: 'Sports', ownerId: hamza, condition: 'Good' }, -15);
  const headphones = list({ name: 'Wired headphones', category: 'Electronics', ownerId: madiha, condition: 'Good', description: '3.5 mm jack, good for library video lectures.' }, -14);
  list({ name: 'Physics lab manual', category: 'Books', ownerId: madiha, condition: 'Used' }, -14);
  const paddles = list({ name: 'Table tennis paddles (pair)', category: 'Sports', ownerId: wariha, condition: 'Good', description: 'Two paddles and three balls.' }, -13);

  /** Borrower asks on day `askedOn`, owner approves the same afternoon. */
  const lend = (itemId: ID, borrowerId: ID, ownerId: ID, askedOn: number, due: number, note?: string): ID => {
    const reqId = run(requestItem(data, { itemId, borrowerId, dueDate: addDaysISO(T, due), note }, at(askedOn, 10)));
    run(approveRequest(data, reqId, ownerId, at(askedOn, 15)));
    return reqId;
  };

  // Returned history: one on time, one late, one on the due day.
  lend(umbrella, ayesha, hamza, -12, -8);
  run(markReturned(data, umbrella, hamza, at(-9, 17)));
  lend(hdmi, usman, bilal, -14, -10, 'For the FYP demo.');
  run(markReturned(data, hdmi, bilal, at(-6, 12)));
  lend(bat, hamza, usman, -9, -5);
  run(markReturned(data, bat, usman, at(-5, 18)));

  // Overdue loan: due 3 days ago, still out.
  lend(cleanCode, hamza, ayesha, -12, -3, 'Reading it for the SE course.');
  // Active loans.
  lend(arduino, zainab, bilal, -2, 4, 'Need it for the embedded lab project.');
  lend(powerBank, bilal, usman, -1, 1);
  lend(headphones, wariha, madiha, -3, 5, 'For the online maths lectures.');

  // Pending requests.
  run(requestItem(data, { itemId: casio, borrowerId: bilal, dueDate: addDaysISO(T, 2), note: 'Quiz on Thursday — will return right after.' }, at(0, 9)));
  run(requestItem(data, { itemId: labCoat, borrowerId: usman, dueDate: addDaysISO(T, 5), note: 'Chem lab this week, mine is torn.' }, at(-1, 16)));
  run(requestItem(data, { itemId: paddles, borrowerId: madiha, dueDate: addDaysISO(T, 3), note: 'Friendly match after classes.' }, at(0, 11)));

  // A declined request, for a realistic timeline.
  const ask = run(requestItem(data, { itemId: racket, borrowerId: zainab, dueDate: addDaysISO(T, -4) }, at(-7, 11)));
  run(declineRequest(data, ask, hamza, 'Need it for the inter-department match.', at(-7, 14)));

  return { ...data, currentUserId: ayesha };
}
