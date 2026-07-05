const API_BASE = "";

const state = {
  items: [],
  warehouseStock: [],
  records: {},
  lineRecords: {},
  references: {},
  activeModule: null,
  selectedItemId: null,
  selectedWarehouseStockId: null,
  selectedGenericId: null,
  inventorySettings: { allowExcessInvoiceQuantity: false },
};

const MODULES = JSON.parse(document.getElementById("modules-config").textContent);

const REFERENCES = {
  items: { endpoint: "/items", display: displayItem },
  warehouses: { endpoint: "/warehouses", display: (record) => record.warehouseName || `Warehouse #${record.id}` },
  customers: { endpoint: "/customers", display: (record) => record.name || `Customer #${record.id}` },
  salesOrders: { endpoint: "/sales-orders", display: (record) => record.soNumber || `Sales Order #${record.id}` },
  invoices: { endpoint: "/invoices", display: (record) => record.invoiceNumber || `Invoice #${record.id}` },
  salesReturns: { endpoint: "/sales-returns", display: (record) => record.returnNumber || `Sales Return #${record.id}` },
  packages: { endpoint: "/packages", display: (record) => record.packageNumber || `Package #${record.id}` },
};

const els = {
  message: document.querySelector("#message"),
  pageTitle: document.querySelector("#page-title"),
  sidebarNav: document.querySelector("#sidebar-nav"),
  views: {
    items: document.querySelector("#items-view"),
    generic: document.querySelector("#generic-view"),
    settings: document.querySelector("#settings-view"),
  },
  itemForm: document.querySelector("#item-form"),
  itemFormPanel: document.querySelector("#item-form-panel"),
  itemListPanel: document.querySelector("#item-list-panel"),
  itemFormTitle: document.querySelector("#item-form-title"),
  itemSubmit: document.querySelector("#item-submit"),
  itemsTable: document.querySelector("#items-table"),
  itemDetailsPanel: document.querySelector("#item-details-panel"),
  itemDetailsTitle: document.querySelector("#item-details-title"),
  itemDetailsBody: document.querySelector("#item-details-body"),
  itemStockTable: document.querySelector("#item-stock-table"),
  itemWarehouseForm: document.querySelector("#item-warehouse-form"),
  detailWarehouse: document.querySelector("#detail-warehouse"),
  detailWarehouseQuantity: document.querySelector("#detail-warehouse-quantity"),
  itemWarehouseSubmit: document.querySelector("#item-warehouse-submit"),
  addItemWarehouse: document.querySelector("#add-item-warehouse"),
  editSelectedItem: document.querySelector("#edit-selected-item"),
  toggleSelectedItem: document.querySelector("#toggle-selected-item"),
  deleteSelectedItem: document.querySelector("#delete-selected-item"),
  genericForm: document.querySelector("#generic-form"),
  genericFormPanel: document.querySelector("#generic-form-panel"),
  genericListPanel: document.querySelector("#generic-list-panel"),
  genericDetailsPanel: document.querySelector("#generic-details-panel"),
  genericId: document.querySelector("#generic-id"),
  genericLines: document.querySelector("#generic-lines"),
  genericLinesTitle: document.querySelector("#generic-lines-title"),
  genericLineRows: document.querySelector("#generic-line-rows"),
  genericOrderTotal: document.querySelector("#generic-order-total"),
  genericOrderTotalValue: document.querySelector("#generic-order-total-value"),
  addGenericLine: document.querySelector("#add-generic-line"),
  genericFormTitle: document.querySelector("#generic-form-title"),
  genericHelp: document.querySelector("#generic-help"),
  genericSubmit: document.querySelector("#generic-submit"),
  genericSaveDraft: document.querySelector("#generic-save-draft"),
  genericListTitle: document.querySelector("#generic-list-title"),
  genericTableBody: document.querySelector("#generic-table-body"),
  genericDetailsTitle: document.querySelector("#generic-details-title"),
  genericDetailsHelp: document.querySelector("#generic-details-help"),
  genericDetailsLines: document.querySelector("#generic-details-lines"),
  genericDetailsLinesHead: document.querySelector("#generic-details-lines-head"),
  genericDetailsLinesBody: document.querySelector("#generic-details-lines-body"),
  genericDetailsLinesFoot: document.querySelector("#generic-details-lines-foot"),
  invoicePaymentHistory: document.querySelector("#invoice-payment-history"),
  invoicePaymentHistoryBody: document.querySelector("#invoice-payment-history-body"),
  editGenericDetail: document.querySelector("#edit-generic-detail"),
  toggleGenericDetail: document.querySelector("#toggle-generic-detail"),
  deleteGenericDetail: document.querySelector("#delete-generic-detail"),
  convertSoInvoice: document.querySelector("#convert-so-invoice"),
  createSoPackage: document.querySelector("#create-so-package"),
  createSoShipment: document.querySelector("#create-so-shipment"),
  createSoReturn: document.querySelector("#create-so-return"),
  receiveSalesReturn: document.querySelector("#receive-sales-return"),
  createSoCreditNote: document.querySelector("#create-so-credit-note"),
  newGeneric: document.querySelector("#new-generic"),
  recordInvoicePayment: document.querySelector("#record-invoice-payment"),
  invoicePaymentForm: document.querySelector("#invoice-payment-form"),
  invoicePaymentAmount: document.querySelector("#invoice-payment-amount"),
  invoicePaymentDate: document.querySelector("#invoice-payment-date"),
  invoicePaymentNotes: document.querySelector("#invoice-payment-notes"),
  invoicePaymentBalance: document.querySelector("#invoice-payment-balance"),
  invoicePaymentCredit: document.querySelector("#invoice-payment-credit"),
  invoicePaymentApplyCredit: document.querySelector("#invoice-payment-apply-credit"),
  invoicePaymentCreditWrap: document.querySelector("#invoice-payment-credit-wrap"),
  invoicePaymentCreditAmount: document.querySelector("#invoice-payment-credit-amount"),
  invoicePaymentSummary: document.querySelector("#invoice-payment-summary"),
  invoicePaymentSummaryCredit: document.querySelector("#invoice-payment-summary-credit"),
  invoicePaymentSummaryCash: document.querySelector("#invoice-payment-summary-cash"),
  invoicePaymentSummaryTotal: document.querySelector("#invoice-payment-summary-total"),
  invoicePaymentSummaryBalance: document.querySelector("#invoice-payment-summary-balance"),
  inventorySettingsForm: document.querySelector("#inventory-settings-form"),
  allowExcessInvoiceQuantity: document.querySelector("#allow-excess-invoice-quantity"),
};

const itemFields = {
  id: document.querySelector("#item-id"),
  sku: document.querySelector("#item-sku"),
  name: document.querySelector("#item-name"),
  unit: document.querySelector("#item-unit"),
  purchasePrice: document.querySelector("#item-purchase-price"),
  sellingPrice: document.querySelector("#item-selling-price"),
  loadingWarehouse: document.querySelector("#item-loading-warehouse"),
  openingQuantity: document.querySelector("#item-opening-quantity"),
  description: document.querySelector("#item-description"),
};


function getActiveModuleForm() {
  return document.querySelector(`#module-form-${state.activeModule}`);
}

function isInputRequired(input) {
  return input?.dataset.required === "true";
}

function stripNativeRequired(container = els.genericForm) {
  if (!container) return;
  container.querySelectorAll("[required]").forEach((input) => {
    input.dataset.required = "true";
    input.removeAttribute("required");
  });
}

function initGenericFormValidation() {
  if (!els.genericForm) return;
  els.genericForm.setAttribute("novalidate", "");
  if (els.genericSubmit) els.genericSubmit.type = "button";
  if (els.genericSaveDraft) els.genericSaveDraft.type = "button";
  stripNativeRequired();
}

function focusInputSafely(input) {
  if (!input || input.disabled) return;
  if (input.offsetParent === null && input.type !== "hidden") return;
  try {
    input.focus({ preventScroll: true });
  } catch (_error) {
    // Ignore focus errors for hidden or unfocusable controls.
  }
}

function setModuleFormControlsEnabled(moduleForm, enabled) {
  moduleForm.querySelectorAll("input, select, textarea").forEach((control) => {
    control.disabled = !enabled;
    if (!enabled && isInputRequired(control)) {
      control.dataset.keepRequired = "true";
      delete control.dataset.required;
    } else if (enabled && control.dataset.keepRequired === "true") {
      control.dataset.required = "true";
      delete control.dataset.keepRequired;
    }
  });
}

function showActiveModuleForm(moduleKey = state.activeModule) {
  document.querySelectorAll(".module-form").forEach((el) => {
    const isActive = el.id === `module-form-${moduleKey}`;
    el.classList.toggle("hidden", !isActive);
    setModuleFormControlsEnabled(el, isActive);
  });
}

function showActiveModuleDetails(moduleKey = state.activeModule) {
  document.querySelectorAll(".module-details").forEach((el) => {
    el.classList.toggle("hidden", el.id !== `module-details-${moduleKey}`);
  });
}

function showActiveModuleTableHead() {
  document.querySelectorAll(".module-table-head").forEach((el) => {
    el.classList.toggle("hidden", el.dataset.module !== state.activeModule);
  });
}

function getFieldInput(moduleKey, fieldName) {
  const form = document.querySelector(`#module-form-${moduleKey}`);
  let input = form?.querySelector(`[data-field="${fieldName}"]`);
  if (!input && MODULES[moduleKey]?.lines?.template) {
    input = document.getElementById(MODULES[moduleKey].lines.template)?.content.querySelector(`[data-field="${fieldName}"]`);
  }
  return input;
}

function getFieldMeta(fieldName) {
  const input = getFieldInput(state.activeModule, fieldName);
  return { type: input?.dataset.type || input?.type, ref: input?.dataset.ref };
}

function clearElement(element) {
  element.replaceChildren();
}

function createBadge(label, className) {
  const span = document.createElement("span");
  span.className = className;
  span.textContent = label;
  return span;
}

function createLinkButton(text, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "link-button";
  button.textContent = text;
  button.addEventListener("click", onClick);
  return button;
}

function updateGenericDraftButton(moduleKey = state.activeModule) {
  const show = !!MODULES[moduleKey]?.saveAsDraft;
  if (!els.genericSaveDraft) return;
  els.genericSaveDraft.classList.toggle("hidden", !show);
}

function createStatusBadge(value) {
  const status = String(value || "CONFIRMED").toUpperCase();
  const label = status.charAt(0) + status.slice(1).toLowerCase();
  const className = status === "DRAFT" ? "status-badge draft" : "status-badge confirmed";
  return createBadge(label, className);
}

function createInvoiceStatusBadge(value) {
  const status = String(value || "ACTIVE").toUpperCase();
  if (status === "INACTIVE") return createBadge("Inactive", "status-badge draft");
  if (status === "DRAFT") return createBadge("Draft", "status-badge draft");
  return createBadge("Confirmed", "status-badge confirmed");
}

function createFulfillmentBadge(value) {
  const label = String(value || "-").trim() || "-";
  const normalized = label.toLowerCase();
  let className = "fulfillment-badge neutral";
  if (normalized === "yes" || normalized === "paid") {
    className = "fulfillment-badge yes";
  } else if (normalized === "no" || normalized === "unpaid") {
    className = "fulfillment-badge no";
  } else if (normalized === "partially invoiced" || normalized === "partially paid") {
    className = "fulfillment-badge partial";
  }
  return createBadge(label, className);
}

