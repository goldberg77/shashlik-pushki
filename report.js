const API_ORDERS = "/api/orders";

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

async function loadReport() {
  const res = await fetch(API_ORDERS, { cache: "no-store" });
  const orders = await res.json();

  const totalOrders = orders.length;
  const totalRevenue = orders.reduce((s, o) => s + (o.total || 0), 0);
  const avgCheck = totalOrders ? Math.round(totalRevenue / totalOrders) : 0;

  document.getElementById("totalOrders").textContent = totalOrders;
  document.getElementById("totalRevenue").textContent = `${totalRevenue} ₽`;
  document.getElementById("avgCheck").textContent = `${avgCheck} ₽`;

  const top = calcTopItems(orders);
  const topEl = document.getElementById("topItems");
  topEl.innerHTML = top.length
    ? top.map(([name, qty]) => `• ${name}: ${qty} шт.`).join("<br>")
    : "Нет данных";

  const list = document.getElementById("ordersList");
  list.innerHTML = orders.length
    ? orders.map(o => {
        const date = new Date(o.createdAt).toLocaleString("ru-RU");
        return `
          <div class="order-card">
            <div class="order-meta"><span>#${o.id}</span><span>${date}</span></div>
            <div class="order-title">${o.name} • ${o.phone}</div>
            <div>${o.address}</div>
            <div class="order-items">${o.items}</div>
            <div><strong>Итого:</strong> ${o.total} ₽</div>
          </div>
        `;
      }).join("")
    : "Нет данных";
}

loadReport();
