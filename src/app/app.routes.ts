import { Routes } from '@angular/router';
import { authGuard } from '@core/guards/auth.guard';
import { roleGuard } from '@core/guards/role.guard';
import { guestGuard } from '@core/guards/guest.guard';
import { pendingChangesGuard } from '@core/guards/pending-changes.guard';
import { ALLOWED_ROLES, ROLES } from '@core/constants/constants';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'dashboard',
    pathMatch: 'full'
  },
  {
    path: 'home',
    loadComponent: () => import('./features/home/home.component').then(c => c.HomeComponent),
  },
  {
    path: '',
    loadComponent: () => import('./core/layout/layout/layout.component').then(c => c.LayoutComponent),
    children: [
      {
        path: 'dashboard',
        loadComponent: () => import('./features/dashboard/components/dashboard.component').then(c => c.DashboardComponent),
        canActivate: [authGuard, roleGuard],
        data: { roles: ALLOWED_ROLES }
      },
      {
        path: 'brands',
        loadComponent: () => import('./features/brand/components/list/brands.component').then(c => c.BrandsComponent),
        canActivate: [authGuard, roleGuard],
        data: { roles: ALLOWED_ROLES }
      },
      {
        path: 'brands/detail/:id',
        loadComponent: () => import('./features/brand/components/detail/brand.component').then(c => c.BrandComponent),
        canActivate: [authGuard, roleGuard],
        canDeactivate: [pendingChangesGuard],
        data: { roles: [ROLES.OWNER, ROLES.ADMIN]  }
      },
      {
        path: 'categories',
        loadComponent: () => import('./features/category/components/list/categories.component').then(c => c.CategoriesComponent),
        canActivate: [authGuard, roleGuard],
        data: { roles: ALLOWED_ROLES }
      },
      {
        path: 'categories/detail/:id',
        loadComponent: () => import('./features/category/components/detail/category.component').then(c => c.CategoryComponent),
        canActivate: [authGuard, roleGuard],
        canDeactivate: [pendingChangesGuard],
        data: { roles: ALLOWED_ROLES }
      },
      {
        path: 'products',
        loadComponent: () => import('./features/product/components/list/products.component').then(c => c.ProductsComponent),
        canActivate: [authGuard, roleGuard],
        data: { roles: ALLOWED_ROLES }
      },
      {
        path: 'products/ai-import',
        loadComponent: () => import('./features/product/components/ai-import/product-ai-import.component').then(c => c.ProductAIImportComponent),
        canActivate: [authGuard, roleGuard],
        data: { roles: [ROLES.OWNER, ROLES.ADMIN] }
      },
      {
        path: 'products/detail/:id',
        loadComponent: () => import('./features/product/components/detail/product.component').then(c => c.ProductComponent),
        canActivate: [authGuard, roleGuard],
        canDeactivate: [pendingChangesGuard],
        data: { roles: [ROLES.OWNER, ROLES.ADMIN] }
      },
      {
        path: 'prices',
        loadComponent: () => import('./features/price-list/components/list/price-list.component').then(c => c.PriceListComponent),
        canActivate: [authGuard, roleGuard],
        data: { roles: [ROLES.OWNER, ROLES.ADMIN] }
      },
      {
        path: 'suppliers',
        loadComponent: () => import('./features/supplier/components/list/suppliers.component').then(c => c.SuppliersComponent),
        canActivate: [authGuard, roleGuard],
        data: { roles: ALLOWED_ROLES }
      },
      {
        path: 'suppliers/detail/:id',
        loadComponent: () => import('./features/supplier/components/detail/supplier.component').then(c => c.SupplierComponent),
        canActivate: [authGuard, roleGuard],
        canDeactivate: [pendingChangesGuard],
        data: { roles: [ROLES.OWNER, ROLES.ADMIN] }
      },
      {
        path: 'customers',
        loadComponent: () => import('./features/customer/components/list/customers.component').then(c => c.CustomersComponent),
        canActivate: [authGuard, roleGuard],
        data: { roles: ALLOWED_ROLES }
      },
      {
        path: 'customers/detail/:id',
        loadComponent: () => import('./features/customer/components/detail/customer.component').then(c => c.CustomerComponent),
        canActivate: [authGuard, roleGuard],
        canDeactivate: [pendingChangesGuard],
        data: { roles: [ROLES.OWNER, ROLES.ADMIN] }
      },
      {
        path: 'budgets',
        loadComponent: () => import('./features/budget/components/list/budgets.component').then(c => c.BudgetsComponent),
        canActivate: [authGuard, roleGuard],
        data: { roles: ALLOWED_ROLES }
      },
      {
        path: 'budgets/create',
        loadComponent: () => import('./features/budget/components/create/budget-create.component').then(c => c.BudgetCreateComponent),
        canActivate: [authGuard, roleGuard],
        canDeactivate: [pendingChangesGuard],
        data: { roles: [ROLES.OWNER, ROLES.ADMIN] }
      },
      {
        path: 'sells',
        loadComponent: () => import('./features/sell/components/list/sells.component').then(c => c.SellsComponent),
        canActivate: [authGuard, roleGuard],
        data: { roles: ALLOWED_ROLES }
      },
      {
        path: 'sells/create',
        loadComponent: () => import('./features/sell/components/create/sell-create.component').then(c => c.SellCreateComponent),
        canActivate: [authGuard, roleGuard],
        canDeactivate: [pendingChangesGuard],
        data: { roles: [ROLES.OWNER, ROLES.ADMIN] }
      },
      {
        path: 'purchases',
        loadComponent: () => import('./features/purchase/components/list/purchases.component').then(c => c.PurchasesComponent),
        canActivate: [authGuard, roleGuard],
        data: { roles: [ROLES.OWNER, ROLES.ADMIN] }
      },
      {
        path: 'restock',
        loadComponent: () => import('./features/restock/components/list/restock-lists.component').then(c => c.RestockListsComponent),
        canActivate: [authGuard, roleGuard],
        data: { roles: [ROLES.OWNER, ROLES.ADMIN] }
      },
      {
        path: 'profile',
        loadComponent: () => import('./features/profile/components/profile.component').then(c => c.ProfileComponent),
        canActivate: [authGuard]
      },
      {
        path: 'settings',
        loadComponent: () => import('./features/settings/components/settings.component').then(c => c.SettingsComponent),
        canActivate: [authGuard, roleGuard],
        data: { roles: [ROLES.OWNER, ROLES.ADMIN] }
      },
    ]
  },
  {
    path: 'auth',
    loadComponent: () => import('./core/auth/auth.component').then(c => c.AuthComponent),
    children: [
      { path: '', redirectTo: 'login', pathMatch: 'full' },
      {
        path: 'login',
        loadComponent: () => import('./core/auth/login/login.component').then(c => c.LoginComponent),
        canActivate: [guestGuard],
      },
      {
        path: 'callback',
        loadComponent: () => import('./core/auth/callback/auth-callback.component').then(c => c.AuthCallbackComponent),
      }
    ]
  },
  {
    path: '404',
    loadComponent: () => import('./features/not-found/not-found.component').then(c => c.NotFoundComponent),
  },
  {
    path: '**',
    redirectTo: '404',
  },
];
