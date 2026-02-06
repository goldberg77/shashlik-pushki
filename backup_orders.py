import json
import os
import shutil
from datetime import datetime

BASE_DIR = os.path.dirname(__file__)
DATA_DIR = os.path.join(BASE_DIR, "data")
ORDERS = os.path.join(DATA_DIR, "orders.json")
BACKUP_DIR = os.path.join(DATA_DIR, "backups")

os.makedirs(BACKUP_DIR, exist_ok=True)

stamp = datetime.now().strftime("%Y-%m-%d")
backup_path = os.path.join(BACKUP_DIR, f"orders-{stamp}.json")

if not os.path.exists(backup_path):
    shutil.copy2(ORDERS, backup_path)
