import { computed, Injectable, signal } from '@angular/core';
import { GUIDES_DISABLED_KEY, SEEN_GUIDES_KEY } from '@core/constants/constants';
import { GENERAL_GUIDE, ModuleGuide, ROUTE_GUIDES } from '@core/data/help-guides';

export type { ModuleGuide, ModuleGuideStep } from '@core/data/help-guides';

@Injectable({
  providedIn: 'root'
})
export class HelpGuideService {
  readonly activeGuide = signal<ModuleGuide | null>(null);
  readonly currentStepIndex = signal<number>(0);
  readonly isOpen = computed(() => this.activeGuide() !== null);
  readonly autoGuidesDisabled = signal<boolean>(this.readAutoGuidesDisabled());

  private autoOpenTimer: number | null = null;

  hasGuideForRoute(url: string): boolean {
    return !!this.guideForRoute(url);
  }

  openGuideForRoute(url: string): void {
    this.cancelPendingAutoOpen();
    const guide = this.guideForRoute(url) || GENERAL_GUIDE;
    this.currentStepIndex.set(0);
    this.activeGuide.set(guide);
  }

  maybeOpenFirstVisitGuide(url: string): void {
    this.cancelPendingAutoOpen();
    if (this.autoGuidesDisabled() || this.isOpen()) return;
    const guide = this.guideForRoute(url) || GENERAL_GUIDE;
    if (this.isSeen(guide.key)) return;

    this.autoOpenTimer = window.setTimeout(() => {
      if (!this.autoGuidesDisabled() && !this.isOpen() && !this.isSeen(guide.key)) {
        this.currentStepIndex.set(0);
        this.activeGuide.set(guide);
      }
    }, 450);
  }

  nextStep(): void {
    const guide = this.activeGuide();
    if (!guide) return;
    if (this.currentStepIndex() < guide.steps.length - 1) {
      this.currentStepIndex.update(i => i + 1);
    }
  }

  previousStep(): void {
    if (this.currentStepIndex() > 0) {
      this.currentStepIndex.update(i => i - 1);
    }
  }

  close(): void {
    this.cancelPendingAutoOpen();
    const guide = this.activeGuide();
    if (guide) {
      this.markAsSeen(guide.key);
    }
    this.activeGuide.set(null);
    this.currentStepIndex.set(0);
  }

  disableAllAutoGuides(): void {
    this.cancelPendingAutoOpen();
    localStorage.setItem(GUIDES_DISABLED_KEY, 'true');
    this.autoGuidesDisabled.set(true);
    this.activeGuide.set(null);
    this.currentStepIndex.set(0);
  }

  markAsSeen(key: string): void {
    const seen = new Set(this.readSeenGuides());
    seen.add(key);
    localStorage.setItem(SEEN_GUIDES_KEY, JSON.stringify([...seen]));
  }

  isSeen(key: string): boolean {
    return this.readSeenGuides().includes(key);
  }

  resetSeenGuides(): void {
    localStorage.removeItem(SEEN_GUIDES_KEY);
    localStorage.removeItem(GUIDES_DISABLED_KEY);
    this.autoGuidesDisabled.set(false);
  }

  private cancelPendingAutoOpen(): void {
    if (this.autoOpenTimer !== null) {
      window.clearTimeout(this.autoOpenTimer);
      this.autoOpenTimer = null;
    }
  }

  private guideForRoute(url: string): ModuleGuide | null {
    const path = url.split(/[?#]/, 1)[0].replace(/\/+$/, '') || '/';
    return ROUTE_GUIDES.find(({ prefix }) => path === prefix || path.startsWith(`${prefix}/`))?.guide || null;
  }

  private readSeenGuides(): string[] {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(SEEN_GUIDES_KEY) || '[]');
      return Array.isArray(saved) && saved.every(item => typeof item === 'string') ? saved : [];
    } catch {
      return [];
    }
  }

  private readAutoGuidesDisabled(): boolean {
    try {
      return localStorage.getItem(GUIDES_DISABLED_KEY) === 'true';
    } catch {
      return false;
    }
  }
}
