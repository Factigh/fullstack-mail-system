import { Component, inject, output } from '@angular/core';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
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
 * A message is only shown for a rule that the input really breaks: an empty field shows no
 * message (the disabled button already shows that the form is incomplete), and a message
 * appears only after the user left the field, not while typing.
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
      email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
      firstName: ['', [Validators.required, notBlank, Validators.maxLength(100)]],
      lastName: ['', [Validators.required, notBlank, Validators.maxLength(100)]],
      password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: passwordsMatch },
  );

  /**
   * Returns the message for the rule that a field breaks, or `null` if there is nothing to show.
   * Nothing is shown while the field is empty or while the user has not left it yet.
   */
  protected errorOf(field: 'email' | 'firstName' | 'lastName' | 'password'): string | null {
    const control = this.form.controls[field];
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
    if (errors['pattern']) {
      return 'The name must not consist only of spaces.';
    }
    return 'The value is invalid.';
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
