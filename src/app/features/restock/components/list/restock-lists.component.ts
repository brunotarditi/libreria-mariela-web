import { CommonModule } from '@angular/common';
import { Component, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormGroupDirective, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';

import { PAYMENT_METHODS } from '@core/constants/constants';
import { ProductData } from '@features/product/model/product';
import { ProductService } from '@features/product/service/product.service';
import { Supplier } from '@features/supplier/model/supplier';
import { SupplierService } from '@features/supplier/services/supplier.service';
import { BreadcrumbComponent, BreadcrumbItem } from '@shared/components/breadcrumb/breadcrumb.component';
import { DialogFormComponent } from '@shared/components/dialog/form/dialog-form.component';
import { DialogWarningComponent } from '@shared/components/dialog/warning/dialog-warning.component';
import { TitleComponent } from '@shared/components/title/title.component';
import { PencilLoaderComponent } from '@shared/components/pencil-loader/pencil-loader.component';
import { FieldControlConfig } from '@shared/models/dialog';
import { SnackBarService } from '@shared/services/snackbar.service';
import { extractApiError } from '@shared/utils/error.utils';
import {
  ConvertRestockToPurchaseRequest,
  LowStockProduct,
  RestockItem,
  RestockItemRequest,
  RestockList
} from '../../models/restock';
import { RestockService } from '../../services/restock.service';

@Component({
  selector: 'app-restock-lists',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatCardModule,
    PencilLoaderComponent,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatTooltipModule,
    BreadcrumbComponent,
    TitleComponent
  ],
  templateUrl: './restock-lists.component.html',
  styleUrls: ['./restock-lists.component.css']
})
export class RestockListsComponent implements OnInit {
  @ViewChild(FormGroupDirective) private formDirective!: FormGroupDirective;

  private readonly fb = inject(FormBuilder);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(SnackBarService);
  private readonly restockService = inject(RestockService);
  private readonly productService = inject(ProductService);
  private readonly supplierService = inject(SupplierService);

  readonly lists = signal<RestockList[]>([]);
  readonly selectedList = signal<RestockList | null>(null);
  readonly products = signal<ProductData[]>([]);
  readonly suppliers = signal<Supplier[]>([]);
  readonly filterStatus = signal<'open' | 'completed'>('open');
  readonly isLoading = signal(true);
  readonly isCreating = signal(false);
  readonly isSaving = signal(false);
  readonly isLoadingLowStock = signal(false);
  readonly isConverting = signal(false);
  readonly deletingId = signal<number | null>(null);

  readonly form = this.fb.group({
    title: ['', [Validators.maxLength(100)]],
    supplier_id: [null as number | null],
    item_source: ['catalog'],
    product_id: [null as number | null],
    free_text: [''],
    quantity: [1, [Validators.required, Validators.min(1)]],
    estimated_cost: [0, [Validators.required, Validators.min(0)]]
  });

  readonly paymentMethods = PAYMENT_METHODS;

