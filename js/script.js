/* Load Components after the page loads */
document.addEventListener("DOMContentLoaded", function () {
    // Navbar
    fetch("components/navbar.html")
        .then(response => {
            if (!response.ok) {
                throw new Error(`Navbar failed to load: ${response.status}`);
            }
            return response.text();
        })
        .then(data => {
            document.getElementById("navbar-placeholder").innerHTML = data;
        })
        .catch(error => {
            console.error("Error loading navbar:", error);
        });

    // Footer
    fetch("components/footer.html")
        .then(response => {
            if (!response.ok) {
                throw new Error(`Footer failed to load: ${response.status}`);
            }
            return response.text();
        })
        .then(data => {
            document.getElementById("footer-placeholder").innerHTML = data;
        })
        .catch(error => {
            console.error("Error loading footer:", error);
        });

});

/* jx — Menty shop cart and demo checkout */
(() => {
    "use strict";

    const STORAGE_KEY = "menty-shop-cart";
    const productCards = [...document.querySelectorAll("[data-product-card]")];
    const cartPanel = document.querySelector("[data-cart-panel]");
    const cartBackdrop = document.querySelector("[data-cart-backdrop]");
    const cartItemsContainer = document.querySelector("[data-cart-items]");
    const emptyMessage = document.querySelector("[data-cart-empty]");
    const subtotalElement = document.querySelector("[data-cart-subtotal]");
    const checkoutSubtotalElement = document.querySelector("[data-checkout-subtotal]");
    const cartCountElements = document.querySelectorAll("[data-cart-count]");
    const checkoutButton = document.querySelector("[data-start-checkout]");
    const cartSummary = document.querySelector("[data-cart-summary]");
    const checkoutForm = document.querySelector("[data-checkout-form]");
    const checkoutConfirmation = document.querySelector("[data-checkout-confirmation]");
    const openCartButton = document.querySelector("[data-open-cart]");
    const closeCartButton = document.querySelector("[data-close-cart]");
    const backToCartButton = document.querySelector("[data-back-to-cart]");
    const finishCheckoutButton = document.querySelector("[data-finish-checkout]");

    if (!cartPanel || !cartItemsContainer) return;

    const money = (amount) => new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD"
    }).format(amount);

    const getProducts = () => {
        const products = {};
        productCards.forEach((card) => {
            products[card.dataset.id] = {
                id: card.dataset.id,
                name: card.dataset.name,
                price: Number(card.dataset.price)
            };
        });
        return products;
    };

    const products = getProducts();

    const loadCart = () => {
        try {
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
            if (!saved || typeof saved !== "object" || Array.isArray(saved)) return {};
            const validCart = {};
            Object.entries(saved).forEach(([id, quantity]) => {
                if (products[id] && Number.isInteger(quantity) && quantity > 0) {
                    validCart[id] = quantity;
                }
            });
            return validCart;
        } catch {
            return {};
        }
    };

    let cart = loadCart();
    let lastFocusedElement = null;

    const saveCart = () => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
        } catch {
            // The cart remains usable for the current page session if storage is unavailable.
        }
    };

    const getCount = () => Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);

    const getSubtotal = () => Object.entries(cart).reduce((sum, [id, quantity]) => {
        return sum + (products[id] ? products[id].price * quantity : 0);
    }, 0);

    const makeElement = (tag, className, text) => {
        const element = document.createElement(tag);
        if (className) element.className = className;
        if (text !== undefined) element.textContent = text;
        return element;
    };

    const renderCart = () => {
        cartItemsContainer.replaceChildren();

        const entries = Object.entries(cart).filter(([id, quantity]) => products[id] && quantity > 0);
        const count = getCount();
        const subtotal = getSubtotal();

        cartCountElements.forEach((element) => {
            element.textContent = String(count);
        });

        emptyMessage.hidden = entries.length > 0;
        checkoutButton.disabled = entries.length === 0;
        subtotalElement.textContent = money(subtotal);
        checkoutSubtotalElement.textContent = money(subtotal);

        entries.forEach(([id, quantity]) => {
            const product = products[id];
            const item = makeElement("article", "cart-item");
            const details = makeElement("div");
            const title = makeElement("h3", "", product.name);
            const price = makeElement("p", "cart-item-price", `${money(product.price)} each`);
            const controls = makeElement("div", "cart-item-controls");

            const decrease = makeElement("button", "cart-quantity-button", "−");
            decrease.type = "button";
            decrease.dataset.cartAction = "decrease";
            decrease.dataset.id = id;
            decrease.setAttribute("aria-label", `Decrease quantity of ${product.name}`);

            const quantityText = makeElement("span", "cart-quantity", String(quantity));
            quantityText.setAttribute("aria-label", `Quantity: ${quantity}`);

            const increase = makeElement("button", "cart-quantity-button", "+");
            increase.type = "button";
            increase.dataset.cartAction = "increase";
            increase.dataset.id = id;
            increase.setAttribute("aria-label", `Increase quantity of ${product.name}`);

            const remove = makeElement("button", "cart-remove", "Remove");
            remove.type = "button";
            remove.dataset.cartAction = "remove";
            remove.dataset.id = id;
            remove.setAttribute("aria-label", `Remove ${product.name} from cart`);

            controls.append(decrease, quantityText, increase, remove);
            details.append(title, price, controls);

            const lineTotal = makeElement("p", "cart-line-total", money(product.price * quantity));
            item.append(details, lineTotal);
            cartItemsContainer.append(item);
        });
    };

    const openCart = () => {
        lastFocusedElement = document.activeElement;
        cartPanel.inert = false;
        cartPanel.setAttribute("aria-hidden", "false");
        cartPanel.classList.add("is-open");
        cartBackdrop.hidden = false;
        document.body.classList.add("cart-open");
        closeCartButton.focus();
    };

    const closeCart = () => {
        cartPanel.classList.remove("is-open");
        cartPanel.setAttribute("aria-hidden", "true");
        cartPanel.inert = true;
        cartBackdrop.hidden = true;
        document.body.classList.remove("cart-open");
        if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
            lastFocusedElement.focus();
        }
    };

    const showCartView = () => {
        checkoutForm.hidden = true;
        checkoutConfirmation.hidden = true;
        cartItemsContainer.parentElement.hidden = false;
        cartSummary.hidden = false;
    };

    const showCheckoutView = () => {
        cartItemsContainer.parentElement.hidden = true;
        cartSummary.hidden = true;
        checkoutConfirmation.hidden = true;
        checkoutForm.hidden = false;
        checkoutSubtotalElement.textContent = money(getSubtotal());
        checkoutForm.querySelector("input")?.focus();
    };

    document.addEventListener("click", (event) => {
        const addButton = event.target.closest("[data-add-to-cart]");
        if (addButton) {
            const id = addButton.dataset.addToCart;
            if (products[id]) {
                cart[id] = (cart[id] || 0) + 1;
                saveCart();
                renderCart();
                const originalText = addButton.textContent;
                addButton.textContent = "Added!";
                window.setTimeout(() => {
                    addButton.textContent = originalText;
                }, 900);
            }
            return;
        }

        const actionButton = event.target.closest("[data-cart-action]");
        if (actionButton) {
            const { id, cartAction } = actionButton.dataset;
            if (!products[id] || !cart[id]) return;

            if (cartAction === "increase") cart[id] += 1;
            if (cartAction === "decrease") cart[id] -= 1;
            if (cartAction === "remove" || cart[id] <= 0) delete cart[id];

            saveCart();
            renderCart();
            return;
        }

        if (event.target.closest("[data-open-cart]")) {
            showCartView();
            openCart();
        }
        if (event.target.closest("[data-close-cart]") || event.target === cartBackdrop) {
            closeCart();
        }
        if (event.target.closest("[data-start-checkout]") && !checkoutButton.disabled) {
            showCheckoutView();
        }
        if (event.target.closest("[data-back-to-cart]")) {
            showCartView();
            renderCart();
        }
        if (event.target.closest("[data-finish-checkout]")) {
            showCartView();
            closeCart();
            renderCart();
        }
    });

    checkoutForm.addEventListener("submit", (event) => {
        event.preventDefault();
        if (!checkoutForm.reportValidity() || getCount() === 0) return;

        cart = {};
        saveCart();
        renderCart();
        checkoutForm.hidden = true;
        cartItemsContainer.parentElement.hidden = true;
        cartSummary.hidden = true;
        checkoutConfirmation.hidden = false;
        finishCheckoutButton.focus();
    });

    document.addEventListener("keydown", (event) => {
        if (!cartPanel.classList.contains("is-open")) return;

        if (event.key === "Escape") {
            closeCart();
            return;
        }

        if (event.key === "Tab") {
            const focusable = [...cartPanel.querySelectorAll(
                'button:not([disabled]):not([hidden]), input:not([disabled]):not([hidden]), a[href]'
            )].filter((element) => element.offsetParent !== null);

            if (!focusable.length) return;
            const first = focusable[0];
            const last = focusable[focusable.length - 1];

            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        }
    });

    renderCart();
})();