import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { ProductService } from '@features/product/service/product.service';
import { ProductData } from '../../model/product';
import { SnackBarService } from '@shared/services/snackbar.service';
import { CrudTableComponent } from '@shared/components/crud-table/crud-table.component';
import { TableColumn } from '@shared/components/crud-table/crud-table.models';
import { BreadcrumbComponent, BreadcrumbItem } from '@shared/components/breadcrumb/breadcrumb.component';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '@core/services/auth.service';
import { ROLES } from '@core/constants/constants';
import { Router } from '@angular/router';
import { extractApiError } from '@shared/utils/error.utils';

@Component({
  selector: 'app-products',
  templateUrl: './products.component.html',
  styleUrl: './products.component.css',
  standalone: true,
  imports: [CrudTableComponent, BreadcrumbComponent, MatButtonModule, MatIconModule],
})
export class ProductsComponent implements OnInit {
  products = signal<ProductData[]>([]);
  isLoading = signal<boolean>(true);

  breadcrumbs: BreadcrumbItem[] = [
    { label: 'Dashboard', route: '/dashboard' },
    { label: 'Catálogo' },
    { label: 'Productos' }
  ];

  columns: TableColumn<ProductData>[] = [
    { key: 'code', label: 'Código' },
    { key: 'name', label: 'Nombre' },
    { key: 'profit_margin', label: 'Margen de ganancia', format: (row) => `${row.profit_margin} %` },
    { key: 'description', label: 'Descripción' },
    { key: 'brand_name', label: 'Marca' },
    { key: 'category_name', label: 'Categoría' }
  ];

  private productService = inject(ProductService);
  private snackBarService = inject(SnackBarService);
  private authService = inject(AuthService);
  private router = inject(Router);
  readonly canUseAIImport = computed(() => this.authService.hasAnyRole([ROLES.OWNER, ROLES.ADMIN]));

  ngOnInit(): void {
    this.getData();
  }

  getData(): void {
    this.productService.getAll().subscribe({
      next: (res) => {
        this.products.set(res);
        this.isLoading.set(false);
      },
    });
  }

  onDelete(product: ProductData): void {
    this.productService.deleteById(product.id).subscribe({
      next: (res: any) => {
        this.snackBarService.showSnackBar(`${res.message}`, 'success-snackbar', 3000, 'end', 'top');
        this.getData();
      },
    });
  }

  onBulkDelete(items: ProductData[]): void {
    this.isLoading.set(true);
    const ids = items.map(item => item.id);
    this.productService.bulkDelete(ids).subscribe({
      next: (res) => {
        this.snackBarService.showSnackBar(res.message || `Se eliminaron ${res.deleted_count} productos con éxito`, 'success-snackbar', 3000, 'end', 'top');
        this.getData();
      },
      error: (err) => {
        this.snackBarService.showSnackBar(`Error al eliminar productos: ${extractApiError(err, 'Error del servidor')}`, 'error-snackbar', 3000, 'end', 'top');
        this.getData();
      }
    });
  }

  openAIImporter(): void {
    this.router.navigate(['/products/ai-import']);
  }
}
