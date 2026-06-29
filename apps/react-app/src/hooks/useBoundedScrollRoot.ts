import { useEffect, useRef } from "react";
import type { FieldErrors, FieldValues } from "react-hook-form";

/**
 * Flex column child that gets a real scrollport: `h-0` + `flex-1` + `min-h-0` keeps the
 * box from growing with content so `overflow-y-auto` scrolls this node (not only `main`).
 */
export const boundedScrollRootClassName =
  "route-bounded-scroll-root thin-scrollbar flex h-0 min-h-0 w-full flex-1 flex-col overflow-y-auto overscroll-y-contain outline-none focus:outline-none";

/**
 * Ref for the bounded scroll root; focuses when `visible` so wheel/trackpad scroll works
 * without an extra click after navigation (e.g. route scroll reset blurs focus).
 */
export function useBoundedScrollRootRef(visible: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!visible) return;
    const el = ref.current;
    if (!el) return;
    const run = () => {
      el.focus({ preventScroll: true });
    };
    run();
    const raf = window.requestAnimationFrame(run);
    const t = window.setTimeout(run, 0);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(t);
    };
  }, [visible]);
  return ref;
}

const ROUTE_SCROLL_CONTAINER_SELECTOR =
  ".route-bounded-scroll-root, [data-route-scroll-container]";

/** Invoice add/edit form: scroll order + stable input ids from InvoiceFormDetailsCard / summary. */
const INVOICE_FORM_FIELD_SCROLL_ORDER = [
  "subject",
  "client_id",
  "address_ids",
  "invoice_number",
  "user_id",
  "payment_terms",
  "due_date",
  "issued_date",
  "discount_type",
  "discount_amount",
  "tax_amount",
  "client_message",
  "contract_disclaimer",
] as const;

const INVOICE_FIELD_ELEMENT_IDS: Record<string, string> = {
  subject: "invoice-subject",
  client_id: "invoice-client",
  address_ids: "invoice-property",
  invoice_number: "invoice-number",
  user_id: "invoice-salesperson",
  payment_terms: "invoice-payment-terms",
  due_date: "invoice-due-date",
  issued_date: "invoice-issued-date",
  discount_type: "invoice-discount-type",
  discount_amount: "invoice-discount",
  tax_amount: "invoice-tax",
  client_message: "invoice-client-message",
  contract_disclaimer: "invoice-contract",
};

const FIELD_ERROR_INPUT_WRAPPER_SELECTOR =
  ".syncfusion-input-wrapper, .request-select-wrapper, .syncfusion-select-wrapper";

const DOM_ERROR_SELECTOR = [
  "[data-rhf-field-error]",
  ".syncfusion-input-has-error",
  ".syncfusion-select-has-error",
  ".request-select-has-error",
  ".contact-preview-error",
  ".address-preview-error",
  '[aria-invalid="true"]',
  "[aria-invalid=true]",
].join(", ");

function resolveScrollTarget(
  target: Element | string | null | undefined,
): HTMLElement | null {
  if (target == null) return null;
  if (typeof target === "string") {
    return (
      document.getElementById(target) ??
      document.querySelector<HTMLElement>(target)
    );
  }
  return target instanceof HTMLElement ? target : null;
}

function fieldControlFromElementId(id: string): HTMLElement | null {
  const el = document.getElementById(id);
  if (!el) return null;
  return (
    el.closest<HTMLElement>(FIELD_ERROR_INPUT_WRAPPER_SELECTOR) ?? el
  );
}

function queryFirstInScope(
  scope: ParentNode,
  selector: string,
): HTMLElement | null {
  return scope.querySelector<HTMLElement>(selector);
}

/**
 * Scrolls a target into view inside the route bounded scroll container (not `window`).
 * Falls back to `scrollIntoView` when no bounded container wraps the target.
 */
