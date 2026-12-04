/**
 * Pattern for a syntactically valid e-mail address, the same as in the backend
 * (`EmailAddressRules`, rule A1 in `domain.md`):
 *
 * - `local@domain` without whitespace,
 * - the domain contains at least one dot (`gmail.com`),
 * - no part starts or ends with a dot, and no two dots follow each other.
 */
export const EMAIL_ADDRESS_PATTERN = /^[^\s@.]+(\.[^\s@.]+)*@[^\s@.]+(\.[^\s@.]+)+$/;

/** Maximum length of an e-mail address (rule A2). */
export const EMAIL_ADDRESS_MAX_LENGTH = 254;

export const INVALID_EMAIL_ADDRESS_MESSAGE = 'This is not a valid e-mail address.';

/** `true` if the text is a valid e-mail address (rules A1 and A2). */
export function isValidEmailAddress(address: string): boolean {
  return address.length <= EMAIL_ADDRESS_MAX_LENGTH && EMAIL_ADDRESS_PATTERN.test(address);
}