function createSalesReturnStatusBadge(value) {
  const status = String(value || "OPEN").trim().toUpperCase();
  const label = status === "RECEIVED" ? "Received" : "Open";
  const className = status === "RECEIVED" ? "fulfillment-badge yes" : "fulfillment-badge partial";
  return createBadge(label, className);
}

function createCreditNoteStatusBadge(value) {
  const status = String(value || "ISSUED").trim().toUpperCase();
  let label = "Issued";
  let className = "fulfillment-badge partial";
  if (status === "USED") {
    label = "Used";
    className = "fulfillment-badge yes";
  } else if (status === "PARTIALLY_USED") {
    label = "Partially Used";
    className = "fulfillment-badge neutral";
  }
  return createBadge(label, className);
}

function formatPaymentStatusLabel(paymentStatus) {
  const normalized = String(paymentStatus || "UNPAID").trim().toUpperCase();
  if (normalized === "PAID") return "Paid";
  if (normalized === "PARTIALLY_PAID" || normalized === "PARTIAL") return "Partially Paid";
  return "Unpaid";
}

function getInvoiceOverdueDays(invoiceDate) {
  if (!invoiceDate) return 0;
  const dueDate = parseLocalDate(invoiceDate);
  const today = parseLocalDate(todayInputDate());
  if (!dueDate || !today) return 0;
  const diffDays = Math.round((today - dueDate) / (1000 * 60 * 60 * 24));
  return diffDays > 0 ? diffDays : 0;
}

function createInvoicePaymentStatus(record) {
  const paymentStatus = String(record?.paymentStatus || "UNPAID").trim().toUpperCase();
  const overdueDays = getInvoiceOverdueDays(record?.invoiceDate);
  if (paymentStatus !== "PAID" && overdueDays > 0) {
    const label = overdueDays === 1 ? "Overdue by 1 day" : `Overdue by ${overdueDays} days`;
    return createBadge(label, "fulfillment-badge overdue");
  }
  return createPaymentStatusBadge(formatPaymentStatusLabel(record?.paymentStatus));
}

function createPaymentStatusBadge(value) {
  const label = String(value || "Unpaid").trim() || "Unpaid";
  const normalized = label.toLowerCase();
  let className = "fulfillment-badge neutral";
  if (normalized === "paid") {
    className = "fulfillment-badge yes";
  } else if (normalized === "unpaid") {
    className = "fulfillment-badge no";
  } else if (normalized === "partially paid") {
    className = "fulfillment-badge partial";
  }
  return createBadge(label, className);
}

function appendFieldValue(cell, config, fieldName, value, record = null) {
  clearElement(cell);
  const content = getFieldValueContent(config, fieldName, value, record);
  if (typeof content === "string") {
    cell.textContent = content;
  } else {
    cell.appendChild(content);
  }
}

function getFieldValueContent(config, fieldName, value, record = null) {
  const field = getFieldMeta(fieldName);
  if (fieldName === "status") {
    if (state.activeModule === "salesReturns") return createSalesReturnStatusBadge(value);
    if (state.activeModule === "creditNotes") return createCreditNoteStatusBadge(value);
    if (state.activeModule === "invoices") return createInvoiceStatusBadge(value);
    return createStatusBadge(value);
  }
  if (fieldName === "paymentStatus") {
    if (state.activeModule === "invoices" && record) return createInvoicePaymentStatus(record);
    return createPaymentStatusBadge(formatPaymentStatusLabel(value));
  }
  if (state.activeModule === "salesOrders" && ["invoiced", "payment", "packed", "shipped"].includes(fieldName)) {
    return createFulfillmentBadge(value);
  }
  if (field.type === "relation" || field.ref) {
    const refRecord = typeof value === "object" ? value : findReference(field.ref, getId(value));
    return displayReference(field.ref, refRecord || value);
  }
  if (field.type === "number") return formatMoney(value);
  if (fieldName === "customer" && value) {
    return displayReference("customers", typeof value === "object" ? value : findReference("customers", getId(value)));
  }
  if (fieldName === "amount" || fieldName === "lineTotal") return formatMoney(value);
  return value || "-";
}

function createEmptyRow(colspan, message) {
  const row = document.createElement("tr");
  const cell = document.createElement("td");
  cell.className = "empty-state";
  cell.colSpan = colspan;
  cell.textContent = message;
  row.appendChild(cell);
  return row;
}

function populateSelect(select, records, getLabel, placeholder) {
  const currentValue = select.value;
  clearElement(select);
  const emptyOption = document.createElement("option");
  emptyOption.value = "";
  emptyOption.textContent = placeholder;
  select.appendChild(emptyOption);
  records.forEach((record) => {
    const option = document.createElement("option");
    option.value = record.id;
    option.textContent = getLabel(record);
    select.appendChild(option);
  });
  select.value = currentValue || "";
}

document.addEventListener("DOMContentLoaded", init);

function init() {
  initGenericFormValidation();
  document.querySelectorAll(".module-form").forEach((form) => {
    setModuleFormControlsEnabled(form, false);
  });
  bindEvents();
  loadAllData();
}

function bindEvents() {
  els.sidebarNav.addEventListener("click", (event) => {
    const button = event.target.closest(".nav-link");
    if (!button) return;
    switchView(button.dataset.view, button.dataset.module);
  });

  els.itemForm.addEventListener("submit", saveItem);
  els.itemWarehouseForm.addEventListener("submit", saveDetailWarehouseStock);
  els.genericForm.addEventListener("submit", (event) => {
    event.preventDefault();
    saveGenericRecord(event, false);
  });
  els.genericSubmit.addEventListener("click", (event) => {
    event.preventDefault();
    saveGenericRecord(event, false);
  });
  els.genericSaveDraft?.addEventListener("click", (event) => {
    event.preventDefault();
    saveGenericRecord(event, true);
  });
  els.inventorySettingsForm?.addEventListener("submit", saveInventorySettings);

  document.querySelector("#reset-item-form").addEventListener("click", resetItemForm);
  document.querySelector("#cancel-item-form").addEventListener("click", showItemList);
  document.querySelector("#new-item").addEventListener("click", showNewItemForm);
  document.querySelector("#refresh-items").addEventListener("click", loadAllData);
  document.querySelector("#close-item-details").addEventListener("click", hideItemDetails);
  els.addItemWarehouse.addEventListener("click", showDetailWarehouseForm);
  document.querySelector("#cancel-item-warehouse").addEventListener("click", hideDetailWarehouseForm);
  els.editSelectedItem.addEventListener("click", () => editItem(state.selectedItemId));
  els.toggleSelectedItem.addEventListener("click", () => toggleItemStatus(state.selectedItemId));
  els.deleteSelectedItem.addEventListener("click", () => deleteItem(state.selectedItemId));
  document.querySelector("#reset-generic-form").addEventListener("click", resetGenericForm);
  document.querySelector("#cancel-generic-form").addEventListener("click", showGenericList);
  els.newGeneric?.addEventListener("click", showNewGenericForm);
  document.querySelector("#refresh-generic").addEventListener("click", () => loadGenericModule(state.activeModule));
  document.querySelector("#close-generic-details").addEventListener("click", showGenericList);
  els.editGenericDetail.addEventListener("click", () => editGenericRecord(state.activeModule, state.selectedGenericId));
  els.toggleGenericDetail.addEventListener("click", () => toggleGenericStatus(state.activeModule, state.selectedGenericId));
  els.deleteGenericDetail.addEventListener("click", () => deleteGenericRecord(state.activeModule, state.selectedGenericId));
  els.convertSoInvoice.addEventListener("click", convertSalesOrderToInvoice);
  els.createSoPackage.addEventListener("click", createSalesOrderPackage);
  els.createSoShipment.addEventListener("click", createSalesOrderShipment);
  els.createSoReturn?.addEventListener("click", createSalesOrderReturn);
  els.receiveSalesReturn?.addEventListener("click", receiveSalesReturnDetail);
  els.createSoCreditNote?.addEventListener("click", createSalesReturnCreditNote);
  els.recordInvoicePayment?.addEventListener("click", () => showInvoicePaymentForm());
  els.invoicePaymentForm?.addEventListener("submit", submitInvoicePayment);
  document.querySelector("#cancel-invoice-payment")?.addEventListener("click", hideInvoicePaymentForm);
  els.addGenericLine?.addEventListener("click", () => addGenericLineRow());
  els.invoicePaymentApplyCredit?.addEventListener("change", () => {
    updateInvoicePaymentUI();
    if (els.invoicePaymentApplyCredit?.checked) {
      els.invoicePaymentCreditAmount?.focus();
    }
  });
  els.invoicePaymentCreditAmount?.addEventListener("input", updateInvoicePaymentUI);
  els.invoicePaymentCreditAmount?.addEventListener("change", updateInvoicePaymentUI);
}

function switchView(viewName, moduleKey = null) {
  els.sidebarNav.querySelectorAll(".nav-link").forEach((button) => {
    const sameStaticView = button.dataset.view === viewName && viewName !== "generic";
    const sameModule = viewName === "generic" && button.dataset.module === moduleKey;
    button.classList.toggle("active", sameStaticView || sameModule);
  });

  Object.entries(els.views).forEach(([key, view]) => {
    view.classList.toggle("active-view", key === viewName);
  });

  if (viewName === "settings") {
    state.activeModule = null;
    els.pageTitle.textContent = "Inventory Settings";
    renderInventorySettingsForm();
    return;
  }

  if (viewName === "generic") {
    openGenericModule(moduleKey);
    return;
  }

  state.activeModule = null;
  els.pageTitle.textContent = "Items";
  showItemList();
}

function showItemList() {
  els.itemListPanel.classList.remove("hidden");
  els.itemFormPanel.classList.add("hidden");
  els.itemDetailsPanel.classList.add("hidden");
  state.selectedItemId = null;
}

