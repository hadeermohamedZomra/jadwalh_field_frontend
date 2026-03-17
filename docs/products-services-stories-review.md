# Products & Services – Story Review & Test Plan

## Stories Reviewed

1. **As owner/admin, I want to add product or service** (Add/Edit form)
2. **As owner/admin, I want to add / edit / manage products and services** (List page, search, pagination, costs toggle)

---

## Story vs Implementation – Gaps & Notes

### Add/Edit Form

| Requirement | Story | Implementation | Status / Note |
|-------------|--------|----------------|---------------|
| **Item type** | Dropdown, no default, required. Validation: "Item type is required" / "نوع البند مطلوب" | `SyncfusionSelect` with placeholder, required validation, message keys match | ✅ Matches |
| **Name** | Text, 100 chars, special chars allowed, required. "Name is required" / "الاسم مطلوب" | maxLength 100, required, message keys match | ✅ Matches |
| **Description** | Text, 50 chars, special chars, optional | maxLength 50, optional | ✅ Matches |
| **Cost (LE)** | Optional, 0–9999, default 0.00, 2 decimals, leading zero normalized on blur (e.g. 01 → 1) | Optional, min/max/step, default 0, `formatNumericOnBlur` strips leading zero | ✅ Matches |
| **Markup (%)** | Optional, 0–9999, default 0, 2 decimals, "allow negative operator", leading zero on blur | Optional, min 0 (no negative). Leading zero normalized on blur | ⚠️ **Gap:** Story says "allow negative operator" – clarify: allow negative values or only minus key? Current impl has min 0. |
| **Unit price (LE)** | Calculated: cost × (Markup/100) × 100; optional input, 0–9999, 2 decimals, leading zero on blur | Formula: `cost + cost × (markup/100)` i.e. cost×(1+markup/100). Optional, 0–9999, 2 decimals, blur format | ⚠️ **Clarify:** Story formula "cost * (Markup/100)*100" = cost×Markup (e.g. 100×20=2000). Common meaning is selling price = cost + margin, i.e. cost×(1+markup/100). Current impl uses the latter. Confirm intended formula. |
| **Upload image** | One image, thumbnail + name + extension + size + delete, max 2 MB, optional | `FileUpload` maxFiles=1, allowedTypes image, default 2 MB; optional | ✅ Matches |
| **Exempt from Tax** | Checkbox, default unchecked | Checkbox, default false | ✅ Matches |
| **Online booking** | Toggle, default off; when on, show description + Book as + Duration + Allow quantity | Toggle default false; section with description, Book service as (Job/Assessment), Service duration, Allow quantity | ✅ Matches |
| **Book a service as** | Dropdown: Job (default), Assessment | job/assessment, default "job" | ✅ Matches |
| **Service duration** | Dropdown, 15m … 12h, default 1h | DURATION_OPTIONS 15m–12h, default "1h" | ✅ Matches |
| **Allow quantity** | Checkbox, unchecked by default; when checked show description + Min/Max quantity | Checkbox default false; when true, description + min/max quantity fields | ✅ Matches |
| **Min quantity** | Required when allow quantity, 1–9999, no decimals, default 1. Message: "Minimum quantity is required" / "الحد الادني للكمية مطلوب" | Required in that branch, min 1, max 9999, integers, default 1; message keys match | ✅ Matches |
| **Max quantity** | Required when allow quantity, ≥ min, 1–9999, no decimals. On blur if ≤ min: "Maximum quantity must be greater than minimum quantity" / "يجب أن يكون الحد الاقصي..." | Required, validate > minQuantity; message for max &gt; min matches. Max required message: "Maximum quantity is required" / "الحد الاقصي للكمية مطلوب" | ✅ Matches (story’s "Minimum quantity is required" for max field is likely a copy-paste; impl correctly uses max message for max field) |
| **Actions** | Add: Create, Cancel. Edit: Update, Cancel | Modal buttons: Create/Cancel for add, Update/Cancel for edit | ✅ Matches |

### List & Management Page

