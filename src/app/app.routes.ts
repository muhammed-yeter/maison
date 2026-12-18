import { inject } from '@angular/core';
import { ResolveFn, Routes } from '@angular/router';
import { CatalogService } from './shared/services/catalog/catalog.service';
import { OrderGuard } from './guards/order.guard';
import { AuthGuard } from './guards/auth.guard';
import { HomeComponent } from './pages/home/home.component';

const productTitle: ResolveFn<string> = route =>
  inject(CatalogService).byId(Number(route.paramMap.get('id')))?.name ?? 'Product not found';
const categoryTitle: ResolveFn<string> = route => inject(CatalogService).categoryById(route.paramMap.get('category'))?.name ?? 'Shop';
const collectionTitle: ResolveFn<string> = route => inject(CatalogService).collectionById(route.paramMap.get('id'))?.name ?? 'Collection not found';

const info = (key: string, title: string) => ({
  path: key,
  title,
  data: { pageKey: key },
  loadComponent: () => import('./pages/info/info.component').then(m => m.InfoComponent),
});

export const routes: Routes = [
  { path: '', component: HomeComponent, title: 'Considered clothing for every season' },
  { path: 'home', redirectTo: '', pathMatch: 'full' },

  { path: 'shop', title: 'Shop all clothing', loadComponent: () => import('./pages/shop/shop.component').then(m => m.ShopComponent) },
  { path: 'shop/:category', title: categoryTitle, loadComponent: () => import('./pages/shop/shop.component').then(m => m.ShopComponent) },

  { path: 'product/id/:id', redirectTo: 'product/:id' },
  { path: 'product/:id', title: productTitle, loadComponent: () => import('./pages/product/product.component').then(m => m.ProductComponent) },

  { path: 'collections', title: 'Collections', loadComponent: () => import('./pages/collections/collections.component').then(m => m.CollectionsComponent) },
  { path: 'collections/:id', title: collectionTitle, loadComponent: () => import('./pages/collections/collection-detail/collection-detail.component').then(m => m.CollectionDetailComponent) },

  { path: 'cart', title: 'Your bag', loadComponent: () => import('./pages/basket/basket.component').then(m => m.BasketComponent) },
  { path: 'basket', redirectTo: 'cart' },
  { path: 'checkout', title: 'Checkout', canActivate: [OrderGuard], loadComponent: () => import('./pages/checkout/checkout.component').then(m => m.CheckoutComponent) },
  { path: 'checkout/confirmation', title: 'Order placed', canActivate: [OrderGuard], loadComponent: () => import('./pages/checkout/confirmation/confirmation.component').then(m => m.ConfirmationComponent) },

  { path: 'auth/sign-in', title: 'Sign in', canActivate: [AuthGuard], loadComponent: () => import('./pages/auth/sign-in/sign-in.component').then(m => m.SignInComponent) },
  { path: 'auth/sign-up', title: 'Create an account', canActivate: [AuthGuard], loadComponent: () => import('./pages/auth/sign-up/sign-up.component').then(m => m.SignUpComponent) },
  { path: 'login', redirectTo: 'auth/sign-in' },
  { path: 'register', redirectTo: 'auth/sign-up' },
  { path: 'orders', redirectTo: 'account/orders' },

  {
    path: 'account',
    canActivate: [AuthGuard],
    canActivateChild: [AuthGuard],
    loadComponent: () => import('./pages/account/account-layout/account-layout.component').then(m => m.AccountLayoutComponent),
    children: [
      { path: '', title: 'Your account', loadComponent: () => import('./pages/account/account-page/account-page.component').then(m => m.AccountPageComponent) },
      { path: 'orders', title: 'Orders', loadComponent: () => import('./pages/orders/orders-page/orders-page.component').then(m => m.OrdersPageComponent) },
      { path: 'orders/:number', title: 'Order details', loadComponent: () => import('./pages/orders/order-detail/order-detail.component').then(m => m.OrderDetailComponent) },
      { path: 'addresses', title: 'Addresses', loadComponent: () => import('./pages/address/address-page/address-page.component').then(m => m.AddressPageComponent) },
      { path: 'addresses/new', title: 'Add an address', loadComponent: () => import('./pages/address/create-address/create-address.component').then(m => m.CreateAddressComponent) },
      { path: 'addresses/:id', title: 'Edit address', loadComponent: () => import('./pages/address/create-address/create-address.component').then(m => m.CreateAddressComponent) },
      { path: 'inbox', title: 'Inbox', loadComponent: () => import('./pages/inbox/inbox-page/inbox-page.component').then(m => m.InboxPageComponent) },
      { path: 'inbox/messages/:id', title: 'Message', loadComponent: () => import('./pages/inbox/message-thread/message-thread.component').then(m => m.MessageThreadComponent) },
      { path: 'profile', title: 'Details & preferences', loadComponent: () => import('./pages/account/my-profile/my-profile.component').then(m => m.MyProfileComponent) },
    ],
  },
  { path: 'wishlist', title: 'Wishlist', loadComponent: () => import('./pages/wishlist/wishlist.component').then(m => m.WishlistComponent) },
  { path: 'size-guide', title: 'Size guide', loadComponent: () => import('./pages/size-guide/size-guide.component').then(m => m.SizeGuideComponent) },
  { path: 'contact', title: 'Contact us', loadComponent: () => import('./pages/contact/contact.component').then(m => m.ContactComponent) },

  info('about', 'Our story'),
  info('delivery-returns', 'Delivery & returns'),
  info('faq', 'FAQ'),
  info('privacy', 'Privacy policy'),
  info('terms', 'Terms of sale'),

  { path: '**', title: 'Page not found', loadComponent: () => import('./pages/not-found/not-found.component').then(m => m.NotFoundComponent) },
];
