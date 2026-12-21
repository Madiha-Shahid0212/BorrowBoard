import { Link } from 'react-router-dom';
import { MapPinOff } from 'lucide-react';
import { buttonClass } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';

export default function NotFound() {
  return (
    <EmptyState
      icon={MapPinOff}
      title="This page isn't on the board"
      action={
        <Link to="/" className={buttonClass('primary')}>
          Back to the board
        </Link>
      }
    >
      The link may be old or mistyped. Everything that can be borrowed is on the board.
    </EmptyState>
  );
}
