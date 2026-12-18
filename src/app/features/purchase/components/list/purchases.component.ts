import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormGroupDirective, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog } from '@angular/material/dialog';

import { Brand } from '@features/brand/model/brand';
import { BrandService } from '@features/brand/services/brand.service';
import { Category } from '@features/category/model/category';
import { CategoryService } from '@features/category/services/category.service';
import { BreadcrumbComponent, BreadcrumbItem } from '@shared/components/breadcrumb/breadcrumb.component';
import { DialogFormComponent } from '@shared/components/dialog/form/dialog-form.component';
import { DialogWarningComponent } from '@shared/components/dialog/warning/dialog-warning.component';
import { TitleComponent } from '@shared/components/title/title.component';
import { FieldControlConfig } from '@shared/models/dialog';
import { SnackBarService } from '@shared/services/snackbar.service';
import { Product, ProductData } from '@features/product/model/product';
import { ProductService } from '@features/product/service/product.service';
import { Supplier } from '@features/supplier/model/supplier';
import { SupplierService } from '@features/supplier/services/supplier.service';
import { CreatePurchaseItemRequest, CreatePurchaseRequest, Purchase } from '../../models/purchase';
import { PurchaseService } from '../../services/purchase.service';

@Component({
  selector: 'app-purchases',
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
    MatSelectModule,
    MatTooltipModule,
    BreadcrumbComponent,
    TitleComponent
  ],
  templateUrl: './purchases.component.html',
  styleUrls: ['./purchases.component.css']
})
export class PurchasesComponent implements OnInit {
  @ViewChild(FormGroupDirective) private purchaseFormDirective!: FormGroupDirective;

  private readonly fb = inject(FormBuilder);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(SnackBarService);
  private readonly productService = inject(ProductService);
  private readonly categoryService = inject(CategoryService);
  private readonly brandService = inject(BrandService);
  private readonly supplierService = inject(SupplierService);
  private readonly purchaseService = inject(PurchaseService);