  readonly selectedItems = computed(() => this.selectedList()?.items || []);
  readonly checkedCount = computed(() => this.selectedItems().filter(item => this.isChecked(item)).length);
  readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Dashboard', route: '/dashboard' },
    { label: 'Lista de reposición' }
  ];

  ngOnInit(): void {
    this.loadLists();
    this.productService.getAll().subscribe({
      next: products => this.products.set(products || []),
      error: err => {
        this.showError(err, 'No se pudieron cargar los productos');
      }
    });
    this.supplierService.getAll().subscribe({
      next: suppliers => this.suppliers.set(suppliers || []),
      error: err => {
        this.showError(err, 'No se pudieron cargar los proveedores');
      }
    });
  }

  loadLists(): void {
    this.isLoading.set(true);
    this.restockService.getAll(this.filterStatus()).subscribe({
      next: lists => {
        const loaded = lists || [];
        this.lists.set(loaded);
        const selectedId = this.listId(this.selectedList() || {});
        const selected = loaded.find(list => this.listId(list) === selectedId) || loaded[0] || null;
        this.selectedList.set(selected);
        this.isLoading.set(false);
      },
      error: err => {
        this.isLoading.set(false);
        this.showError(err, 'No se pudieron cargar las listas de reposición');
      }
    });
  }

  setFilter(status: 'open' | 'completed'): void {
    if (this.filterStatus() === status) return;
    this.filterStatus.set(status);
    this.selectedList.set(null);
    this.loadLists();
  }

  startCreating(): void {
    this.selectedList.set(null);
    this.isCreating.set(true);
    this.formDirective?.resetForm(this.emptyFormValue());
  }

  cancelCreating(): void {
    this.isCreating.set(false);
    this.formDirective?.resetForm(this.emptyFormValue());
  }

  selectList(list: RestockList): void {
    this.isCreating.set(false);
    this.selectedList.set(list);
    this.formDirective?.resetForm(this.emptyFormValue());
    const id = this.listId(list);
    if (!id) return;
    this.restockService.getById(id).subscribe({
      next: refreshed => this.setSelectedList(refreshed),
      error: err => {
        this.showError(err, 'No se pudo cargar el detalle de la lista');
      }
    });
  }

  submitForm(): void {
    if (this.isCreating()) {
      this.createList();
      return;
    }
    this.addItem();
  }

  createList(): void {
    const title = this.form.controls.title.value?.trim();
    if (!title) {
      this.form.controls.title.setErrors({ required: true });
      this.form.controls.title.markAsTouched();
      return;
    }
    if (this.isSaving()) return;

    this.isSaving.set(true);
    this.restockService.create({
      title,
      supplier_id: this.form.controls.supplier_id.value || undefined
    }).subscribe({
      next: list => {
        this.isSaving.set(false);
        this.isCreating.set(false);
        this.formDirective.resetForm(this.emptyFormValue());
        this.setSelectedList(list);
        this.filterStatus.set('open');
        this.snackBar.showSnackBar('Lista de reposición creada', 'success-snackbar', 3000, 'end', 'top');
        this.loadLists();
      },
      error: err => {
        this.isSaving.set(false);
        this.showError(err, 'No se pudo crear la lista');
      }
    });
  }

  addItem(): void {
    const list = this.selectedList();
    const listId = this.listId(list || {});
    if (!list || !listId || this.isSaving()) return;

    const values = this.form.getRawValue();
    const quantity = Number(values.quantity);
    const estimatedCost = Number(values.estimated_cost);
    if (!Number.isInteger(quantity) || quantity < 1 || !Number.isFinite(estimatedCost) || estimatedCost < 0) {
      this.form.markAllAsTouched();
      return;
    }

    let item: RestockItemRequest;
    if (values.item_source === 'catalog') {
      const product = this.products().find(candidate => candidate.id === values.product_id);
      if (!product) {
        this.form.controls.product_id.markAsTouched();
        return;
      }
      item = { product_id: product.id, quantity, estimated_cost: estimatedCost, checked: false };
    } else {
      const name = values.free_text?.trim();
      if (!name) {
        this.form.controls.free_text.markAsTouched();
        return;
      }
      item = { custom_name: name, quantity, estimated_cost: estimatedCost, checked: false };
    }

    const items = [...(list.items || []).map(existing => this.toItemRequest(existing)), item];
    this.isSaving.set(true);
    this.restockService.update(listId, this.listUpdateRequest(list, items)).subscribe({
      next: updated => {
        this.isSaving.set(false);
        this.formDirective.resetForm(this.emptyFormValue());
        this.setSelectedList(updated);
        this.updateList(updated);
        this.snackBar.showSnackBar('Ítem agregado a la lista', 'success-snackbar', 2500, 'end', 'top');
      },
      error: err => {
        this.isSaving.set(false);
        this.showError(err, 'No se pudo agregar el ítem');
      }
    });
  }

  addLowStock(): void {
    const list = this.selectedList();
    const listId = this.listId(list || {});
    if (!list || !listId || this.isLoadingLowStock() || this.isSaving()) return;

    this.isLoadingLowStock.set(true);
    this.restockService.getLowStock().subscribe({
      next: lowStock => {
        const existingIds = new Set((list.items || []).map(item => item.product_id).filter((id): id is number => id !== undefined));
        const missing = (lowStock || [])
          .map(product => this.toLowStockItem(product, existingIds))
          .filter((item): item is RestockItemRequest => item !== null);
        if (missing.length === 0) {
          this.isLoadingLowStock.set(false);
          this.snackBar.showSnackBar('No hay productos nuevos con stock bajo para agregar', 'info-snackbar', 3000, 'end', 'top');
          return;
        }

        this.isSaving.set(true);
        const items = [...(list.items || []).map(existing => this.toItemRequest(existing)), ...missing];
        this.restockService.update(listId, this.listUpdateRequest(list, items)).subscribe({
          next: updated => {
            this.isSaving.set(false);
            this.isLoadingLowStock.set(false);
            this.setSelectedList(updated);
            this.updateList(updated);
            this.snackBar.showSnackBar(`${missing.length} productos agregados por stock bajo`, 'success-snackbar', 3000, 'end', 'top');
          },
          error: err => {
            this.isSaving.set(false);
            this.isLoadingLowStock.set(false);
            this.showError(err, 'No se pudieron agregar los productos con stock bajo');
          }
        });
      },
      error: err => {
        this.isLoadingLowStock.set(false);
        this.showError(err, 'No se pudo consultar el stock bajo');
      }
    });
  }

  toggleItem(item: RestockItem, checked: boolean): void {
    const list = this.selectedList();
    const listId = this.listId(list || {});
    const itemId = this.itemId(item);
    if (!list || !listId || !itemId || this.isSaving()) return;

    this.restockService.toggleItem(listId, itemId, { checked }).subscribe({
      next: updated => {
        this.setSelectedList(updated);
        this.updateList(updated);
      },
      error: err => {
        this.showError(err, 'No se pudo actualizar el ítem');
      }
    });
  }

  updateItem(item: RestockItem, field: 'quantity' | 'estimated_cost', rawValue: string): void {
    const list = this.selectedList();
    const listId = this.listId(list || {});
    if (!list || !listId || this.isSaving()) return;

    const value = Number(rawValue);
    if (!Number.isFinite(value) || (field === 'quantity' && (!Number.isInteger(value) || value < 1)) ||
        (field === 'estimated_cost' && value < 0)) {
      this.snackBar.showSnackBar(field === 'quantity' ? 'La cantidad debe ser un entero mayor que 0' : 'El costo no puede ser negativo', 'error-snackbar', 3000, 'end', 'top');
      return;
    }

    const items = (list.items || []).map(existing => {
      const next = this.toItemRequest(existing);
      if (this.itemId(existing) === this.itemId(item)) next[field] = value;
      return next;
    });
    this.isSaving.set(true);
    this.restockService.update(listId, this.listUpdateRequest(list, items)).subscribe({
      next: updated => {
        this.isSaving.set(false);
        this.setSelectedList(updated);
        this.updateList(updated);
      },
      error: err => {
        this.isSaving.set(false);
        this.showError(err, 'No se pudo guardar el cambio del ítem');
      }
    });
  }

  removeItem(item: RestockItem): void {
    const list = this.selectedList();
    const listId = this.listId(list || {});
    if (!list || !listId || this.isSaving()) return;

    const items = (list.items || [])
      .filter(existing => this.itemId(existing) !== this.itemId(item))
      .map(existing => this.toItemRequest(existing));
    this.isSaving.set(true);
    this.restockService.update(listId, this.listUpdateRequest(list, items)).subscribe({
      next: updated => {
        this.isSaving.set(false);
        this.setSelectedList(updated);
        this.updateList(updated);
        this.snackBar.showSnackBar('Ítem quitado de la lista', 'success-snackbar', 2500, 'end', 'top');
      },
      error: err => {
        this.isSaving.set(false);
        this.showError(err, 'No se pudo quitar el ítem');
      }
    });
  }

  convertToPurchase(): void {
    const list = this.selectedList();
    const listId = this.listId(list || {});
    if (!list || !listId || this.checkedCount() === 0 || this.isConverting()) return;

    const selected = list.items.filter(item => this.isChecked(item));
    const textItems = selected.filter(item => !item.product_id);
    const catalogCount = selected.length - textItems.length;
    const startConversion = (supplierId: number, paymentMethod: string): void => {
      const request: ConvertRestockToPurchaseRequest = {
        supplier_id: supplierId,
        payment_method: paymentMethod
      };
      this.isConverting.set(true);
      this.restockService.convertToPurchase(listId, request).subscribe({
        next: result => {
          this.isConverting.set(false);
          const completed = result.restock_list || { ...list, status: 'completed' };
          this.setSelectedList(completed);
          this.updateList(completed);
          this.filterStatus.set('completed');
          const omitted = result.skipped_custom_items_count ?? textItems.length;
          const converted = result.purchase?.items?.length ?? catalogCount;
          const purchaseId = result.purchase?.ID ?? result.purchase?.id;
          const summary = `Compra creada con ${converted} productos${purchaseId ? ` (#${purchaseId})` : ''}.`;
          const omission = omitted > 0 ? ` Se omitieron ${omitted} ítems de texto libre.` : '';
          this.snackBar.showSnackBar(summary + omission, 'success-snackbar', 5000, 'end', 'top');
          this.loadLists();
        },
        error: err => {
          this.isConverting.set(false);
          this.showError(err, 'No se pudo convertir la lista en compra');
        }
      });
    };

    const supplierId = list.supplier_id || list.supplier?.ID;
    if (supplierId) {
      this.openPaymentDialog(startConversion, supplierId);
    } else {
      this.openSupplierAndPaymentDialog(startConversion);
    }
  }

  deleteList(): void {
    const list = this.selectedList();
    const id = this.listId(list || {});
    if (!list || !id) return;

    const dialogRef = this.dialog.open(DialogWarningComponent, {
      width: '450px',
      data: {
        title: 'Eliminar lista',
        message: `¿Eliminar la lista "${list.title}"? Esta acción no se puede deshacer.`,
        confirmText: 'Eliminar lista',
        cancelText: 'Cancelar',
        isDestructive: true
      }
    });

    dialogRef.afterClosed().subscribe(confirmed => {
      if (confirmed !== 'confirm') return;
      this.deletingId.set(id);
      this.restockService.delete(id).subscribe({
        next: () => {
          this.deletingId.set(null);
          this.selectedList.set(null);
          this.lists.update(lists => lists.filter(candidate => this.listId(candidate) !== id));
          this.snackBar.showSnackBar('Lista eliminada', 'success-snackbar', 3000, 'end', 'top');
        },
        error: err => {
          this.deletingId.set(null);
          this.showError(err, 'No se pudo eliminar la lista');
        }
      });
    });
  }

  listId(list: Partial<RestockList>): number | undefined {
    return list.id || list.ID;
  }

  itemId(item: RestockItem): number | undefined {
    return item.id || item.ID;
  }

  isChecked(item: RestockItem): boolean {
    return item.checked ?? item.is_checked ?? false;
  }

  itemName(item: RestockItem): string {
    return item.product?.name || item.custom_name || 'Ítem sin nombre';
  }

  supplierName(list: RestockList): string {
    return list.supplier?.name || this.suppliers().find(supplier => supplier.ID === list.supplier_id)?.name || 'Sin proveedor';
  }

  private emptyFormValue() {
    return {
      title: '',
      supplier_id: null,
      item_source: 'catalog',
      product_id: null,
      free_text: '',
      quantity: 1,
      estimated_cost: 0
    };
  }

  private toItemRequest(item: RestockItem): RestockItemRequest {
    return {
      id: this.itemId(item),
      product_id: item.product_id,
      custom_name: item.custom_name,
      quantity: item.quantity,
      estimated_cost: item.estimated_cost,
      checked: this.isChecked(item)
    };
  }

  private toLowStockItem(item: LowStockProduct, existingIds: Set<number>): RestockItemRequest | null {
    const productId = item.product_id || item.product?.id || item.id || item.ID;
    if (!productId || existingIds.has(productId)) return null;
    existingIds.add(productId);
    const quantity = item.suggested_quantity ?? item.quantity_to_restock ??
      (item.min_stock !== undefined ? Math.max(1, item.min_stock - (item.current_stock || 0)) :
        item.minimum_stock !== undefined ? Math.max(1, item.minimum_stock - (item.current_stock || 0)) : 1);
    return {
      product_id: productId,
      quantity,
      estimated_cost: item.estimated_cost ?? 0,
      checked: false
    };
  }

  private listUpdateRequest(list: RestockList, items: RestockItemRequest[]) {
    return {
      title: list.title,
      supplier_id: list.supplier_id,
      items
    };
  }

  private setSelectedList(list: RestockList): void {
    this.selectedList.set({ ...list, items: list.items || [] });
  }

  private updateList(list: RestockList): void {
    const id = this.listId(list);
    this.lists.update(lists => {
      const index = lists.findIndex(candidate => this.listId(candidate) === id);
      if (index < 0) return lists;
      return lists.map(candidate => this.listId(candidate) === id ? list : candidate);
    });
  }

  private openPaymentDialog(onSubmit: (supplierId: number, paymentMethod: string) => void, supplierId: number): void {
    this.openConversionDialog(onSubmit, supplierId, false);
  }

  private openSupplierAndPaymentDialog(onSubmit: (supplierId: number, paymentMethod: string) => void): void {
    if (this.suppliers().length === 0) {
      this.snackBar.showSnackBar('Necesitás cargar un proveedor antes de convertir la lista en compra', 'warning-snackbar', 4000, 'end', 'top');
      return;
    }
    this.openConversionDialog(onSubmit, undefined, true);
  }

  private openConversionDialog(
    onSubmit: (supplierId: number, paymentMethod: string) => void,
    supplierId: number | undefined,
    askSupplier: boolean
  ): void {
    const fields: FieldControlConfig[] = [];
    if (askSupplier) {
      fields.push({
        name: 'supplier_id',
        label: 'Proveedor',
        type: 'select',
        options: this.suppliers().map(supplier => ({
          id: supplier.ID,
          value: String(supplier.ID),
          text: supplier.name
        })),
        validators: [Validators.required]
      });
    }
    fields.push({
      name: 'payment_method',
      label: 'Forma de pago',
      type: 'select',
      options: this.paymentMethods.map((method, index) => ({
        id: index,
        value: method.value,
        text: method.label
      })),
      validators: [Validators.required]
    });

    const dialogRef = this.dialog.open(DialogFormComponent, {
      width: '420px',
      data: { title: 'Convertir en compra', fields }
    });
    dialogRef.afterClosed().subscribe(result => {
      if (!result) return;
      const selectedSupplier = supplierId || Number(result.supplier_id);
      const paymentMethod = this.paymentMethods[Number(result.payment_method)]?.value;
      if (!selectedSupplier || !paymentMethod) return;
      onSubmit(selectedSupplier, paymentMethod);
    });
  }

  private showError(err: unknown, fallback: string): void {
    this.snackBar.showSnackBar(extractApiError(err, fallback), 'error-snackbar', 3500, 'end', 'top');
  }
}
