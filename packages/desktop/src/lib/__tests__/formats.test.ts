import { assignGroups } from '../formats';

describe('assignGroups', () => {
  it('distributes ids evenly across groups in snake order', () => {
    const groups = assignGroups(['1', '2', '3', '4'], 2);
    expect(groups).toEqual([
      ['1', '4'],
      ['2', '3'],
    ]);
  });

  it('handles more participants than slots per group', () => {
    const groups = assignGroups(['1', '2', '3', '4', '5', '6'], 2);
    expect(groups[0]).toEqual(['1', '4', '5']);
    expect(groups[1]).toEqual(['2', '3', '6']);
  });

  it('ignores null entries and clamps the group count', () => {
    expect(assignGroups([null, 'a', 'b', null], 0)).toEqual([['a', 'b']]);
    expect(assignGroups([], 4)).toEqual([[], [], [], []]);
  });
});
