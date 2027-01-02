import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';

import { AuthService } from '@core/services/auth.service';
import { HelpGuideService } from '@core/services/help-guide.service';
import { ThemeService } from '@core/services/theme.service';
import { BreadcrumbComponent, BreadcrumbItem } from '@shared/components/breadcrumb/breadcrumb.component';
import { TitleComponent } from '@shared/components/title/title.component';
import { SnackBarService } from '@shared/services/snackbar.service';
import { RoleLabelPipe } from '@shared/pipes/role-label.pipe';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatTooltipModule,
    BreadcrumbComponent,
    TitleComponent,
    RoleLabelPipe
  ],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css'
})
export class ProfileComponent {
  readonly authService = inject(AuthService);
  readonly themeService = inject(ThemeService);
  private readonly helpGuideService = inject(HelpGuideService);
  private readonly snackBar = inject(SnackBarService);

  readonly isDarkMode = this.themeService.isDarkMode;
  readonly autoGuidesDisabled = this.helpGuideService.autoGuidesDisabled;
  readonly roles = this.authService.roles;

  readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Dashboard', route: '/dashboard' },
    { label: 'Mi perfil' }
  ];

  toggleTheme(): void {
    this.themeService.toggle();
  }

  resetHelpGuides(): void {
    this.helpGuideService.resetSeenGuides();
    this.snackBar.showSnackBar('Las guías de ayuda se mostrarán nuevamente', 'success-snackbar', 3000, 'end', 'top');
  }
}
