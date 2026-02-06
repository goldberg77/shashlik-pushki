const STOPLIST_KEY = "shashlik_stoplist";
const ORDERS_KEY = "shashlik_orders";
const ORDER_SOUND = new Audio("order.mp3");
const API_STOPLIST = "/api/stoplist";
const API_ORDERS = "/api/orders";
const API_ORDERS_UPDATE = "/api/orders/update";
const API_ORDERS_REPLACE = "/api/orders/replace";
const API_ORDERS_CLEAR = "/api/orders/clear";

let soundEnabled = false;
let orderFilter = "new";


let lastOrderCount = 0;

const enableBtn = document.getElementById("enableSoundBtn");
if (enableBtn) {
    enableBtn.onclick = async () => {
        try {
            await ORDER_SOUND.play();
            ORDER_SOUND.pause();
            ORDER_SOUND.currentTime = 0;
            soundEnabled = true;
            enableBtn.textContent = "Звук включен";
        } catch (e) {
            alert("Браузер запретил звук. Нажми кнопку еще раз.");
        }
    };
}

function playBeep() {
    if (!soundEnabled) return;
    ORDER_SOUND.currentTime = 0;
    ORDER_SOUND.play().catch(() => { });

}




const menuItems = [
    { name: "Шашлык из свинины", price: 450, emoji: "🥩", category: "Мясо" },
    { name: "Шашлык из баранины", price: 550, emoji: "🍖", category: "Мясо" },
    { name: "Шашлык из курицы", price: 350, emoji: "🍗", category: "Мясо" },
    { name: "Шашлык из говядины", price: 600, emoji: "🥓", category: "Мясо" },
    { name: "Овощи на гриле", price: 250, emoji: "🍄", category: "Гарниры" },
    { name: "Лаваш с зеленью", price: 150, emoji: "🍞", category: "Гарниры" },
    { name: "Салат Ачичук", price: 200, emoji: "🥗", category: "Салаты" },
    { name: "Напитки", price: 100, emoji: "🥤", category: "Напитки" }
];

let currentFilter = "all";


async function getOrders() {
    const res = await fetch(API_ORDERS, { cache: "no-store" });
    return await res.json();
}

async function updateOrderStatus(id, status, doneAt) {
    await fetch(API_ORDERS_UPDATE, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status, doneAt })
    });
}

async function replaceOrders(list) {
    await fetch(API_ORDERS_REPLACE, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(list)
    });
}

async function clearOrders() {
    await fetch(API_ORDERS_CLEAR, { method: "POST" });
}

async function renderOrders() {
    const list = document.getElementById("ordersList");
    if (!list) return;

    const orders = await getOrders();

    const ONE_HOUR = 60 * 60 * 1000;
    const now = Date.now();

    const cleaned = orders.filter(o => {
        if ((o.status || "new") !== "done") return true;
        if (!o.doneAt) return true; // если старый заказ без doneAt, оставляем
        return now - new Date(o.doneAt).getTime() < ONE_HOUR;
    });


    if (cleaned.length !== orders.length) {
        await replaceOrders(cleaned);
    }

    if (cleaned.length > lastOrderCount) {
        playBeep();
    }
    lastOrderCount = cleaned.length;

    if (orders.length === 0) {
        list.innerHTML = "<p class='muted'>Пока заказов нет</p>";
        return;
    }
    let filteredOrders = cleaned;

    if (orderFilter === "new") {
        filteredOrders = cleaned.filter(o => (o.status || "new") !== "done");
    }

    if (orderFilter === "done") {
        filteredOrders = cleaned.filter(o => (o.status || "new") === "done");
    }
    if (cleaned.length > lastOrderCount) {
        playBeep();
    }
    lastOrderCount = cleaned.length;

    const { avgToday, avgYesterday } = calcAvgChecks(cleaned);

    const avgTodayEl = document.getElementById("avgToday");
    const avgYesterdayEl = document.getElementById("avgYesterday");
    const avgChangeEl = document.getElementById("avgChange");

    if (avgTodayEl) avgTodayEl.textContent = `${avgToday} ₽`;
    if (avgYesterdayEl) avgYesterdayEl.textContent = `${avgYesterday} ₽`;

    if (avgChangeEl) {
        if (avgYesterday === 0 && avgToday === 0) {
            avgChangeEl.textContent = "Нет данных";
            avgChangeEl.className = "avg-change";
        } else if (avgYesterday === 0 && avgToday > 0) {
            avgChangeEl.textContent = "+100% (база вчера = 0)";
            avgChangeEl.className = "avg-change avg-up";
        } else {
            const diff = Math.round(((avgToday - avgYesterday) / avgYesterday) * 100);
            avgChangeEl.textContent = `${diff > 0 ? "+" : ""}${diff}% к вчера`;
            avgChangeEl.className = diff >= 0 ? "avg-change avg-up" : "avg-change avg-down";
        }
    }

    const chart = document.getElementById("avgChart");
    if (chart) {
        const days = calcDailyAvg(cleaned);
        const max = Math.max(...days.map(d => d.avg), 1);

        chart.innerHTML = days.map(d => {
            const h = Math.round((d.avg / max) * 70) + 8;
            const label = d.date.getDate();
            const peakClass = d.avg === max ? "peak" : "";
            return `<div class="avg-bar ${peakClass}" style="height:${h}px"><span>${label}</span></div>`;
        }).join("");

    }

    const topEl = document.getElementById("avgTop");
    if (topEl) {
        const top = calcTopItems(cleaned);
        topEl.innerHTML = top.length
            ? top.map(([name, qty]) => `• ${name}: ${qty} шт.`).join("<br>")
            : "Нет данных по блюдам";
    }


    list.innerHTML = filteredOrders.map(order => {
        const date = new Date(order.createdAt).toLocaleString("ru-RU");
        const status = order.status || "new";
        return `
        <div class="order-card">
          <div class="order-meta">
            <span>#${order.id}</span>
            <span>${date}</span>
          </div>
          <div class="order-title">${order.name} • ${order.phone}</div>
          <div>${order.address}</div>
          <div class="order-items">${order.items}</div>
          <div class="order-total">Итого: ${order.total} ₽</div>
          ${status === "done" ? "" : `<button class="ghost-btn order-done-btn" data-id="${order.id}">Выполнено</button>`}
        </div>
      `;
    }).join("");
    document.querySelectorAll(".order-done-btn").forEach(btn => {
        btn.onclick = async () => {
            const id = btn.dataset.id;
            await updateOrderStatus(id, "done", new Date().toISOString());
            renderOrders();
        };
    });

}

