import { Component, inject, output } from '@angular/core';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import {
  EMAIL_ADDRESS_MAX_LENGTH,
  EMAIL_ADDRESS_PATTERN,
  INVALID_EMAIL_ADDRESS_MESSAGE,
} from '../../utils/email-address';
import { visibleError } from '../../utils/form-errors';
import { RegistrationData } from './registration-data';

/**
 * Checks that both password fields of the form contain the same value.
 * It validates the whole form, because it compares two fields.
 */
const passwordsMatch: ValidatorFn = (form: AbstractControl): ValidationErrors | null => {
  const password = form.get('password')?.value;
  const confirmPassword = form.get('confirmPassword')?.value;
  return password === confirmPassword ? null : { passwordMismatch: true };
};

/** Rejects values that consist only of spaces. */
const notBlank = Validators.pattern(/.*\S.*/);

/**
 * Reusable registration form.
 *
 * The component only collects and checks the input. It does not know what happens with the
 * data: it notifies its parent with the `register` event, and the parent decides.
 * The limits follow the user rules U1 to U3 in `domain.md`.
 *
 * A message is only shown for a rule that the input really breaks, see `visibleError`.
 */
@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-registration',
  styleUrl: './registration.css',
  templateUrl: './registration.html',
})
export class Registration {
  /** Emitted with the entered data when the form is valid and submitted. */
  public readonly register = output<RegistrationData>();

  private readonly formBuilder = inject(NonNullableFormBuilder);

  protected readonly form = this.formBuilder.group(
    {
      email: [
        '',
        [
          Validators.required,
          Validators.pattern(EMAIL_ADDRESS_PATTERN),
          Validators.maxLength(EMAIL_ADDRESS_MAX_LENGTH),
        ],
      ],
      firstName: ['', [Validators.required, notBlank, Validators.maxLength(100)]],
      lastName: ['', [Validators.required, notBlank, Validators.maxLength(100)]],
      password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: passwordsMatch },
  );

  /** Returns the message for the rule that a field breaks, or `null` if nothing is shown. */
  protected errorOf(field: 'email' | 'firstName' | 'lastName' | 'password'): string | null {
    const patternMessage =
      field === 'email' ? INVALID_EMAIL_ADDRESS_MESSAGE : 'The name must not consist only of spaces.';
    return visibleError(this.form.controls[field], patternMessage);
  }

  /**
   * `true` if the second password field is filled, the user left it, and the passwords differ.
   * An empty field shows no message, because there is nothing to compare yet.
   */
  protected showPasswordMismatch(): boolean {
    const confirmPassword = this.form.controls.confirmPassword;
    return (
      confirmPassword.value !== '' &&
      confirmPassword.touched &&
      this.form.hasError('passwordMismatch')
    );
  }

  /**
   * Marks a field as not left yet when the user enters it. Its message disappears while the
   * user types and comes back when they leave the field with a value that is still invalid.
   */
  protected hideErrorWhileTyping(field: keyof typeof this.form.controls): void {
    this.form.controls[field].markAsUntouched();
  }

  protected onRegister(): void {
    if (this.form.invalid) {
      return;
    }
    const { email, firstName, lastName, password } = this.form.getRawValue();
    this.register.emit({
      email: email.trim(),
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      password,
    });
    this.form.reset();
  }
}