| Requirement | Story | Implementation | Status / Note |
|-------------|--------|----------------|---------------|
| **Page title** | المنتج / الخدمة (Product / Service) | `productsServices.pageTitle` | ✅ Matches |
| **Description** | Add and update your products & services… | `productsServices.pageDescription` | ✅ Matches |
| **Add new** | "اضف" button opens add product/service popup | Button "Add new" (settings.addNew) opens modal | ✅ Matches (ar: اضف) |
| **Search** | "Enter name" / "ادخل اسم", search by product/service name by each key press | `SyncfusionInput` placeholder, `searchQuery` filters by name on change | ✅ Matches |
| **List columns** | Name (title), Description (trimmed), Type (product/service), More: Edit, Delete | Grid: name, description (truncate), type, actions (Edit, Delete) | ✅ Matches |
| **Delete confirmation** | "Are you sure you want to delete this item?" / "هل انت متأكد من حذف هذا العنصر ؟" | `DeleteConfirmationModal` with deleteTitle + deleteConfirmMessage | ✅ Matches |
| **Pagination** | Show pagination (pagination.png) | Grid `allowPaging`, pageSize 5 | ✅ Matches |
| **Costs section** | "Costs" / "التكاليف". "Products & Services costs" toggle, default ON. Description: Add costs… When YES: show Cost (LE) and Markup (%) in add/edit; when NO: hide them | Toggle "Products & Services costs" below grid, default ON. Description present. | ⚠️ **Gap:** Toggle state is not passed to Add/Edit modal; Cost and Markup are always visible in the modal. Story: when user turns toggle OFF, add/edit should hide Cost (LE) and Markup (%). Implement by passing `isCostsEnabled` into the modal and conditionally rendering Cost & Markup. |

---

## Test Plan (E2E)

Tests are in `apps/react-app/tests/e2e/products-services.spec.ts` and cover:

### List & navigation
- Products & Services tab loads at `/settings/products-services` with title and description.
- "Add new" opens the add modal; modal shows "Add Service / Product" and Create/Cancel.
- Search filters list by name (by key press).
- Grid shows name, description (trimmed), type (Product/Service), and More (Edit, Delete).
- Pagination is present and works (e.g. page size 5, next/prev if enough items).
- Costs section: toggle "Products & Services costs" exists, default ON; description visible.

### Add modal – validation & fields
- Submit without item type shows "Item type is required".
- Submit without name shows "Name is required".
- Name accepts up to 100 characters; description up to 50 (optional).
- Item type dropdown: no default selection (placeholder); can select Product and Service.

### Add modal – numeric & optional fields
- Cost/Markup/Unit price: optional; cost 0.00, markup 0, unit price 0.00 by default.
- Unit price updates when cost/markup change (formula check).
- Leading zero on blur: e.g. cost "01" becomes 1 (or 1.00) on blur.

### Add modal – online booking
- Online booking toggle default off; description and extra fields hidden.
- Turn ON: description, "Book a service as", "Service duration", "Allow quantity" visible.
- "Book a service as" default Job; "Service duration" default 1h.

### Add modal – quantity
- When "Allow quantity" checked: min/max quantity visible; min required; max must be &gt; min (validation on submit or blur).

### Edit & delete
- Edit opens modal with "Edit Service / Product" and Update/Cancel; form pre-filled.
- Delete opens confirmation with "Are you sure you want to delete this item?"; confirm removes item.

### Costs toggle and modal (when implemented)
- When "Products & Services costs" is OFF, add/edit modal does not show Cost (LE) and Markup (%) (to be added when modal respects toggle).

---

## Summary

- **Implementation** is largely aligned with the stories; main gaps:
  1. **Markup:** Story says "allow negative operator" – implementation uses min 0. Confirm if negative markup is allowed.
  2. **Unit price formula:** Story text "cost * (Markup/100)*100" – confirm if intended is cost×(1+markup/100) (current) or cost×Markup.
  3. **Costs toggle:** When toggle is OFF, Cost (LE) and Markup (%) should be hidden in add/edit modal; currently they are always shown.

- **E2E tests** are written to cover the above behavior; one test (or a skipped one) can be added for “Cost/Markup hidden when costs toggle OFF” once the modal is wired to the toggle.
