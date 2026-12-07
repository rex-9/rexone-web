import { AnalyticsController, AnalyticsService } from "./analytics";
import { ChatController, ChatService } from "./chat";
import { NotificationController, NotificationService } from "./notification";
import { ProductController, ProductService } from "./product";
import { RoleController, RoleService } from "./role";
import { UserController, UserService } from "./user";
import { FeedbackController, FeedbackService } from "./feedback";
import { LogController, LogService } from "./log";
import { AccessController, AccessService } from "./access";
import { AssetController, AssetService } from "./asset";
import { VersionController, VersionService } from "./version";
import { PaymentController, PaymentService } from "./payment";
import { AiController, AiService } from "./ai";
import { SettingsController, SettingsService } from "./settings";

export * from "./analytics";
export * from "./chat";
export * from "./notification";
export * from "./product";
export * from "./access";
export * from "./feedback";
export * from "./log";
export * from "./role";
export * from "./user";
export * from "./asset";
export * from "./version";
export * from "./payment";
export * from "./ai";
export * from "./settings";
export * from "./components";
export * from "./helpers/admin.helper";
export * from "./constants";
export * from "./hooks";

export const Admin = {
  AnalyticsController,
  AnalyticsService,
  ChatController,
  ChatService,
  NotificationController,
  NotificationService,
  ProductController,
  ProductService,
  RoleController,
  RoleService,
  UserController,
  UserService,
  AccessController,
  AccessService,
  FeedbackController,
  FeedbackService,
  LogController,
  LogService,
  AssetController,
  AssetService,
  VersionController,
  VersionService,
  PaymentController,
  PaymentService,
  AiController,
  AiService,
  SettingsController,
  SettingsService,
};
