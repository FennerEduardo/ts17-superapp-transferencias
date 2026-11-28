import { Component, signal } from '@angular/core';
import { currentSession, signIn, signOut } from './api/auth';

/** Sign-in of the web app: the token every API client sends (POST /api/v1/auth/login). */
@Component({
  selector: 'app-sign-in',
  standalone: true,
  template: `
    <section aria-label="Sign in">
      @if (user(); as u) {
        <p data-test="signed-in">{{ u.email }} ({{ u.roles.join(', ') }}) <button type="button" (click)="leave()">Sign out</button></p>
      } @else {
        <form (submit)="$event.preventDefault(); submit()">
          <input type="email" placeholder="Email" data-test="email" (input)="email = $any($event.target).value" />
          <input type="password" placeholder="Password" data-test="password" (input)="password = $any($event.target).value" />
          <button type="submit" data-test="sign-in">Sign in</button>
          @if (error()) {
            <p role="alert">{{ error() }}</p>
          }
        </form>
      }
    </section>
  `
})
export class SignInComponent {
  readonly user = signal(currentSession()?.user);
  readonly error = signal<string | null>(null);
  email = '';
  password = '';

  async submit(): Promise<void> {
    this.error.set(null);
    try {
      this.user.set((await signIn(this.email, this.password)).user);
      location.reload();
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : 'Sign-in failed');
    }
  }

  leave(): void {
    signOut();
    this.user.set(undefined);
    location.reload();
  }
}
