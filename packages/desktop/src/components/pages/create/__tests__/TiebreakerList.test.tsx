import { fireEvent, render, screen } from '@testing-library/react';
import { TiebreakerList } from '@/components/pages/create/TiebreakerList';
import type { Tiebreaker } from '@/types';

describe('TiebreakerList', () => {
  it('adds, reorders, and removes tiebreakers', () => {
    const onChange = jest.fn();
    const value: Tiebreaker[] = ['buchholz', 'average'];
    render(<TiebreakerList value={value} onChange={onChange} />);

    fireEvent.click(
      screen.getByRole('button', { name: 'Move Average opponent score up' })
    );
    expect(onChange).toHaveBeenCalledWith(['average', 'buchholz']);

    fireEvent.click(screen.getByRole('button', { name: 'Move Buchholz down' }));
    expect(onChange).toHaveBeenCalledWith(['average', 'buchholz']);

    fireEvent.click(screen.getByRole('button', { name: 'Remove Buchholz' }));
    expect(onChange).toHaveBeenCalledWith(['average']);

    fireEvent.click(screen.getByRole('button', { name: '+ Progress' }));
    expect(onChange).toHaveBeenCalledWith([...value, 'progress']);
  });
});
