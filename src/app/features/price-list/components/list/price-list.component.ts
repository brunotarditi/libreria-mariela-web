import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormGroupDirective, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';

import { Brand } from '@features/brand/model/brand';
import { BrandService } from '@features/brand/services/brand.service';
import { Category } from '@features/category/model/category';
import { CategoryService } from '@features/category/services/category.service';
import { Product, ProductData } from '@features/product/model/product';
import { ProductService } from '@features/product/service/product.service';
import { Purchase, PurchaseItem } from '@features/purchase/models/purchase';
import { PurchaseService } from '@features/purchase/services/purchase.service';
import { BreadcrumbComponent, BreadcrumbItem } from '@shared/components/breadcrumb/breadcrumb.component';
import { DialogFormComponent } from '@shared/components/dialog/form/dialog-form.component';
import { TitleComponent } from '@shared/components/title/title.component';
import { PencilLoaderComponent } from '@shared/components/pencil-loader/pencil-loader.component';
import { FieldControlConfig } from '@shared/models/dialog';
import { SnackBarService } from '@shared/services/snackbar.service';
import { extractApiError } from '@shared/utils/error.utils';
import { CreatePriceListEntry, PriceListEntry } from '../../models/price-list';
import { PriceListService } from '../../services/price-list.service';

@Component({
  selector: 'app-price-list',
  standalone: true,
  imports: [
    CommonModule,
    CurrencyPipe,
    DatePipe,
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    PencilLoaderComponent,
    MatSelectModule,
    MatTooltipModule,
    BreadcrumbComponent,
    TitleComponent
  ],
  templateUrl: './price-list.component.html',
  styleUrls: ['./price-list.component.css']
})
export class PriceListComponent implements OnInit {
  @ViewChild(FormGroupDirective) private priceFormDirective!: FormGroupDirective;

  private readonly fb = inject(FormBuilder);
  private readonly dialog = inject(MatDialog);
  private readonly productService = inject(ProductService);
  private readonly categoryService = inject(CategoryService);
  private readonly brandService = inject(BrandService);
  private readonly purchaseService = inject(PurchaseService);
  private readonly priceListService = inject(PriceListService);
  private readonly snackBar = inject(SnackBarService);

