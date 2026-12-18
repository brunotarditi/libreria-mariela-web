import { Component, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { forkJoin, Observable } from 'rxjs';

import { TitleComponent } from '@shared/components/title/title.component';
import { BreadcrumbComponent, BreadcrumbItem } from '@shared/components/breadcrumb/breadcrumb.component';
import { DialogWarningComponent } from '@shared/components/dialog/warning/dialog-warning.component';
import { ComponentCanDeactivate } from '@core/guards/pending-changes.guard';
import { SnackBarService } from '@shared/services/snackbar.service';

import { SellService } from '../../services/sell.service';
import { SellCartItem, CreateSellRequest } from '../../models/sell';
import { ProductService } from '@features/product/service/product.service';
import { ProductData } from '@features/product/model/product';
import { CustomerService } from '@features/customer/services/customer.service';
import { Customer } from '@features/customer/model/customer';
import { NotificationService } from '@core/services/notification.service';
import { PriceListService } from '@features/price-list/services/price-list.service';

@Component({
  selector: 'app-sell-create',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatInputModule,
    MatFormFieldModule,
    MatSelectModule,
    MatTooltipModule,
    MatProgressSpinnerModule,
    MatChipsModule,
    TitleComponent,
    BreadcrumbComponent
  ],
  templateUrl: './sell-create.component.html',
  styleUrls: ['./sell-create.component.css']
})
export class SellCreateComponent implements OnInit, ComponentCanDeactivate {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(SnackBarService);
  private readonly sellService = inject(SellService);
  private readonly productService = inject(ProductService);
  private readonly customerService = inject(CustomerService);
  private readonly notificationService = inject(NotificationService);
  private readonly priceListService = inject(PriceListService);

  readonly isSubmitting = signal<boolean>(false);
  readonly isSaved = signal<boolean>(false);
  readonly isLoadingCatalog = signal<boolean>(true);