  readonly products = signal<ProductData[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly brands = signal<Brand[]>([]);
  readonly suppliers = signal<Supplier[]>([]);
  readonly purchases = signal<Purchase[]>([]);
  readonly isLoading = signal(true);
  readonly isSaving = signal(false);
  readonly isCostFieldFocused = signal(false);
  readonly isSalePriceFieldFocused = signal(false);
  readonly isSupplierFormOpen = signal(false);
  readonly isSavingSupplier = signal(false);
  readonly deletingId = signal<number | null>(null);

  readonly paymentMethods = [
    { value: 'cash', label: 'Efectivo' },
    { value: 'transfer', label: 'Transferencia' },
    { value: 'mercadopago', label: 'Mercado Pago' },
    { value: 'card', label: 'Tarjeta' }
  ];

  readonly supplierForm = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(65)]],
    contact_info: ['', [Validators.required, Validators.maxLength(255)]]
  });

  readonly purchaseForm = this.fb.group({
    product_id: [null as number | null, Validators.required],
    supplier_id: [null as number | null, Validators.required],
    cost: [null as number | null, [Validators.required, Validators.min(0.01)]],
    quantity: [1, [Validators.required, Validators.min(1)]],
    sale_price: [null as number | null, [Validators.min(0.01)]],
    payment_method: ['cash']
  });

  readonly totalUnits = computed(() =>
    this.purchases().reduce((total, purchase) => total + this.purchaseUnits(purchase), 0)
  );

  readonly totalCost = computed(() =>
    this.purchases().reduce((total, purchase) => total + this.purchaseTotal(purchase), 0)
  );

  readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Dashboard', route: '/dashboard' },
    { label: 'Compras' }
  ];

  ngOnInit(): void {
    this.loadData();
  }

  suggestedSalePricePreview(): number | null {
    const productId = this.purchaseForm.controls.product_id.value;
    const cost = this.purchaseForm.controls.cost.value;
    if (!productId || !cost || cost <= 0) return null;

    const product = this.products().find(p => p.id === productId);
    if (!product) return null;

    return Math.round(cost * (1 + product.profit_margin / 100) * 100) / 100;
  }

  loadData(): void {
    this.isLoading.set(true);
    forkJoin({
      products: this.productService.getAll(),
      categories: this.categoryService.getAll(),
      brands: this.brandService.getAll(),
      suppliers: this.supplierService.getAll(),
      purchases: this.purchaseService.getAll()
    }).subscribe({
      next: ({ products, categories, brands, suppliers, purchases }) => {
        this.products.set(products || []);
        this.categories.set(categories || []);
        this.brands.set(brands || []);
        this.suppliers.set(suppliers || []);
        this.purchases.set((purchases || []).sort((a, b) =>
          new Date(b.created_at || b.CreatedAt || 0).getTime() -
          new Date(a.created_at || a.CreatedAt || 0).getTime()
        ));
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('No se pudieron cargar las compras y el catálogo:', err);
        this.snackBar.showSnackBar('No se pudieron cargar las compras y el catálogo', 'error-snackbar', 3500, 'end', 'top');
        this.isLoading.set(false);
      }
    });
  }

  registerPurchase(): void {
    if (this.purchaseForm.invalid || this.isSaving()) {
      this.purchaseForm.markAllAsTouched();
      return;
    }

    const values = this.purchaseForm.getRawValue();
    if (values.product_id === null || values.supplier_id === null || values.cost === null || values.quantity === null) {
      return;
    }

    const item: CreatePurchaseItemRequest = {
      product_id: values.product_id,
      cost: values.cost,
      quantity: values.quantity
    };
    if (values.sale_price !== null && values.sale_price > 0) {
      item.sale_price = values.sale_price;
    }

    const request: CreatePurchaseRequest = {
      supplier_id: values.supplier_id,
      payment_method: values.payment_method || 'cash',
      items: [item]
    };

    this.isSaving.set(true);
    this.purchaseService.create(request).subscribe({
      next: () => {
        this.isSaving.set(false);
        const updatedPrice = item.sale_price !== undefined;
        this.purchaseFormDirective.resetForm({
          product_id: null,
          supplier_id: null,
          cost: null,
          quantity: 1,
          sale_price: null,
          payment_method: 'cash'
        });
        this.loadData();

        const msg = updatedPrice
          ? 'Compra registrada, stock actualizado y precio de venta publicado.'
          : 'Compra registrada y stock actualizado.';
        this.snackBar.showSnackBar(msg, 'success-snackbar', 3500, 'end', 'top');
      },
      error: (err) => {
        this.isSaving.set(false);
        const message = err?.error?.error || 'No se pudo registrar la compra';
        this.snackBar.showSnackBar(message, 'error-snackbar', 3500, 'end', 'top');
      }
    });
  }

  addSupplier(): void {
    const dialogRef = this.dialog.open(DialogFormComponent, {
      width: '420px',
      data: {
        title: 'Crear proveedor',
        fields: [
          { name: 'name', label: 'Nombre', type: 'text', validators: [Validators.required, Validators.maxLength(65)] },
          { name: 'contact_info', label: 'Información de contacto', type: 'text', validators: [Validators.required, Validators.maxLength(255)] }
        ] as FieldControlConfig[]
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (!result) return;
      const name = String(result.name || '').trim();
      const contactInfo = String(result.contact_info || '').trim();
      if (!name || !contactInfo) return;

      this.supplierService.save({ ID: 0, name, contact_info: contactInfo }).subscribe({
        next: supplier => {
          this.suppliers.update(suppliers => [...suppliers, supplier]);
          this.purchaseForm.patchValue({ supplier_id: supplier.ID });
          this.snackBar.showSnackBar(`Proveedor "${supplier.name}" agregado`, 'success-snackbar', 2500, 'end', 'top');
        },
        error: err => {
          const message = err?.error?.error || 'No se pudo agregar el proveedor';
          this.snackBar.showSnackBar(message, 'error-snackbar', 3500, 'end', 'top');
        }
      });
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
            if (created.ID) {
              this.purchaseForm.patchValue({ product_id: created.ID });
            }
          });
          this.snackBar.showSnackBar(`Producto "${created.name}" creado`, 'success-snackbar', 3000, 'end', 'top');
        },
        error: (err) => {
          const message = err?.error?.error || 'No se pudo crear el producto';
          this.snackBar.showSnackBar(message, 'error-snackbar', 3500, 'end', 'top');
        }
      });
    });
  }

  toggleSupplierForm(): void {
    this.isSupplierFormOpen.update(open => !open);
    this.supplierForm.reset();
  }

  createSupplier(): void {
    if (this.supplierForm.invalid || this.isSavingSupplier()) {
      this.supplierForm.markAllAsTouched();
      return;
    }

    const name = this.supplierForm.controls.name.value?.trim();
    const contactInfo = this.supplierForm.controls.contact_info.value?.trim();
    if (!name || !contactInfo) {
      if (!name) this.supplierForm.controls.name.setErrors({ required: true });
      if (!contactInfo) this.supplierForm.controls.contact_info.setErrors({ required: true });
      return;
    }

    this.isSavingSupplier.set(true);
    this.supplierService.save({ ID: 0, name, contact_info: contactInfo }).subscribe({
      next: supplier => {
        this.suppliers.update(suppliers => [...suppliers, supplier]);
        this.purchaseForm.patchValue({ supplier_id: supplier.ID });
        this.isSavingSupplier.set(false);
        this.isSupplierFormOpen.set(false);
        this.supplierForm.reset();
        this.snackBar.showSnackBar(`Proveedor "${supplier.name}" agregado`, 'success-snackbar', 2500, 'end', 'top');
      },
      error: err => {
        this.isSavingSupplier.set(false);
        const message = err?.error?.error || 'No se pudo agregar el proveedor';
        this.snackBar.showSnackBar(message, 'error-snackbar', 3500, 'end', 'top');
      }
    });
  }

  cancelPurchase(purchase: Purchase): void {
    const id = this.purchaseId(purchase);
    if (!id) return;

    const units = this.purchaseUnits(purchase);
    const dialogRef = this.dialog.open(DialogWarningComponent, {
      width: '450px',
      data: {
        title: 'Anular compra',
        message: `¿Anular la compra #${id}? Se descontarán ${units} unidades del stock. La operación fallará si ya no hay stock suficiente.`,
        btnConfirm: 'Anular compra',
        btnCancel: 'Cancelar'
      }
    });

    dialogRef.afterClosed().subscribe(confirmed => {
      if (confirmed !== 'confirm') return;

      this.deletingId.set(id);
      this.purchaseService.delete(id).subscribe({
        next: () => {
          this.deletingId.set(null);
          this.snackBar.showSnackBar('Compra anulada y stock actualizado', 'success-snackbar', 3000, 'end', 'top');
          this.loadData();
        },
        error: (err) => {
          this.deletingId.set(null);
          const message = err?.error?.error || 'No se pudo anular la compra';
          this.snackBar.showSnackBar(message, 'error-snackbar', 3500, 'end', 'top');
        }
      });
    });
  }

  purchaseId(purchase: Purchase): number | undefined {
    return purchase.id || purchase.ID;
  }

  purchaseUnits(purchase: Purchase): number {
    return (purchase.items || []).reduce((acc, item) => acc + item.quantity, 0);
  }

  purchaseTotal(purchase: Purchase): number {
    if (typeof purchase.total === 'number' && Number.isFinite(purchase.total)) {
      return purchase.total;
    }
    return (purchase.items || []).reduce((acc, item) => acc + item.cost * item.quantity, 0);
  }

  productSummary(purchase: Purchase): string {
    const items = purchase.items || [];
    if (items.length === 0) return 'Sin ítems';
    const first = items[0];
    const firstName = first.product?.name || `Producto #${first.product_id}`;
    if (items.length === 1) return firstName;
    return `${firstName} (+${items.length - 1} más)`;
  }

  unitCostSummary(purchase: Purchase): number | null {
    const items = purchase.items || [];
    if (items.length === 1) return items[0].cost;
    return null;
  }

  supplierName(purchase: Purchase): string {
    return purchase.supplier?.name || `Proveedor #${purchase.supplier_id}`;
  }

  paymentMethodLabel(method?: string): string {
    return this.paymentMethods.find(m => m.value === method)?.label || 'Efectivo';
  }
}