async function showNewItemForm() {
  await loadWarehouseReference();
  renderItemWarehouseOptions();
  resetItemForm();
  els.itemFormPanel.classList.remove("hidden");
  els.itemListPanel.classList.add("hidden");
  els.itemDetailsPanel.classList.add("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function loadAllData() {
  await loadItems();
  await loadWarehouseReference();
  await loadWarehouseStock();
  await loadInventorySettings();
  renderItemWarehouseOptions();
  if (state.activeModule) {
    await loadModuleReferences(state.activeModule);
    await loadGenericModule(state.activeModule);
  }
}

async function reloadItemData() {
  await loadItems();
  await loadWarehouseStock();
  renderItemWarehouseOptions();
}

async function loadItems() {
  try {
    state.items = await apiRequest("/items");
    state.references.items = state.items;
    renderItems();
    renderItemWarehouseOptions();
  } catch (error) {
    showMessage(error.message, true);
  }
}

async function loadWarehouseStock() {
  try {
    state.warehouseStock = await apiRequest("/warehouse-stock");
    renderItems();
  } catch (error) {
    state.warehouseStock = [];
    showMessage(error.message, true);
  }
}

async function loadReferences(keys = Object.keys(REFERENCES)) {
  await Promise.all(
    keys.map(async (key) => {
      const config = REFERENCES[key];
      if (!config) return;
      if (key === "items") {
        state.references.items = state.items;
        return;
      }
      try {
        state.references[key] = await apiRequest(config.endpoint);
      } catch {
        state.references[key] = [];
      }
    })
  );
}

async function loadModuleReferences(moduleKey) {
  const form = document.querySelector(`#module-form-${moduleKey}`);
  if (!form) return;
  const refs = new Set();
  form.querySelectorAll("[data-ref]").forEach((el) => refs.add(el.dataset.ref));
  const templateId = MODULES[moduleKey]?.lines?.template;
  if (templateId) {
    document.getElementById(templateId)?.content.querySelectorAll("[data-ref]").forEach((el) => refs.add(el.dataset.ref));
  }
  await loadReferences([...refs]);
}

async function loadWarehouseReference() {
  try {
    state.references.warehouses = await apiRequest("/warehouses");
  } catch {
    state.references.warehouses = [];
  }
}

async function loadInventorySettings() {
  try {
    state.inventorySettings = await apiRequest("/inventory-settings");
    renderInventorySettingsForm();
  } catch (error) {
    state.inventorySettings = { allowExcessInvoiceQuantity: false };
    showMessage(error.message, true);
  }
}

function renderInventorySettingsForm() {
  if (!els.allowExcessInvoiceQuantity) return;
  els.allowExcessInvoiceQuantity.checked = !!state.inventorySettings?.allowExcessInvoiceQuantity;
}

async function saveInventorySettings(event) {
  event.preventDefault();

  const payload = {
    allowExcessInvoiceQuantity: els.allowExcessInvoiceQuantity.checked,
  };

  try {
    state.inventorySettings = await apiRequest("/inventory-settings", {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    renderInventorySettingsForm();
    showMessage("Inventory settings saved.");
  } catch (error) {
    showMessage(error.message, true);
  }
}

async function validateInvoiceBeforeSave() {
  // Sales-order invoices are capped by remaining order quantity on the server.
  // Available-for-sale is already reduced when the order commits stock, so do not re-check it here.
  return null;
}

async function apiRequest(path, options = {}) {
  const baseUrl = API_BASE.replace(/\/$/, "");
  const headers = {
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${baseUrl}${path}`, {
    headers,
    ...options,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || `Request failed with status ${response.status}`);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

async function saveItem(event) {
  event.preventDefault();

  const id = itemFields.id.value;
  const currentItem = id ? state.items.find((item) => item.id === Number(id)) : null;
  const payload = {
    itemCode: currentItem?.itemCode || generateItemCode(),
    sku: emptyToNull(itemFields.sku.value),
    name: itemFields.name.value.trim(),
    description: emptyToNull(itemFields.description.value),
    itemType: currentItem?.itemType || "NORMAL",
    inventoryTracking: currentItem?.inventoryTracking || "TRACKED",
    unit: emptyToNull(itemFields.unit.value),
    purchasePrice: numberOrNull(itemFields.purchasePrice.value),
    sellingPrice: numberOrNull(itemFields.sellingPrice.value),
    reorderLevel: currentItem?.reorderLevel ?? null,
    status: currentItem?.status || "ACTIVE",
  };

  try {
    const savedItem = await apiRequest(id ? `/items/${id}` : "/items", {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(payload),
    });

    await saveItemWarehouseStock(savedItem);
    resetItemForm();
    await reloadItemData();
    showItemList();
    showMessage(`Item ${id ? "updated" : "created"} successfully.`);
  } catch (error) {
    showMessage(error.message, true);
  }
}

async function saveItemWarehouseStock(item) {
  const warehouseId = Number(itemFields.loadingWarehouse.value);
  const stockOnHand = numberOrNull(itemFields.openingQuantity.value);
  if (!warehouseId || stockOnHand === null) return;

  const existing = state.warehouseStock.find(
    (stock) => getId(stock.item) === item.id && getId(stock.warehouse) === warehouseId
  );
  const payload = {
    warehouse: { id: warehouseId },
    item: { id: item.id },
    stockOnHand,
    committedStock: committedStockValue(existing),
    quantityInTransit: existing?.quantityInTransit ?? 0,
  };

  const savedStock = await apiRequest(existing ? `/warehouse-stock/${existing.id}` : "/warehouse-stock", {
    method: existing ? "PUT" : "POST",
    body: JSON.stringify(payload),
  });
  upsertWarehouseStock(savedStock);
}

async function editItem(id) {
  if (!id) return;
  const item = await apiRequest(`/items/${id}`);
  if (!item) return;
  upsertItem(item);
  await loadWarehouseReference();
  renderItemWarehouseOptions();

  itemFields.id.value = item.id;
  itemFields.sku.value = item.sku || "";
  itemFields.name.value = item.name || "";
  itemFields.unit.value = item.unit || "";
  itemFields.purchasePrice.value = item.purchasePrice ?? "";
  itemFields.sellingPrice.value = item.sellingPrice ?? "";
  itemFields.description.value = item.description || "";

  const stock = getItemStockRows(item.id)[0];
  itemFields.loadingWarehouse.value = getId(stock?.warehouse) || "";
  itemFields.openingQuantity.value = stockOnHandValue(stock) ?? "";

  els.itemFormTitle.textContent = "Edit Item";
  els.itemSubmit.textContent = "Update Item";
  els.itemFormPanel.classList.remove("hidden");
  els.itemListPanel.classList.add("hidden");
  els.itemDetailsPanel.classList.add("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function deleteItem(id) {
  const item = state.items.find((record) => record.id === id);
  if (!confirm(`Delete item "${displayItem(item)}"?`)) return;

  try {
    const stockRows = getItemStockRows(id);
    await Promise.all(stockRows.map((stock) => apiRequest(`/warehouse-stock/${stock.id}`, { method: "DELETE" })));
    await apiRequest(`/items/${id}`, { method: "DELETE" });
    hideItemDetails();
    await reloadItemData();
    showMessage("Item deleted successfully.");
  } catch (error) {
    showMessage(error.message, true);
  }
}

async function toggleItemStatus(id) {
  if (!id) return;
  const item = state.items.find((record) => record.id === id);
  if (!item) return;

  const nextStatus = item.status === "INACTIVE" ? "ACTIVE" : "INACTIVE";
  const payload = {
    ...item,
    status: nextStatus,
  };

  try {
    await apiRequest(`/items/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    await reloadItemData();
    if (state.selectedItemId === id) {
      await showItemDetails(id);
    }
    showMessage(`Item marked as ${nextStatus.toLowerCase()}.`);
  } catch (error) {
    showMessage(error.message, true);
  }
}

function upsertItem(item) {
  const index = state.items.findIndex((record) => record.id === item.id);
  if (index >= 0) {
    state.items[index] = item;
  } else {
    state.items.push(item);
  }
  state.references.items = state.items;
}

function upsertWarehouseStock(stock) {
  if (!stock?.id) return;
  const index = state.warehouseStock.findIndex((record) => record.id === stock.id);
  if (index >= 0) {
    state.warehouseStock[index] = stock;
  } else {
    state.warehouseStock.push(stock);
  }
}

async function showItemDetails(id) {
  const item = await apiRequest(`/items/${id}`);
  if (!item) return;
  upsertItem(item);
  state.selectedItemId = item.id;
  await loadWarehouseStock();
  hideDetailWarehouseForm();

  els.itemDetailsTitle.textContent = displayItem(item);
  els.toggleSelectedItem.textContent = item.status === "INACTIVE" ? "Active" : "Inactive";
  els.itemDetailsBody.querySelectorAll("[data-detail]").forEach((el) => {
    const key = el.dataset.detail;
    const map = {
      sku: item.sku,
      name: item.name,
      unit: item.unit,
      purchasePrice: formatMoney(item.purchasePrice),
      sellingPrice: formatMoney(item.sellingPrice),
      description: item.description,
    };
    el.textContent = map[key] || "-";
  });

  const stockRows = getItemStockRows(item.id);
  clearElement(els.itemStockTable);
  if (!stockRows.length) {
    els.itemStockTable.appendChild(createEmptyRow(6, "No warehouse stock available for this item."));
  } else {
    stockRows.forEach((stock) => {
      const row = document.createElement("tr");
      const cells = [
        displayReference("warehouses", stock.warehouse),
        formatMoney(stockOnHandValue(stock)),
        formatMoney(committedStockValue(stock)),
        formatMoney(availableForSaleValue(stock)),
        formatMoney(stock.quantityInTransit),
      ];
      cells.forEach((text) => {
        const cell = document.createElement("td");
        cell.textContent = text;
        row.appendChild(cell);
      });
      const actionsCell = document.createElement("td");
      actionsCell.className = "actions";
      const editButton = document.createElement("button");
      editButton.className = "secondary";
      editButton.type = "button";
      editButton.textContent = "Edit";
      editButton.addEventListener("click", () => editDetailWarehouseStock(stock.id));
      actionsCell.appendChild(editButton);
      row.appendChild(actionsCell);
      els.itemStockTable.appendChild(row);
    });
  }

  els.itemDetailsPanel.classList.remove("hidden");
  els.itemListPanel.classList.add("hidden");
  els.itemFormPanel.classList.add("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function showDetailWarehouseForm() {
  if (!state.selectedItemId) return;
  state.selectedWarehouseStockId = null;

  await loadWarehouseReference();
  const availableWarehouseCount = renderDetailWarehouseOptions();
  if (!availableWarehouseCount) {
    showMessage("All active warehouses are already added for this item.", true);
    return;
  }

  els.detailWarehouseQuantity.value = "";
  els.detailWarehouse.disabled = false;
  els.itemWarehouseSubmit.textContent = "Save Warehouse";
  els.itemWarehouseForm.classList.remove("hidden");
}

function hideDetailWarehouseForm() {
  els.itemWarehouseForm.reset();
  state.selectedWarehouseStockId = null;
  els.detailWarehouse.disabled = false;
  els.itemWarehouseSubmit.textContent = "Save Warehouse";
  els.itemWarehouseForm.classList.add("hidden");
}

function renderDetailWarehouseOptions(selectedWarehouseId = null) {
  const usedWarehouseIds = new Set(getItemStockRows(state.selectedItemId).map((stock) => getId(stock.warehouse)));
  const warehouses = (state.references.warehouses || []).filter(
    (warehouse) =>
      (warehouse.status || "ACTIVE").toUpperCase() === "ACTIVE" &&
      (!usedWarehouseIds.has(warehouse.id) || warehouse.id === selectedWarehouseId)
  );

  populateSelect(
    els.detailWarehouse,
    warehouses,
    (warehouse) => displayReference("warehouses", warehouse),
    "Choose warehouse"
  );
  els.detailWarehouse.value = selectedWarehouseId || "";
  return warehouses.length;
}

async function editDetailWarehouseStock(stockId) {
  const stock = state.warehouseStock.find((record) => record.id === stockId);
  if (!stock) return;

  state.selectedWarehouseStockId = stock.id;
  await loadWarehouseReference();
  renderDetailWarehouseOptions(getId(stock.warehouse));
  els.detailWarehouse.value = getId(stock.warehouse) || "";
  els.detailWarehouse.disabled = true;
  els.detailWarehouseQuantity.value = stockOnHandValue(stock) ?? "";
  els.itemWarehouseSubmit.textContent = "Update Warehouse";
  els.itemWarehouseForm.classList.remove("hidden");
}

async function saveDetailWarehouseStock(event) {
  event.preventDefault();
  if (!state.selectedItemId) return;

  const warehouseId = Number(els.detailWarehouse.value);
  const stockOnHand = numberOrNull(els.detailWarehouseQuantity.value);
  if (!warehouseId || stockOnHand === null) return;

  const existingStock = state.selectedWarehouseStockId
    ? state.warehouseStock.find((record) => record.id === state.selectedWarehouseStockId)
    : null;
  const payload = {
    warehouse: { id: warehouseId },
    item: { id: state.selectedItemId },
    stockOnHand,
    committedStock: committedStockValue(existingStock),
    quantityInTransit: existingStock?.quantityInTransit ?? 0,
  };

  try {
    await apiRequest(existingStock ? `/warehouse-stock/${existingStock.id}` : "/warehouse-stock", {
      method: existingStock ? "PUT" : "POST",
      body: JSON.stringify(payload),
    });
    hideDetailWarehouseForm();
    await showItemDetails(state.selectedItemId);
    showMessage(`Warehouse ${existingStock ? "updated" : "added to item"} successfully.`);
  } catch (error) {
    showMessage(error.message, true);
  }
}

function hideItemDetails() {
  showItemList();
}

function resetItemForm() {
  els.itemForm.reset();
  itemFields.id.value = "";
  itemFields.loadingWarehouse.value = "";
  itemFields.openingQuantity.value = "";
  els.itemFormTitle.textContent = "New Item";
  els.itemSubmit.textContent = "Save Item";
}

async function openGenericModule(moduleKey) {
  if (!MODULES[moduleKey]) return;
  state.activeModule = moduleKey;
  state.selectedGenericId = null;
  renderGenericShell(moduleKey);
  await loadModuleReferences(moduleKey);
  await loadGenericModule(moduleKey);
  showGenericList();
}

async function loadGenericModule(moduleKey) {
  if (!moduleKey) return;
  const config = MODULES[moduleKey];

  try {
    const requests = [apiRequest(config.listEndpoint || config.endpoint)];
    const lineEndpoint = config.lines?.endpoint;
    if (lineEndpoint && !config.combineLinesWithParent) {
      requests.push(apiRequest(lineEndpoint));
    }

    const [records, lines = []] = await Promise.all(requests);
    state.records[moduleKey] = mergeListRecords(moduleKey, records, state.records[moduleKey] || []);
    state.references[moduleKey] = state.records[moduleKey];
    if (config.combineLinesWithParent) {
      state.lineRecords[moduleKey] = [];
    } else if (config.lines) {
      state.lineRecords[moduleKey] = lines;
    }
    renderGenericTable(moduleKey);
  } catch (error) {
    showMessage(error.message, true);
  }
}

function renderGenericShell(moduleKey) {
  const config = MODULES[moduleKey];
  els.pageTitle.textContent = config.title;
  els.genericFormTitle.textContent = `New ${singular(config.title)}`;
  els.genericHelp.textContent = config.help;
  els.genericSubmit.textContent = `Save ${singular(config.title)}`;
  els.genericListTitle.textContent = `${config.title} List`;
  showActiveModuleForm();
  showActiveModuleTableHead();
  updateGenericDraftButton(moduleKey);
  els.newGeneric?.classList.toggle("hidden", config.allowCreate === false);
  renderGenericLinesShell(config);
  if (moduleKey === "salesOrders") {
    bindSalesOrderFormEvents();
  }
  renderGenericTable(moduleKey);
  showGenericList();
}

function showGenericList() {
  els.genericListPanel.classList.remove("hidden");
  els.genericFormPanel.classList.add("hidden");
  els.genericDetailsPanel.classList.add("hidden");
  state.selectedGenericId = null;
  hideSalesOrderDetailActions();
  hideInvoiceDetailActions();
  hideSalesReturnDetailActions();
}

function showNewGenericForm() {
  const config = MODULES[state.activeModule];
  if (config?.allowCreate === false) return;

  if (state.activeModule === "salesOrders") {
    loadWarehouseStock().then(() => {
      resetGenericForm();
      els.genericFormPanel.classList.remove("hidden");
      els.genericListPanel.classList.add("hidden");
      els.genericDetailsPanel.classList.add("hidden");
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    return;
  }

  resetGenericForm();
  updateGenericDraftButton();
  els.genericFormPanel.classList.remove("hidden");
  els.genericListPanel.classList.add("hidden");
  els.genericDetailsPanel.classList.add("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderGenericLinesShell(config) {
  if (!config.lines) {
    els.genericLines.classList.add("hidden");
    clearElement(els.genericLineRows);
    return;
  }

  els.genericLines.classList.remove("hidden");
  els.genericLinesTitle.textContent = config.lines.title;
  els.genericOrderTotal.classList.toggle("hidden", !config.showOrderTotal);
  clearElement(els.genericLineRows);
  if (els.genericOrderTotalValue) {
    els.genericOrderTotalValue.textContent = "0.00";
  }
  addGenericLineRow();
  updateSalesOrderTotal();
}

function addGenericLineRow(line = {}) {
  const moduleKey = state.activeModule;
  const config = MODULES[moduleKey];
  if (!config?.lines) return;

  const template = document.getElementById(config.lines.template);
  if (!template) return;

  const row = template.content.firstElementChild.cloneNode(true);
  row.dataset.lineId = line.id || "";
  stripNativeRequired(row);
  els.genericLineRows.appendChild(row);

  populateRelationSelects(row);
  fillFormFields(row, line);
  bindGenericLineRowEvents(row);
  if (moduleKey === "salesOrders") {
    loadSalesOrderAvailableQty(row);
  }
  row.querySelector("button.danger").addEventListener("click", () => {
    clearOrRemoveRow(row, els.genericLineRows);
    updateSalesOrderTotal();
  });
  updateSalesOrderTotal();
}

function bindGenericLineRowEvents(row) {
  if (state.activeModule === "inventoryAdjustments") {
    const itemSelect = row.querySelector('[data-field="item"]');
    const newQuantityInput = row.querySelector('[data-field="newQuantity"]');
    if (!itemSelect) return;

    itemSelect.addEventListener("change", () => loadAdjustmentItemQuantity(row));
    newQuantityInput?.addEventListener("input", () => updateAdjustmentDifference(row));
    return;
  }

  if (state.activeModule === "salesOrders") {
    const itemSelect = row.querySelector('[data-field="item"]');
    const qtyInput = row.querySelector('[data-field="orderedQty"]');
    const rateInput = row.querySelector('[data-field="rate"]');
    if (!itemSelect) return;

    itemSelect.addEventListener("change", () => {
      loadSalesOrderItemRate(row);
      loadSalesOrderAvailableQty(row);
      updateSalesOrderTotal();
    });
    qtyInput?.addEventListener("input", updateSalesOrderTotal);
    rateInput?.addEventListener("input", updateSalesOrderTotal);
  }
}

function bindSalesOrderFormEvents() {
  const warehouseSelect = getActiveModuleForm()?.querySelector('[data-field="warehouse"]');
  warehouseSelect?.addEventListener("change", updateAllSalesOrderAvailableQty);
}

function getSelectedSalesOrderWarehouseId() {
  return Number(getActiveModuleForm()?.querySelector('[data-field="warehouse"]')?.value) || null;
}

function loadSalesOrderAvailableQty(row) {
  const itemSelect = row.querySelector('[data-field="item"]');
  const availableInput = row.querySelector("[data-available-for-sale]");
  if (!itemSelect || !availableInput) return;

  const itemId = Number(itemSelect.value);
  const warehouseId = getSelectedSalesOrderWarehouseId();
  if (!itemId || !warehouseId) {
    availableInput.value = "-";
    return;
  }

  const stock = state.warehouseStock.find(
    (record) => getId(record.item) === itemId && getId(record.warehouse) === warehouseId
  );
  const available = availableForSaleValue(stock);
  availableInput.value = available == null ? formatMoney(0) : formatMoney(available);
}

function updateAllSalesOrderAvailableQty() {
  els.genericLineRows.querySelectorAll(".line-row").forEach((row) => {
    loadSalesOrderAvailableQty(row);
  });
}

function updateSalesOrderTotal() {
  if (state.activeModule !== "salesOrders") return;
  if (!els.genericOrderTotalValue) return;

  const total = calculateSalesOrderLinesTotal(
    [...els.genericLineRows.querySelectorAll(".line-row")].map((row) => ({
      orderedQty: row.querySelector('[data-field="orderedQty"]')?.value,
      rate: row.querySelector('[data-field="rate"]')?.value,
    }))
  );
  els.genericOrderTotalValue.textContent = formatMoney(total || 0);
}

function calculateSalesOrderLinesTotal(lines) {
  return lines.reduce((sum, line) => {
    const qty = numberOrNull(line.orderedQty);
    const rate = numberOrNull(line.rate);
    if (qty === null || rate === null) return sum;
    return sum + qty * rate;
  }, 0);
}

function calculateInvoiceLinesTotal(lines) {
  return lines.reduce((sum, line) => {
    const qty = numberOrNull(line.quantity);
    const rate = numberOrNull(line.rate);
    const tax = numberOrNull(line.tax) ?? 0;
    if (qty === null || rate === null) return sum;
    return sum + qty * rate + tax;
  }, 0);
}

function calculateModuleLinesTotal(moduleKey, lines) {
  if (moduleKey === "invoices") {
    return calculateInvoiceLinesTotal(lines);
  }
  return calculateSalesOrderLinesTotal(lines);
}

async function loadSalesOrderItemRate(row) {
  const itemSelect = row.querySelector('[data-field="item"]');
  const rateInput = row.querySelector('[data-field="rate"]');
  if (!itemSelect || !rateInput) return;

  const itemId = Number(itemSelect.value);
  if (!itemId) {
    rateInput.value = "";
    return;
  }

  try {
    let item = findReference("items", itemId);
    if (!item || item.sellingPrice == null) {
      item = await apiRequest(`/items/${itemId}`);
      upsertItem(item);
    }
    rateInput.value = item?.sellingPrice ?? "";
    updateSalesOrderTotal();
  } catch (error) {
    rateInput.value = "";
    showMessage(error.message, true);
  }
}

async function loadAdjustmentItemQuantity(row) {
  const itemSelect = row.querySelector('[data-field="item"]');
  const oldQuantityInput = row.querySelector('[data-field="oldQuantity"]');
  if (!itemSelect || !oldQuantityInput) return;

  if (!itemSelect.value) {
    oldQuantityInput.value = "";
    updateAdjustmentDifference(row);
    return;
  }

  try {
    const item = await apiRequest(`/items/${itemSelect.value}`);
    upsertItem(item);
    const warehouseId = Number(getActiveModuleForm()?.querySelector('[data-field="warehouse"]')?.value);
    if (!warehouseId) {
      oldQuantityInput.value = "";
      updateAdjustmentDifference(row);
      showMessage("Choose a warehouse before selecting an item.", true);
      return;
    }

    const stockRows = Array.isArray(item?.warehouseStock) ? item.warehouseStock : [];
    const stock = stockRows.find((row) => getId(row.warehouse) === warehouseId);
    oldQuantityInput.value = stockOnHandValue(stock) ?? "";
    if (!stock) {
      showMessage("No warehouse stock found for this item in the selected warehouse.", true);
    }
    updateAdjustmentDifference(row);
  } catch (error) {
    oldQuantityInput.value = "";
    updateAdjustmentDifference(row);
    showMessage(error.message, true);
  }
}

function updateAdjustmentDifference(row) {
  const oldQuantityInput = row.querySelector('[data-field="oldQuantity"]');
  const newQuantityInput = row.querySelector('[data-field="newQuantity"]');
  const differenceInput = row.querySelector('[data-field="difference"]');
  if (!oldQuantityInput || !newQuantityInput || !differenceInput) return;

  const oldQuantity = numberOrNull(oldQuantityInput.value);
  const newQuantity = numberOrNull(newQuantityInput.value);
  differenceInput.value = oldQuantity === null || newQuantity === null
    ? ""
    : Number((newQuantity - oldQuantity).toFixed(3));
}

function resetGenericForm() {
  const moduleKey = state.activeModule;
  const config = MODULES[moduleKey];
  if (!config) return;

  els.genericForm.reset();
  els.genericId.value = "";
  stripNativeRequired();
  populateRelationSelects(els.genericForm);
  showActiveModuleForm(moduleKey);
  setDefaultFormValues(getActiveModuleForm());
  renderGenericLinesShell(config);
  els.genericFormTitle.textContent = `New ${singular(config.title)}`;
  els.genericSubmit.textContent = `Save ${singular(config.title)}`;
  updateGenericDraftButton(moduleKey);
}

async function saveGenericRecord(event, asDraft = false) {
  event.preventDefault();

  const moduleKey = state.activeModule;
  const config = MODULES[moduleKey];
  if (!config) return;

  showActiveModuleForm(moduleKey);
  stripNativeRequired();

  const id = els.genericId.value;
  const requiredInputs = getDraftRequiredInputs(config);
  if (asDraft) {
    setInputsRequired(requiredInputs, false);
  } else if (!validateGenericForm()) {
    return;
  }

  const statusInput = getActiveModuleForm()?.querySelector('[data-field="status"]');
  if (statusInput) {
    if (asDraft) {
      statusInput.value = "DRAFT";
    } else if (moduleKey === "invoices") {
      statusInput.value = "ACTIVE";
    } else {
      statusInput.value = "CONFIRMED";
    }
  }

  let payload;
  if (moduleKey === "creditNotes") {
    const fields = collectFields(getActiveModuleForm());
    payload = {
      creditNoteNumber: fields.creditNoteNumber,
      salesReturn: fields.salesReturn,
    };
  } else {
    payload = collectFields(getActiveModuleForm());
  }

  if (moduleKey === "invoices") {
    payload.status = asDraft ? "DRAFT" : "ACTIVE";
  }
  if (moduleKey === "salesReturns") {
    if (!payload.status) {
      const existing = id
        ? (state.records.salesReturns || []).find((record) => String(record.id) === String(id))
        : null;
      payload.status = existing?.status || "OPEN";
    }
    if (!payload.customer && payload.invoice) {
      const invoiceId = getId(payload.invoice);
      const invoice =
        (state.records.invoices || []).find((record) => record.id === invoiceId) ||
        (state.references.invoices || []).find((record) => record.id === invoiceId);
      const customerId = getId(invoice?.customer);
      if (customerId) {
        payload.customer = { id: customerId };
      }
    }
  }
  if (config.combineLinesWithParent && config.lines?.detailField) {
    payload[config.lines.detailField] = collectGenericLines(config, asDraft).map((line) =>
      line.id ? { id: line.id, ...line.payload } : line.payload
    );
  }

  if (moduleKey === "invoices" && !asDraft) {
    const invoiceError = await validateInvoiceBeforeSave();
    if (invoiceError) {
      showMessage(invoiceError, true);
      return;
    }
  }

  try {
    const saved = await apiRequest(id ? `${config.endpoint}/${id}` : config.endpoint, {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(payload),
    });

    if (config.combineLinesWithParent) {
      upsertRecord(moduleKey, saved);
    }

    if (config.lines && !config.combineLinesWithParent) {
      await syncGenericLines(moduleKey, saved.id);
    }

    await loadModuleReferences(moduleKey);
    if (moduleKey === "inventoryAdjustments" || moduleKey === "transferOrders" || moduleKey === "shipments") {
      await loadWarehouseStock();
    }
    await loadGenericModule(moduleKey);
    resetGenericForm();
    showGenericList();
    if (asDraft) {
      showMessage(`${singular(config.title)} saved as draft.`);
    } else {
      showMessage(`${singular(config.title)} ${id ? "updated" : "created"} successfully.`);
    }
  } catch (error) {
    showMessage(error.message, true);
  } finally {
    if (asDraft) {
      setInputsRequired(requiredInputs, true);
    }
  }
}

async function syncGenericLines(moduleKey, parentId) {
  const config = MODULES[moduleKey];
  const existing = (state.lineRecords[moduleKey] || []).filter((line) => getId(line[config.lines.parentField]) === parentId);
  const usedIds = new Set();

  for (const line of collectGenericLines(config)) {
    const payload = {
      [config.lines.parentField]: { id: parentId },
      ...line.payload,
    };
    const saved = await apiRequest(line.id ? `${config.lines.endpoint}/${line.id}` : config.lines.endpoint, {
      method: line.id ? "PUT" : "POST",
      body: JSON.stringify(payload),
    });

    if (saved?.id) {
      usedIds.add(saved.id);
    }
  }

  const removed = existing.filter((line) => !usedIds.has(line.id));
  await Promise.all(removed.map((line) => apiRequest(`${config.lines.endpoint}/${line.id}`, { method: "DELETE" })));
}

function collectGenericLines(config, asDraft = false) {
  const rows = [...els.genericLineRows.querySelectorAll(".line-row")];
  return rows
    .map((row) => ({
      id: row.dataset.lineId ? Number(row.dataset.lineId) : null,
      payload: collectFields(row),
    }))
    .filter((line) => {
      const hasValue = Object.values(line.payload).some((value) => value !== null && value !== "");
      if (!hasValue) return false;
      if (asDraft) return true;
      return line.payload.item != null;
    });
}

function getLineFieldLabel(moduleKey, fieldName) {
  const templateId = MODULES[moduleKey]?.lines?.template;
  const template = templateId ? document.getElementById(templateId) : null;
  const input = template?.content.querySelector(`[data-field="${fieldName}"]`);
  const label = input?.closest("label");
  if (!label) return fieldName;
  const text = label.childNodes[0]?.textContent?.trim() || fieldName;
  return text.replace(/\s*\*$/, "");
}

function getDraftRequiredInputs(config) {
  const inputs = [];
  (config.draftOptionalFields || []).forEach((fieldName) => {
    const input = getActiveModuleForm()?.querySelector(`[data-field="${fieldName}"]`);
    if (input) inputs.push(input);
  });
  if (config.lines?.lineFields) {
    els.genericLineRows.querySelectorAll(".line-row").forEach((row) => {
      config.lines.lineFields.forEach((fieldName) => {
        const input = row.querySelector(`[data-field="${fieldName}"]`);
        if (isInputRequired(input)) inputs.push(input);
      });
    });
  }
  return inputs;
}

function getInputLabel(input) {
  const label = input.closest("label");
  if (!label) return "This field";
  const text = label.childNodes[0]?.textContent?.trim() || "This field";
  return text.replace(/\s*\*$/, "");
}

function validateGenericForm() {
  const activeForm = getActiveModuleForm();
  if (!activeForm) return false;

  for (const input of activeForm.querySelectorAll("input:not([type='hidden']), select, textarea")) {
    if (input.disabled) continue;
    if (isInputRequired(input) && !String(input.value ?? "").trim()) {
      showMessage(`${getInputLabel(input)} is required.`, true);
      focusInputSafely(input);
      return false;
    }
  }

  const config = MODULES[state.activeModule];
  if (!config?.lines?.lineFields) return true;

  let hasLine = false;
  for (const row of els.genericLineRows.querySelectorAll(".line-row")) {
    const hasValue = config.lines.lineFields.some((fieldName) => {
      const value = row.querySelector(`[data-field="${fieldName}"]`)?.value;
      return value !== null && value !== "";
    });
    if (!hasValue) continue;
    hasLine = true;

    for (const fieldName of config.lines.lineFields) {
      const input = row.querySelector(`[data-field="${fieldName}"]`);
      if (!isInputRequired(input) || input.disabled) continue;
      if (!String(input.value ?? "").trim()) {
        showMessage(`${getLineFieldLabel(state.activeModule, fieldName)} is required on each line item.`, true);
        focusInputSafely(input);
        return false;
      }
    }
  }

  if (config.combineLinesWithParent && config.lines && !hasLine) {
    showMessage("Add at least one line item.", true);
    return false;
  }

  return true;
}

function setInputsRequired(inputs, required) {
  inputs.forEach((input) => {
    if (required) {
      input.dataset.required = "true";
    } else {
      delete input.dataset.required;
    }
    input.removeAttribute("required");
  });
}

async function editGenericRecord(moduleKey, id) {
  const config = MODULES[moduleKey];
  let record = (state.records[moduleKey] || []).find((item) => item.id === id);
  if (!config || !record) return;

  if (moduleKey === "salesOrders") {
    await loadWarehouseStock();
  }

  if (config.lines?.detailField) {
    record = await apiRequest(`${config.endpoint}/${id}`);
    upsertRecord(moduleKey, record);
    state.lineRecords[moduleKey] = Array.isArray(record[config.lines.detailField])
      ? record[config.lines.detailField]
      : [];
  }

  els.genericId.value = record.id;
  fillFormFields(getActiveModuleForm(), record);

  if (config.lines) {
    clearElement(els.genericLineRows);
    const lines = getGenericLinesForRecord(moduleKey, id);
    if (lines.length) {
      lines.forEach((line) => addGenericLineRow(line));
    } else {
      addGenericLineRow();
    }
  }

  els.genericFormTitle.textContent = `Edit ${singular(config.title)}`;
  els.genericSubmit.textContent = `Save ${singular(config.title)}`;
  updateGenericDraftButton(moduleKey);
  showActiveModuleForm(moduleKey);
  els.genericFormPanel.classList.remove("hidden");
  els.genericListPanel.classList.add("hidden");
  els.genericDetailsPanel.classList.add("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function showGenericDetails(moduleKey, id) {
  const config = MODULES[moduleKey];
  if (!config) return;

  state.activeModule = moduleKey;
  const record = await apiRequest(`${config.endpoint}/${id}`);
  state.selectedGenericId = record.id;
  upsertRecord(moduleKey, record);
  if (config.lines?.detailField && Array.isArray(record[config.lines.detailField])) {
    state.lineRecords[moduleKey] = record[config.lines.detailField];
  }

  if (moduleKey === "salesReturns") {
    await loadGenericModule("creditNotes");
  }

  els.genericDetailsTitle.textContent = displayRecord(record);
  els.genericDetailsHelp.textContent = `${singular(config.title)} details.`;
  const canToggleStatus = config.allowStatusToggle !== false && !!getActiveModuleForm()?.querySelector('[data-field="status"]');
  els.toggleGenericDetail.classList.toggle("hidden", !canToggleStatus);
  const isReceivedReturn = moduleKey === "salesReturns" && String(record.status || "").toUpperCase() === "RECEIVED";
  els.deleteGenericDetail.classList.toggle("hidden", config.allowDelete === false || isReceivedReturn);
  els.editGenericDetail.classList.toggle("hidden", isReceivedReturn);
  els.toggleGenericDetail.textContent = record.status === "INACTIVE" ? "Active" : "Inactive";
  renderGenericDetailsBody(moduleKey, config, record);
  renderSalesOrderDetailActions(record);
  renderInvoiceDetailActions(record);
  renderSalesReturnDetailActions(record);
  renderGenericDetailLines(moduleKey, record.id);
  renderInvoicePaymentsHistory(record);

  els.genericDetailsPanel.classList.remove("hidden");
  els.genericListPanel.classList.add("hidden");
  els.genericFormPanel.classList.add("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderGenericDetailsBody(moduleKey, config, record) {
  showActiveModuleDetails(moduleKey);
  const details = document.querySelector(`#module-details-${moduleKey}`);
  if (!details) return;

  details.querySelectorAll("[data-detail]").forEach((el) => {
    const key = el.dataset.detail;
    const content = formatDetailValue(moduleKey, key, record);
    clearElement(el);
    if (typeof content === "string") {
      el.textContent = content;
    } else {
      el.appendChild(content);
    }
  });
}

function formatDetailValue(moduleKey, key, record) {
  const value = record[key];
  if (key === "availableCreditNote") {
    return formatMoney(Math.max(Number(record.amount || 0) - Number(record.amountUsed || 0), 0));
  }
  if (key === "status") {
    if (moduleKey === "salesReturns") return createSalesReturnStatusBadge(value);
    if (moduleKey === "creditNotes") return createCreditNoteStatusBadge(value);
    if (moduleKey === "invoices") return createInvoiceStatusBadge(value);
    return createStatusBadge(value);
  }
  if (key === "paymentStatus") return createInvoicePaymentStatus(record);
  if (moduleKey === "salesOrders" && ["invoiced", "payment", "packed", "shipped"].includes(key)) {
    return createFulfillmentBadge(value);
  }
  if (moduleKey === "salesOrders" && ["invoiceId", "packageId", "shipmentId"].includes(key)) {
    if (!value) return "-";
    const modules = { invoiceId: "invoices", packageId: "packages", shipmentId: "shipments" };
    return createLinkButton(`#${value}`, () => openRelatedRecord(modules[key], value));
  }
  const input = getFieldInput(moduleKey, key);
  if (input?.dataset.ref) {
    return displayReference(input.dataset.ref, value);
  }
  if (input?.type === "number" || ["totalAmount", "amountPaid", "balanceDue", "availableCredit", "amount", "amountUsed", "quantity"].includes(key)) {
    return formatMoney(value);
  }
  if (input?.type === "datetime-local") {
    return value || "-";
  }
  return value || "-";
}

async function openRelatedRecord(moduleKey, id) {
  state.activeModule = moduleKey;
  renderGenericShell(moduleKey);
  await loadModuleReferences(moduleKey);
  await loadGenericModule(moduleKey);
  await showGenericDetails(moduleKey, id);

  els.sidebarNav.querySelectorAll(".nav-link").forEach((button) => {
    const isActive = button.dataset.view === "generic" && button.dataset.module === moduleKey;
    button.classList.toggle("active", isActive);
  });
  Object.entries(els.views).forEach(([key, view]) => {
    view.classList.toggle("active-view", key === "generic");
  });
  els.pageTitle.textContent = MODULES[moduleKey].title;
}

function renderSalesOrderDetailActions(record) {
  const isSalesOrder = state.activeModule === "salesOrders";
  const isDraft = String(record.status || "").toUpperCase() === "DRAFT";
  const isFullyInvoiced = record.invoiced === "Yes";
  const isShipped = record.shipped === "Yes";
  els.convertSoInvoice.classList.toggle("hidden", !isSalesOrder || isDraft || isFullyInvoiced);
  els.createSoPackage.classList.toggle("hidden", !isSalesOrder || isDraft || record.packed === "Yes");
  els.createSoShipment.classList.toggle(
    "hidden",
    !isSalesOrder || isDraft || record.packed !== "Yes" || isShipped
  );
  els.createSoReturn?.classList.toggle("hidden", !isSalesOrder || isDraft || !isShipped);
}

function hideSalesOrderDetailActions() {
  els.convertSoInvoice.classList.add("hidden");
  els.createSoPackage.classList.add("hidden");
  els.createSoShipment.classList.add("hidden");
  els.createSoReturn?.classList.add("hidden");
}

function renderSalesReturnDetailActions(record) {
  const isSalesReturn = state.activeModule === "salesReturns";
  const isOpen = String(record.status || "OPEN").toUpperCase() === "OPEN";
  const isReceived = String(record.status || "").toUpperCase() === "RECEIVED";
  const hasCreditNote = salesReturnHasCreditNote(record.id);
  els.receiveSalesReturn?.classList.toggle("hidden", !isSalesReturn || !isOpen);
  els.createSoCreditNote?.classList.toggle("hidden", !isSalesReturn || !isReceived || hasCreditNote);
}

function salesReturnHasCreditNote(salesReturnId) {
  return (state.records.creditNotes || []).some(
    (creditNote) => getId(creditNote.salesReturn) === salesReturnId
  );
}

function hideSalesReturnDetailActions() {
  els.receiveSalesReturn?.classList.add("hidden");
  els.createSoCreditNote?.classList.add("hidden");
}

async function receiveSalesReturnDetail() {
  const id = state.selectedGenericId;
  if (!id) return;

  if (!confirm("Mark this sales return as received and add quantities back to the warehouse?")) {
    return;
  }

  try {
    const updated = await apiRequest(`/sales-returns/${id}/receive`, { method: "POST" });
    upsertRecord("salesReturns", updated);
    await loadWarehouseStock();
    await loadGenericModule("creditNotes");
    await showGenericDetails("salesReturns", id);
    showMessage("Sales return marked as received. Warehouse stock updated.");
  } catch (error) {
    showMessage(error.message, true);
  }
}

async function createSalesReturnCreditNote() {
  const id = state.selectedGenericId;
  if (!id) return;

  try {
    const draft = await apiRequest(`/sales-returns/${id}/credit-note-draft`);
    await openCreditNoteFormFromSalesReturn(draft);
  } catch (error) {
    showMessage(error.message, true);
  }
}

async function openCreditNoteFormFromSalesReturn(draft) {
  state.activeModule = "creditNotes";
  renderGenericShell("creditNotes");
  await loadModuleReferences("creditNotes");
  await loadGenericModule("creditNotes");
  await loadModuleReferences("salesReturns");

  resetGenericForm();
  populateRelationSelects(els.genericForm);
  fillFormFields(getActiveModuleForm(), {
    creditNoteNumber: draft.creditNoteNumber,
    salesReturn: draft.salesReturn,
    amount: draft.totalAmount,
  });

  const amountInput = getActiveModuleForm()?.querySelector('[data-field="amount"]');
  if (amountInput) {
    amountInput.readOnly = true;
  }

  clearElement(els.genericLineRows);
  (draft.items || []).forEach((line) => {
    addGenericLineRow({
      item: line.item,
      quantity: line.quantity,
      rate: line.rate,
      lineTotal: line.lineTotal,
    });
  });
  els.genericLineRows.querySelectorAll(".line-row input, .line-row select").forEach((input) => {
    input.disabled = true;
  });

  els.genericFormTitle.textContent = "New Credit Note from Sales Return";
  els.genericFormPanel.classList.remove("hidden");
  els.genericListPanel.classList.add("hidden");
  els.genericDetailsPanel.classList.add("hidden");
  hideSalesReturnDetailActions();
  navigateToGenericModule("creditNotes");
}

function renderInvoicePaymentsHistory(record) {
  if (state.activeModule !== "invoices") {
    els.invoicePaymentHistory.classList.add("hidden");
    return;
  }

  els.invoicePaymentHistory.classList.remove("hidden");
  const payments = Array.isArray(record.payments) ? record.payments : [];
  clearElement(els.invoicePaymentHistoryBody);
  if (!payments.length) {
    els.invoicePaymentHistoryBody.appendChild(createEmptyRow(3, "No payments recorded yet."));
    return;
  }

  payments.forEach((payment) => {
    const row = document.createElement("tr");
    [payment.paymentDate || "-", formatMoney(payment.amount), payment.notes || "-"].forEach((text) => {
      const cell = document.createElement("td");
      cell.textContent = text;
      row.appendChild(cell);
    });
    els.invoicePaymentHistoryBody.appendChild(row);
  });
}

function renderInvoiceDetailActions(record) {
  const isInvoice = state.activeModule === "invoices";
  const isDraft = String(record.status || "").toUpperCase() === "DRAFT";
  const balanceDue = Number(record.balanceDue ?? 0);
  const canRecordPayment = isInvoice && !isDraft && balanceDue > 0;
  els.recordInvoicePayment?.classList.toggle("hidden", !canRecordPayment);
  hideInvoicePaymentForm();
}

function hideInvoiceDetailActions() {
  els.recordInvoicePayment?.classList.add("hidden");
  hideInvoicePaymentForm();
}

function getInvoicePaymentContext() {
  const form = els.invoicePaymentForm;
  if (!form) return { balanceDue: 0, availableCredit: 0 };
  return {
    balanceDue: Number(form.dataset.balanceDue || 0),
    availableCredit: Number(form.dataset.availableCredit || 0),
  };
}

function setInvoicePaymentContext(balanceDue, availableCredit) {
  if (!els.invoicePaymentForm) return;
  els.invoicePaymentForm.dataset.balanceDue = String(balanceDue);
  els.invoicePaymentForm.dataset.availableCredit = String(availableCredit);
}

async function resolveInvoiceAvailableCredit(record) {
  let availableCredit = Number(record.availableCredit ?? 0);
  const customerId = getId(record.customer);
  if (customerId) {
    try {
      const customer = await apiRequest(`/customers/${customerId}`);
      availableCredit = Math.max(availableCredit, Number(customer?.availableCredit ?? 0));
    } catch {
      // Keep invoice-level credit when customer lookup fails.
    }
  }
  return availableCredit;
}

function updateInvoicePaymentUI() {
  const { balanceDue, availableCredit } = getInvoicePaymentContext();
  const useCredit = !!els.invoicePaymentApplyCredit?.checked;
  const maxCredit = Math.min(Math.max(availableCredit, 0), Math.max(balanceDue, 0));

  els.invoicePaymentCreditWrap?.classList.toggle("hidden", !useCredit);

  if (!useCredit) {
    els.invoicePaymentAmount.readOnly = false;
    els.invoicePaymentAmount.value = balanceDue > 0 ? balanceDue.toFixed(2) : "";
    els.invoicePaymentAmount.max = balanceDue.toFixed(2);
    els.invoicePaymentSummary?.classList.add("hidden");
    return;
  }

  if (els.invoicePaymentCreditAmount) {
    els.invoicePaymentCreditAmount.max = maxCredit.toFixed(2);
  }

  let creditAmount = Number(els.invoicePaymentCreditAmount?.value);
  if (Number.isNaN(creditAmount) || creditAmount < 0) {
    creditAmount = 0;
  }
  if (creditAmount > maxCredit) {
    creditAmount = maxCredit;
    if (els.invoicePaymentCreditAmount) {
      els.invoicePaymentCreditAmount.value = maxCredit.toFixed(2);
    }
  }

  const cashAmount = Math.max(balanceDue - creditAmount, 0);
  els.invoicePaymentAmount.value = cashAmount.toFixed(2);
  els.invoicePaymentAmount.readOnly = true;
  els.invoicePaymentAmount.max = cashAmount.toFixed(2);

  els.invoicePaymentSummary?.classList.remove("hidden");
  if (els.invoicePaymentSummaryCredit) {
    els.invoicePaymentSummaryCredit.textContent = formatMoney(creditAmount);
  }
  if (els.invoicePaymentSummaryCash) {
    els.invoicePaymentSummaryCash.textContent = formatMoney(cashAmount);
  }
  if (els.invoicePaymentSummaryTotal) {
    els.invoicePaymentSummaryTotal.textContent = formatMoney(creditAmount + cashAmount);
  }
  if (els.invoicePaymentSummaryBalance) {
    els.invoicePaymentSummaryBalance.textContent = formatMoney(balanceDue);
  }
}

async function showInvoicePaymentForm() {
  const id = state.selectedGenericId;
  if (!id || !els.invoicePaymentForm) return;

  try {
    const record = await apiRequest(`/invoices/${id}`);
    upsertRecord("invoices", record);

    const balanceDue = Number(record.balanceDue ?? 0);
    const availableCredit = await resolveInvoiceAvailableCredit(record);
    if (balanceDue <= 0) {
      showMessage("This invoice has no balance due.", true);
      return;
    }

    setInvoicePaymentContext(balanceDue, availableCredit);
    els.invoicePaymentDate.value = todayInputDate();
    els.invoicePaymentNotes.value = "";
    els.invoicePaymentBalance.textContent = formatMoney(balanceDue);
    els.invoicePaymentCredit.textContent = formatMoney(availableCredit);

    els.invoicePaymentApplyCredit.checked = false;
    els.invoicePaymentApplyCredit.disabled = availableCredit <= 0;
    if (els.invoicePaymentCreditAmount) {
      els.invoicePaymentCreditAmount.value = "";
    }

    els.invoicePaymentAmount.min = "0";
    els.invoicePaymentAmount.readOnly = false;
    updateInvoicePaymentUI();
    els.invoicePaymentForm.classList.remove("hidden");
    if (els.invoicePaymentApplyCredit.checked) {
      els.invoicePaymentCreditAmount?.focus();
    } else {
      els.invoicePaymentAmount.focus();
    }
  } catch (error) {
    showMessage(error.message, true);
  }
}

function hideInvoicePaymentForm() {
  els.invoicePaymentForm?.classList.add("hidden");
  els.invoicePaymentApplyCredit.checked = false;
  if (els.invoicePaymentCreditAmount) {
    els.invoicePaymentCreditAmount.value = "";
  }
  els.invoicePaymentSummary?.classList.add("hidden");
}

async function submitInvoicePayment(event) {
  event.preventDefault();
  const id = state.selectedGenericId;
  if (!id) return;

  const { balanceDue, availableCredit } = getInvoicePaymentContext();
  const useCredit = !!els.invoicePaymentApplyCredit?.checked;
  const creditAmount = useCredit ? Number(els.invoicePaymentCreditAmount?.value) : 0;
  const cashAmount = Number(els.invoicePaymentAmount.value);
  const maxCredit = Math.min(Math.max(availableCredit, 0), Math.max(balanceDue, 0));

  if (!useCredit) {
    if (!cashAmount || cashAmount <= 0) {
      showMessage("Enter the cash amount to collect.", true);
      return;
    }
    if (cashAmount > balanceDue + 0.009) {
      showMessage(`Cash amount cannot exceed balance due (${formatMoney(balanceDue)}).`, true);
      return;
    }
  } else {
    if (!creditAmount || creditAmount <= 0) {
      showMessage("Enter how much customer credit to apply.", true);
      els.invoicePaymentCreditAmount?.focus();
      return;
    }
    if (creditAmount > maxCredit + 0.009) {
      showMessage(`Credit amount cannot exceed ${formatMoney(maxCredit)}.`, true);
      return;
    }
    const expectedCash = Math.max(balanceDue - creditAmount, 0);
    if (Math.abs(cashAmount - expectedCash) > 0.009) {
      showMessage(`Cash to collect should be ${formatMoney(expectedCash)} after applying credit.`, true);
      updateInvoicePaymentUI();
      return;
    }
  }

  const totalPayment = (useCredit ? creditAmount : 0) + cashAmount;
  if (totalPayment <= 0) {
    showMessage("Enter a payment amount.", true);
    return;
  }
  if (totalPayment > balanceDue + 0.009) {
    showMessage(`Total payment cannot exceed balance due (${formatMoney(balanceDue)}).`, true);
    return;
  }

  try {
    const payload = {
      amount: cashAmount > 0 ? cashAmount : 0,
      paymentDate: els.invoicePaymentDate.value || todayInputDate(),
      notes: emptyToNull(els.invoicePaymentNotes.value),
      applyCredit: useCredit,
    };
    if (useCredit) {
      payload.creditAmount = creditAmount;
    }

    const updated = await apiRequest(`/invoices/${id}/record-payment`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    upsertRecord("invoices", updated);
    hideInvoicePaymentForm();
    await showGenericDetails("invoices", id);
    showMessage("Payment recorded successfully.");
  } catch (error) {
    showMessage(error.message, true);
  }
}

async function convertSalesOrderToInvoice() {
  const id = state.selectedGenericId;
  if (!id) return;

  try {
    const draft = await apiRequest(`/sales-orders/${id}/invoice-draft`);
    await openInvoiceFormFromSalesOrder(draft);
  } catch (error) {
    showMessage(error.message, true);
  }
}

async function openInvoiceFormFromSalesOrder(draft) {
  state.activeModule = "invoices";
  renderGenericShell("invoices");
  await loadModuleReferences("invoices");
  await loadGenericModule("invoices");

  resetGenericForm();
  updateGenericDraftButton("invoices");
  populateRelationSelects(els.genericForm);
  fillFormFields(getActiveModuleForm(), {
    invoiceNumber: draft.invoiceNumber,
    customer: draft.customer,
    salesOrder: draft.salesOrder,
    invoiceDate: draft.invoiceDate || todayInputDate(),
  });

  clearElement(els.genericLineRows);
  (draft.items || []).forEach((line) => {
    addGenericLineRow({
      item: line.item,
      quantity: line.quantity,
      rate: line.rate,
      tax: line.tax ?? 0,
    });
  });
  if (!draft.items?.length) {
    addGenericLineRow();
  }

  els.genericFormTitle.textContent = "New Invoice from Sales Order";
  els.genericFormPanel.classList.remove("hidden");
  els.genericListPanel.classList.add("hidden");
  els.genericDetailsPanel.classList.add("hidden");
  hideSalesOrderDetailActions();
  navigateToGenericModule("invoices");
}

async function createSalesOrderPackage() {
  const id = state.selectedGenericId;
  if (!id) return;

  try {
    const draft = await apiRequest(`/sales-orders/${id}/package-draft`);
    await openPackageFormFromSalesOrder(draft);
  } catch (error) {
    showMessage(error.message, true);
  }
}

async function createSalesOrderShipment() {
  const id = state.selectedGenericId;
  if (!id) return;

  try {
    const draft = await apiRequest(`/sales-orders/${id}/shipment-draft`);
    await openShipmentFormFromSalesOrder(draft);
  } catch (error) {
    showMessage(error.message, true);
  }
}

async function createSalesOrderReturn() {
  const id = state.selectedGenericId;
  if (!id) return;

  try {
    const draft = await apiRequest(`/sales-orders/${id}/return-draft`);
    await openSalesReturnFormFromSalesOrder(draft);
  } catch (error) {
    showMessage(error.message, true);
  }
}

async function openPackageFormFromSalesOrder(draft) {
  state.activeModule = "packages";
  renderGenericShell("packages");
  await loadModuleReferences("packages");
  await loadGenericModule("packages");

  resetGenericForm();
  populateRelationSelects(els.genericForm);
  fillFormFields(getActiveModuleForm(), {
    packageNumber: draft.packageNumber,
    salesOrder: draft.salesOrder,
    packedDate: draft.packedDate,
  });

  clearElement(els.genericLineRows);
  (draft.items || []).forEach((line) => {
    addGenericLineRow({
      item: line.item,
      quantity: line.quantity,
    });
  });
  if (!draft.items?.length) {
    addGenericLineRow();
  }

  els.genericFormTitle.textContent = "New Package from Sales Order";
  els.genericFormPanel.classList.remove("hidden");
  els.genericListPanel.classList.add("hidden");
  els.genericDetailsPanel.classList.add("hidden");
  hideSalesOrderDetailActions();
  navigateToGenericModule("packages");
}

async function openShipmentFormFromSalesOrder(draft) {
  state.activeModule = "shipments";
  renderGenericShell("shipments");
  await loadModuleReferences("shipments");
  await loadGenericModule("shipments");

  resetGenericForm();
  populateRelationSelects(els.genericForm);
  fillFormFields(getActiveModuleForm(), {
    shipmentNumber: draft.shipmentNumber,
    salesPackage: draft.salesPackage,
    carrier: draft.carrier,
    shipmentStatus: draft.shipmentStatus || "SHIPPED",
    shipmentDate: nowInputDateTime(),
  });

  els.genericFormTitle.textContent = "New Shipment from Sales Order";
  els.genericFormPanel.classList.remove("hidden");
  els.genericListPanel.classList.add("hidden");
  els.genericDetailsPanel.classList.add("hidden");
  hideSalesOrderDetailActions();
  navigateToGenericModule("shipments");
}

async function openSalesReturnFormFromSalesOrder(draft) {
  state.activeModule = "salesReturns";
  renderGenericShell("salesReturns");
  await loadModuleReferences("salesReturns");
  await loadGenericModule("salesReturns");
  await loadModuleReferences("invoices");

  resetGenericForm();
  populateRelationSelects(els.genericForm);
  fillFormFields(getActiveModuleForm(), {
    returnNumber: draft.returnNumber,
    invoice: draft.invoice,
  });

  clearElement(els.genericLineRows);
  (draft.items || []).forEach((line) => {
    addGenericLineRow({
      item: line.item,
      quantity: line.quantity,
      reason: line.reason || "",
    });
  });
  if (!draft.items?.length) {
    addGenericLineRow();
  }

  els.genericFormTitle.textContent = "New Sales Return from Sales Order";
  els.genericFormPanel.classList.remove("hidden");
  els.genericListPanel.classList.add("hidden");
  els.genericDetailsPanel.classList.add("hidden");
  hideSalesOrderDetailActions();
  navigateToGenericModule("salesReturns");
}

function navigateToGenericModule(moduleKey) {
  els.sidebarNav.querySelectorAll(".nav-link").forEach((button) => {
    const isActive = button.dataset.view === "generic" && button.dataset.module === moduleKey;
    button.classList.toggle("active", isActive);
  });
  Object.entries(els.views).forEach(([key, view]) => {
    view.classList.toggle("active-view", key === "generic");
  });
  els.pageTitle.textContent = MODULES[moduleKey].title;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function toggleGenericStatus(moduleKey, id) {
  const config = MODULES[moduleKey];
  const record = (state.records[moduleKey] || []).find((item) => item.id === id);
  if (!config || !record || !getActiveModuleForm()?.querySelector('[data-field="status"]')) return;

  const nextStatus = record.status === "INACTIVE" ? "ACTIVE" : "INACTIVE";
  try {
    await apiRequest(`${config.endpoint}/${id}`, {
      method: "PUT",
      body: JSON.stringify({ ...record, status: nextStatus }),
    });
    await loadGenericModule(moduleKey);
    await showGenericDetails(moduleKey, id);
    showMessage(`${singular(config.title)} marked as ${nextStatus.toLowerCase()}.`);
  } catch (error) {
    showMessage(error.message, true);
  }
}

function mergeListRecords(moduleKey, incoming, existing) {
  const byId = new Map(existing.map((record) => [record.id, record]));
  const preserveFields = [
    "balanceDue",
    "availableCredit",
    "totalAmount",
    "amountPaid",
    "payments",
    "paymentStatus",
    "items",
  ];

  const merged = incoming.map((record) => {
    const previous = byId.get(record.id);
    if (!previous) return record;
    const next = { ...previous, ...record };
    preserveFields.forEach((field) => {
      if (record[field] === undefined || record[field] === null) {
        next[field] = previous[field];
      }
    });
    return next;
  });

  incoming.forEach((record) => byId.delete(record.id));
  byId.forEach((record) => merged.push(record));
  return merged;
}

function upsertRecord(moduleKey, record) {
  const records = state.records[moduleKey] || [];
  const index = records.findIndex((item) => item.id === record.id);
  if (index >= 0) {
    records[index] = record;
  } else {
    records.push(record);
  }
  state.records[moduleKey] = records;
  state.references[moduleKey] = records;
}

function renderGenericDetailLines(moduleKey, recordId) {
  const config = MODULES[moduleKey];
  if (!config.lines) {
    els.genericDetailsLines.classList.add("hidden");
    return;
  }

  els.genericDetailsLines.classList.remove("hidden");
  const lines = getGenericLinesForRecord(moduleKey, recordId);

  clearElement(els.genericDetailsLinesHead);
  config.lines.lineFields.forEach((fieldName) => {
    const header = document.createElement("th");
    header.textContent = getLineFieldLabel(moduleKey, fieldName);
    els.genericDetailsLinesHead.appendChild(header);
  });

  clearElement(els.genericDetailsLinesBody);
  if (!lines.length) {
    els.genericDetailsLinesBody.appendChild(createEmptyRow(config.lines.lineFields.length, "No line items."));
  } else {
    lines.forEach((line) => {
      const row = document.createElement("tr");
      config.lines.lineFields.forEach((fieldName) => {
        const cell = document.createElement("td");
        appendFieldValue(cell, {}, fieldName, line[fieldName]);
        row.appendChild(cell);
      });
      els.genericDetailsLinesBody.appendChild(row);
    });
  }

  clearElement(els.genericDetailsLinesFoot);
  if (config.showOrderTotal) {
    const footRow = document.createElement("tr");
    const footCell = document.createElement("td");
    footCell.colSpan = config.lines.lineFields.length;
    footCell.className = "order-total-cell";
    const strong = document.createElement("strong");
    strong.textContent = `Total: ${formatMoney(calculateModuleLinesTotal(moduleKey, lines))}`;
    footCell.appendChild(strong);
    footRow.appendChild(footCell);
    els.genericDetailsLinesFoot.appendChild(footRow);
  }
}

function getGenericLinesForRecord(moduleKey, recordId) {
  const config = MODULES[moduleKey];
  if (!config?.lines) return [];

  if (config.combineLinesWithParent && config.lines.detailField) {
    const record = (state.records[moduleKey] || []).find((item) => item.id === recordId);
    if (record && Array.isArray(record[config.lines.detailField])) {
      return record[config.lines.detailField];
    }
    return state.lineRecords[moduleKey] || [];
  }

  const lines = state.lineRecords[moduleKey] || [];
  return lines.filter((line) => getId(line[config.lines.parentField]) === recordId);
}

async function deleteGenericRecord(moduleKey, id) {
  const config = MODULES[moduleKey];
  const record = (state.records[moduleKey] || []).find((item) => item.id === id);
  if (!config || !confirm(`Delete ${singular(config.title).toLowerCase()} "${displayRecord(record)}"?`)) return;

  try {
    if (config.lines && !config.combineLinesWithParent) {
      const lines = (state.lineRecords[moduleKey] || []).filter((line) => getId(line[config.lines.parentField]) === id);
      await Promise.all(lines.map((line) => apiRequest(`${config.lines.endpoint}/${line.id}`, { method: "DELETE" })));
    }
    await apiRequest(`${config.endpoint}/${id}`, { method: "DELETE" });
    await loadModuleReferences(moduleKey);
    await loadGenericModule(moduleKey);
    resetGenericForm();
    showGenericList();
    showMessage(`${singular(config.title)} deleted successfully.`);
  } catch (error) {
    showMessage(error.message, true);
  }
}

function renderGenericTable(moduleKey) {
  const config = MODULES[moduleKey];
  if (!config) return;

  showActiveModuleTableHead();
  clearElement(els.genericTableBody);
  const records = state.records[moduleKey] || [];
  if (!records.length) {
    els.genericTableBody.appendChild(createEmptyRow(config.tableFields.length, "No records found. Create one with the New button."));
    return;
  }

  records.forEach((record) => {
    const row = document.createElement("tr");
    row.className = "clickable-row";
    if (record.status === "INACTIVE") {
      row.classList.add("inactive-row");
    }
    row.addEventListener("click", () => showGenericDetails(moduleKey, record.id));
    config.tableFields.forEach((field) => {
      const cell = document.createElement("td");
      appendFieldValue(cell, config, field, record[field], record);
      row.appendChild(cell);
    });
    els.genericTableBody.appendChild(row);
  });
}

function collectFields(container) {
  if (!container) return {};
  return [...container.querySelectorAll("[data-field]")].reduce((payload, input) => {
    const name = input.dataset.field;
    if (input.dataset.ref) {
      payload[name] = input.value ? { id: Number(input.value) } : null;
    } else if (input.type === "number") {
      payload[name] = numberOrNull(input.value);
    } else {
      payload[name] = emptyToNull(input.value);
    }
    return payload;
  }, {});
}

function fillFormFields(container, record = {}) {
  if (!container) return;
  populateRelationSelects(container);
  container.querySelectorAll("[data-field]").forEach((input) => {
    const name = input.dataset.field;
    const rawValue = input.dataset.ref ? getId(record[name]) : record[name];
    const value = input.type === "datetime-local" ? formatDateTimeLocal(rawValue) : rawValue;
    input.value = value ?? "";
  });
}

function formatDateTimeLocal(value) {
  if (!value) return "";
  return String(value).replace(" ", "T").slice(0, 16);
}

function setDefaultFormValues(container) {
  if (!container) return;
  container.querySelectorAll("[data-field]").forEach((input) => {
    if (input.name === "status" || input.dataset.field === "status") {
      if (input.type !== "hidden") input.value = "ACTIVE";
    }
  });
  const orderDate = container.querySelector('[data-field="orderDate"]');
  if (orderDate && state.activeModule === "salesOrders") orderDate.value = todayInputDate();
  const invoiceDate = container.querySelector('[data-field="invoiceDate"]');
  if (invoiceDate && state.activeModule === "invoices") invoiceDate.value = todayInputDate();
  const shipmentDate = container.querySelector('[data-field="shipmentDate"]');
  if (shipmentDate && state.activeModule === "shipments") shipmentDate.value = nowInputDateTime();
  const warehouse = container.querySelector('[data-field="warehouse"]');
  if (warehouse && state.activeModule === "salesOrders") {
    const firstWarehouse = getActiveWarehouses()[0];
    if (firstWarehouse) warehouse.value = firstWarehouse.id;
  }
}

function todayInputDate() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function nowInputDateTime() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}T${hours}:${minutes}`;
}

function parseLocalDate(value) {
  if (!value) return null;
  const normalized = String(value).slice(0, 10);
  const parts = normalized.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function populateRelationSelects(container) {
  container.querySelectorAll("select[data-ref]").forEach((select) => {
    const refKey = select.dataset.ref;
    populateSelect(
      select,
      state.references[refKey] || [],
      (record) => displayReference(refKey, record),
      `Choose ${refKey}`
    );
  });
}

function renderItems() {
  clearElement(els.itemsTable);
  if (!state.items.length) {
    els.itemsTable.appendChild(createEmptyRow(3, "No items found. Create one with the New button."));
    return;
  }

  state.items.forEach((item) => {
    const row = document.createElement("tr");
    row.className = "clickable-row";
    if (item.status === "INACTIVE") {
      row.classList.add("inactive-row");
    }
    row.addEventListener("click", () => showItemDetails(item.id));

    const nameCell = document.createElement("td");
    const nameStrong = document.createElement("strong");
    nameStrong.textContent = item.name || "-";
    const description = document.createElement("small");
    description.textContent = item.description || "";
    nameCell.append(nameStrong, document.createElement("br"), description);

    const skuCell = document.createElement("td");
    skuCell.textContent = item.sku || "-";

    const priceCell = document.createElement("td");
    priceCell.textContent = formatMoney(item.sellingPrice);

    row.append(nameCell, skuCell, priceCell);
    els.itemsTable.appendChild(row);
  });
}

function getActiveWarehouses() {
  return (state.references.warehouses || []).filter(
    (warehouse) => (warehouse.status || "ACTIVE").toUpperCase() === "ACTIVE"
  );
}

function renderItemWarehouseOptions() {
  populateSelect(
    itemFields.loadingWarehouse,
    getActiveWarehouses(),
    (warehouse) => displayReference("warehouses", warehouse),
    "Choose warehouse"
  );
}

function getItemStockRows(itemId) {
  return state.warehouseStock.filter((stock) => getId(stock.item) === itemId);
}

function stockOnHandValue(stock) {
  if (!stock) return null;
  if (stock.stockOnHand != null && stock.stockOnHand !== "") return stock.stockOnHand;
  const available = Number(stock.quantityAvailable ?? 0);
  const committed = Number(committedStockValue(stock));
  return available + committed;
}

function committedStockValue(stock) {
  return stock?.committedStock ?? stock?.quantityReserved ?? 0;
}

function availableForSaleValue(stock) {
  if (!stock) return null;
  if (stock.availableForSale != null && stock.availableForSale !== "") return stock.availableForSale;
  if (stock.quantityAvailable != null && stock.quantityAvailable !== "") return stock.quantityAvailable;
  const onHand = Number(stockOnHandValue(stock) ?? 0);
  const committed = Number(committedStockValue(stock));
  return onHand - committed;
}

function generateItemCode() {
  const sku = emptyToNull(itemFields.sku.value);
  if (sku) return sku;
  return `ITEM-${Date.now()}`;
}

function displayReference(refKey, record) {
  if (!record) return "-";
  if (typeof record === "number") return `#${record}`;
  const fullRecord = findReference(refKey, getId(record)) || record;
  return REFERENCES[refKey]?.display(fullRecord) || displayRecord(fullRecord);
}

function displayRecord(record) {
  if (!record) return "-";
  return (
    record.name ||
    record.itemCode ||
    record.sku ||
    record.adjustmentNumber ||
    record.packageNumber ||
    record.shipmentNumber ||
    record.soNumber ||
    record.invoiceNumber ||
    record.returnNumber ||
    record.creditNoteNumber ||
    record.transferOrderNumber ||
    `Record #${record.id}`
  );
}

function displayItem(item) {
  if (!item) return "-";
  if (typeof item === "number") {
    return displayReference("items", findReference("items", item));
  }
  return item.name || item.sku || `Item #${item.id}`;
}

function findReference(refKey, id) {
  return (state.references[refKey] || []).find((record) => record.id === id);
}

function getId(record) {
  if (!record) return null;
  return typeof record === "object" ? record.id : record;
}

function numberOrNull(value) {
  return value === "" || value === null ? null : Number(value);
}

function emptyToNull(value) {
  const trimmed = String(value || "").trim();
  return trimmed || null;
}

function formatMoney(value) {
  if (value === null || value === undefined || value === "") return "-";
  return Number(value).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 3,
  });
}

function singular(title) {
  if (title.endsWith("ies")) return `${title.slice(0, -3)}y`;
  if (title.endsWith("s")) return title.slice(0, -1);
  return title;
}

function clearOrRemoveRow(row, container) {
  if (container.children.length === 1) {
    row.querySelectorAll("input, select, textarea").forEach((input) => {
      input.value = "";
    });
    row.dataset.lineId = "";
    return;
  }

  row.remove();
}

function showMessage(message, isError = false) {
  els.message.textContent = message;
  els.message.classList.toggle("error", isError);
  els.message.style.display = "block";

  window.clearTimeout(showMessage.timer);
  showMessage.timer = window.setTimeout(() => {
    els.message.style.display = "none";
  }, 5000);
}