export function scrollElementIntoRouteContainer(
  target: Element | string | null | undefined,
  options?: {
    behavior?: ScrollBehavior;
    block?: "start" | "center" | "end";
    offset?: number;
    scrollContainer?: HTMLElement | null;
  },
): boolean {
  const el = resolveScrollTarget(target);
  if (!el) return false;

  const behavior = options?.behavior ?? "smooth";
  const block = options?.block ?? "center";
  const offset = options?.offset ?? (block === "start" ? 24 : 16);

  const container =
    options?.scrollContainer ??
    el.closest<HTMLElement>(ROUTE_SCROLL_CONTAINER_SELECTOR);
  if (!container) {
    el.scrollIntoView({ behavior, block });
    return true;
  }

  const containerRect = container.getBoundingClientRect();
  const targetRect = el.getBoundingClientRect();
  const relativeTop =
    targetRect.top - containerRect.top + container.scrollTop;

  let nextScrollTop: number;
  if (block === "center") {
    nextScrollTop =
      relativeTop - (container.clientHeight - targetRect.height) / 2;
  } else if (block === "end") {
    nextScrollTop =
      relativeTop - container.clientHeight + targetRect.height + offset;
  } else {
    nextScrollTop = relativeTop - offset;
  }

  const maxScroll = Math.max(0, container.scrollHeight - container.clientHeight);
  nextScrollTop = Math.min(maxScroll, Math.max(0, nextScrollTop));

  if (behavior === "smooth") {
    container.scrollTo({ top: nextScrollTop, behavior: "smooth" });
  } else {
    container.scrollTop = nextScrollTop;
  }
  return true;
}

export function findFirstFormErrorElement<TFieldValues extends FieldValues>(
  options?: {
    preferProductSection?: boolean;
    fieldErrors?: FieldErrors<TFieldValues> | null;
    scrollRoot?: HTMLElement | null;
  },
): HTMLElement | null {
  const scope: ParentNode = options?.scrollRoot ?? document;

  if (options?.preferProductSection) {
    return document.getElementById("add-request-product-service");
  }

  const fieldErrors = options?.fieldErrors;
  if (fieldErrors && typeof fieldErrors === "object") {
    for (const name of INVOICE_FORM_FIELD_SCROLL_ORDER) {
      if (!fieldErrors[name]) continue;

      const elementId = INVOICE_FIELD_ELEMENT_IDS[name];
      if (elementId) {
        if (name === "tax_amount") {
          const taxSectionErrorEl = document.getElementById(
            "invoice-tax-section-error",
          );
          if (taxSectionErrorEl) return taxSectionErrorEl;
          const addTaxBtn = document.getElementById("invoice-add-tax-btn");
          if (addTaxBtn) return addTaxBtn;
        }

        const control = fieldControlFromElementId(elementId);
        if (control) return control;
      }

      const namedError = queryFirstInScope(
        scope,
        `[data-rhf-field-error][data-field-name="${name}"]`,
      );
      if (namedError) return namedError;
    }
  }

  const domError = queryFirstInScope(scope, DOM_ERROR_SELECTOR);
  if (domError) {
    const wrapper = domError.closest<HTMLElement>(
      FIELD_ERROR_INPUT_WRAPPER_SELECTOR,
    );
    return wrapper ?? domError;
  }

  const productSection = document.getElementById("add-request-product-service");
  if (productSection) {
    const lineError = productSection.querySelector<HTMLElement>(
      ".border-red-400, [data-rhf-field-error]",
    );
    if (lineError) return lineError;
    return productSection;
  }

  return null;
}

/** After React paints validation UI inside the bounded route scrollport. */
export function scheduleScrollToFormError<TFieldValues extends FieldValues>(
  options?: {
    preferProductSection?: boolean;
    fieldErrors?: FieldErrors<TFieldValues> | null;
    scrollContainer?: HTMLElement | null;
  },
  delayMs = 120,
): void {
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      window.setTimeout(() => {
        const target = findFirstFormErrorElement({
          preferProductSection: options?.preferProductSection,
          fieldErrors: options?.fieldErrors,
          scrollRoot: options?.scrollContainer ?? undefined,
        });
        if (target) {
          scrollElementIntoRouteContainer(target, {
            behavior: "smooth",
            block: "center",
            scrollContainer: options?.scrollContainer,
          });
        }
      }, delayMs);
    });
  });
}

export function scheduleScrollToProductModalQty(delayMs = 150): void {
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      window.setTimeout(() => {
        const qty = document.getElementById("add-service-qty");
        if (!qty) return;
        qty.focus({ preventScroll: true });
        qty.scrollIntoView({ behavior: "smooth", block: "center" });
      }, delayMs);
    });
  });
}
