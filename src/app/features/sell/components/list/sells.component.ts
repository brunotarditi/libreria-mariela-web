import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { MatDialog } from '@angular/material/dialog';

import { TitleComponent } from '@shared/components/title/title.component';
import { BreadcrumbComponent, BreadcrumbItem } from '@shared/components/breadcrumb/breadcrumb.component';
import { DialogWarningComponent } from '@shared/components/dialog/warning/dialog-warning.component';
import { SnackBarService } from '@shared/services/snackbar.service';

import { SellService } from '../../services/sell.service';
import { Sell } from '../../models/sell';

@Component({
  selector: 'app-sells',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatInputModule,
    MatFormFieldModule,
    MatTooltipModule,
    MatProgressSpinnerModule,
    MatTableModule,
    TitleComponent,
    BreadcrumbComponent
  ],
  templateUrl: './sells.component.html',
  styleUrls: ['./sells.component.css']
})
export class SellsComponent implements OnInit {
  private readonly sellService = inject(SellService);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(SnackBarService);

  readonly sells = signal<Sell[]>([]);
  readonly isLoading = signal<boolean>(true);
  readonly isDeleting = signal<number | null>(null);
  readonly searchTerm = signal<string>('');

  readonly displayedColumns: string[] = [
    'id',
    'created_at',
    'customer',
    'product',
    'payment_method',
    'quantity',
    'total',
    'actions'
  ];

  readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Dashboard', route: '/dashboard' },
    { label: 'Ventas' }
  ];

  private readonly paymentLabels: Record<string, string> = {
    cash: 'Efectivo',
    transfer: 'Transferencia',
    mercadopago: 'Mercado Pago',
    card: 'Tarjeta'
  };

  readonly filteredSells = computed(() => {
    const term = this.searchTerm().toLowerCase().trim();
    const list = this.sells();
    if (!term) return list;

    return list.filter(sell => {
      const idMatch = String(sell.id || sell.ID || '').includes(term);
      const customerMatch = (sell.customer?.name || 'consumidor final').toLowerCase().includes(term);
      const itemMatch = (sell.items || []).some(item =>
        (item.product?.name || '').toLowerCase().includes(term) ||
        (item.product?.sku || '').toLowerCase().includes(term) ||
        (item.product?.code || '').toLowerCase().includes(term)
      );
      return idMatch || customerMatch || itemMatch;
    });
  });

  // KPI Metrics computed from current sells
  readonly totalRevenue = computed(() => {
    return this.sells().reduce((acc, curr) => acc + this.sellTotal(curr), 0);
  });

  readonly totalItemsSold = computed(() => {
    return this.sells().reduce((acc, curr) => acc + this.sellUnits(curr), 0);
  });

  readonly totalTransactions = computed(() => {
    return this.sells().length;
  });

  readonly averageTicket = computed(() => {
    const total = this.totalRevenue();
    const count = this.totalTransactions();
    return count > 0 ? total / count : 0;
  });

  ngOnInit(): void {
    this.loadSells();
  }

  loadSells(): void {
    this.isLoading.set(true);
    this.sellService.getAll().subscribe({
      next: (data) => {
        const sorted = (data || []).sort((a, b) => {
          const dateA = new Date(a.created_at || a.CreatedAt || 0).getTime();
          const dateB = new Date(b.created_at || b.CreatedAt || 0).getTime();
          return dateB - dateA;
        });
        this.sells.set(sorted);
        this.isLoading.set(false);
      },
      error: () => {
        this.snackBar.showSnackBar('Error al cargar el historial de ventas', 'error-snackbar', 3000, 'end', 'top');
        this.isLoading.set(false);
      }
    });
  }

  goToCreate(): void {
    this.router.navigate(['/sells/create']);
  }

  sellUnits(sell: Sell): number {
    return (sell.items || []).reduce((acc, item) => acc + item.quantity, 0);
  }

  sellTotal(sell: Sell): number {
    if (typeof sell.total === 'number' && Number.isFinite(sell.total)) {
      return sell.total;
    }
    return (sell.items || []).reduce((acc, item) => acc + item.price * item.quantity, 0);
  }

  productSummary(sell: Sell): string {
    const items = sell.items || [];
    if (items.length === 0) return 'Sin productos';
    const first = items[0];
    const firstName = first.product?.name || `Producto #${first.product_id}`;
    if (items.length === 1) return firstName;
    return `${firstName} (+${items.length - 1} más)`;
  }

  firstSku(sell: Sell): string | null {
    const items = sell.items || [];
    if (items.length === 1 && items[0].product?.sku) {
      return items[0].product.sku;
    }
    return null;
  }

  paymentMethodLabel(method?: string): string {
    return (method && this.paymentLabels[method]) || 'Efectivo';
  }

  deleteSell(sell: Sell): void {
    const sellId = sell.id || sell.ID;
    if (!sellId) return;

    const units = this.sellUnits(sell);
    const dialogRef = this.dialog.open(DialogWarningComponent, {
      width: '450px',
      data: {
        title: 'Anular venta',
        message: `¿Estás seguro de que deseas anular la venta #${sellId}? Se restaurarán ${units} unidades de stock.`,
        btnConfirm: 'Anular venta',
        btnCancel: 'Cancelar'
      }
    });

    dialogRef.afterClosed().subscribe((confirmed) => {
      if (!confirmed) return;

      this.isDeleting.set(sellId);
      this.sellService.delete(sellId).subscribe({
        next: () => {
          this.sells.update(list => list.filter(s => (s.id || s.ID) !== sellId));
          this.isDeleting.set(null);
          this.snackBar.showSnackBar(`Venta #${sellId} anulada y stock restituido exitosamente`, 'success-snackbar', 3000, 'end', 'top');
        },
        error: (err) => {
          this.isDeleting.set(null);
          const msg = err?.error?.error || 'No se pudo anular la venta';
          this.snackBar.showSnackBar(msg, 'error-snackbar', 3500, 'end', 'top');
        }
      });
    });
  }
}
