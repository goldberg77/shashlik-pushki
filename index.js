let cart = [];
let preparedOrder = null;
const CART_KEY = 'shashlik_cart';
const PAGE_KEY = 'shashlik_page';
const ORDERS_KEY = "shashlik_orders";


const orderForm = document.getElementById('orderForm');
const nameInput = document.getElementById('name');
const phoneInput = document.getElementById('Phone');
const addressInput = document.getElementById('Address');
const paymentModal = document.getElementById('paymentModal');
const paymentAmount = document.getElementById('paymentAmount');
const cancelPayment = document.getElementById('cancelPayment');
const confirmPayment = document.getElementById('confirmPayment');

const menuItems = [
    { name: "Шашлык из свинины", price: 450, emoji: "🥩", category: "Мясо", isStopped: false },
    { name: "Шашлык из баранины", price: 550, emoji: "🍖", category: "Мясо", isStopped: false },
    { name: "Шашлык из курицы", price: 350, emoji: "🍗", category: "Мясо", isStopped: false },
    { name: "Шашлык из говядины", price: 600, emoji: "🥓", category: "Мясо", isStopped: false },
    { name: "Овощи на гриле", price: 250, emoji: "🍄", category: "Гарниры", isStopped: false },
    { name: "Лаваш с зеленью", price: 150, emoji: "🍞", category: "Гарниры", isStopped: false },
    { name: "Салат Ачичук", price: 200, emoji: "🥗", category: "Салаты", isStopped: false },
    { name: "Напитки", price: 100, emoji: "🥤", category: "Напитки", isStopped: false }
];

function saveCurrentPage(pageId) {
    localStorage.setItem(PAGE_KEY, pageId);
}

function loadCurrentPage() {
    return localStorage.getItem(PAGE_KEY) || 'home';
}


function showPage(id) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById(id).classList.add('active');
    saveCurrentPage(id);
    if (id === 'cart') renderCart();
    if (id === "order" && paymentModal) {
        paymentModal.classList.remove("active");
    }
      
}



function saveCart() {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
}
async function saveOrder(order) {
    await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(order)
    });
  }
  


function loadCart() {
    const saved = localStorage.getItem(CART_KEY);
    if (saved) {
        const parsed = JSON.parse(saved);
        cart.length = 0;
        parsed.forEach(item => cart.push(item));
    }

}

function updateCartCount() {
    document.querySelector('.cart-count').textContent =
        cart.reduce((s, i) => s + i.quantity, 0);
}
function addToCart(name, price) {
    const menuItem = menuItems.find(i => i.name === name);
    if (menuItem && menuItem.isStopped) {
      alert("Этого блюда сейчас нет в наличии");
      return;
    }
  
    const cartItem = cart.find(i => i.name === name);
    cartItem ? cartItem.quantity++ : cart.push({ name, price, quantity: 1 });
    updateCartCount();
    saveCart();
  }
  

function renderCart() {
    const cartContent = document.getElementById('cart-content');

    if (cart.length === 0) {
        cartContent.innerHTML = `
            <div class="empty-cart">
                <div class="empty-cart-icon">🛒</div>
                <h3>Ваша корзина пуста</h3>
                <p>Добавьте вкусные шашлыки из меню</p>
                 <a href="#" class="btn" id="goToMenuBtn" style="margin-top: 20px;">
                                Перейти в меню
                </a>
            </div>
        `;
        document.getElementById('goToMenuBtn').onclick = (e) => {
            e.preventDefault();
            showPage('menu');
        };
        return;
    }

    const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

    cartContent.innerHTML = `
        <div class="cart-items">
            ${cart.map((item, index) => `
                <div class="cart-item">
                    <div class="cart-item-info">
                        <h3>${item.name}</h3>
                        <p>${item.price}₽ за порцию</p>
                    </div>

                    <div class="cart-item-controls">
                        <div class="quantity-control">
                            <button class="quantity-btn" data-index="${index}" data-change="-1">−</button>
                            <span class="quantity">${item.quantity}</span>
                            <button class="quantity-btn" data-index="${index}" data-change="1">+</button>
                        </div>

                        <span class="price">${item.price * item.quantity}₽</span>
                        <button class="remove-btn" data-index="${index}">Удалить</button>
                    </div>
                </div>
            `).join('')}
        </div>

        <div class="cart-summary">
            <h2>Итого</h2>

            <div class="summary-row">
                <span>Сумма заказа:</span>
                <span>${total}₽</span>
            </div>

            <div class="summary-row">
                <span>Доставка:</span>
                <span>Бесплатно</span>
            </div>

            <div class="summary-row total">
                <span>К оплате:</span>
                <span>${total}₽</span>
            </div>

            <button class="btn" id="checkoutBtn" style="width:100%; margin-top:20px;">
                Оформить заказ
            </button>
        </div>
    `;

    document.querySelectorAll('.quantity-btn').forEach(btn => {
        btn.onclick = () => {
            const index = +btn.dataset.index;
            const change = +btn.dataset.change;
            cart[index].quantity += change;

            if (cart[index].quantity <= 0) {
                cart.splice(index, 1);
            }

            updateCartCount();
            saveCart();
            renderCart();
        };
    });

    document.querySelectorAll('.remove-btn').forEach(btn => {
        btn.onclick = () => {
            cart.splice(+btn.dataset.index, 1);
            updateCartCount();
            saveCart();
            renderCart();
        };
    });

    document.getElementById('checkoutBtn').onclick = () => {
        showPage('order');
    };
}

