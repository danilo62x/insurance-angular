import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  // Auth (blank layout) — matched before the layout shells
  { path: 'login', loadComponent: () => import('./pages/public/login.component').then((m) => m.LoginPageComponent) },
  { path: 'registro', loadComponent: () => import('./pages/public/register.component').then((m) => m.RegisterPageComponent) },

  // App (guarded, sidebar layout)
  {
    path: 'app',
    canActivate: [authGuard],
    loadComponent: () => import('./components/layout/app-layout.component').then((m) => m.AppLayoutComponent),
    children: [
      { path: '', pathMatch: 'full', loadComponent: () => import('./pages/app/dashboard.component').then((m) => m.DashboardPageComponent) },
      { path: 'apolices', loadComponent: () => import('./pages/app/policies.component').then((m) => m.PoliciesPageComponent) },
      { path: 'cotacoes', loadComponent: () => import('./pages/app/quotes.component').then((m) => m.QuotesPageComponent) },
      { path: 'sinistros', loadComponent: () => import('./pages/app/claims.component').then((m) => m.ClaimsPageComponent) },
      { path: 'clientes', loadComponent: () => import('./pages/app/clients.component').then((m) => m.ClientsPageComponent) },
      { path: 'financeiro', loadComponent: () => import('./pages/app/finance.component').then((m) => m.FinancePageComponent) },
      { path: 'configuracoes', loadComponent: () => import('./pages/app/settings.component').then((m) => m.SettingsPageComponent) },
    ],
  },

  // Public site (navbar + footer)
  {
    path: '',
    loadComponent: () => import('./components/layout/public-layout.component').then((m) => m.PublicLayoutComponent),
    children: [
      { path: '', pathMatch: 'full', loadComponent: () => import('./pages/public/home.component').then((m) => m.HomePageComponent) },
      { path: 'produtos', loadComponent: () => import('./pages/public/products.component').then((m) => m.ProductsPageComponent) },
      { path: 'produtos/:slug', loadComponent: () => import('./pages/public/product-detail.component').then((m) => m.ProductDetailPageComponent) },
      { path: 'cotacao', loadComponent: () => import('./pages/public/quote.component').then((m) => m.QuotePageComponent) },
      { path: 'sobre', loadComponent: () => import('./pages/public/about.component').then((m) => m.AboutPageComponent) },
      { path: 'contato', loadComponent: () => import('./pages/public/contact.component').then((m) => m.ContactPageComponent) },
    ],
  },

  // 404
  { path: '**', loadComponent: () => import('./pages/app/not-found.component').then((m) => m.NotFoundPageComponent) },
];
