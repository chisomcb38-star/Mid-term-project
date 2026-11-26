const API_URL = "https://fakestoreapi.com/products";

const CART_KEY = "chiswagsscornerCart";

const DELIVERY_FEE = 5;

let products = [];


function readCart() {

    try {

        return JSON.parse(
            localStorage.getItem(CART_KEY)
        ) || [];

    } catch {

        return [];

    }

}


function saveCart(cart) {

    localStorage.setItem(
        CART_KEY,
        JSON.stringify(cart)
    );

    updateCartCount();

}


function updateCartCount() {

    const cart = readCart();

    const count = cart.reduce(
        (total, item) => total + item.quantity,
        0
    );

    document.querySelectorAll(".cart-count")
        .forEach(element => {

            element.textContent = count;

        });

}

function money(amount) {

    return new Intl.NumberFormat(
        "en-US",
        {
            style: "currency",
            currency: "USD"
        }
    ).format(amount);

}


async function loadProducts() {

    const grid = document.getElementById(
        "product-grid"
    );

    if (!grid) return;

    try {

        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("API request failed");
        }

        products = await response.json();

        const categoryFilter =
            document.getElementById("category-filter");

        const categories = [
            ...new Set(
                products.map(product => product.category)
            )
        ];

        categories.forEach(category => {

            const option = document.createElement("option");

            option.value = category;

            option.textContent = category;

            categoryFilter.appendChild(option);

        });

        renderProducts(products);

        document.getElementById(
            "product-status"
        ).textContent = `${products.length} products`;

        document.getElementById("search-input")
            .addEventListener("input", applyFilters);

        document.getElementById("category-filter")
            .addEventListener("change", applyFilters);

        document.getElementById("sort-filter")
            .addEventListener("change", applyFilters);

    } catch (error) {

        grid.innerHTML =
            "<p>Unable to load products. Please refresh.</p>";

        console.error(error);

    }

}

function renderProducts(productList) {

    const grid = document.getElementById(
        "product-grid"
    );

    if (!grid) return;

    grid.innerHTML = "";

    if (productList.length === 0) {

        grid.innerHTML = "<p>No products found.</p>";

        return;

    }

    productList.forEach(product => {

        const card = document.createElement("article");

        card.className = "product-card";

        card.innerHTML = `

            <div class="product-image">

                <img
                    src="${escapeHTML(product.image)}"
                    alt="${escapeHTML(product.title)}"
                >

            </div>

            <p class="product-category">
                ${escapeHTML(product.category)}
            </p>

            <h3>
                ${escapeHTML(product.title)}
            </h3>

            <div class="product-bottom">

                <span class="price">
                    ${money(product.price)}
                </span>

                <button
                    class="add-btn"
                    data-add="${product.id}"
                >
                    Add to Cart +
                </button>

            </div>

            <p class="rating">
                ★ ${product.rating.rate}
            </p>

        `;

        grid.appendChild(card);

    });

    grid.querySelectorAll("[data-add]")
        .forEach(button => {

            button.addEventListener("click", () => {

                addToCart(Number(button.dataset.add));

            });

        });

}


function applyFilters() {

    const search = document.getElementById(
        "search-input"
    ).value.toLowerCase();

    const category = document.getElementById(
        "category-filter"
    ).value;

    const sort = document.getElementById(
        "sort-filter"
    ).value;


    let filtered = products.filter(product => {

        const matchesSearch =
            product.title.toLowerCase().includes(search);

        const matchesCategory =
            category === "all" ||
            product.category === category;

        return matchesSearch && matchesCategory;

    });


    if (sort === "low") {

        filtered.sort((a, b) => a.price - b.price);

    }

    if (sort === "high") {

        filtered.sort((a, b) => b.price - a.price);

    }

    if (sort === "rating") {

        filtered.sort(
            (a, b) => b.rating.rate - a.rating.rate
        );

    }


    renderProducts(filtered);

    document.getElementById(
        "product-status"
    ).textContent = `${filtered.length} products`;

}


function addToCart(productId) {

    const product = products.find(
        item => item.id === productId
    );

    if (!product) return;

    const cart = readCart();

    const existingProduct = cart.find(
        item => item.id === productId
    );

    if (existingProduct) {

        existingProduct.quantity++;

    } else {

        cart.push({

            id: product.id,

            title: product.title,

            price: product.price,

            image: product.image,

            quantity: 1

        });

    }

    saveCart(cart);

    alert("Product added to cart!");

}

