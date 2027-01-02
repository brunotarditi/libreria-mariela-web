import { CommonModule } from '@angular/common';
import { COMMA, ENTER } from '@angular/cdk/keycodes';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatChipInputEvent, MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { SettingsService } from '@features/settings/services/settings.service';
import { BreadcrumbComponent, BreadcrumbItem } from '@shared/components/breadcrumb/breadcrumb.component';
import { PencilLoaderComponent } from '@shared/components/pencil-loader/pencil-loader.component';
import { TitleComponent } from '@shared/components/title/title.component';
import { SnackBarService } from '@shared/services/snackbar.service';
import { extractApiError } from '@shared/utils/error.utils';
import { AICommitItem, AICommitResponse, AIImportAction, AIImportMode, AIParseItem } from '../../models/ai-import';
import { ProductService } from '../../service/product.service';

interface EditableAIParseItem extends AIParseItem {
  selected: boolean;
  sale_price: number;
}

interface IndexedPreviewRow {
  row: EditableAIParseItem;
  index: number;
}

interface ImportModeOption {
  value: AIImportMode;
  icon: string;
  label: string;
  description: string;
}

const MAX_KEYWORD_CHIPS = 20;
const MAX_KEYWORD_LENGTH = 40;

@Component({
  selector: 'app-product-ai-import',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatCheckboxModule,
    MatChipsModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    BreadcrumbComponent,
    PencilLoaderComponent,
    TitleComponent
  ],
  templateUrl: './product-ai-import.component.html',
  styleUrl: './product-ai-import.component.css'
})
export class ProductAIImportComponent {
  private readonly fb = inject(FormBuilder);
  private readonly productService = inject(ProductService);
  private readonly settingsService = inject(SettingsService);
  private readonly snackBar = inject(SnackBarService);
  private readonly router = inject(Router);

  readonly separatorKeysCodes = [ENTER, COMMA] as const;

  readonly step = signal<1 | 2 | 3>(1);
  readonly file = signal<File | null>(null);
  readonly rows = signal<EditableAIParseItem[]>([]);
  readonly warnings = signal<string[]>([]);
  readonly sourceType = signal('');
  readonly importMode = signal<AIImportMode>('full');
  readonly keywordChips = signal<string[]>([]);
  readonly defaultMargin = this.fb.control<number | null>(null, [Validators.min(0), Validators.max(999.99)]);
  readonly pageRange = this.fb.control<string>('', [Validators.pattern(/^\s*(\d+(-\d+)?(\s*,\s*\d+(-\d+)?)*)?\s*$/)]);
  readonly userHint = this.fb.control<string>('', [Validators.maxLength(200)]);
  readonly isAnalyzing = signal(false);
  readonly isImporting = signal(false);
  readonly isDragging = signal(false);
  readonly result = signal<AICommitResponse | null>(null);
  readonly previewSearch = signal('');
  readonly actionFilter = signal<'all' | AIImportAction>('all');
  readonly acceptedTypes = '.xlsx,.csv,.pdf,.jpg,.jpeg,.png,.webp';

  readonly modeOptions: ImportModeOption[] = [
    {
      value: 'full',
      icon: 'receipt_long',
      label: 'Archivo completo',
      description: 'Ideal para remitos, facturas o fotos de pedidos.'
    },
    {
      value: 'filter',
      icon: 'filter_alt',
      label: 'Filtrar lista grande',
      description: 'Elegí productos por palabras clave o páginas del PDF.'
    },
    {
      value: 'update_only',
      icon: 'price_change',
      label: 'Solo actualizar precios',
      description: 'Actualiza únicamente productos que ya vendés.'
    }
  ];

  readonly isPdfFile = computed(() => this.file()?.name.toLowerCase().endsWith('.pdf') ?? false);
  readonly selectedCount = computed(() => this.rows().filter(row => row.selected).length);
  readonly newCount = computed(() => this.rows().filter(row => row.action === 'create').length);
  readonly updateCount = computed(() => this.rows().filter(row => row.action === 'update_price').length);
  readonly allSelected = computed(() => this.rows().length > 0 && this.rows().every(row => row.selected));

  readonly visibleRows = computed<IndexedPreviewRow[]>(() => {
    const query = this.previewSearch().trim().toLowerCase();
    const filter = this.actionFilter();
    const list: IndexedPreviewRow[] = [];
    const current = this.rows();
    for (let index = 0; index < current.length; index++) {
      const row = current[index];
      if (filter !== 'all' && row.action !== filter) continue;
      if (query) {
        const haystack = `${row.name} ${row.brand_name} ${row.category_name} ${row.code} ${row.sku}`.toLowerCase();
        if (!haystack.includes(query)) continue;
      }
      list.push({ row, index });
    }
    return list;
  });

  readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Dashboard', route: '/dashboard' },
    { label: 'Productos', route: '/products' },
    { label: 'Importar con IA' }
  ];

  constructor() {
    this.settingsService.getSettings().subscribe({
      next: settings => this.defaultMargin.setValue(settings.default_profit_margin ?? null),
      error: () => {}
    });
  }

  selectMode(mode: AIImportMode): void {
    this.importMode.set(mode);
  }

  addKeywordChip(event: MatChipInputEvent): void {
    const raw = (event.value || '').trim();
    if (raw) {
      const parts = raw
        .split(/[,;\n]+/)
        .map(part => part.trim().slice(0, MAX_KEYWORD_LENGTH))
        .filter(Boolean);
      if (parts.length > 0) {
        this.keywordChips.update(current => {
          const existing = new Set(current.map(item => item.toLowerCase()));
          const next = [...current];
          for (const part of parts) {
            if (next.length >= MAX_KEYWORD_CHIPS) break;
            if (!existing.has(part.toLowerCase())) {
              existing.add(part.toLowerCase());
              next.push(part);
            }
          }
          return next;
        });
      }
    }
    event.chipInput.clear();
  }

  removeKeywordChip(chip: string): void {
    this.keywordChips.update(chips => chips.filter(item => item !== chip));
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const selected = input.files?.[0];
    if (selected) this.setFile(selected);
    input.value = '';
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(false);
    const dropped = event.dataTransfer?.files[0];
    if (dropped) this.setFile(dropped);
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(true);
  }

  onDragLeave(): void {
    this.isDragging.set(false);
  }

  analyze(): void {
    const file = this.file();
    if (!file || this.isAnalyzing()) return;
    if (this.defaultMargin.invalid || this.pageRange.invalid || this.userHint.invalid) {
      this.defaultMargin.markAsTouched();
      this.pageRange.markAsTouched();
      this.userHint.markAsTouched();
      return;
    }

    const mode = this.importMode();
    const keywordsValue = this.keywordChips().join(', ');
    if (mode === 'filter' && !keywordsValue && (!this.isPdfFile() || !this.pageRange.value?.trim())) {
      this.snackBar.showSnackBar(
        'Agregá al menos una palabra clave o un rango de páginas para filtrar la lista',
        'error-snackbar',
        4000,
        'end',
        'top'
      );
      return;
    }

    this.isAnalyzing.set(true);
    const margin = this.defaultMargin.value;
    this.productService.parseWithAI(file, {
      defaultMargin: margin === null ? undefined : margin,
      mode,
      keywords: mode === 'filter' ? keywordsValue : '',
      pageRange: this.isPdfFile() ? (this.pageRange.value ?? '') : '',
      userHint: this.userHint.value ?? ''
    }).subscribe({
      next: response => {
        this.rows.set((response.items || []).map(item => ({
          ...item,
          selected: true,
          sale_price: item.suggested_price
        })));
        this.warnings.set(response.warnings || []);
        this.sourceType.set(response.source_type || '');
        this.previewSearch.set('');
        this.actionFilter.set('all');
        this.isAnalyzing.set(false);
        this.step.set(2);
      },
      error: error => {
        this.isAnalyzing.set(false);
        this.snackBar.showSnackBar(
          extractApiError(error, 'No se pudo analizar el archivo'),
          'error-snackbar',
          4000,
          'end',
          'top'
        );
      }
    });
  }

  toggleAll(checked: boolean): void {
    const visibleIndices = new Set(this.visibleRows().map(entry => entry.index));
    this.rows.update(rows =>
      rows.map((row, index) => (visibleIndices.has(index) ? { ...row, selected: checked } : row))
    );
  }

  toggleRow(index: number, checked: boolean): void {
    this.updateRow(index, row => ({ ...row, selected: checked }));
  }

  updateText(index: number, field: 'name' | 'brand_name' | 'category_name', value: string): void {
    this.updateRow(index, row => ({ ...row, [field]: value }));
  }

  updateNumber(index: number, field: 'cost' | 'profit_margin' | 'sale_price', rawValue: string): void {
    const value = Number(rawValue);
    if (!Number.isFinite(value) || value < 0 || (field === 'profit_margin' && value > 999.99)) return;
    this.updateRow(index, row => {
      if (field === 'sale_price') {
        return { ...row, sale_price: value };
      }
      const updated = { ...row, [field]: value };
      return {
        ...updated,
        sale_price: this.calculateSalePrice(updated.cost, updated.profit_margin)
      };
    });
  }

  confirmImport(): void {
    const selected = this.rows().filter(row => row.selected);
    if (selected.length === 0 || this.isImporting()) return;

    const items: AICommitItem[] = selected.map(row => ({
      name: row.name.trim(),
      code: row.code,
      sku: row.sku,
      description: row.description,
      brand_name: row.brand_name.trim(),
      category_name: row.category_name.trim(),
      cost: row.cost,
      profit_margin: row.profit_margin,
      sale_price: row.sale_price,
      existing_product_id: row.existing_product_id,
      action: row.action
    }));

    this.isImporting.set(true);
    this.productService.commitAIImport(items).subscribe({
      next: result => {
        this.result.set(result);
        this.isImporting.set(false);
        this.step.set(3);
      },
      error: error => {
        this.isImporting.set(false);
        this.snackBar.showSnackBar(
          extractApiError(error, 'No se pudo importar la selección'),
          'error-snackbar',
          4000,
          'end',
          'top'
        );
      }
    });
  }

  importAnother(): void {
    this.file.set(null);
    this.rows.set([]);
    this.warnings.set([]);
    this.result.set(null);
    this.previewSearch.set('');
    this.actionFilter.set('all');
    this.step.set(1);
  }

  goToProducts(): void {
    this.router.navigate(['/products']);
  }

  actionLabel(action: AIImportAction): string {
    return action === 'create' ? 'Nuevo' : 'Actualizar precio';
  }

  private setFile(file: File): void {
    const extension = file.name.split('.').pop()?.toLowerCase();
    const allowed = ['xlsx', 'csv', 'pdf', 'jpg', 'jpeg', 'png', 'webp'];
    if (!extension || !allowed.includes(extension)) {
      this.snackBar.showSnackBar('Elegí un archivo XLSX, CSV, PDF o una imagen compatible', 'error-snackbar', 3500, 'end', 'top');
      return;
    }
    this.file.set(file);
  }

  private updateRow(index: number, updater: (row: EditableAIParseItem) => EditableAIParseItem): void {
    this.rows.update(rows => rows.map((row, rowIndex) => rowIndex === index ? updater(row) : row));
  }

  private calculateSalePrice(cost: number, margin: number): number {
    return Math.round(cost * (1 + margin / 100) * 100) / 100;
  }
}
