const billingButtons = {
  monthly: document.getElementById("btn-monthly"),
  yearly: document.getElementById("btn-yearly"),
};

const priceElements = document.querySelectorAll(".price");
const unitElements = document.querySelectorAll(".unit");

function setBillingPeriod(period) {
  const isYearly = period === "yearly";

  priceElements.forEach((el) => {
    const nextValue = el.dataset[period];
    if (nextValue) {
      el.textContent = nextValue;
    }
  });

  unitElements.forEach((el) => {
    el.textContent = isYearly ? "per year" : "per month";
  });

  Object.entries(billingButtons).forEach(([key, button]) => {
    const isSelected = key === period;
    button.classList.toggle("active", isSelected);
    button.setAttribute("aria-pressed", String(isSelected));
  });
}

billingButtons.monthly.addEventListener("click", () => setBillingPeriod("monthly"));
billingButtons.yearly.addEventListener("click", () => setBillingPeriod("yearly"));

// Initialize default billing state
setBillingPeriod("monthly");