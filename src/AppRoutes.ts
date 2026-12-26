import { DialogParams } from "./modules/auth/constants";

class AppRoutes {
  private static readonly API_VERSION = "/v1";

  private static api(path: string): string {
    return `${this.API_VERSION}${path}`;
  }

  private static adminApi(path: string): string {
    return `${this.API_VERSION}/admin${path}`;
  }

  private static admin(path = ""): string {
    return `/admin${path}`;
  }

  static withId(path: string, id: string): string {
    return path.replace(":id", id);
  }

  static readonly client = {
    public: {
      SIGN_IN: "/signin",
      SIGN_UP: "/signup",
      CONFIRM_EMAIL: "/email/confirm",
      FORGOT_PASSWORD: "/password/forgot",
      RESET_PASSWORD: "/password/reset",
      ANAPANA: "/anapana",
      PRIVACY_POLICY: "/privacy",
      TERMS_AND_CONDITIONS: "/terms",
      VS: "/vs",
      PAYMENT_MOBILE_RETURN: "/payment/mobile-return",
      ROOT: "/",
    },

    protected: {
      SIGN_OUT: "/signout",
      HOME: "/home",
      TEST: "/test",
      PROFILE: "/profile",
      PAYMENT: "/payment",
      PAYMENT_SUCCESS: "/payment/success",
      PAYMENT_CANCEL: "/payment/cancel",
      AI: "/ai",

      // Client Admin Dashboard
      admin: {
        HOME: AppRoutes.admin(),
        SETTINGS: AppRoutes.admin("/settings"),
        ANALYTICS: AppRoutes.admin("/analytics"),
        USERS: AppRoutes.admin("/users"),
        USER_DETAIL: AppRoutes.admin("/users/:id"),
        USERS_RECYCLE_BIN: AppRoutes.admin("/users/bin"),
        USER_CREATE: AppRoutes.admin("/users/create"),
        USER_EDIT: AppRoutes.admin("/users/:id/edit"),
        ROLES: AppRoutes.admin("/roles"),
        ROLE_DETAIL: AppRoutes.admin("/roles/:id"),
        ROLES_RECYCLE_BIN: AppRoutes.admin("/roles/bin"),
        ROLE_CREATE: AppRoutes.admin("/roles/create"),
        ROLE_EDIT: AppRoutes.admin("/roles/:id/edit"),
        NOTIFICATIONS: AppRoutes.admin("/notifications"),
        NOTIFICATION_CREATE: AppRoutes.admin("/notifications/create"),
        NOTIFICATION_EDIT: AppRoutes.admin("/notifications/:id/edit"),
        USER_NOTIFICATIONS: AppRoutes.admin("/user-notifications"),
        USER_NOTIFICATION_DETAIL: AppRoutes.admin("/user-notifications/:id"),
        USER_NOTIFICATIONS_RECYCLE_BIN: AppRoutes.admin(
          "/user-notifications/bin",
        ),
        PRODUCTS: AppRoutes.admin("/products"),
        PRODUCT_DETAIL: AppRoutes.admin("/products/:id"),
        PRODUCTS_RECYCLE_BIN: AppRoutes.admin("/products/bin"),
        PRODUCT_CREATE: AppRoutes.admin("/products/create"),
        PRODUCT_EDIT: AppRoutes.admin("/products/:id/edit"),
        PURCHASES: AppRoutes.admin("/purchases"),
        PURCHASE_DETAIL: AppRoutes.admin("/purchases/:id"),
        SUBSCRIPTIONS: AppRoutes.admin("/subscriptions"),
        SUBSCRIPTION_DETAIL: AppRoutes.admin("/subscriptions/:id"),
        COUPONS: AppRoutes.admin("/coupons"),
        COUPON_CREATE: AppRoutes.admin("/coupons/create"),
        COUPON_EDIT: AppRoutes.admin("/coupons/:id/edit"),
        COUPON_DETAIL: AppRoutes.admin("/coupons/:id"),
        COUPONS_RECYCLE_BIN: AppRoutes.admin("/coupons/bin"),
        USER_COUPONS: AppRoutes.admin("/user-coupons"),
        ASSETS: AppRoutes.admin("/assets"),
        ASSET_DETAIL: AppRoutes.admin("/assets/:id"),
        ASSETS_RECYCLE_BIN: AppRoutes.admin("/assets/bin"),
        ASSET_CREATE: AppRoutes.admin("/assets/create"),
        ASSET_EDIT: AppRoutes.admin("/assets/:id/edit"),
        ACCESSES: AppRoutes.admin("/accesses"),
        ACCESS_DETAIL: AppRoutes.admin("/accesses/:id"),
        ACCESS_CREATE: AppRoutes.admin("/accesses/create"),
        ACCESS_EDIT: AppRoutes.admin("/accesses/:id/edit"),
        FEEDBACK: AppRoutes.admin("/feedback"),
        FEEDBACK_DETAIL: AppRoutes.admin("/feedback/:id"),
        LOGS: AppRoutes.admin("/logs"),
        LOGS_RECYCLE_BIN: AppRoutes.admin("/logs/bin"),
        LOG_DETAIL: AppRoutes.admin("/logs/:id"),
        CHAT_ROOMS: AppRoutes.admin("/chat/rooms"),
        CHAT_ROOMS_RECYCLE_BIN: AppRoutes.admin("/chat/rooms/bin"),
        CHAT_ROOM_EDIT: AppRoutes.admin("/chat/rooms/:id/edit"),
        CHAT_MESSAGES: AppRoutes.admin("/chat/messages"),
        CHAT_MESSAGE_DETAIL: AppRoutes.admin("/chat/messages/:id"),
        CHAT_MESSAGES_RECYCLE_BIN: AppRoutes.admin("/chat/messages/bin"),
        CHAT_MESSAGE_EDIT: AppRoutes.admin("/chat/messages/:id/edit"),
        VERSIONS: AppRoutes.admin("/versions"),
        VERSIONS_RECYCLE_BIN: AppRoutes.admin("/versions/bin"),
        VERSION_CREATE: AppRoutes.admin("/versions/create"),
        VERSION_EDIT: AppRoutes.admin("/versions/:id/edit"),
        VERSION_DETAIL: AppRoutes.admin("/versions/:id"),
        USER_VERSIONS: AppRoutes.admin("/user-versions"),
        AI_PROFILES: AppRoutes.admin("/ai/profiles"),
        AI_PROFILE_CREATE: AppRoutes.admin("/ai/profiles/create"),
        AI_PROFILE_DETAIL: AppRoutes.admin("/ai/profiles/:id"),
        AI_PROFILE_EDIT: AppRoutes.admin("/ai/profiles/:id/edit"),
        AI_PRICES: AppRoutes.admin("/ai/prices"),
        AI_PRICES_RECYCLE_BIN: AppRoutes.admin("/ai/prices/bin"),
        AI_PRICE_CREATE: AppRoutes.admin("/ai/prices/create"),
        AI_PRICE_DETAIL: AppRoutes.admin("/ai/prices/:id"),
        AI_PRICE_EDIT: AppRoutes.admin("/ai/prices/:id/edit"),
        AI_RUNS: AppRoutes.admin("/ai/runs"),
        AI_RUN_DETAIL: AppRoutes.admin("/ai/runs/:id"),
      },
    },
  };

