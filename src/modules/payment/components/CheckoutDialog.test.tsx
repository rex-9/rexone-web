import type { FormEvent, ReactElement, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { COUPON_TYPES } from "../constants";
import type { IProduct } from "../types";

interface IEffectRecord {
  deps: unknown[] | undefined;
  cleanup?: (() => void) | void;
}

const hookState = {
  cursor: 0,
  slots: [] as unknown[],
  effects: [] as (IEffectRecord | undefined)[],
  pendingEffects: [] as (() => void)[],
};

function resetHooks(): void {
  for (const effect of hookState.effects) {
    if (effect?.cleanup) {
      effect.cleanup();
    }
  }
  hookState.cursor = 0;
  hookState.slots = [];
  hookState.effects = [];
  hookState.pendingEffects = [];
}

function depsChanged(
  previous: unknown[] | undefined,
  next: unknown[] | undefined,
): boolean {
  if (!previous || !next || previous.length !== next.length) return true;
  return next.some((value, index) => !Object.is(value, previous[index]));
}

vi.mock("react", async () => {
  const actual = await vi.importActual<typeof import("react")>("react");
  return {
    ...actual,
    default: actual,
    useState: <T,>(initial: T | (() => T)) => {
      const index = hookState.cursor++;
      if (!(index in hookState.slots)) {
        hookState.slots[index] =
          typeof initial === "function" ? (initial as () => T)() : initial;
      }
      const setState = (next: T | ((previous: T) => T)) => {
        const current = hookState.slots[index] as T;
        hookState.slots[index] =
          typeof next === "function"
            ? (next as (previous: T) => T)(current)
            : next;
      };
      return [hookState.slots[index] as T, setState] as const;
    },
    useRef: <T,>(initial: T) => {
      const index = hookState.cursor++;
      if (!(index in hookState.slots)) {
        hookState.slots[index] = { current: initial };
      }
      return hookState.slots[index] as { current: T };
    },
    useMemo: <T,>(factory: () => T, deps?: unknown[]) => {
      const index = hookState.cursor++;
      const existing = hookState.slots[index] as
        | { value: T; deps?: unknown[] }
        | undefined;
      if (!existing || depsChanged(existing.deps, deps)) {
        const value = factory();
        hookState.slots[index] = { value, deps };
        return value;
      }
      return existing.value;
    },
    useCallback: <T extends (...args: never[]) => unknown>(
      callback: T,
      deps?: unknown[],
    ) => {
      const index = hookState.cursor++;
      const existing = hookState.slots[index] as
        | { value: T; deps?: unknown[] }
        | undefined;
      if (!existing || depsChanged(existing.deps, deps)) {
        hookState.slots[index] = { value: callback, deps };
        return callback;
      }
      return existing.value;
    },
    useEffect: (effect: () => (() => void) | void, deps?: unknown[]) => {
      const index = hookState.cursor++;
      const existing = hookState.effects[index];
      if (!existing || depsChanged(existing.deps, deps)) {
        hookState.pendingEffects.push(() => {
          if (existing?.cleanup) {
            existing.cleanup();
          }
          const cleanup = effect();
          hookState.effects[index] = { deps, cleanup };
        });
      }
    },
  };
});

const mockSetSearchParams = vi.fn();
let currentSearchParams = new URLSearchParams();

vi.mock("react-router-dom", () => ({
  useSearchParams: () => [currentSearchParams, mockSetSearchParams] as const,
}));

const mockToastSuccess = vi.fn();
const mockToastError = vi.fn();

vi.mock("../../../contexts/ToastContext", () => ({
  useToast: () => ({
    success: mockToastSuccess,
    error: mockToastError,
    info: vi.fn(),
    warning: vi.fn(),
  }),
}));

const mockValidateCoupon = vi.fn();
const mockCreateCheckout = vi.fn();

vi.mock("../payment.controller", () => ({
  default: {
    validateCoupon: (...args: unknown[]) => mockValidateCoupon(...args),
    createCheckout: (...args: unknown[]) => mockCreateCheckout(...args),
  },
}));

import { Button } from "../../../design/components";
import { FormContainer, TextInput } from "../../../design/components/form";
import { CheckoutDialog } from "./CheckoutDialog";

interface IDeferred<T> {
  promise: Promise<T>;
  resolve: (value: T) => void;
}

function createDeferred<T>(): IDeferred<T> {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

function extractText(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractText).join("");
  if (typeof node === "object" && "props" in node) {
    const props = (node as ReactElement<{ children?: ReactNode }>).props;
    return extractText(props.children);
  }
  return "";
}

function findElements(
  node: ReactNode,
  predicate: (element: ReactElement<Record<string, unknown>>) => boolean,
): ReactElement<Record<string, unknown>>[] {
  const matches: ReactElement<Record<string, unknown>>[] = [];
  const walk = (current: ReactNode) => {
    if (current == null || typeof current !== "object") return;
    if (Array.isArray(current)) {
      current.forEach(walk);
      return;
    }
    if ("type" in current && "props" in current) {
      const element = current as ReactElement<Record<string, unknown>>;
      if (predicate(element)) {
        matches.push(element);
      }
      walk(element.props.children as ReactNode);
    }
  };
  walk(node);
  return matches;
}

const sampleProduct: IProduct = {
  id: "prod_1",
  name: "Pro Monthly",
  description: "Full access to all features",
  price: "$10.00",
  unit_amount: 1000,
  currency: "usd",
  interval: "month",
  period_label: "month",
  recurring: true,
  active: true,
  free: false,
};

function renderDialog(
  props: Partial<{
    product: IProduct | null;
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
  }> = {},
): ReactNode {
  hookState.cursor = 0;
  hookState.pendingEffects = [];
  const tree = CheckoutDialog({
    product: sampleProduct,
    isOpen: true,
    onClose: vi.fn(),
    onSuccess: vi.fn(),
    ...props,
  }) as ReactNode;
  const pending = hookState.pendingEffects.splice(0);
  pending.forEach((run) => run());
  return tree;
}

function findButtonByLabel(tree: ReactNode, label: string) {
  const buttons = findElements(
    tree,
    (element) =>
      element.type === Button && extractText(element).includes(label),
  );
  expect(buttons.length).toBeGreaterThan(0);
  return buttons[0];
}

describe("CheckoutDialog (RexOne Web)", () => {
  const assignSpy = vi.fn();

  beforeEach(() => {
    resetHooks();
    vi.clearAllMocks();
    currentSearchParams = new URLSearchParams();
    vi.stubGlobal("window", {
      location: { assign: assignSpy },
      setInterval: globalThis.setInterval,
      clearInterval: globalThis.clearInterval,
    });
  });

  afterEach(() => {
    resetHooks();
    vi.unstubAllGlobals();
  });

  it("fires createCheckout strictly once on rapid synchronous double-click before re-render", async () => {
    const deferred = createDeferred<{
      success: boolean;
      checkoutUrl?: string;
    }>();
    mockCreateCheckout.mockReturnValue(deferred.promise);

    const tree = renderDialog();
    const proceedButton = findButtonByLabel(tree, "Proceed to Checkout");
    const onClick = proceedButton.props.onClick as () => Promise<void>;

    const firstClick = onClick();
    const secondClick = onClick();

    expect(mockCreateCheckout).toHaveBeenCalledTimes(1);

    deferred.resolve({
      success: true,
      checkoutUrl: "https://checkout.stripe.com/c/pay/cs_test_123",
    });
    await Promise.all([firstClick, secondClick]);

    expect(mockCreateCheckout).toHaveBeenCalledTimes(1);
    expect(assignSpy).toHaveBeenCalledWith(
      "https://checkout.stripe.com/c/pay/cs_test_123",
    );
  });

  it("keeps submission locked while redirecting to Stripe checkout URL", async () => {
    mockCreateCheckout.mockResolvedValue({
      success: true,
      checkoutUrl: "https://checkout.stripe.com/c/pay/cs_test_redirect",
    });

    const initialTree = renderDialog();
    const proceedButton = findButtonByLabel(initialTree, "Proceed to Checkout");
    await (proceedButton.props.onClick as () => Promise<void>)();

    const postRedirectTree = renderDialog();
    const processingButton = findButtonByLabel(postRedirectTree, "Processing...");
    expect(processingButton.props.disabled).toBe(true);

    // Even a programmatic click after redirect started must be blocked by submittingRef
    await (processingButton.props.onClick as () => Promise<void>)();
    expect(mockCreateCheckout).toHaveBeenCalledTimes(1);
  });

  it("resets submission lock on checkout error and on free-access completion", async () => {
    mockCreateCheckout.mockResolvedValueOnce({
      success: false,
      error: "Payment temporarily unavailable",
    });

    const onClose = vi.fn();
    const onSuccess = vi.fn();

    let tree = renderDialog({ onClose, onSuccess });
    await (
      findButtonByLabel(tree, "Proceed to Checkout").props
        .onClick as () => Promise<void>
    )();

    expect(mockToastError).toHaveBeenCalledWith(
      "Payment temporarily unavailable",
    );

    mockCreateCheckout.mockResolvedValueOnce({
      success: true,
      freeAccessGranted: true,
    });

    tree = renderDialog({ onClose, onSuccess });
    const retryButton = findButtonByLabel(tree, "Proceed to Checkout");
    expect(retryButton.props.disabled).toBe(false);

    await (retryButton.props.onClick as () => Promise<void>)();
    expect(mockCreateCheckout).toHaveBeenCalledTimes(2);
    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);

    tree = renderDialog({ onClose, onSuccess });
    expect(
      findButtonByLabel(tree, "Proceed to Checkout").props.disabled,
    ).toBe(false);
  });

  it("guards handleApplyCoupon synchronously against rapid double submissions", async () => {
    const deferred = createDeferred<{
      success: boolean;
      data?: {
        valid: boolean;
        original_amount: number;
        discount_amount: number;
        final_amount: number;
        currency: string;
        coupon: {
          id: string;
          title: string;
          description: null;
          code: string;
          coupon_type: typeof COUPON_TYPES.PERCENTAGE;
          amount: number;
          currency: string;
          max_usage: number;
          max_usage_per_user: number;
          used_count: number;
          expires_at: null;
          referrer_id: null;
          target_role_ids: string[];
          target_user_ids: string[];
          target_product_ids: string[];
          active: boolean;
          expired: boolean;
          exhausted: boolean;
          created_at: string;
          updated_at: string;
        };
      };
    }>();
    mockValidateCoupon.mockReturnValue(deferred.promise);

    let tree = renderDialog();
    const input = findElements(tree, (el) => el.type === TextInput)[0];
    (
      input.props.onChange as (event: { target: { value: string } }) => void
    )({ target: { value: "SAVE20" } });

    tree = renderDialog();
    const form = findElements(tree, (el) => el.type === FormContainer)[0];
    const onSubmit = form.props.onSubmit as (
      event?: FormEvent,
    ) => Promise<void>;

    const preventDefault = vi.fn();
    const fakeEvent = { preventDefault } as unknown as FormEvent;
    const firstApply = onSubmit(fakeEvent);
    const secondApply = onSubmit(fakeEvent);

    expect(mockValidateCoupon).toHaveBeenCalledTimes(1);
    expect(mockValidateCoupon).toHaveBeenCalledWith("SAVE20", "prod_1");

    deferred.resolve({
      success: true,
      data: {
        valid: true,
        original_amount: 1000,
        discount_amount: 200,
        final_amount: 800,
        currency: "usd",
        coupon: {
          id: "cpn_1",
          title: "Save 20%",
          description: null,
          code: "SAVE20",
          coupon_type: COUPON_TYPES.PERCENTAGE,
          amount: 20,
          currency: "usd",
          max_usage: 0,
          max_usage_per_user: 1,
          used_count: 0,
          expires_at: null,
          referrer_id: null,
          target_role_ids: [],
          target_user_ids: [],
          target_product_ids: [],
          active: true,
          expired: false,
          exhausted: false,
          created_at: "2026-01-01T00:00:00Z",
          updated_at: "2026-01-01T00:00:00Z",
        },
      },
    });
    await Promise.all([firstApply, secondApply]);

    expect(mockValidateCoupon).toHaveBeenCalledTimes(1);
  });
});
