// Symmetric samples across a circular aperture. The two meridian errors
// stretch this disk independently before the samples are rotated onto the image.
const apertureSamples = [
  [0, 0],
  ...Array.from({ length: 4 }, (_, i) => {
    const angle = Math.PI * (i / 2 + 1 / 4);
    return [0.45 * Math.cos(angle), 0.45 * Math.sin(angle)];
  }),
  ...Array.from({ length: 8 }, (_, i) => {
    const angle = (Math.PI * i) / 4;
    return [0.82 * Math.cos(angle), 0.82 * Math.sin(angle)];
  }),
];

export function astigmaticApertureOffsets(
  radiusAxis,
  radiusAcross,
  axisDegrees,
) {
  const angle = (axisDegrees * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return apertureSamples.map(([axis, across]) => {
    const along = axis * radiusAxis;
    const perpendicular = across * radiusAcross;
    return [
      along * cos + perpendicular * sin,
      -along * sin + perpendicular * cos,
    ];
  });
}
