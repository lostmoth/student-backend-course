PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS directors (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS movies (
    id INTEGER PRIMARY KEY,
    title TEXT NOT NULL,
    director_id INTEGER NOT NULL,
    year INTEGER NOT NULL,
    duration INTEGER NOT NULL CHECK (duration > 0),
    FOREIGN KEY (director_id) REFERENCES directors(id)
);

CREATE INDEX IF NOT EXISTS idx_movies_title ON movies(title);
