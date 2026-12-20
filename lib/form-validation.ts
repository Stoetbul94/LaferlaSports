const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** A problem with submitted form data. The message is safe to show to the visitor. */
export class FormValidationError extends Error {}

export function readText(value: unknown, label: string, min: number, max: number): string {
  const text = typeof value === 'string' ? value.trim() : '';
  if (text.length < min) throw new FormValidationError(`${label} is too short`);
  if (text.length > max) throw new FormValidationError(`${label} is too long`);
  return text;
}

export function readEmail(value: unknown): string {
  const email = readText(value, 'Email', 3, 320);
  if (!EMAIL_PATTERN.test(email)) {
    throw new FormValidationError('Please enter a valid email address');
  }
  return email;
}
