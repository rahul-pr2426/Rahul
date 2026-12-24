import { ReactNode } from 'react';

/**
 * Cleanly strips redundant emoji noise from display headings so editorial
 * serif typography stays refined and balanced.
 */
export function renderRomanticHeading(text: string): ReactNode {
  return text.replace(/\s*❤️\s*/g, '').trim();
}
