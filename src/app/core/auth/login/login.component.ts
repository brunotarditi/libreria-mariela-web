import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '@core/services/auth.service';
import { SnackBarService } from '@shared/services/snackbar.service';
import { extractApiError } from '@shared/utils/error.utils';

@Component({
  selector: 'app-login',
  standalone: true,
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css'],
  imports: [MatButtonModule, MatCardModule, MatIconModule, MatProgressSpinnerModule]
})
export class LoginComponent {
  private readonly authService = inject(AuthService);
  private readonly snackBar = inject(SnackBarService);
  readonly isRedirecting = signal(false);

  async loginWithPeakAuth(): Promise<void> {
    if (this.isRedirecting()) return;
    this.isRedirecting.set(true);
    try {
      await this.authService.loginWithPeakAuth();
    } catch (error) {
      this.isRedirecting.set(false);
      this.snackBar.showSnackBar(extractApiError(error, 'No se pudo iniciar sesión'), 'error-snackbar', 3500, 'end', 'top');
    }
  }
}
