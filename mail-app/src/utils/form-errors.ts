import { AbstractControl } from '@angular/forms';

/**
 * Returns the message for the rule that a form field breaks, or `null` if nothing should be
 * shown.
 *
 * Nothing is shown while the field is empty (the disabled button already shows that the form
 * is incomplete) or while the user has not left the field yet. Together with
 * `control.markAsUntouched()` on focus, a message disappears while the user corrects the value.
 *
 * @param control the form field
 * @param patternMessage message for a broken `Validators.pattern` rule of this field
 */
export function visibleError(control: AbstractControl, patternMessage?: string): string | null {
  if (control.value === '' || !control.touched || control.valid) {
    return null;
  }
  const errors = control.errors ?? {};
  if (errors['maxlength']) {
    return `At most ${errors['maxlength'].requiredLength} characters are allowed.`;
  }
  if (errors['minlength']) {
    return `At least ${errors['minlength'].requiredLength} characters are required.`;
  }
  if (errors['email']) {
    return 'This is not a valid e-mail address.';
  }
  if (errors['pattern'] && patternMessage !== undefined) {
    return patternMessage;
  }
  if (errors['addresses']) {
    return errors['addresses'];
  }
  return 'The value is invalid.';
}