  readonly products = signal<ProductData[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly brands = signal<Brand[]>([]);
  readonly purchases = signal<Purchase[]>([]);
  readonly prices = signal<PriceListEntry[]>([]);
  readonly isLoading = signal(true);
  readonly isSaving = signal(false);
  readonly selectedProductId = signal<number | null>(null);
  readonly currentPrices = computed(() => this.priceListService.currentPricesByProduct(this.prices()));
  readonly productsWithPrice = computed(() => this.currentPrices().size);
  readonly selectedProduct = computed(() =>
    this.products().find(product => product.id === this.selectedProductId()) ?? null
  );

  readonly latestPurchaseItem = computed<PurchaseItem | null>(() => {
    const productId = this.selectedProductId();
    if (productId === null) return null;

    const sortedPurchases = [...this.purchases()].sort((a, b) =>
      this.purchaseTimestamp(b) - this.purchaseTimestamp(a) ||
      (b.ID ?? b.id ?? 0) - (a.ID ?? a.id ?? 0)
    );

    for (const purchase of sortedPurchases) {
      const match = (purchase.items || []).find(item => item.product_id === productId);
      if (match) return match;
    }
    return null;
  });

  readonly suggestedPrice = computed(() => {
    const item = this.latestPurchaseItem();
    const product = this.selectedProduct();
    if (!item || !product) return null;

    return Math.round(item.cost * (1 + product.profit_margin / 100) * 100) / 100;
  });

  readonly priceForm = this.fb.group({
    product_id: [null as number | null, Validators.required],
    cost: [null as number | null, [Validators.min(0)]],
    price: [null as number | null, [Validators.min(0.01)]]
  });

  readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Dashboard', route: '/dashboard' },
    { label: 'Lista de precios' }
  ];

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.isLoading.set(true);
    forkJoin({
      products: this.productService.getAll(),
      categories: this.categoryService.getAll(),
      brands: this.brandService.getAll(),
      prices: this.priceListService.getAll(),
      purchases: this.purchaseService.getAll()
    }).subscribe({
      next: ({ products, categories, brands, prices, purchases }) => {
        this.products.set(products || []);
        this.categories.set(categories || []);
        this.brands.set(brands || []);
        this.prices.set(this.sortPrices(prices || []));
        this.purchases.set(purchases || []);
        this.isLoading.set(false);
      },
      error: () => {
        this.snackBar.showSnackBar('No se pudieron cargar los productos y precios', 'error-snackbar', 3500, 'end', 'top');
        this.isLoading.set(false);
      }
    });
  }

  liveSuggestedPrice(): number | null {
    const product = this.selectedProduct();
    if (!product) return null;

    const inputCost = this.priceForm.controls.cost.value;
    const baseCost = (inputCost !== null && inputCost > 0)
      ? inputCost
      : (this.latestPurchaseItem()?.cost ?? null);

    if (baseCost === null || baseCost <= 0) return null;
    return Math.round(baseCost * (1 + product.profit_margin / 100) * 100) / 100;
  }

  selectProduct(productId: number | null): void {
    this.selectedProductId.set(productId);
    const latestItem = this.latestPurchaseItem();
    const current = productId !== null ? this.currentPrices().get(productId) : undefined;
    const rawCost = latestItem?.cost ?? current?.cost ?? null;
    const cleanCost = rawCost !== null && rawCost > 0 ? rawCost : null;
    this.priceForm.patchValue({
      cost: cleanCost,
      price: this.suggestedPrice() ?? current?.price ?? null
    });
  }

  addProduct(): void {
    if (this.categories().length === 0 || this.brands().length === 0) {
      this.snackBar.showSnackBar(
        'Para crear un producto necesitás al menos una categoría y una marca cargadas.',
        'warning-snackbar',
        3500,
        'end',
        'top'
      );
      return;
    }

    const dialogRef = this.dialog.open(DialogFormComponent, {
      width: '460px',
      data: {
        title: 'Crear producto',
        fields: [
          { name: 'name', label: 'Nombre', type: 'text', validators: [Validators.required, Validators.maxLength(65)] },
          { name: 'code', label: 'Código', type: 'text', validators: [Validators.required, Validators.maxLength(20)] },
          { name: 'sku', label: 'SKU (opcional)', type: 'text', validators: [Validators.maxLength(20)] },
          { name: 'profit_margin', label: 'Margen de ganancia (%)', type: 'text', validators: [Validators.required] },
          {
            name: 'category_id',
            label: 'Categoría',
            type: 'select',
            options: this.categories().map(c => ({ id: c.ID, value: String(c.ID), text: c.name })),
            validators: [Validators.required]
          },
          {
            name: 'brand_id',
            label: 'Marca',
            type: 'select',
            options: this.brands().map(b => ({ id: b.ID, value: String(b.ID), text: b.name })),
            validators: [Validators.required]
          }
        ] as FieldControlConfig[]
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (!result) return;
      const margin = Number(result.profit_margin);
      if (!Number.isFinite(margin) || margin < 0 || margin > 100) {
        this.snackBar.showSnackBar('El margen de ganancia debe ser un número entre 0 y 100', 'error-snackbar', 3500, 'end', 'top');
        return;
      }

      const payload: Product = {
        ID: 0,
        name: String(result.name || '').trim(),
        code: String(result.code || '').trim(),
        sku: String(result.sku || '').trim(),
        profit_margin: margin,
        description: '',
        category_id: Number(result.category_id),
        brand_id: Number(result.brand_id)
      };

      this.productService.save(payload).subscribe({
        next: (created) => {
          this.productService.getAll().subscribe(products => {
            this.products.set(products || []);
            const createdId = created.ID;
            if (createdId) {
              this.priceForm.patchValue({ product_id: createdId });
              this.selectProduct(createdId);
            }
          });
          this.snackBar.showSnackBar(`Producto "${created.name}" creado`, 'success-snackbar', 3000, 'end', 'top');
        },
        error: (err) => {
          const message = extractApiError(err, 'No se pudo crear el producto');
          this.snackBar.showSnackBar(message, 'error-snackbar', 3500, 'end', 'top');
        }
      });
    });
  }

  canSubmitPrice(): boolean {
    if (this.priceForm.invalid || this.isSaving() || this.products().length === 0) {
      return false;
    }
    const values = this.priceForm.getRawValue();
    if (values.product_id === null) return false;
    const hasPrice = values.price !== null && values.price > 0;
    const hasCost = values.cost !== null && values.cost > 0;
    return hasPrice || hasCost;
  }

  createPrice(): void {
    if (!this.canSubmitPrice()) {
      this.priceForm.markAllAsTouched();
      return;
    }

    const values = this.priceForm.getRawValue();
    if (values.product_id === null) return;

    const payload: CreatePriceListEntry = {
      product_id: values.product_id
    };
    if (values.cost !== null && values.cost >= 0) {
      payload.cost = values.cost;
    }
    if (values.price !== null && values.price > 0) {
      payload.price = values.price;
    }

    this.isSaving.set(true);
    this.priceListService.create(payload).subscribe({
      next: (price) => {
        const updated = this.prices().map(entry =>
          entry.product_id === price.product_id
            ? { ...entry, is_active: false, IsActive: false }
            : entry
        );
        this.prices.set(this.sortPrices([...updated, price]));
        this.priceFormDirective.resetForm({ product_id: null, cost: null, price: null });
        this.selectedProductId.set(null);
        this.isSaving.set(false);
        this.snackBar.showSnackBar('Precio publicado y vigente desde ahora', 'success-snackbar', 3000, 'end', 'top');
      },
      error: (err) => {
        this.isSaving.set(false);
        const message = extractApiError(err, 'No se pudo publicar el precio');
        this.snackBar.showSnackBar(message, 'error-snackbar', 3500, 'end', 'top');
      }
    });
  }

  productName(entry: PriceListEntry): string {
    return this.products().find(product => product.id === entry.product_id)?.name ||
      `Producto #${entry.product_id}`;
  }

  effectiveAt(entry: PriceListEntry): string | undefined {
    return entry.effective_at || entry.EffectiveAt;
  }

  priceStatus(entry: PriceListEntry): string {
    if ((entry.is_active ?? entry.IsActive) !== true) return 'Inactivo';
    if (this.priceListService.effectiveTimestamp(entry) > Date.now()) return 'Programado';
    if (this.currentPrices().get(entry.product_id) === entry) return 'Vigente';
    return 'Histórico';
  }

  priceStatusClass(entry: PriceListEntry): string {
    return this.priceStatus(entry).toLowerCase();
  }

  private sortPrices(entries: PriceListEntry[]): PriceListEntry[] {
    return [...entries].sort((a, b) =>
      this.priceListService.effectiveTimestamp(b) - this.priceListService.effectiveTimestamp(a) ||
      this.priceListService.entryId(b) - this.priceListService.entryId(a)
    );
  }

  private purchaseTimestamp(purchase: Purchase): number {
    const timestamp = purchase.created_at || purchase.CreatedAt;
    return timestamp ? new Date(timestamp).getTime() : 0;
  }
}
