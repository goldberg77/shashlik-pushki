import base64
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os


USERNAME = "admin"
PASSWORD = "1234"
BASE_DIR = os.path.dirname(__file__)
STOPLIST_FILE = os.path.join(BASE_DIR, "data", "stoplist.json")
ORDERS_FILE = os.path.join(BASE_DIR, "data", "orders.json")

def read_json(path, default):
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return default

def write_json(path, data):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


class AuthHandler(SimpleHTTPRequestHandler):
    def do_GET(self):
        # Маршрут /admin -> admin_panel.html
        if self.path == "/admin":
            self.path = "/admin_panel.html"

        # Маршрут /report -> report.html
        if self.path == "/report":
            self.path = "/report.html"

        # Защищаем только /admin и файлы админки
        protected_paths = ["/admin", "/admin_panel.html", "/admin_panel.js", "/admin_panel.css", "/order.mp3", "/report", "/report.html", "/report.js", "/report.css"]
        if any(self.path.startswith(p) for p in protected_paths):
            if not self.check_auth():
                self.send_auth_request()
                return

        # Если просто открыли корень "/", показываем клиентскую страницу
        if self.path == "/":
            self.path = "/shashlik_delivery_site.html"

        if self.path == "/api/stoplist":
            data = read_json(STOPLIST_FILE, {})
            self.send_json(data)
            return

        if self.path == "/api/orders":
            # защищаем просмотр заказов
            if not self.check_auth():
                self.send_auth_request()
                return
            data = read_json(ORDERS_FILE, [])
            self.send_json(data)
            return


        super().do_GET()
    def send_json(self, data, status=200):
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def read_body_json(self):
        length = int(self.headers.get("Content-Length", "0"))
        if length == 0:
            return None
        raw = self.rfile.read(length)
        try:
            return json.loads(raw.decode("utf-8"))
        except Exception:
            return None

    def do_POST(self):
        if self.path == "/api/stoplist":
            if not self.check_auth():
                self.send_auth_request()
                return
            data = self.read_body_json()
            if data is None or not isinstance(data, dict):
                self.send_json({"error": "invalid stoplist"}, 400)
                return
            write_json(STOPLIST_FILE, data)
            self.send_json({"ok": True})
            return

        if self.path == "/api/orders":
            data = self.read_body_json()
            if data is None or not isinstance(data, dict):
                self.send_json({"error": "invalid order"}, 400)
                return
            orders = read_json(ORDERS_FILE, [])
            orders.insert(0, data)
            write_json(ORDERS_FILE, orders)
            self.send_json({"ok": True})
            return

        if self.path == "/api/orders/update":
            if not self.check_auth():
                self.send_auth_request()
                return
            data = self.read_body_json()
            if data is None or not isinstance(data, dict):
                self.send_json({"error": "invalid update"}, 400)
                return
            order_id = data.get("id")
            status = data.get("status")
            done_at = data.get("doneAt")
            orders = read_json(ORDERS_FILE, [])
            updated = False
            for o in orders:
                if str(o.get("id")) == str(order_id):
                    if status:
                        o["status"] = status
                    if done_at:
                        o["doneAt"] = done_at
                    updated = True
                    break
            if not updated:
                self.send_json({"error": "not found"}, 404)
                return
            write_json(ORDERS_FILE, orders)
            self.send_json({"ok": True})
            return

        if self.path == "/api/orders/replace":
            if not self.check_auth():
                self.send_auth_request()
                return
            data = self.read_body_json()
            if data is None or not isinstance(data, list):
                self.send_json({"error": "invalid orders"}, 400)
                return
            write_json(ORDERS_FILE, data)
            self.send_json({"ok": True})
            return

        if self.path == "/api/orders/clear":
            if not self.check_auth():
                self.send_auth_request()
                return
            write_json(ORDERS_FILE, [])
            self.send_json({"ok": True})
            return

        self.send_json({"error": "not found"}, 404)

    def check_auth(self):
        auth = self.headers.get("Authorization")
        if not auth or not auth.startswith("Basic "):
            return False
        encoded = auth.split(" ", 1)[1].strip()
        try:
            decoded = base64.b64decode(encoded).decode("utf-8")
        except Exception:
            return False
        return decoded == f"{USERNAME}:{PASSWORD}"

    def send_auth_request(self):
        self.send_response(401)
        self.send_header("WWW-Authenticate", 'Basic realm="Admin Panel"')
        self.end_headers()

if __name__ == "__main__":
    server = ThreadingHTTPServer(("0.0.0.0", 8000), AuthHandler)
    print("Server running on http://127.0.0.1:8000")
    server.serve_forever()
