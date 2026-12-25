export function choosePlayMode({ coarsePointer, width, height }) {
  if (!coarsePointer) return 'desktop';
  if (height > width) return 'phone-portrait';
  return 'phone-landscape';
}
