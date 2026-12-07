// Normalized targets measured on the built-in Seoul scene.
export const seoulDetailCenters = {
  front: [0.416, 0.493],
  mirror: [0.637, 0.167],
  sign: [0.876, 0.136],
  navigation: [0.814, 0.689],
};

export function frameMedia(viewWidth, viewHeight, imageAspect, center) {
  const naturalWidth = viewHeight * imageAspect;

  if (!center) {
    const width = Math.min(viewWidth, naturalWidth);
    const height = width / imageAspect;
    return {
      x: (viewWidth - width) / 2,
      y: (viewHeight - height) / 2,
      w: width,
      h: height,
    };
  }

  const width = Math.max(viewWidth, naturalWidth) * 1.35;
  const height = width / imageAspect;
  const [focusX, focusY] = center;
  return {
    x: Math.max(viewWidth - width, Math.min(0, viewWidth / 2 - width * focusX)),
    y: Math.max(viewHeight - height, Math.min(0, viewHeight / 2 - height * focusY)),
    w: width,
    h: height,
  };
}