  static readonly server = {
    public: {
      // Authentication
      PEEK_USER: "/peek", // GET
      SIGN_UP: "/signup", // POST
      SIGN_IN_EMAIL: "/signin", // POST
      SIGN_IN_TOKEN: "/signin/token", // POST
      SIGN_IN_GOOGLE: "/signin/google", // POST
      SIGN_IN_GOOGLE_COMPLETE: "/signin/google/complete", // POST

      // Email confirmation
      SEND_EMAIL_CODE: "/confirmation/send_code", // POST
      CONFIRM_CODE: "/confirmation/confirm_code", // POST

      // Password
      FORGOT_PASSWORD: "/password/forgot", // POST
      RESET_PASSWORD: "/password/reset", // PUT

      // Feedback
      FEEDBACK: AppRoutes.api("/feedbacks"), // POST
      // Runtime Public Settings
      PUBLIC_SETTINGS: AppRoutes.api("/settings/public"), // GET
    },

    protected: {
      // Authentication
      SIGN_OUT: "/signout", // DELETE

      // Save Client Log Errors
      CLIENT_LOGS: AppRoutes.api("/client/logs"), // POST

      // Users
      USERS: AppRoutes.api("/users"), // GET
      CURRENT_USER: AppRoutes.api("/users/me"), // GET, PUT

      IAM_PERMISSIONS: AppRoutes.api("/iam/permissions/me"), // GET
      IAM_ROLES: AppRoutes.api("/iam/roles/me"), // GET

      // Media
      UPLOAD_ASSET: AppRoutes.api("/assets/uploads"), // POST
      UPLOAD_ASSET_INIT: AppRoutes.api("/assets/uploads/init"), // POST
      UPLOAD_ASSET_PARTS: AppRoutes.api("/assets/uploads/:id/parts"), // POST
      UPLOAD_ASSET_COMPLETE: AppRoutes.api("/assets/uploads/:id/complete"), // POST
      UPLOAD_ASSET_ABORT: AppRoutes.api("/assets/uploads/:id"), // DELETE
      ASSET_PLAYBACK: AppRoutes.api("/assets/:id/playback"), // GET

      // Accesses
      ACCESSES: AppRoutes.api("/accesses"), // GET
      ACTIVE_ACCESSES: AppRoutes.api("/accesses/active"), // GET
      CHECK_ACCESSES: AppRoutes.api("/accesses/check"), // GET

      // Payments
      PAYMENT_SESSION: AppRoutes.api("/payment/session"), // POST
      PAYMENT_SESSION_STATUS: AppRoutes.api("/payment/session/:id"), // GET
      PAYMENT_PRODUCTS: AppRoutes.api("/payment/products"), // GET
      PAYMENT_SUBSCRIPTIONS: AppRoutes.api("/payment/subscriptions"), // GET, POST
      PAYMENT_SUBSCRIPTION_CANCEL: AppRoutes.api(
        "/payment/subscriptions/:id/cancel",
      ), // POST
      PAYMENT_SUBSCRIPTION_RESUME: AppRoutes.api(
        "/payment/subscriptions/:id/resume",
      ), // POST
      PAYMENT_PURCHASES: AppRoutes.api("/payment/purchases"), // GET
      PAYMENT_COUPONS_VALIDATE: AppRoutes.api("/payment/coupons/validate"), // POST

      // Chat
      AI_CHAT: AppRoutes.api("/chat/messages"), // POST
      AI_HISTORY: AppRoutes.api("/chat/messages"), // GET
      AI_CLEAR: AppRoutes.api("/chat/messages/destroy_all"), // DELETE
      AI_ROOMS: AppRoutes.api("/chat/rooms"), // GET, POST
      AI_ROOM: AppRoutes.api("/chat/rooms/:id"), // GET, PUT, DELETE
      AI_ROOM_CANCEL: AppRoutes.api("/chat/rooms/:id/cancel"), // POST
      AI_PRESETS: AppRoutes.api("/chat/presets"), // GET
      AI_RENAME: AppRoutes.api("/chat/rooms/:id"), // PUT
      AI_DELETE_ROOM: AppRoutes.api("/chat/rooms/:id"), // DELETE

      // Speech
      SPEECH_TTS: AppRoutes.api("/speech/tts"), // POST
      SPEECH_STT: AppRoutes.api("/speech/stt"), // POST

      // Feedback
      FEEDBACKS: AppRoutes.api("/feedbacks"), // GET

      // Notifications
      NOTIFICATIONS: AppRoutes.api("/notifications"), // GET
      NOTIFICATIONS_UNREAD_COUNT: AppRoutes.api("/notifications/unread_count"), // GET
      NOTIFICATION_READ: AppRoutes.api("/notifications/:id/read"), // PUT
      NOTIFICATIONS_READ_ALL: AppRoutes.api("/notifications/read_all"), // PUT
      NOTIFICATION_DELETE: AppRoutes.api("/notifications/:id"), // DELETE

      // API for Client Admin Dashboard
      admin: {
        USERS: AppRoutes.adminApi("/users"), // GET, POST
        USER_ROLES: AppRoutes.adminApi("/iam/roles"), // GET
        USER_DETAIL: AppRoutes.adminApi("/users/:id"), // GET, PUT
        USER_DISCARD: AppRoutes.adminApi("/users/:id/discard"), // POST
        USER_UNDISCARD: AppRoutes.adminApi("/users/:id/undiscard"), // POST
        IAM_ROLES: AppRoutes.adminApi("/iam/roles"), // GET, POST
        IAM_ROLE_DETAIL: AppRoutes.adminApi("/iam/roles/:id"), // GET, PUT, DELETE
        IAM_ROLE_DISCARD: AppRoutes.adminApi("/iam/roles/:id/discard"), // POST
        IAM_ROLE_UNDISCARD: AppRoutes.adminApi("/iam/roles/:id/undiscard"), // POST
        IAM_PERMISSIONS: AppRoutes.adminApi("/iam/permissions"), // GET, POST
        IAM_PERMISSION_DETAIL: AppRoutes.adminApi("/iam/permissions/:id"), // GET, PUT, DELETE
        IAM_ROLE_PERMISSIONS: AppRoutes.adminApi("/iam/permissions"), // GET
        IAM_USER_ROLES: AppRoutes.adminApi("/iam/users/:user_id/roles"), // GET, POST
        IAM_USER_ROLE: AppRoutes.adminApi("/iam/users/:user_id/roles/:role_id"), // DELETE
        IAM_ROLE_USERS: AppRoutes.adminApi("/iam/roles/:role_id/users"), // GET, POST
        IAM_ROLE_USER: AppRoutes.adminApi("/iam/roles/:role_id/users/:user_id"), // DELETE
        NOTIFICATIONS: AppRoutes.adminApi("/notifications"), // GET, POST
        NOTIFICATION_DETAIL: AppRoutes.adminApi("/notifications/:id"), // GET, PUT, DELETE
        NOTIFICATION_UNDISCARD: AppRoutes.adminApi(
          "/notifications/:id/undiscard",
        ), // POST
        NOTIFICATION_DISPATCH: AppRoutes.adminApi("/notifications/dispatch"), // POST
        NOTIFICATION_TEMPLATES: AppRoutes.adminApi("/notifications"), // GET, POST
        NOTIFICATION_TEMPLATE_DETAIL: AppRoutes.adminApi("/notifications/:id"), // GET, PUT, DELETE
        NOTIFICATION_TEMPLATE_DISCARD: AppRoutes.adminApi("/notifications/:id"), // DELETE
        NOTIFICATION_TEMPLATE_UNDISCARD: AppRoutes.adminApi(
          "/notifications/:id/undiscard",
        ), // POST
        USER_NOTIFICATIONS: AppRoutes.adminApi("/user_notifications"), // GET
        USER_NOTIFICATION_DETAIL: AppRoutes.adminApi("/user_notifications/:id"), // GET, DELETE
        USER_NOTIFICATION_DISCARD: AppRoutes.adminApi(
          "/user_notifications/:id/discard",
        ), // POST
        USER_NOTIFICATION_UNDISCARD: AppRoutes.adminApi(
          "/user_notifications/:id/undiscard",
        ), // POST
        USER_NOTIFICATIONS_BIN: AppRoutes.adminApi("/user_notifications/bin"), // DELETE
        USER_NOTIFICATIONS_DISCARD_BATCH: AppRoutes.adminApi(
          "/user_notifications/discard_batch",
        ), // POST
        USER_NOTIFICATIONS_UNDISCARD_BATCH: AppRoutes.adminApi(
          "/user_notifications/undiscard_batch",
        ), // POST
        USER_NOTIFICATIONS_DESTROY_BATCH: AppRoutes.adminApi(
          "/user_notifications/destroy_batch",
        ), // POST
        PAYMENT_PRODUCTS: AppRoutes.adminApi("/payment/products"), // GET, POST
        PAYMENT_PRODUCT_DETAIL: AppRoutes.adminApi("/payment/products/:id"), // GET, PUT, DELETE
        PAYMENT_PRODUCT_DISCARD: AppRoutes.adminApi(
          "/payment/products/:id/discard",
        ), // POST
        PAYMENT_PRODUCT_UNDISCARD: AppRoutes.adminApi(
          "/payment/products/:id/undiscard",
        ), // POST
        PAYMENT_PURCHASES: AppRoutes.adminApi("/payment/purchases"), // GET
        PAYMENT_PURCHASE_DETAIL: AppRoutes.adminApi("/payment/purchases/:id"), // GET
        PAYMENT_SUBSCRIPTIONS: AppRoutes.adminApi("/payment/subscriptions"), // GET
        PAYMENT_SUBSCRIPTION_DETAIL: AppRoutes.adminApi(
          "/payment/subscriptions/:id",
        ), // GET
        PAYMENT_COUPONS: AppRoutes.adminApi("/payment/coupons"), // GET, POST
        PAYMENT_COUPON_DETAIL: AppRoutes.adminApi("/payment/coupons/:id"), // GET, PUT, DELETE
        PAYMENT_COUPON_DISCARD: AppRoutes.adminApi(
          "/payment/coupons/:id/discard",
        ), // POST
        PAYMENT_COUPON_UNDISCARD: AppRoutes.adminApi(
          "/payment/coupons/:id/undiscard",
        ), // POST
        PAYMENT_COUPONS_BATCH: AppRoutes.adminApi("/payment/coupons/batch"), // POST
        PAYMENT_COUPONS_BIN: AppRoutes.adminApi("/payment/coupons/bin"), // DELETE
        PAYMENT_COUPONS_DISCARD_BATCH: AppRoutes.adminApi(
          "/payment/coupons/discard_batch",
        ), // POST
        PAYMENT_COUPONS_UNDISCARD_BATCH: AppRoutes.adminApi(
          "/payment/coupons/undiscard_batch",
        ), // POST
        PAYMENT_COUPONS_DESTROY_BATCH: AppRoutes.adminApi(
          "/payment/coupons/destroy_batch",
        ), // POST
        PAYMENT_COUPON_REDEMPTIONS: AppRoutes.adminApi(
          "/payment/coupons/:id/redemptions",
        ), // GET
        PAYMENT_USER_COUPONS: AppRoutes.adminApi("/payment/user_coupons"), // GET
        ASSETS: AppRoutes.adminApi("/assets"), // GET
        ASSET_DETAIL: AppRoutes.adminApi("/assets/:id"), // GET, PUT, DELETE
        ASSET_UPLOAD: AppRoutes.adminApi("/assets/uploads"), // POST
        ASSET_UPLOAD_INIT: AppRoutes.adminApi("/assets/uploads/init"), // POST
        ASSET_UPLOAD_PARTS: AppRoutes.adminApi(
          "/assets/uploads/:id/parts",
        ), // POST
        ASSET_UPLOAD_COMPLETE: AppRoutes.adminApi(
          "/assets/uploads/:id/complete",
        ), // POST
        ASSET_UPLOAD_ABORT: AppRoutes.adminApi("/assets/uploads/:id"), // DELETE
        ASSET_DISCARD: AppRoutes.adminApi("/assets/:id/discard"), // POST
        ASSET_UNDISCARD: AppRoutes.adminApi("/assets/:id/undiscard"), // POST
        ASSET_COMPRESS: AppRoutes.adminApi("/assets/:id/compress"), // POST
        ASSET_DOWNLOAD: AppRoutes.adminApi("/assets/:id/download"), // GET
        ASSET_THUMBNAIL_REGENERATE: AppRoutes.adminApi(
          "/assets/:id/thumbnail/regenerate",
        ), // POST
        ASSET_THUMBNAIL_UPLOAD: AppRoutes.adminApi(
          "/assets/:id/thumbnail/upload",
        ), // POST
        ASSET_SUBTITLE_UPLOAD: AppRoutes.adminApi(
          "/assets/:id/subtitle/upload",
        ), // POST
        ASSET_STORAGE_STATS: AppRoutes.adminApi("/assets/storage_stats"), // GET
        ASSET_EMPTY_RECYCLE_BIN: AppRoutes.adminApi("/assets/bin"), // DELETE
        ASSETS_BATCH_DISCARD: AppRoutes.adminApi("/assets/discard_batch"), // POST
        ASSETS_BATCH_UNDISCARD: AppRoutes.adminApi("/assets/undiscard_batch"), // POST
        ASSETS_BATCH_DESTROY: AppRoutes.adminApi("/assets/destroy_batch"), // POST
        CHAT_ROOMS: AppRoutes.adminApi("/chat/rooms"), // GET
        CHAT_ROOM_DETAIL: AppRoutes.adminApi("/chat/rooms/:id"), // GET, PUT, DELETE
        CHAT_ROOM_DISCARD: AppRoutes.adminApi("/chat/rooms/:id/discard"), // POST
        CHAT_ROOM_UNDISCARD: AppRoutes.adminApi("/chat/rooms/:id/undiscard"), // POST
        CHAT_MESSAGES: AppRoutes.adminApi("/chat/messages"), // GET
        CHAT_MESSAGE_DETAIL: AppRoutes.adminApi("/chat/messages/:id"), // GET, PUT, DELETE
        CHAT_MESSAGE_DISCARD: AppRoutes.adminApi("/chat/messages/:id/discard"), // POST
        CHAT_MESSAGE_UNDISCARD: AppRoutes.adminApi(
          "/chat/messages/:id/undiscard",
        ), // POST
        AI_PROFILES: AppRoutes.adminApi("/ai/profiles"), // GET, POST
        AI_PROFILES_CONFIG: AppRoutes.adminApi("/ai/profiles/config"), // GET
        AI_PROFILES_SYNC_PRICES: AppRoutes.adminApi("/ai/profiles/sync_prices"), // POST
        AI_PROFILE_DETAIL: AppRoutes.adminApi("/ai/profiles/:id"), // GET, PUT, DELETE
        AI_PRICES: AppRoutes.adminApi("/ai/prices"), // GET, POST
        AI_PRICES_SYNC: AppRoutes.adminApi("/ai/prices/sync"), // POST
        AI_PRICE_DETAIL: AppRoutes.adminApi("/ai/prices/:id"), // GET, PUT, DELETE
        AI_PRICE_DISCARD: AppRoutes.adminApi("/ai/prices/:id/discard"), // POST
        AI_PRICE_UNDISCARD: AppRoutes.adminApi("/ai/prices/:id/undiscard"), // POST
        AI_RUNS: AppRoutes.adminApi("/ai/runs"), // GET
        AI_RUN_DETAIL: AppRoutes.adminApi("/ai/runs/:id"), // GET
        FEEDBACKS: AppRoutes.adminApi("/feedbacks"), // GET
        FEEDBACK_DETAIL: AppRoutes.adminApi("/feedbacks/:id"), // GET, PUT, DELETE
        ACCESSES: AppRoutes.adminApi("/accesses"), // GET, POST
        ACCESS_DETAIL: AppRoutes.adminApi("/accesses/:id"), // GET, PUT, DELETE
        LOGS: AppRoutes.api("/client/logs"), // GET, POST
        LOG_DETAIL: AppRoutes.api("/client/logs/:id"), // GET, DELETE
        LOG_DISCARD: AppRoutes.api("/client/logs/:id/discard"), // POST
        LOG_UNDISCARD: AppRoutes.api("/client/logs/:id/undiscard"), // POST
        LOG_RESOLVE: AppRoutes.api("/client/logs/:id/resolve"), // PUT
        LOG_UNRESOLVE: AppRoutes.api("/client/logs/:id/unresolve"), // PUT
        ANALYTICS_OVERVIEW: AppRoutes.adminApi("/analytics/overview"), // GET
        APP_VERSIONS: AppRoutes.adminApi("/client/versions"), // GET, POST
        APP_VERSION_DETAIL: AppRoutes.adminApi("/client/versions/:id"), // GET, PUT
        APP_VERSION_DISCARD: AppRoutes.adminApi("/client/versions/:id/discard"), // POST
        APP_VERSION_UNDISCARD: AppRoutes.adminApi(
          "/client/versions/:id/undiscard",
        ), // POST
        APP_VERSION_INSTALLS: AppRoutes.adminApi(
          "/client/versions/:id/user_versions",
        ), // GET
        APP_INSTALLS: AppRoutes.adminApi("/client/versions/user_versions"), // GET
        SETTINGS: AppRoutes.adminApi("/settings"), // GET
        SETTING_DETAIL: AppRoutes.adminApi("/settings/:id"), // GET, PUT
        SETTING_RESET: AppRoutes.adminApi("/settings/:id/reset"), // POST
        SETTING_SYNC: AppRoutes.adminApi("/settings/sync"), // POST
      },
    },
  };

