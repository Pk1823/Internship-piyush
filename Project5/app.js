const products = [
  { id: 1, name: "Grid Notebook", price: 120, category: "Stationery", imageText: "Notebook" },
  { id: 2, name: "Smooth Gel Pens (5x)", price: 80, category: "Stationery", imageText: "Pen Pack" },
  { id: 3, name: "Study Desk Lamp", price: 650, category: "Workspace", imageText: "Desk Lamp" },
  { id: 4, name: "Extended Desk Mat", price: 299, category: "Workspace", imageText: "Desk Mat" },
  { id: 5, name: "Steel Flask (750ml)", price: 450, category: "Everyday", imageText: "Flask" },
  { id: 6, name: "Tech Cable Pouch", price: 240, category: "Accessories", imageText: "Cable Pouch" },
  { id: 7, name: "Foldable Laptop Riser", price: 799, category: "Accessories", imageText: "Laptop Riser" },
  { id: 8, name: "Index Sticky Tabs", price: 95, category: "Stationery", imageText: "Sticky Tabs" }
];

const STORAGE_KEY = "mini_shop_cart_state_v1";
const DELIVERY_FEE = 40;
const FREE_DELIVERY_THRESHOLD = 500;

let cart = loadCartFromStorage();

function loadCartFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function saveCartToStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
}

function formatINR(value) {
  return value.toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  });
}

function findProductById(id) {
  const numericId = Number(id);
  return products.find((item) => item.id === numericId);
}

function addToCart(id) {
  const product = findProductById(id);
  if (!product) return;
  cart[product.id] = (cart[product.id] || 0) + 1;
  saveCartToStorage();
  render();
}

function changeQuantity(id, delta) {
  const product = findProductById(id);
  if (!product || !(product.id in cart)) return;

  const updatedQty = cart[product.id] + delta;
  if (updatedQty <= 0) {
    delete cart[product.id];
  } else {
    cart[product.id] = updatedQty;
  }

  saveCartToStorage();
  render();
}

function removeItem(id) {
  const product = findProductById(id);
  if (!product) return;
  delete cart[product.id];
  saveCartToStorage();
  render();
}

function calculateTotals() {
  const entries = Object.entries(cart);

  const itemCount = entries.reduce((totalQty, [, qty]) => totalQty + Number(qty), 0);

  const subtotal = entries.reduce((sum, [id, qty]) => {
    const product = findProductById(id);
    if (!product) return sum;
    return sum + product.price * Number(qty);
  }, 0);

  const delivery = subtotal > 0 && subtotal < FREE_DELIVERY_THRESHOLD ? DELIVERY_FEE : 0;
  const total = subtotal + delivery;

  return { itemCount, subtotal, delivery, total };
}

function renderCatalogue() {
  const grid = document.getElementById("product-grid");
  grid.innerHTML = products
    .map(
      (product) => `
      <article class="product-card">
        <div class="product-thumb">${product.imageText}</div>
        <span class="product-category">${product.category}</span>
        <h3 class="product-title">${product.name}</h3>
        <p class="product-price">${formatINR(product.price)}</p>
        <button
          type="button"
          class="btn btn-primary"
          data-action="add"
          data-id="${product.id}"
        >
          Add to cart
        </button>
      </article>
    `
    )
    .join("");
}

function renderCart() {
  const container = document.getElementById("cart-container");
  const countEl = document.getElementById("cart-count");
  const checkoutBtn = document.getElementById("checkout-btn");

  const { itemCount, subtotal, delivery, total } = calculateTotals();
  countEl.textContent = `Items in cart: ${itemCount}`;

  const activeIds = Object.keys(cart);
  if (activeIds.length === 0) {
    container.innerHTML = `
      <p class="empty-cart">
        Your cart is empty right now. Click "Add to cart" on any item to begin.
      </p>
    `;
    checkoutBtn.disabled = true;
    return;
  }

  checkoutBtn.disabled = false;

  const rowsHtml = activeIds
    .map((id) => {
      const product = findProductById(id);
      if (!product) return "";
      const qty = cart[product.id];
      const lineTotal = product.price * qty;

      return `
        <tr>
          <td>${product.name}</td>
          <td>${formatINR(product.price)}</td>
          <td>
            <div class="qty-box">
              <button
                type="button"
                class="btn btn-qty"
                data-action="dec"
                data-id="${product.id}"
                aria-label="Decrease quantity of ${product.name}"
              >-</button>
              <span class="qty-value">${qty}</span>
              <button
                type="button"
                class="btn btn-qty"
                data-action="inc"
                data-id="${product.id}"
                aria-label="Increase quantity of ${product.name}"
              >+</button>
            </div>
          </td>
          <td>${formatINR(lineTotal)}</td>
          <td>
            <button
              type="button"
              class="btn btn-remove"
              data-action="remove"
              data-id="${product.id}"
              aria-label="Remove ${product.name}"
            >Remove</button>
          </td>
        </tr>
      `;
    })
    .join("");

  container.innerHTML = `
    <div class="table-wrap">
      <table class="cart-table">
        <thead>
          <tr>
            <th>Product</th>
            <th>Price</th>
            <th>Qty</th>
            <th>Line Total</th>
            <th>Remove</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
    <div class="totals-box">
      <div class="totals-row">
        <span>Subtotal</span>
        <strong>${formatINR(subtotal)}</strong>
      </div>
      <div class="totals-row">
        <span>Delivery Fee</span>
        <strong>${delivery === 0 ? "Free" : formatINR(delivery)}</strong>
      </div>
      <div class="totals-row grand">
        <span>Grand Total</span>
        <span>${formatINR(total)}</span>
      </div>
    </div>
  `;
}

function openCheckoutModal() {
  const dialog = document.getElementById("checkout-dialog");
  const summaryEl = document.getElementById("checkout-summary");
  const { subtotal, delivery, total } = calculateTotals();

  const listItems = Object.entries(cart)
    .map(([id, qty]) => {
      const product = findProductById(id);
      if (!product) return "";
      return `<li>${product.name} × ${qty} = <strong>${formatINR(product.price * qty)}</strong></li>`;
    })
    .join("");

  summaryEl.innerHTML = `
    <ul class="summary-list">${listItems}</ul>
    <div class="totals-box">
      <div class="totals-row">
        <span>Subtotal</span>
        <strong>${formatINR(subtotal)}</strong>
      </div>
      <div class="totals-row">
        <span>Delivery</span>
        <strong>${delivery === 0 ? "Free" : formatINR(delivery)}</strong>
      </div>
      <div class="totals-row grand">
        <span>Demo Total</span>
        <span>${formatINR(total)}</span>
      </div>
    </div>
  `;

  if (typeof dialog.showModal === "function") {
    dialog.showModal();
  }
}

function render() {
  renderCatalogue();
  renderCart();
}

document.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const { action, id } = button.dataset;
  if (action === "add") addToCart(id);
  if (action === "inc") changeQuantity(id, 1);
  if (action === "dec") changeQuantity(id, -1);
  if (action === "remove") removeItem(id);
});

document.getElementById("checkout-btn").addEventListener("click", openCheckoutModal);

render();