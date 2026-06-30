import { useEffect, useState } from "react";

/**
 * Tracks how many pixels the on-screen keyboard overlaps the bottom of the
 * layout viewport.
 *
 * On iOS Safari `position: fixed` is positioned against the *layout* viewport,
 * which does NOT shrink when the virtual keyboard opens. A `bottom: 0` bottom
 * sheet therefore ends up hidden behind the keyboard. Reading the difference
 * between the layout viewport (`window.innerHeight`) and the visual viewport
 * lets callers lift the sheet above the keyboard so the focused field stays
 * visible while typing.
 *
 * @returns the keyboard overlap in CSS pixels (0 when no keyboard is shown).
 */
export function useVisualViewportKeyboardInset(enabled = true): number {
  const [inset, setInset] = useState(0);

  useEffect(() => {
    if (!enabled) {
      setInset(0);
      return;
    }

    const vv = window.visualViewport;
    if (!vv) return;

    const update = () => {
      // Bottom of the visual viewport relative to the layout viewport top.
      const visibleBottom = vv.offsetTop + vv.height;
      const overlap = window.innerHeight - visibleBottom;
      // Ignore sub-pixel jitter and clamp negatives (e.g. rubber-band scroll).
      setInset(overlap > 1 ? overlap : 0);
    };

    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    window.addEventListener("orientationchange", update);

    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
      window.removeEventListener("orientationchange", update);
    };
  }, [enabled]);

  return inset;
}
