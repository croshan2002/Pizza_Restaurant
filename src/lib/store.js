export const prefersReducedMotion =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Set by the 3D scene: converts a screen point to a point on the table (x, z), or null when
// the point is outside the canvas. Used by the HTML topping tray to drop pieces where you let go.
export const bridge = {
  toTable: null,
}