  // Helper to build dialog URLs
  static buildDialogUrl(step: string, params?: Record<string, string>): string {
    const searchParams = new URLSearchParams({
      [DialogParams.DIALOG]: DialogParams.AUTH,
      [DialogParams.STEP]: step,
    });

    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value) searchParams.set(key, value);
      });
    }

    return `${AppRoutes.client.public.ROOT}?${searchParams.toString()}`;
  }

  // Authentication endpoints that do not require or must not send Authorization headers
  static readonly AUTH_ENDPOINTS: readonly string[] = [
    AppRoutes.server.public.PEEK_USER,
    AppRoutes.server.public.SIGN_UP,
    AppRoutes.server.public.SIGN_IN_EMAIL,
    AppRoutes.server.public.SIGN_IN_TOKEN,
    AppRoutes.server.public.SIGN_IN_GOOGLE,
    AppRoutes.server.public.SIGN_IN_GOOGLE_COMPLETE,
    AppRoutes.server.public.SEND_EMAIL_CODE,
    AppRoutes.server.public.CONFIRM_CODE,
    AppRoutes.server.public.FORGOT_PASSWORD,
    AppRoutes.server.public.RESET_PASSWORD,
  ];

  static isAuthEndpoint(url?: string): boolean {
    if (!url) return false;
    return AppRoutes.AUTH_ENDPOINTS.some((endpoint) => url.includes(endpoint));
  }
}

export default AppRoutes;
