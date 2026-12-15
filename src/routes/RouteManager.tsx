// src/routes/RouteManager.tsx

import { useTranslation } from "react-i18next";
import {
  createBrowserRouter,
  createRoutesFromElements,
  Navigate,
  Route,
  RouterProvider,
  Outlet,
} from "react-router-dom";
import AppRoutes from "../AppRoutes";
import { AdminRootRoute } from "./AdminRootRoute";
import { ProtectedRoute } from "./ProtectedRoute";
import { PublicRoute } from "./PublicRoute";
import {
  HomePage,
  NotFoundPage,
  PageLayout,
  RootPage,
  TestPage,
} from "../design/pages";
import { UserPage } from "../modules/user";
import { AnapanaRoute } from "../modules/anapana/pages";
import { PrivacyPolicyPage, TermsPage, VsPage } from "../modules/landing";
import {
  AuthDialog,
  ConfirmEmailPage,
  ForgotPasswordPage,
  ResetPasswordPage,
  SignInPage,
  SignOutPage,
  SignUpPage,
} from "../modules/auth";
import {
  PaymentCancelPage,
  PaymentMobileReturnPage,
  PaymentPage,
  PaymentSuccessPage,
} from "../modules/payment/pages";
import { AiPage } from "../modules/ai/pages";
import {
  ADMIN_ACTIONS,
  ADMIN_RESOURCES,
  ADMIN_VIEW_MODES,
  AdminAnalyticsPage,
  AdminAccessesPage,
  AdminAccessCreatePage,
  AdminAccessEditPage,
  AdminAccessDetailPage,
  AdminFeedbacksPage,
  AdminFeedbackDetailPage,
  AdminLogsPage,
  AdminDiscardedLogsPage,
  AdminLogDetailPage,
  AdminChatMessageEditPage,
  AdminChatMessageDetailPage,
  AdminChatMessagesPage,
  AdminDiscardedChatMessagesPage,
  AdminChatRoomEditPage,
  AdminChatRoomsPage,
  AdminDiscardedChatRoomsPage,
  AdminNotificationsPage,
  AdminNotificationCreatePage,
  AdminNotificationEditPage,
  AdminUserNotificationDetailPage,
  AdminProductCreatePage,
  AdminProductEditPage,
  AdminProductDetailPage,
  AdminDiscardedProductsPage,
  AdminProductsPage,
  AdminPurchasesPage,
  AdminPurchaseDetailPage,
  AdminSubscriptionsPage,
  AdminSubscriptionDetailPage,
  AdminCouponsPage,
  AdminCouponCreatePage,
  AdminCouponEditPage,
  AdminCouponDetailPage,
  AdminUserCouponsPage,
  AdminRoleCreatePage,
  AdminRoleEditPage,
  AdminRoleDetailPage,
  AdminRolesPage,
  AdminDiscardedRolesPage,
  AdminUserCreatePage,
  AdminDiscardedUsersPage,
  AdminUserEditPage,
  AdminUserDetailPage,
  AdminUsersPage,
  AdminAssetsPage,
  AdminDiscardedAssetsPage,
  AdminAssetCreatePage,
  AdminAssetEditPage,
  AdminAssetDetailPage,
  AdminVersionsPage,
  AdminDiscardedVersionsPage,
  AdminVersionCreatePage,
  AdminVersionEditPage,
  AdminVersionDetailPage,
  AdminAiProfilesPage,
  AdminAiProfileCreatePage,
  AdminAiProfileDetailPage,
  AdminAiProfileEditPage,
  AdminAiPricesPage,
  AdminAiPriceCreatePage,
  AdminAiPriceDetailPage,
  AdminAiPriceEditPage,
  AdminAiRunsPage,
  AdminAiRunDetailPage,
  AdminSettingsPage,
  ADMIN_VERSION_TABS,
  NOTIFICATION_ADMIN_TABS,
} from "../modules/admin";
import { AnalyticsPageView } from "./AnalyticsPageView";

