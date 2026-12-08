import { lazy, Suspense } from 'react'
import { Link, Navigate, Route, Routes, useParams } from 'react-router-dom'
import SiteLayout from '../../widgets/SiteLayout'
import { EmptyState, Spinner, textLink } from '../../shared/ui/primitives'
import { Page } from '../../shared/ui/page'
import ProtectedRoute, { GuestRoute } from './ProtectedRoute'

const Home = lazy(() => import('../../pages/home/HomePage'))
const Login = lazy(() => import('../../pages/auth/LoginPage'))
const Register = lazy(() => import('../../pages/auth/RegisterPage'))
const Catalog = lazy(() => import('../../pages/catalog/CatalogPage'))
const Product = lazy(() => import('../../pages/product/ProductPage'))
const Profile = lazy(() => import('../../pages/account/ProfilePage'))
const Addresses = lazy(() => import('../../pages/account/AddressesPage'))
const AddressNew = lazy(() =>
  import('../../pages/account/AddressesPage').then(({ AddressNewPage }) => ({
    default: AddressNewPage,
  })),
)
const AddressDetails = lazy(() =>
  import('../../pages/account/AddressesPage').then(({ AddressDetailsPage }) => ({
    default: AddressDetailsPage,
  })),
)
const Cart = lazy(() => import('../../pages/cart/CartPage'))
const Checkout = lazy(() => import('../../pages/cart/CheckoutPage'))
const Orders = lazy(() => import('../../pages/orders/OrdersPage'))
const Order = lazy(() => import('../../pages/orders/OrderDetailsPage'))
const AdminLayout = lazy(() => import('../../pages/admin/AdminLayout'))
const AdminCategories = lazy(() => import('../../pages/admin/AdminCategoriesPage'))
const AdminProducts = lazy(() => import('../../pages/admin/AdminProductsPage'))
const AdminEditor = lazy(() => import('../../pages/admin/AdminProductEditor'))

function LegacyProduct() {
  const { id } = useParams()
  return <Navigate to={`/products/${encodeURIComponent(id ?? '')}`} replace />
}
export default function AppRouter() {
  return (
    <Suspense
      fallback={
        <div className="p-5">
          <Spinner />
        </div>
      }
    >
      <Routes>
        <Route element={<GuestRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>
        <Route element={<SiteLayout />}>
          <Route index element={<Home />} />
          <Route path="/catalog" element={<Catalog />} />
          <Route path="/product/:id" element={<LegacyProduct />} />
          <Route path="/products/:id" element={<Product />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/profile" element={<Profile />} />
            <Route path="/profile/addresses" element={<Addresses />} />
            <Route path="/profile/addresses/new" element={<AddressNew />} />
            <Route path="/profile/addresses/:id" element={<AddressDetails />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/orders/:id" element={<Order />} />
          </Route>
          <Route element={<ProtectedRoute admin />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Navigate to="/admin/orders" replace />} />
              <Route path="categories" element={<AdminCategories />} />
              <Route path="products" element={<AdminProducts />} />
              <Route path="products/new" element={<AdminEditor />} />
              <Route path="products/:id/edit" element={<AdminEditor edit />} />
              <Route path="orders" element={<Orders admin />} />
              <Route path="orders/:id" element={<Order admin />} />
            </Route>
          </Route>
          <Route
            path="*"
            element={
              <Page title="Страница не найдена">
                <EmptyState
                  title="Ошибка 404"
                  action={
                    <Link to="/" className={textLink}>
                      На главную
                    </Link>
                  }
                />
              </Page>
            }
          />
        </Route>
      </Routes>
    </Suspense>
  )
}