  readonly products = signal<ProductData[]>([]);
  readonly customers = signal<Customer[]>([]);
  readonly productStocks = new Map<number, number>();
  readonly productPrices = new Map<number, number>();
  readonly isCustomerFormOpen = signal(false);
  readonly isSavingCustomer = signal(false);
  readonly customerForm = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(65)]],
    contact_info: ['', [Validators.required, Validators.maxLength(255)]]
  });

  // Ticket Cart
  readonly cartItems = signal<SellCartItem[]>([]);
  // Selected customer
  readonly selectedCustomerId = signal<number | null>(null);
  // Selected payment method & cash change calculator
  readonly selectedPaymentMethod = signal<string>('cash');
  readonly cashReceived = signal<number | null>(null);

  readonly paymentMethods = [
    { value: 'cash', label: 'Efectivo' },
    { value: 'transfer', label: 'Transferencia' },
    { value: 'mercadopago', label: 'Mercado Pago' },
    { value: 'card', label: 'Tarjeta' }
  ];

  // Current product selection in builder form
  readonly builderForm: FormGroup = this.fb.group({
    customer_id: [null],
    payment_method: ['cash'],
    product_id: [null, [Validators.required]],
    quantity: [1, [Validators.required, Validators.min(1)]]
  });

  // Selected product details
  readonly selectedProduct = signal<ProductData | null>(null);
  readonly selectedProductStock = signal<number>(0);
  readonly selectedProductPrice = signal<number>(0);

  readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Dashboard', route: '/dashboard' },
    { label: 'Ventas', route: '/sells' },
    { label: 'Punto de venta' }
  ];

  // Computed Cart Metrics
  readonly cartTotal = computed(() => {
    return this.cartItems().reduce((acc, item) => acc + item.subtotal, 0);
  });

  readonly cartTotalUnits = computed(() => {
    return this.cartItems().reduce((acc, item) => acc + item.quantity, 0);
  });

  readonly isCashPayment = computed(() => this.selectedPaymentMethod() === 'cash');

  readonly cashChange = computed<number | null>(() => {
    const paid = this.cashReceived();
    if (paid === null || !Number.isFinite(paid)) return null;
    return Math.round((paid - this.cartTotal()) * 100) / 100;
  });

  readonly canSubmit = computed(() => {
    return (
      this.cartItems().length > 0 &&
      !this.isSubmitting()
    );
  });

  @HostListener('window:beforeunload', ['$event'])
  unloadNotification($event: BeforeUnloadEvent): void {
    if (this.hasUnsavedChanges()) {
      $event.returnValue = true;
    }
  }

  canDeactivate(): Observable<boolean> | boolean {
    if (!this.hasUnsavedChanges()) {
      return true;
    }

    const dialogRef = this.dialog.open(DialogWarningComponent, {
      width: '420px',
      data: {
        title: 'Venta no confirmada',
        message: 'Tienes productos en el ticket sin finalizar. ¿Estás seguro de que deseas salir y descartar esta venta?',
        btnConfirm: 'Descartar y salir',
        btnCancel: 'Seguir vendiendo'
      }
    });

    return dialogRef.afterClosed();
  }

  private hasUnsavedChanges(): boolean {
    if (this.isSaved()) return false;
    return this.cartItems().length > 0;
  }

  ngOnInit(): void {
    this.loadInitialData();

    // Listen to builder product changes
    this.builderForm.get('product_id')?.valueChanges.subscribe((productId) => {
      this.onProductChanged(productId);
    });

    // Listen to customer changes
    this.builderForm.get('customer_id')?.valueChanges.subscribe((custId) => {
      this.selectedCustomerId.set(custId);
    });

    // Listen to payment method changes
    this.builderForm.get('payment_method')?.valueChanges.subscribe((method) => {
      const normalized = method || 'cash';
      this.selectedPaymentMethod.set(normalized);
      if (normalized !== 'cash') {
        this.cashReceived.set(null);
      }
    });
  }

  onCashReceivedChange(rawValue: string): void {
    const trimmed = rawValue.trim();
    if (!trimmed) {
      this.cashReceived.set(null);
      return;
    }
    const parsed = Number(trimmed);
    this.cashReceived.set(Number.isFinite(parsed) && parsed >= 0 ? parsed : null);
  }

  private loadInitialData(): void {
    this.isLoadingCatalog.set(true);

    forkJoin({
      products: this.productService.getAll(),
      customers: this.customerService.getAll(),
      stocks: this.sellService.getProductStocks(),
      prices: this.priceListService.getAll()
    }).subscribe({
      next: ({ products, customers, stocks, prices }) => {
        this.products.set(products || []);
        this.customers.set(customers || []);

        // Store stocks
        if (Array.isArray(stocks)) {
          stocks.forEach((item: any) => {
            if (item && item.product_id) {
              this.productStocks.set(item.product_id, Number(item.quantity) || 0);
            }
          });
        }

        const currentPrices = this.priceListService.currentPricesByProduct(prices || []);
        currentPrices.forEach((entry, productId) => this.productPrices.set(productId, entry.price));

        this.isLoadingCatalog.set(false);
      },
      error: (err) => {
        console.warn('Could not load complete catalog data for POS', err);
        this.isLoadingCatalog.set(false);
      }
    });
  }

  private onProductChanged(productId: number): void {
    if (!productId) {
      this.selectedProduct.set(null);
      this.selectedProductStock.set(0);
      this.selectedProductPrice.set(0);
      return;
    }

    const prod = this.products().find(p => p.id === productId) || null;
    this.selectedProduct.set(prod);

    // Calculate current available stock minus what is already in cart
    const baseStock = this.productStocks.get(productId) ?? 0;
    const inCartQty = this.cartItems()
      .filter(item => item.product_id === productId)
      .reduce((sum, item) => sum + item.quantity, 0);
    const available = Math.max(0, baseStock - inCartQty);
    this.selectedProductStock.set(available);

    // Price
    const price = this.productPrices.get(productId) ?? 0;
    this.selectedProductPrice.set(price);

    // Reset quantity to 1
    this.builderForm.patchValue({ quantity: available > 0 ? 1 : 0 });
  }

  incrementBuilderQty(): void {
    const current = Number(this.builderForm.get('quantity')?.value) || 0;
    const max = this.selectedProductStock();
    if (current < max) {
      this.builderForm.patchValue({ quantity: current + 1 });
    }
  }

  decrementBuilderQty(): void {
    const current = Number(this.builderForm.get('quantity')?.value) || 0;
    if (current > 1) {
      this.builderForm.patchValue({ quantity: current - 1 });
    }
  }

  addItemToCart(): void {
    const prod = this.selectedProduct();
    const qty = Number(this.builderForm.get('quantity')?.value) || 0;
    const available = this.selectedProductStock();
    const price = this.selectedProductPrice();

    if (!prod) {
      this.snackBar.showSnackBar('Selecciona un producto para añadir al ticket', 'error-snackbar', 2500, 'end', 'top');
      return;
    }

    if (price <= 0) {
      this.snackBar.showSnackBar('El producto no tiene un precio de lista vigente', 'error-snackbar', 3000, 'end', 'top');
      return;
    }

    if (qty <= 0) {
      this.snackBar.showSnackBar('La cantidad debe ser mayor a 0', 'error-snackbar', 2500, 'end', 'top');
      return;
    }

    if (qty > available) {
      this.snackBar.showSnackBar(`Stock insuficiente. Disponible: ${available} unidades`, 'error-snackbar', 3000, 'end', 'top');
      return;
    }

    // Check if already in cart
    const existingIndex = this.cartItems().findIndex(item => item.product_id === prod.id);

    if (existingIndex >= 0) {
      this.cartItems.update(items => {
        const copy = [...items];
        const updated = copy[existingIndex];
        const newQty = updated.quantity + qty;
        copy[existingIndex] = {
          ...updated,
          quantity: newQty,
          subtotal: newQty * updated.unit_price
        };
        return copy;
      });
    } else {
      const newItem: SellCartItem = {
        product_id: prod.id,
        product_name: prod.name,
        product_sku: prod.sku,
        quantity: qty,
        unit_price: price,
        available_stock: available,
        subtotal: qty * price
      };
      this.cartItems.update(items => [...items, newItem]);
    }

    // Update remaining available stock for builder
    this.onProductChanged(prod.id);
    this.snackBar.showSnackBar(`"${prod.name}" añadido al ticket`, 'success-snackbar', 1800, 'end', 'top');
  }

  removeItemFromCart(index: number): void {
    const item = this.cartItems()[index];
    this.cartItems.update(items => items.filter((_, i) => i !== index));

    // Refresh builder available stock if the removed item was currently selected
    if (this.selectedProduct()?.id === item.product_id) {
      this.onProductChanged(item.product_id);
    }
  }

  updateCartItemQty(index: number, delta: number): void {
    const item = this.cartItems()[index];
    const newQty = item.quantity + delta;

    if (newQty <= 0) {
      this.removeItemFromCart(index);
      return;
    }

    const baseStock = this.productStocks.get(item.product_id) ?? 0;
    if (newQty > baseStock) {
      this.snackBar.showSnackBar(`No puedes exceder el stock total disponible (${baseStock} unidades)`, 'error-snackbar', 2500, 'end', 'top');
      return;
    }

    this.cartItems.update(items => {
      const copy = [...items];
      copy[index] = {
        ...item,
        quantity: newQty,
        subtotal: newQty * item.unit_price
      };
      return copy;
    });

    if (this.selectedProduct()?.id === item.product_id) {
      this.onProductChanged(item.product_id);
    }
  }

  selectCustomer(customer: Customer): void {
    const custId = customer.ID;
    this.builderForm.patchValue({ customer_id: custId });
    this.selectedCustomerId.set(custId);
  }

  toggleCustomerForm(): void {
    this.isCustomerFormOpen.update(open => !open);
    this.customerForm.reset();
  }

  createCustomer(): void {
    if (this.customerForm.invalid || this.isSavingCustomer()) {
      this.customerForm.markAllAsTouched();
      return;
    }

    const name = this.customerForm.controls.name.value?.trim();
    const contactInfo = this.customerForm.controls.contact_info.value?.trim() ?? '';
    if (!name || !contactInfo) {
      if (!name) this.customerForm.controls.name.setErrors({ required: true });
      if (!contactInfo) this.customerForm.controls.contact_info.setErrors({ required: true });
      return;
    }

    this.isSavingCustomer.set(true);
    this.customerService.save({ ID: 0, name, contact_info: contactInfo }).subscribe({
      next: customer => {
        this.customers.update(customers => [...customers, customer]);
        this.builderForm.patchValue({ customer_id: customer.ID });
        this.selectedCustomerId.set(customer.ID);
        this.isSavingCustomer.set(false);
        this.isCustomerFormOpen.set(false);
        this.customerForm.reset();
        this.snackBar.showSnackBar(`Cliente "${customer.name}" agregado`, 'success-snackbar', 2500, 'end', 'top');
      },
      error: err => {
        this.isSavingCustomer.set(false);
        const message = err?.error?.error || 'No se pudo agregar el cliente';
        this.snackBar.showSnackBar(message, 'error-snackbar', 3500, 'end', 'top');
      }
    });
  }

  confirmSale(): void {
    const customerId = this.selectedCustomerId();
    const paymentMethod = this.builderForm.get('payment_method')?.value || 'cash';
    const items = this.cartItems();

    if (items.length === 0) {
      this.snackBar.showSnackBar('El ticket de venta está vacío', 'error-snackbar', 2500, 'end', 'top');
      return;
    }

    this.isSubmitting.set(true);

    const payload: CreateSellRequest = {
      payment_method: paymentMethod,
      items: items.map(item => ({
        product_id: item.product_id,
        quantity: item.quantity,
        price: item.unit_price
      }))
    };
    if (customerId !== null) {
      payload.customer_id = customerId;
    }

    this.sellService.create(payload).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.isSaved.set(true);
        this.notificationService.fetchNotifications();
        this.snackBar.showSnackBar('Venta finalizada y stock actualizado', 'success-snackbar', 3500, 'end', 'top');
        this.router.navigate(['/sells']);
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.notificationService.fetchNotifications();
        const errorMsg = err?.error?.error || 'Error al procesar la venta. Verifique el stock disponible.';
        this.snackBar.showSnackBar(errorMsg, 'error-snackbar', 4000, 'end', 'top');
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/sells']);
  }
}
