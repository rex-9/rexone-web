// src/modules/auth/constants.ts

export const DialogParams = {
  DIALOG: "dialog",
  STEP: "step",
  AUTH: "auth",
  FEEDBACK: "feedback",
  CHECKOUT: "checkout",
} as const;

export const AUTH_QUERY_PARAMS = {
  EMAIL: "email",
  OTP: "otp",
  FULL_NAME: "fullName",
  USERNAME: "username",
  CHALLENGE_TOKEN: "challenge_token",
  RESET_PASSWORD_TOKEN: "reset_password_token",
  MESSAGE: "message",
  ERROR: "error",
  PASSWORD: "password",
  CONFIRM_PASSWORD: "confirmPassword",
  PASSWORD_CONFIRMATION: "password_confirmation",
} as const;

export const DialogAuthSteps = {
  INITIAL: "initial",
  SIGNIN_PASSWORD: "signin-password",
  SIGNUP_PASSWORD_CREATE: "signup-password-create",
  SIGNUP_PASSWORD_CONFIRM: "signup-password-confirm",
  SIGNUP_INFO: "signup-info",
  CONFIRM_EMAIL: "confirm-email",
  FORGOT_PASSWORD: "forgot-password",
} as const;

export type TAuthStep = (typeof DialogAuthSteps)[keyof typeof DialogAuthSteps];

export const AUTH_ERRORS = {
  UNAUTHORIZED: "Unauthorized",
  SIGNATURE_EXPIRED: "Signature has expired",
  NO_VERIFICATION_KEY: "No verification key available",
} as const;

export const AUTH_PROVIDERS = {
  EMAIL: "email",
  GOOGLE: "google",
} as const;

export const AUTH_HEADERS = {
  PLATFORM: "X-Platform",
  LOCALE: "X-Locale",
  ACCEPT_LANGUAGE: "Accept-Language",
  TIMEZONE: "X-Timezone",
  AUTHORIZATION: "Authorization",
  CONTENT_TYPE: "Content-Type",
  FORWARDED_HOST: "X-Forwarded-Host",
  FORWARDED_FOR: "X-Forwarded-For",
  FORWARDED_PROTO: "X-Forwarded-Proto",
  HOST: "Host",
} as const;

