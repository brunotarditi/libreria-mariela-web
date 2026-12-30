import { DOCUMENT } from '@angular/common';
import { computed, inject, Injectable, signal } from '@angular/core';
import { StorageService } from '@shared/services/storage.service';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly storageService = inject(StorageService);

  private readonly darkModeSignal = signal<boolean>(this.readInitialMode());
  readonly isDarkMode = this.darkModeSignal.asReadonly();
  readonly isLightMode = computed(() => !this.darkModeSignal());
  readonly iconMode = computed(() => (this.darkModeSignal() ? 'dark_mode' : 'light_mode'));
  readonly textMode = computed(() => (this.darkModeSignal() ? 'Modo oscuro' : 'Modo claro'));

  constructor() {
    this.applyToBody(this.darkModeSignal());
  }

  toggle(): void {
    this.setDarkMode(!this.darkModeSignal());
  }

  setDarkMode(dark: boolean): void {
    this.darkModeSignal.set(dark);
    this.applyToBody(dark);
    this.storageService.set('mode', dark ? 'dark_mode' : 'light_mode');
  }

  private readInitialMode(): boolean {
    if (this.storageService.exist('mode')) {
      return this.storageService.get('mode') === 'dark_mode';
    }
    return this.document.body?.classList.contains('dark') ?? false;
  }

  private applyToBody(dark: boolean): void {
    const body = this.document.body;
    if (!body) return;
    body.classList.toggle('dark', dark);
  }
}
