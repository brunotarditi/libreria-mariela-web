import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { BreadcrumbComponent, BreadcrumbItem } from '@shared/components/breadcrumb/breadcrumb.component';
import { TitleComponent } from '@shared/components/title/title.component';
import { PencilLoaderComponent } from '@shared/components/pencil-loader/pencil-loader.component';
import { SnackBarService } from '@shared/services/snackbar.service';
import { extractApiError } from '@shared/utils/error.utils';
import { Settings } from '../models/settings';
import { SettingsService } from '../services/settings.service';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    BreadcrumbComponent,
    TitleComponent,
    PencilLoaderComponent
  ],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.css'
})
export class SettingsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly settingsService = inject(SettingsService);
  private readonly snackBar = inject(SnackBarService);

  readonly isLoading = signal(true);
  readonly isSaving = signal(false);
  readonly form = this.fb.group({
    phone: ['', [Validators.maxLength(50)]],
    address: ['', [Validators.maxLength(180)]],
    footer_note: ['', [Validators.maxLength(255)]],
    budget_validity_days: [15, [Validators.required, Validators.min(1), Validators.max(365)]],
    low_stock_threshold: [5, [Validators.required, Validators.min(0)]],
    default_profit_margin: [0, [Validators.required, Validators.min(0), Validators.max(100)]]
  });

  readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Dashboard', route: '/dashboard' },
    { label: 'Configuración' }
  ];

  ngOnInit(): void {
    this.loadSettings();
  }

  loadSettings(): void {
    this.isLoading.set(true);
    this.settingsService.getSettings().subscribe({
      next: settings => {
        this.form.patchValue(this.formValue(settings));
        this.isLoading.set(false);
      },
      error: err => {
        this.isLoading.set(false);
        this.showError(err, 'No se pudo cargar la configuración');
      }
    });
  }

  save(): void {
    if (this.form.invalid || this.isSaving()) {
      this.form.markAllAsTouched();
      return;
    }

    const values = this.form.getRawValue();
    const settings: Settings = {
      store_name: 'Librería Mariela',
      phone: values.phone?.trim() || '',
      address: values.address?.trim() || '',
      footer_note: values.footer_note?.trim() || '',
      budget_validity_days: Number(values.budget_validity_days),
      low_stock_threshold: Number(values.low_stock_threshold),
      default_profit_margin: Number(values.default_profit_margin)
    };

    this.isSaving.set(true);
    this.settingsService.updateSettings(settings).subscribe({
      next: updated => {
        this.form.patchValue(this.formValue(updated));
        this.isSaving.set(false);
        this.snackBar.showSnackBar('Configuración guardada', 'success-snackbar', 3000, 'end', 'top');
      },
      error: err => {
        this.isSaving.set(false);
        this.showError(err, 'No se pudo guardar la configuración');
      }
    });
  }

  private formValue(settings: Settings) {
    return {
      phone: settings.phone ?? '',
      address: settings.address ?? '',
      footer_note: settings.footer_note ?? '',
      budget_validity_days: settings.budget_validity_days ?? 15,
      low_stock_threshold: settings.low_stock_threshold ?? 5,
      default_profit_margin: settings.default_profit_margin ?? 0
    };
  }

  private showError(error: unknown, fallback: string): void {
    this.snackBar.showSnackBar(extractApiError(error, fallback), 'error-snackbar', 3500, 'end', 'top');
  }
}
