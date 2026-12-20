import sqlite3
from pathlib import Path
from textwrap import dedent


def select(cursor, sql, params=()):
    cursor.execute(sql, params)
    for row in cursor.fetchall():
        print(row)


def cities_example(conn):
    cursor = conn.cursor()

    print("--- Создание таблицы cities ---")
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS cities (
            id INTEGER PRIMARY KEY,
            name TEXT NOT NULL,
            population INTEGER,
            country TEXT DEFAULT 'Россия',
            area REAL
        )
    """)

    cursor.execute("DELETE FROM cities")
    cities = [
        (1, "Москва", 13000000, "Россия", 2561),
        (2, "Санкт-Петербург", 5600000, "Россия", 1439),
        (3, "Новосибирск", 1600000, "Россия", 505),
        (4, "Екатеринбург", 1500000, "Россия", 1112),
        (5, "Казань", 1250000, "Россия", 425),
        (6, "Алматы", 2000000, "Казахстан", 682)
    ]
    cursor.executemany("INSERT INTO cities VALUES (?, ?, ?, ?, ?)", cities)

    print("\n--- Все города ---")
    select(cursor, "SELECT * FROM cities ORDER BY id")

    print("\n--- Города с населением больше 1,5 млн ---")
    select(cursor, "SELECT * FROM cities WHERE population > ?", (1500000,))

    print("\n--- Сортировка по населению ---")
    select(cursor, "SELECT * FROM cities ORDER BY population DESC")

    print("\n--- Первые 3 города ---")
    select(cursor, "SELECT * FROM cities ORDER BY id LIMIT 3")

    print("\n--- Обновление и удаление ---")
    cursor.execute("UPDATE cities SET population = ? WHERE id = ?", (13500000, 1))
    cursor.execute("DELETE FROM cities WHERE id = ?", (6,))

    print("\n--- Статистика по городам ---")
    select(cursor, """
        SELECT COUNT(*), SUM(population), AVG(population),
               MAX(population), MIN(population)
        FROM cities
    """)

    print("\n--- Поиск по подстроке «бург» ---")
    select(cursor, "SELECT * FROM cities WHERE name LIKE ?", ("%бург%",))
    conn.commit()


def movies_task(conn):
    cursor = conn.cursor()

    print("\n--- Создание таблиц directors и movies ---")
    sql_file = Path(__file__).with_name("init_db.sql")
    cursor.executescript(sql_file.read_text(encoding="utf-8"))

    print("\n--- Добавление режиссёров и фильмов ---")
    cursor.execute("DELETE FROM movies")
    cursor.execute("DELETE FROM directors")

    directors = [
        (1, "Дэвид Финчер"),
        (2, "Кристофер Нолан"),
        (3, "Фрэнк Дарабонт"),
        (4, "Дени Вильнёв")
    ]
    movies = [
        (1, "Бойцовский клуб", 1, 1999, 139),
        (2, "Интерстеллар", 2, 2014, 169),
        (3, "Побег из Шоушенка", 3, 1994, 142),
        (4, "Inception", 2, 2010, 148),
        (5, "Зелёная миля", 3, 1999, 189),
        (6, "Престиж", 2, 2006, 130),
        (7, "Дюна", 4, 2021, 155)
    ]
    cursor.executemany("INSERT INTO directors VALUES (?, ?)", directors)
    cursor.executemany("INSERT INTO movies VALUES (?, ?, ?, ?, ?)", movies)
    conn.commit()

    print("\n--- Все фильмы ---")
    select(cursor, "SELECT * FROM movies ORDER BY id")

    print("\n--- Фильмы после 2000 года ---")
    select(cursor, "SELECT title, year FROM movies WHERE year > ?", (2000,))

    print("\n--- Изменение названия и удаление фильма ---")
    cursor.execute("BEGIN")
    cursor.execute("UPDATE movies SET title = ? WHERE id = ?", ("Начало", 4))
    cursor.execute("DELETE FROM movies WHERE id = ?", (7,))
    conn.commit()
    select(cursor, "SELECT id, title FROM movies ORDER BY id")

    print("\n--- Сортировка по названию ---")
    select(cursor, "SELECT title, year FROM movies ORDER BY title ASC")

    print("\n--- Сортировка по году выпуска ---")
    select(cursor, "SELECT title, year FROM movies ORDER BY year DESC, id")

    print("\n--- Пагинация ---")
    limit = 3
    for page in (1, 2):
        print("Страница", page)
        offset = (page - 1) * limit
        select(cursor, "SELECT id, title FROM movies ORDER BY id LIMIT ? OFFSET ?",
               (limit, offset))

    print("\n--- Поиск по названию ---")
    select(cursor, "SELECT title FROM movies WHERE title LIKE ?", ("%клуб%",))

    print("\n--- Фильмы с 2006 по 2010 год ---")
    select(cursor, "SELECT title, year FROM movies WHERE year BETWEEN ? AND ?", (2006, 2010))

    print("\n--- Фильмы 1999 и 2014 годов ---")
    select(cursor, "SELECT title, year FROM movies WHERE year IN (?, ?)", (1999, 2014))

    print("\n--- Продолжительность фильмов в минутах ---")
    select(cursor, """
        SELECT COUNT(*), AVG(duration), MAX(duration), MIN(duration), SUM(duration)
        FROM movies
    """)

    print("\n--- Количество фильмов у каждого режиссёра ---")
    select(cursor, """
        SELECT d.name, COUNT(m.id)
        FROM directors d LEFT JOIN movies m ON d.id = m.director_id
        GROUP BY d.id, d.name
        ORDER BY d.id
    """)

    print("\n--- Фильмы и их режиссёры ---")
    select(cursor, """
        SELECT m.title, d.name
        FROM movies m INNER JOIN directors d ON m.director_id = d.id
        ORDER BY m.id
    """)

    print("\n--- Все режиссёры, в том числе без фильмов ---")
    select(cursor, """
        SELECT d.name, m.title
        FROM directors d LEFT JOIN movies m ON d.id = m.director_id
        ORDER BY d.id, m.id
    """)

    print("\n--- Режиссёры, у которых больше одного фильма ---")
    select(cursor, """
        SELECT d.name, COUNT(*) AS movie_count
        FROM directors d INNER JOIN movies m ON d.id = m.director_id
        GROUP BY d.id, d.name
        HAVING COUNT(*) > 1
        ORDER BY movie_count DESC
    """)

    print("\n--- Фильмы с продолжительностью выше средней ---")
    select(cursor, """
        SELECT title, duration FROM movies
        WHERE duration > (SELECT AVG(duration) FROM movies)
    """)

    print("\n--- Откат транзакции ---")
    cursor.execute("BEGIN")
    try:
        cursor.execute("UPDATE movies SET title = ? WHERE id = ?", ("Inception", 4))
        cursor.execute("UPDATE movies SET director_id = ? WHERE id = ?", (99, 4))
        conn.commit()
    except sqlite3.IntegrityError as error:
        print(error)
        conn.rollback()
    select(cursor, "SELECT * FROM movies WHERE id = ?", (4,))

    print("\n--- Поиск по индексу ---")
    sql = "SELECT * FROM movies WHERE title = ?"
    print("EXPLAIN QUERY PLAN", sql)
    select(cursor, "EXPLAIN QUERY PLAN " + sql, ("Начало",))
    select(cursor, sql, ("Начало",))


if __name__ == "__main__":
    conn = sqlite3.connect(Path(__file__).with_name("lab4.db"))
    conn.set_trace_callback(lambda sql: print(dedent(sql).strip()))
    try:
        cities_example(conn)
        movies_task(conn)
    finally:
        conn.close()