async function getStoplist() {
    const res = await fetch(API_STOPLIST);
    return await res.json();
  }
  
  async function saveStoplist(data) {
    await fetch(API_STOPLIST, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
  }
  
async function renderAdminList() {
    const list = document.querySelector(".list");
    if (!list) return;

    const stoplist = await getStoplist();
    const total = menuItems.length;
    const stopped = menuItems.filter(i => stoplist[i.name]).length;
    const available = total - stopped;

    document.getElementById("totalCount").textContent = total;
    document.getElementById("stoppedCount").textContent = stopped;
    document.getElementById("availableCount").textContent = available;

    let filtered = menuItems;

    if (currentFilter === "available") {
        filtered = menuItems.filter(i => !stoplist[i.name]);
    }

    if (currentFilter === "stopped") {
        filtered = menuItems.filter(i => stoplist[i.name]);
    }

    list.innerHTML = filtered.map(item => {
        const isStopped = !!stoplist[item.name];
        return `
      <article class="list-row">
        <div class="item-info">
          <div class="item-icon">${item.emoji}</div>
          <div>
            <div class="item-title">${item.name}</div>
            <div class="item-subtitle">${item.price}₽ • ${item.category}</div>
          </div>
        </div>
        <div class="item-actions">
          <span class="status-tag ${isStopped ? "danger" : "ok"}">
            ${isStopped ? "Стоп‑лист" : "В наличии"}
          </span>
          <label class="switch">
            <input type="checkbox" data-name="${item.name}" ${isStopped ? "checked" : ""}>
            <span class="slider"></span>
          </label>
        </div>
      </article>
    `;
    }).join("");

    document.querySelectorAll(".switch input").forEach(input => {
        input.onchange = async () => {
            const data = await getStoplist();
            const name = input.dataset.name;

            if (input.checked) {
                data[name] = true;
            } else {
                delete data[name];
            }

            await saveStoplist(data);
            renderAdminList();
        };
    });
}
renderOrders();

const clearBtn = document.getElementById("clearOrdersBtn");
if (clearBtn) {
    clearBtn.onclick = async () => {
        await clearOrders();
        renderOrders();
    };
}

document.querySelectorAll(".chip").forEach(chip => {
    chip.onclick = () => {
        document.querySelectorAll(".chip").forEach(c => c.classList.remove("active"));
        chip.classList.add("active");

        currentFilter = chip.dataset.filter;
        renderAdminList();
    };
});


renderAdminList();

document.querySelectorAll("[data-order-filter]").forEach(btn => {
    btn.onclick = () => {
        document.querySelectorAll("[data-order-filter]").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        orderFilter = btn.dataset.orderFilter;
        renderOrders();
    };
});
function calcAvgChecks(orders) {
    const today = new Date();
    const startToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const startYesterday = new Date(startToday);
    startYesterday.setDate(startYesterday.getDate() - 1);

    const todayOrders = orders.filter(o => new Date(o.createdAt) >= startToday);
    const yesterdayOrders = orders.filter(o => {
        const d = new Date(o.createdAt);
        return d >= startYesterday && d < startToday;
    });

    const avg = (arr) => {
        if (arr.length === 0) return 0;
        const sum = arr.reduce((s, o) => s + (o.total || 0), 0);
        return Math.round(sum / arr.length);
    };

    const avgToday = avg(todayOrders);
    const avgYesterday = avg(yesterdayOrders);

    return { avgToday, avgYesterday };
}
function calcDailyAvg(orders) {
    const days = [];
    const now = new Date();

    for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        const start = new Date(d.getFullYear(), d.getMonth(), d.getDate());
        const end = new Date(start);
        end.setDate(end.getDate() + 1);

        const dayOrders = orders.filter(o => {
            const t = new Date(o.createdAt);
            return t >= start && t < end;
        });

        const avg = dayOrders.length
            ? Math.round(dayOrders.reduce((s, o) => s + (o.total || 0), 0) / dayOrders.length)
            : 0;

        days.push({ date: start, avg });
    }

    return days;
}

function calcTopItems(orders) {
    const map = new Map();

    const toLines = (items) => {
        if (Array.isArray(items)) return items;
        if (typeof items === "string") return items.split(/\r?\n/);
        return [];
    };

    const parseLine = (line) => {
        const match = line.match(/(.+?)\s*x\s*(\d+)/i);
        if (!match) return null;
        return { name: match[1].trim(), qty: Number(match[2]) };
    };

    orders.forEach(o => {
        const lines = toLines(o.items);
        lines.forEach(line => {
            const parsed = parseLine(line);
            if (!parsed || !parsed.name || !parsed.qty) return;
            const prev = map.get(parsed.name) || 0;
            map.set(parsed.name, prev + parsed.qty);
        });
    });

    return [...map.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3);
}
setInterval(() => {
    renderAdminList();
    renderOrders();
  }, 6000);
  