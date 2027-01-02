import { Component, HostListener, computed, effect, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import { HelpGuideService } from '@core/services/help-guide.service';

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface PopoverPosition {
  top: number;
  left: number;
  centered: boolean;
}

@Component({
  selector: 'app-help-tour-overlay',
  standalone: true,
  imports: [MatButtonModule, MatIconModule],
  templateUrl: './help-tour-overlay.component.html',
  styleUrl: './help-tour-overlay.component.css'
})
export class HelpTourOverlayComponent {
  readonly helpGuide = inject(HelpGuideService);

  readonly spotlightRect = signal<SpotlightRect | null>(null);
  readonly popoverPos = signal<PopoverPosition>({ top: 0, left: 0, centered: true });
  private measureTimer: number | null = null;

  readonly currentStep = computed(() => {
    const guide = this.helpGuide.activeGuide();
    if (!guide) return null;
    return guide.steps[this.helpGuide.currentStepIndex()] ?? null;
  });

  readonly isFirstStep = computed(() => this.helpGuide.currentStepIndex() === 0);
  readonly isLastStep = computed(() => {
    const guide = this.helpGuide.activeGuide();
    if (!guide) return true;
    return this.helpGuide.currentStepIndex() >= guide.steps.length - 1;
  });

  constructor() {
    effect(() => {
      const guide = this.helpGuide.activeGuide();
      const idx = this.helpGuide.currentStepIndex();
      if (!guide) {
        this.spotlightRect.set(null);
        return;
      }
      const step = guide.steps[idx];
      this.focusStepTarget(step?.selector, true);
    });
  }

  @HostListener('window:resize')
  @HostListener('window:scroll')
  onViewportChange(): void {
    const step = this.currentStep();
    if (step) {
      this.focusStepTarget(step.selector, false);
      this.scheduleRemeasure(step.selector, 320);
    }
  }

  @HostListener('window:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (!this.helpGuide.isOpen()) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      this.close();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      if (this.isLastStep()) {
        this.close();
      } else {
        this.helpGuide.nextStep();
      }
    } else if (event.key === 'ArrowLeft' && !this.isFirstStep()) {
      event.preventDefault();
      this.helpGuide.previousStep();
    }
  }

  previous(): void {
    this.helpGuide.previousStep();
  }

  next(): void {
    this.helpGuide.nextStep();
  }

  close(): void {
    this.helpGuide.close();
  }

  disableAll(): void {
    this.helpGuide.disableAllAutoGuides();
  }

  private focusStepTarget(selector: string | undefined, shouldScroll: boolean): void {
    if (typeof window === 'undefined' || !selector) {
      this.spotlightRect.set(null);
      this.popoverPos.set({ top: 0, left: 0, centered: true });
      return;
    }

    const element = document.querySelector<HTMLElement>(selector);
    if (!element) {
      this.spotlightRect.set(null);
      this.popoverPos.set({ top: 0, left: 0, centered: true });
      return;
    }

    if (shouldScroll) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
      this.scheduleRemeasure(selector, 260);
    }
    this.measureElement(element);
  }

  private scheduleRemeasure(selector: string | undefined, delayMs: number): void {
    if (this.measureTimer !== null) {
      window.clearTimeout(this.measureTimer);
    }
    this.measureTimer = window.setTimeout(() => {
      this.measureTimer = null;
      if (!selector || !this.helpGuide.isOpen()) return;
      const el = document.querySelector<HTMLElement>(selector);
      if (el) {
        this.measureElement(el);
      }
    }, delayMs);
  }

  private measureElement(element: HTMLElement): void {
    const rect = element.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      this.spotlightRect.set(null);
      this.popoverPos.set({ top: 0, left: 0, centered: true });
      return;
    }

    const pad = 8;
    const spotlight: SpotlightRect = {
      top: Math.max(4, rect.top - pad),
      left: Math.max(4, rect.left - pad),
      width: Math.min(window.innerWidth - 8, rect.width + pad * 2),
      height: Math.min(window.innerHeight - 8, rect.height + pad * 2)
    };
    this.spotlightRect.set(spotlight);

    const cardWidth = Math.min(370, window.innerWidth - 24);
    const estimatedCardHeight = 250;
    const gap = 14;

    const spaceBelow = window.innerHeight - (spotlight.top + spotlight.height);
    const spaceAbove = spotlight.top;
    const spaceRight = window.innerWidth - (spotlight.left + spotlight.width);
    const spaceLeft = spotlight.left;

    let top: number;
    let left: number;

    if (spaceBelow >= estimatedCardHeight + gap) {
      top = spotlight.top + spotlight.height + gap;
      left = Math.max(12, Math.min(window.innerWidth - cardWidth - 12, spotlight.left + spotlight.width / 2 - cardWidth / 2));
    } else if (spaceAbove >= estimatedCardHeight + gap) {
      top = Math.max(12, spotlight.top - estimatedCardHeight - gap);
      left = Math.max(12, Math.min(window.innerWidth - cardWidth - 12, spotlight.left + spotlight.width / 2 - cardWidth / 2));
    } else if (spaceRight >= cardWidth + gap + 12) {
      left = spotlight.left + spotlight.width + gap;
      top = Math.max(16, Math.min(window.innerHeight - estimatedCardHeight - 16, spotlight.top + spotlight.height / 2 - estimatedCardHeight / 2));
    } else if (spaceLeft >= cardWidth + gap + 12) {
      left = Math.max(12, spotlight.left - cardWidth - gap);
      top = Math.max(16, Math.min(window.innerHeight - estimatedCardHeight - 16, spotlight.top + spotlight.height / 2 - estimatedCardHeight / 2));
    } else {
      top = Math.max(12, Math.min(window.innerHeight - estimatedCardHeight - 12, spotlight.top + 12));
      left = Math.max(12, Math.min(window.innerWidth - cardWidth - 12, spotlight.left + spotlight.width / 2 - cardWidth / 2));
    }

    this.popoverPos.set({ top, left, centered: false });
  }
}
