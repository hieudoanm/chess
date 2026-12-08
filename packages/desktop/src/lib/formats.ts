/// Snake-draft group assignment: seeds distributed across groups,
/// alternating direction each row.
export const assignGroups = (
  participantIds: (string | null)[],
  groupCount: number
): string[][] => {
  const ids = participantIds.filter((x): x is string => !!x);
  const count = Math.max(1, groupCount);
  const groups: string[][] = Array.from({ length: count }, () => []);

  ids.forEach((id, i) => {
    const row = Math.floor(i / count);
    const pos = i % count;
    const groupIndex = row % 2 === 0 ? pos : count - 1 - pos;
    groups[groupIndex].push(id);
  });

  return groups;
};