function renderMenu() {
    const grid = document.getElementById("menuGrid");
    if (!grid) return;

    grid.innerHTML = menuItems
        .filter(item => !item.isStopped)
        .map(item => `
        <div class="menu-item">
          <div class="menu-item-image">${item.emoji}</div>
          <div class="menu-item-content">
            <h3>${item.name}</h3>
            <p class="menu-item-description">Свежий и вкусный ${item.category.toLowerCase()}</p>
            <div class="menu-item-footer">
              <span class="price">${item.price}₽</span>
              <button class="add-to-cart" data-name="${item.name}" data-price="${item.price}">
                В корзину
              </button>
            </div>
          </div>
        </div>
      `)
        .join("");

    document.querySelectorAll(".add-to-cart").forEach(btn =>
        btn.onclick = () => addToCart(btn.dataset.name, +btn.dataset.price)
    );
}

document.querySelectorAll('.add-to-cart').forEach(btn =>
    btn.onclick = () => addToCart(btn.dataset.name, +btn.dataset.price)
);

document.querySelectorAll('.nav-link').forEach(l =>
    l.onclick = e => {
        e.preventDefault();
        showPage(l.dataset.page);
    }
);

if (orderForm) orderForm.onsubmit = e => {
    const phoneRaw = phoneInput.value.trim();
    const phoneOk = /^[0-9+ ()-]{7,}$/.test(phoneRaw);

    if (!phoneOk) {
        alert("Введите номер телефона в формате +7 999 123-45-67");
        phoneInput.focus();
        return;
    }

    e.preventDefault();

    const total = cart.reduce((s, i) => s + i.price * i.quantity, 0);

    preparedOrder = {
        name: nameInput.value,
        phone: phoneInput.value,
        address: addressInput.value,
        items: cart.map(i => `${i.name} x${i.quantity}`).join('\n'),
        total
    };

    if (paymentAmount && paymentModal) {
        paymentAmount.textContent = `К оплате: ${total} ₽`;
        paymentModal.classList.add('active');
    }
};


if (cancelPayment && paymentModal) cancelPayment.onclick = () => paymentModal.classList.remove("active");

if (confirmPayment) confirmPayment.onclick = async () => {
    const method = document.querySelector('input[name="modalPayment"]:checked').value;
    await saveOrder({
        id: Date.now(),
        name: preparedOrder.name,
        phone: preparedOrder.phone,
        address: preparedOrder.address,
        items: preparedOrder.items,
        total: preparedOrder.total,
        createdAt: new Date().toISOString(),
        status: "new"
    });

    alert('Заказ отправлен повару 👨‍🍳');
    if (paymentModal) paymentModal.classList.remove("active");

    if (orderForm) orderForm.reset();
    preparedOrder = null;


    cart.length = 0;
    saveCart();
    localStorage.removeItem(PAGE_KEY)
    updateCartCount();
    showPage('home');
};

const mobileMenuBtn = document.getElementById('mobileMenuBtn');
const mainNav = document.getElementById('mainNav');

if (mobileMenuBtn && mainNav) {
    mobileMenuBtn.onclick = () => {
        mainNav.classList.toggle('active');
        mobileMenuBtn.textContent =
            mainNav.classList.contains('active') ? '✕' : '☰';
    };
}
document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
        if (window.innerWidth <= 768) {
            mainNav.classList.remove('active');
            mobileMenuBtn.textContent = '☰';
        }
    });
});


const STOPLIST_KEY = "shashlik_stoplist";

async function applyStoplist() {
    const res = await fetch("/api/stoplist", { cache: "no-store" });
    const saved = await res.json();
    menuItems.forEach(item => {
      item.isStopped = !!saved[item.name];
    });
  }
  

function purgeStoppedFromCart() {
    const stoppedNames = new Set(menuItems.filter(i => i.isStopped).map(i => i.name));
    const before = cart.length;
    const filtered = cart.filter(i => !stoppedNames.has(i.name));
    cart.length = 0;
    filtered.forEach(i => cart.push(i));

    if (cart.length !== before) {
        saveCart();
        updateCartCount();
    }
}

async function initApp() {
    loadCart();
    updateCartCount();

    await applyStoplist();
    purgeStoppedFromCart();
    renderMenu();

    const lastPage = loadCurrentPage();
    showPage(lastPage);
}

initApp();

setInterval(async () => {
    await applyStoplist();
    purgeStoppedFromCart();
    renderMenu();

    if (loadCurrentPage() === "cart") {
        renderCart();
    }
}, 8000);