const RootRouteShell = () => {
  useTranslation();
  return (
    <>
      <AnalyticsPageView />
      <AuthDialog />
      <Outlet />
    </>
  );
};

const router = createBrowserRouter(
  createRoutesFromElements(
    <Route element={<RootRouteShell />}>
      <Route path={AppRoutes.client.public.ROOT}>
        <Route index element={<RootPage />} />
        <Route
          path={AppRoutes.client.public.ANAPANA}
          element={<AnapanaRoute />}
        />
        <Route
          path={AppRoutes.client.public.PRIVACY_POLICY}
          element={<PrivacyPolicyPage />}
        />
        <Route
          path={AppRoutes.client.public.TERMS_AND_CONDITIONS}
          element={<TermsPage />}
        />
        <Route
          path={AppRoutes.client.public.VS}
          element={<VsPage />}
        />
        <Route
          path="/vs-shipfast"
          element={<Navigate to={AppRoutes.client.public.VS} replace />}
        />
        <Route
          path="/alternatives/shipfast"
          element={<Navigate to={AppRoutes.client.public.VS} replace />}
        />
        <Route
          path={AppRoutes.client.public.PAYMENT_MOBILE_RETURN}
          element={<PaymentMobileReturnPage />}
        />

        {/* Public Routes */}
        <Route element={<PublicRoute />}>
          <Route
            path={AppRoutes.client.public.SIGN_IN}
            element={<SignInPage />}
          />
          <Route
            path={AppRoutes.client.public.SIGN_UP}
            element={<SignUpPage />}
          />
          <Route
            path={AppRoutes.client.public.CONFIRM_EMAIL}
            element={<ConfirmEmailPage />}
          />
          <Route
            path={AppRoutes.client.public.FORGOT_PASSWORD}
            element={<ForgotPasswordPage />}
          />
          <Route
            path={AppRoutes.client.public.RESET_PASSWORD}
            element={<ResetPasswordPage />}
          />
        </Route>

        {/* Sign Out (standalone action route) */}
        <Route
          path={AppRoutes.client.protected.SIGN_OUT}
          element={<SignOutPage />}
        />

        {/* Protected Routes */}
        <Route element={<ProtectedRoute />}>
          <Route
            path={AppRoutes.client.protected.HOME}
            element={<HomePage />}
          />
          <Route
            path={AppRoutes.client.protected.TEST}
            element={<TestPage />}
          />
          <Route
            path={AppRoutes.client.protected.PROFILE}
            element={<UserPage />}
          />
          <Route
            path={AppRoutes.client.protected.PAYMENT}
            element={<PaymentPage />}
          />
          <Route
            path={AppRoutes.client.protected.PAYMENT_SUCCESS}
            element={<PaymentSuccessPage />}
          />
          <Route
            path={AppRoutes.client.protected.PAYMENT_CANCEL}
            element={<PaymentCancelPage />}
          />
          <Route path={AppRoutes.client.protected.AI} element={<AiPage />} />
          <Route
            path={AppRoutes.client.protected.admin.HOME}
            element={<AdminRootRoute />}
          >
            <Route
              path={AppRoutes.client.protected.admin.SETTINGS}
              element={<AdminSettingsPage />}
            />
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.READ}
                resource={ADMIN_RESOURCES.ANALYTICS}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.ANALYTICS}
              element={<AdminAnalyticsPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.READ}
                resource={ADMIN_RESOURCES.USERS}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.USERS}
              element={<AdminUsersPage />}
            />
            <Route
              path={AppRoutes.client.protected.admin.USER_DETAIL}
              element={<AdminUserDetailPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.DELETE}
                resource={ADMIN_RESOURCES.USERS}
                superAdminOnly
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.USERS_RECYCLE_BIN}
              element={<AdminDiscardedUsersPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.CREATE}
                resource={ADMIN_RESOURCES.USERS}
                superAdminOnly
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.USER_CREATE}
              element={<AdminUserCreatePage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.UPDATE}
                resource={ADMIN_RESOURCES.USERS}
                superAdminOnly
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.USER_EDIT}
              element={<AdminUserEditPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.READ}
                resource={ADMIN_RESOURCES.IAM_ROLES}
                superAdminOnly
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.ROLES}
              element={<AdminRolesPage />}
            />
            <Route
              path={AppRoutes.client.protected.admin.ROLE_DETAIL}
              element={<AdminRoleDetailPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.DELETE}
                resource={ADMIN_RESOURCES.IAM_ROLES}
                superAdminOnly
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.ROLES_RECYCLE_BIN}
              element={<AdminDiscardedRolesPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.CREATE}
                resource={ADMIN_RESOURCES.IAM_ROLES}
                superAdminOnly
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.ROLE_CREATE}
              element={<AdminRoleCreatePage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.UPDATE}
                resource={ADMIN_RESOURCES.IAM_ROLES}
                superAdminOnly
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.ROLE_EDIT}
              element={<AdminRoleEditPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.READ}
                resource={ADMIN_RESOURCES.CHAT_ROOMS}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.CHAT_ROOMS}
              element={<AdminChatRoomsPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.DELETE}
                resource={ADMIN_RESOURCES.CHAT_ROOMS}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.CHAT_ROOMS_RECYCLE_BIN}
              element={<AdminDiscardedChatRoomsPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.UPDATE}
                resource={ADMIN_RESOURCES.CHAT_ROOMS}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.CHAT_ROOM_EDIT}
              element={<AdminChatRoomEditPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.READ}
                resource={ADMIN_RESOURCES.CHAT_MESSAGES}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.CHAT_MESSAGES}
              element={<AdminChatMessagesPage />}
            />
            <Route
              path={AppRoutes.client.protected.admin.CHAT_MESSAGE_DETAIL}
              element={<AdminChatMessageDetailPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.DELETE}
                resource={ADMIN_RESOURCES.CHAT_MESSAGES}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.CHAT_MESSAGES_RECYCLE_BIN}
              element={<AdminDiscardedChatMessagesPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.UPDATE}
                resource={ADMIN_RESOURCES.CHAT_MESSAGES}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.CHAT_MESSAGE_EDIT}
              element={<AdminChatMessageEditPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.READ}
                resource={ADMIN_RESOURCES.AI_PROFILES}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.AI_PROFILES}
              element={<AdminAiProfilesPage />}
            />
            <Route
              path={AppRoutes.client.protected.admin.AI_PROFILE_DETAIL}
              element={<AdminAiProfileDetailPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.CREATE}
                resource={ADMIN_RESOURCES.AI_PROFILES}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.AI_PROFILE_CREATE}
              element={<AdminAiProfileCreatePage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.UPDATE}
                resource={ADMIN_RESOURCES.AI_PROFILES}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.AI_PROFILE_EDIT}
              element={<AdminAiProfileEditPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.READ}
                resource={ADMIN_RESOURCES.AI_PRICES}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.AI_PRICES}
              element={<AdminAiPricesPage />}
            />
            <Route
              path={AppRoutes.client.protected.admin.AI_PRICES_RECYCLE_BIN}
              element={<AdminAiPricesPage view={ADMIN_VIEW_MODES.DISCARDED} />}
            />
            <Route
              path={AppRoutes.client.protected.admin.AI_PRICE_DETAIL}
              element={<AdminAiPriceDetailPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.CREATE}
                resource={ADMIN_RESOURCES.AI_PRICES}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.AI_PRICE_CREATE}
              element={<AdminAiPriceCreatePage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.UPDATE}
                resource={ADMIN_RESOURCES.AI_PRICES}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.AI_PRICE_EDIT}
              element={<AdminAiPriceEditPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.READ}
                resource={ADMIN_RESOURCES.AI_RUNS}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.AI_RUNS}
              element={<AdminAiRunsPage />}
            />
            <Route
              path={AppRoutes.client.protected.admin.AI_RUN_DETAIL}
              element={<AdminAiRunDetailPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.READ}
                resource={ADMIN_RESOURCES.NOTIFICATIONS}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.NOTIFICATIONS}
              element={<AdminNotificationsPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.CREATE}
                resource={ADMIN_RESOURCES.NOTIFICATIONS}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.NOTIFICATION_CREATE}
              element={<AdminNotificationCreatePage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.UPDATE}
                resource={ADMIN_RESOURCES.NOTIFICATIONS}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.NOTIFICATION_EDIT}
              element={<AdminNotificationEditPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.READ}
                resource={ADMIN_RESOURCES.USER_NOTIFICATIONS}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.USER_NOTIFICATIONS}
              element={
                <Navigate
                  to={`${AppRoutes.client.protected.admin.NOTIFICATIONS}?tab=${NOTIFICATION_ADMIN_TABS.USER_NOTIFICATIONS}`}
                  replace
                />
              }
            />
            <Route
              path={AppRoutes.client.protected.admin.USER_NOTIFICATION_DETAIL}
              element={<AdminUserNotificationDetailPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.DELETE}
                resource={ADMIN_RESOURCES.USER_NOTIFICATIONS}
              />
            }
          >
            <Route
              path={
                AppRoutes.client.protected.admin.USER_NOTIFICATIONS_RECYCLE_BIN
              }
              element={
                <Navigate
                  to={`${AppRoutes.client.protected.admin.NOTIFICATIONS}?tab=${NOTIFICATION_ADMIN_TABS.USER_NOTIFICATIONS}&view=discarded`}
                  replace
                />
              }
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.READ}
                resource={ADMIN_RESOURCES.PAYMENT_PRODUCTS}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.PRODUCTS}
              element={<AdminProductsPage />}
            />
            <Route
              path={AppRoutes.client.protected.admin.PRODUCT_DETAIL}
              element={<AdminProductDetailPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.DELETE}
                resource={ADMIN_RESOURCES.PAYMENT_PRODUCTS}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.PRODUCTS_RECYCLE_BIN}
              element={<AdminDiscardedProductsPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.CREATE}
                resource={ADMIN_RESOURCES.PAYMENT_PRODUCTS}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.PRODUCT_CREATE}
              element={<AdminProductCreatePage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.UPDATE}
                resource={ADMIN_RESOURCES.PAYMENT_PRODUCTS}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.PRODUCT_EDIT}
              element={<AdminProductEditPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.READ}
                resource={ADMIN_RESOURCES.ACCESSES}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.ACCESSES}
              element={<AdminAccessesPage />}
            />
            <Route
              path={AppRoutes.client.protected.admin.ACCESS_DETAIL}
              element={<AdminAccessDetailPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.READ}
                resource={ADMIN_RESOURCES.PAYMENT_PURCHASES}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.PURCHASES}
              element={<AdminPurchasesPage />}
            />
            <Route
              path={AppRoutes.client.protected.admin.PURCHASE_DETAIL}
              element={<AdminPurchaseDetailPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.READ}
                resource={ADMIN_RESOURCES.PAYMENT_SUBSCRIPTIONS}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.SUBSCRIPTIONS}
              element={<AdminSubscriptionsPage />}
            />
            <Route
              path={AppRoutes.client.protected.admin.SUBSCRIPTION_DETAIL}
              element={<AdminSubscriptionDetailPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.READ}
                resource={ADMIN_RESOURCES.PAYMENT_COUPONS}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.COUPONS}
              element={<AdminCouponsPage />}
            />
            <Route
              path={AppRoutes.client.protected.admin.COUPON_DETAIL}
              element={<AdminCouponDetailPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.CREATE}
                resource={ADMIN_RESOURCES.PAYMENT_COUPONS}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.COUPON_CREATE}
              element={<AdminCouponCreatePage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.UPDATE}
                resource={ADMIN_RESOURCES.PAYMENT_COUPONS}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.COUPON_EDIT}
              element={<AdminCouponEditPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.READ}
                resource={ADMIN_RESOURCES.PAYMENT_USER_COUPONS}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.USER_COUPONS}
              element={<AdminUserCouponsPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.CREATE}
                resource={ADMIN_RESOURCES.ACCESSES}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.ACCESS_CREATE}
              element={<AdminAccessCreatePage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.UPDATE}
                resource={ADMIN_RESOURCES.ACCESSES}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.ACCESS_EDIT}
              element={<AdminAccessEditPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.READ}
                resource={ADMIN_RESOURCES.FEEDBACKS}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.FEEDBACK}
              element={<AdminFeedbacksPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.UPDATE}
                resource={ADMIN_RESOURCES.FEEDBACKS}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.FEEDBACK_DETAIL}
              element={<AdminFeedbackDetailPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.READ}
                resource={ADMIN_RESOURCES.CLIENT_LOGS}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.LOGS}
              element={<AdminLogsPage />}
            />
            <Route
              path={AppRoutes.client.protected.admin.LOG_DETAIL}
              element={<AdminLogDetailPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.DELETE}
                resource={ADMIN_RESOURCES.CLIENT_LOGS}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.LOGS_RECYCLE_BIN}
              element={<AdminDiscardedLogsPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.READ}
                resource={ADMIN_RESOURCES.ASSETS}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.ASSETS}
              element={<AdminAssetsPage />}
            />
            <Route
              path={AppRoutes.client.protected.admin.ASSET_DETAIL}
              element={<AdminAssetDetailPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.DELETE}
                resource={ADMIN_RESOURCES.ASSETS}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.ASSETS_RECYCLE_BIN}
              element={<AdminDiscardedAssetsPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.CREATE}
                resource={ADMIN_RESOURCES.ASSETS}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.ASSET_CREATE}
              element={<AdminAssetCreatePage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.UPDATE}
                resource={ADMIN_RESOURCES.ASSETS}
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.ASSET_EDIT}
              element={<AdminAssetEditPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.READ}
                resource={ADMIN_RESOURCES.CLIENT_VERSIONS}
                superAdminOnly
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.VERSIONS}
              element={<AdminVersionsPage />}
            />
            <Route
              path={AppRoutes.client.protected.admin.VERSION_DETAIL}
              element={<AdminVersionDetailPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.DELETE}
                resource={ADMIN_RESOURCES.CLIENT_VERSIONS}
                superAdminOnly
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.VERSIONS_RECYCLE_BIN}
              element={<AdminDiscardedVersionsPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.CREATE}
                resource={ADMIN_RESOURCES.CLIENT_VERSIONS}
                superAdminOnly
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.VERSION_CREATE}
              element={<AdminVersionCreatePage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.UPDATE}
                resource={ADMIN_RESOURCES.CLIENT_VERSIONS}
                superAdminOnly
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.VERSION_EDIT}
              element={<AdminVersionEditPage />}
            />
          </Route>
          <Route
            element={
              <AdminRootRoute
                action={ADMIN_ACTIONS.READ}
                resource={ADMIN_RESOURCES.CLIENT_USER_VERSIONS}
                superAdminOnly
              />
            }
          >
            <Route
              path={AppRoutes.client.protected.admin.USER_VERSIONS}
              element={
                <Navigate
                  to={`${AppRoutes.client.protected.admin.VERSIONS}?tab=${ADMIN_VERSION_TABS.USER_VERSIONS}`}
                  replace
                />
              }
            />
          </Route>
          </Route>
        </Route>

        {/* 404 */}
        <Route
          path="*"
          element={
            <PageLayout>
              <NotFoundPage />
            </PageLayout>
          }
        />
      </Route>
    </Route>,
  ),
);

export const RouteManager = () => {
  return <RouterProvider router={router} />;
};