function renderCheckout() {

    const container = document.getElementById(
        "cart-items"
    );

    if (!container) return;

    const cart = readCart();

    container.innerHTML = "";

    document.getElementById(
        "empty-cart"
    ).hidden = cart.length > 0;


    cart.forEach(item => {

        const row = document.createElement("div");

        row.className = "cart-row";

        row.innerHTML = `

            <img
                src="${escapeHTML(item.image)}"
                alt="${escapeHTML(item.title)}"
            >

            <div>

                <h3>${escapeHTML(item.title)}</h3>

                <p>${money(item.price)}</p>

                <div class="qty-controls">

                    <button data-minus="${item.id}">
                        -
                    </button>

                    <span>${item.quantity}</span>

                    <button data-plus="${item.id}">
                        +
                    </button>

                </div>

                <button
                    class="remove-btn"
                    data-remove="${item.id}"
                >
                    Remove
                </button>

            </div>

            <strong>
                ${money(item.price * item.quantity)}
            </strong>

        `;

        container.appendChild(row);

    });


    container.querySelectorAll("[data-minus]")
        .forEach(button => {

            button.addEventListener("click", () => {

                changeQuantity(
                    Number(button.dataset.minus),
                    -1
                );

            });

        });


    container.querySelectorAll("[data-plus]")
        .forEach(button => {

            button.addEventListener("click", () => {

                changeQuantity(
                    Number(button.dataset.plus),
                    1
                );

            });

        });


    container.querySelectorAll("[data-remove]")
        .forEach(button => {

            button.addEventListener("click", () => {

                const updatedCart = readCart().filter(
                    item => item.id !== Number(button.dataset.remove)
                );

                saveCart(updatedCart);

                renderCheckout();

            });

        });


    calculateTotal();

}


function changeQuantity(id, amount) {

    const cart = readCart();

    const updatedCart = cart.map(item => {

        if (item.id === id) {

            item.quantity += amount;

        }

        return item;

    }).filter(item => item.quantity > 0);

    saveCart(updatedCart);

    renderCheckout();

}

function calculateTotal() {

    const cart = readCart();

    const subtotal = cart.reduce(
        (total, item) => {

            return total + (
                item.price * item.quantity
            );

        },
        0
    );

    const delivery = cart.length
        ? DELIVERY_FEE
        : 0;

    document.getElementById(
        "subtotal"
    ).textContent = money(subtotal);

    document.getElementById(
        "delivery"
    ).textContent = money(delivery);

    document.getElementById(
        "grand-total"
    ).textContent = money(subtotal + delivery);

    const orderButton = document.getElementById(
        "place-order"
    );

    if (orderButton) {

        orderButton.disabled = cart.length === 0;

    }

}

function setupContactForm() {

    const form = document.getElementById(
        "contact-form"
    );

    if (!form) return;

    form.addEventListener("submit", function(event) {

        event.preventDefault();

        document.getElementById(
            "contact-feedback"
        ).textContent =
            "Thank you! Your message has been received.";

        form.reset();

    });

}


function setupCheckoutForm() {

    const form = document.getElementById(
        "checkout-form"
    );

    if (!form) return;

    form.addEventListener("submit", function(event) {

        event.preventDefault();

        const cart = readCart();

        const feedback = document.getElementById(
            "checkout-feedback"
        );

        if (cart.length === 0) {

            feedback.textContent =
                "Your cart is empty.";

            return;

        }

        const formData = new FormData(form);

        const order = {

            reference: "NOVA-" + Date.now(),

            customer: formData.get("name"),

            email: formData.get("email"),

            payment: formData.get("payment"),

            items: cart,

            total: cart.reduce(
                (sum, item) =>
                    sum + item.price * item.quantity,
                0
            ) + DELIVERY_FEE,

            date: new Date().toISOString()

        };


        localStorage.setItem(
            "novaLastDemoOrder",
            JSON.stringify(order)
        );

        saveCart([]);

        renderCheckout();

        feedback.textContent =
            `Thank you ${order.customer}! Your demo order ${order.reference} has been placed. No payment was processed.`;

        form.reset();

    });

}

function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, char => ({

        "&": "&amp;",

        "<": "&lt;",

        ">": "&gt;",

        '"': "&quot;",

        "'": "&#39;"

    }[char]));

}

function setupNavigation() {

    const toggle = document.querySelector(
        ".menu-toggle"
    );

    const nav = document.querySelector(
        ".nav-links"
    );

    if (!toggle || !nav) return;

    toggle.addEventListener("click", () => {

        nav.classList.toggle("open");

    });

}

document.addEventListener(
    "DOMContentLoaded",
    function() {

        setupNavigation();

        updateCartCount();

        document.querySelectorAll(".year")
            .forEach(element => {

                element.textContent =
                    new Date().getFullYear();

            });

        loadProducts();

        renderCheckout();

        setupContactForm();

        setupCheckoutForm();

    }
);