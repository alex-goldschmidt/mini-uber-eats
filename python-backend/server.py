import sqlite3
import random

from flask import Flask, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

DB_PATH = "data.db"


def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def rows_to_list(rows):
    return [dict(r) for r in rows]


def init_db():
    conn = get_db()
    conn.executescript("""
        CREATE TABLE IF NOT EXISTS customers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            balance REAL NOT NULL DEFAULT 0
        );
        CREATE TABLE IF NOT EXISTS drivers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            balance REAL NOT NULL DEFAULT 0
        );
        CREATE TABLE IF NOT EXISTS restaurants (id INTEGER PRIMARY KEY AUTOINCREMENT);
        CREATE TABLE IF NOT EXISTS menu_items (id INTEGER PRIMARY KEY AUTOINCREMENT);
    """)
    count = conn.execute("SELECT COUNT(*) FROM customers").fetchone()[0]
    if count == 0:
        conn.executescript("""
            INSERT INTO customers (name, balance) VALUES ('Alice', 100), ('Bob', 50), ('Charlie', 75);
            INSERT INTO drivers (name, balance) VALUES ('Dave', 0), ('Eve', 0);
        """)
    conn.commit()
    conn.close()


@app.get("/api/customers")
def get_customers():
    conn = get_db()
    rows = conn.execute("SELECT * FROM customers").fetchall()
    conn.close()
    return jsonify(rows_to_list(rows))


@app.get("/api/drivers")
def get_drivers():
    conn = get_db()
    rows = conn.execute("SELECT * FROM drivers").fetchall()
    conn.close()
    return jsonify(rows_to_list(rows))

# DB viewer — shows all tables and their contents
@app.get("/api/db")
def view_db():
    conn = get_db()
    table_names = [
        r["name"]
        for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").fetchall()
    ]
    tables = []
    for name in table_names:
        rows = conn.execute(f'SELECT * FROM "{name}"').fetchall()
        if rows:
            columns = list(rows[0].keys())
            rows = [dict(r) for r in rows]
        else:
            columns = [r["name"] for r in conn.execute(f'PRAGMA table_info("{name}")').fetchall()]
            rows = []
        tables.append({"name": name, "columns": columns, "rows": rows})
    conn.close()
    return jsonify(tables=tables)


if __name__ == "__main__":
    init_db()
    app.run(port=3001, debug=True)
