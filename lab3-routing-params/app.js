const express = require("express");
const app = express();
const port = 3000;

app.use(express.json());

app.use((req, res, next) => {
    console.log(
        `[${new Date().toISOString()}] ${req.method} ${req.url} IP: ${req.ip}`
    );
    next();
});

let movies = [
    {id: 1, title: "Бойцовский клуб", year: 1999, director: "Дэвид Финчер", genre: "Триллер", rating: 8.8, actors: ["Эдвард Нортон", "Брэд Питт"], cinemaId: 1},
    {id: 2, title: "Интерстеллар", year: 2014, director: "Кристофер Нолан", genre: "Научная фантастика", rating: 8.7, actors: ["Мэттью Макконахи", "Энн Хэтэуэй"], cinemaId: 1},
    {id: 3, title: "Побег из Шоушенка", year: 1994, director: "Фрэнк Дарабонт", genre: "Драма", rating: 9.3, actors: ["Тим Роббинс", "Морган Фриман"], cinemaId: 2},
    {id: 4, title: "Начало", year: 2010, director: "Кристофер Нолан", genre: "Научная фантастика", rating: 8.8, actors: ["Леонардо ДиКаприо", "Джозеф Гордон-Левитт"], cinemaId: 2}
];

let cinemas = [
    {
        id: 1,
        name: "Кинотеатр №1"
    },
    {
        id: 2,
        name: "Кинотеатр №2"
    }
];

app.get("/movies", (req, res) => {
    let result = [...movies];

    if (req.query.search) {
        const searchedTitle = req.query.search.toLowerCase();
        
        result = result.filter((i) => 
            i.title.toLowerCase().includes(searchedTitle)
        );
    }

    if (req.query.filter) {
        const [field, value] = req.query.filter.split(":");

        if (!field || value === undefined) {
            return res.status(400).json({message: "Фильтр должен иметь формат field:value"});
        }

        const whitelist = ["director", "rating"];

        if (!whitelist.includes(field)) {
            return res.status(400).json({
                message: "Недопустимое поле фильтрации"
            });
        }

        if (field === "rating") {
            const numericValue = parseFloat(value);

            if (isNaN(numericValue)) {
                return res.status(400).json({message: "rating должен быть числом"});
            }

            result = result.filter(
                (i) => i.rating === numericValue
            );
        } else {
            result = result.filter(
                (i) =>
                    i[field].toLowerCase() === value.toLowerCase()
            );
        }
    }

    if (req.query.sort) {
        const sortField = req.query.sort.toLowerCase();
        let order = req.query.order || "asc";
        order = order.toLowerCase();

        if (order !== "asc" && order !== "desc") {
            return res.status(400).json({message: "Неверный порядок сортировки! asc - по возрастанию, desc - по убыванию"});
        }

        let whitelist = ["id", "title", "year", "rating"];

        if (!whitelist.includes(sortField)) {
            return res.status(400).json({message: "Неверное поле для сортировки"});
        }

        result.sort((a, b) => {
            if (sortField !== "title") {
                return order === "asc" ? a[sortField]-b[sortField] : b[sortField]-a[sortField];
            }
            else {
                return order === "asc"? String(a[sortField]).localeCompare(String(b[sortField]))
                : String(b[sortField]).localeCompare(String(a[sortField]));
            }
            });
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;

    if (page < 1) {
        return res.status(400).json({message: "Страница не может быть меньше 1"});
    }

    if (limit < 1 || limit > 100) {
        return res.status(400).json({message: "Лимит должен быть в пределах от 1 до 100"});
    }

    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;

    const paginatedItems = result.slice(startIndex, endIndex);

    return res.json({
        count: result.length,
        page,
        limit,
        totalPages: Math.ceil(result.length/limit),
        items: paginatedItems
    });
});

app.get("/movies/stats", (req, res) => {
    if (movies.length === 0) {
        return res.json({
            count: 0,
            averageRating: 0,
            minRating: 0,
            maxRating: 0
        });
    }

    let ratingSum = 0;

    movies.forEach((movie) => {
        ratingSum += movie.rating;
    });

    const averageRating = ratingSum / movies.length;

    const ratings = movies.map((movie) => movie.rating);

    const minRating = Math.min(...ratings);
    const maxRating = Math.max(...ratings);

    res.json({
        count: movies.length,
        averageRating,
        minRating,
        maxRating
    });
});

app.get("/movies/:id", (req, res) => {
    const id = parseInt(req.params.id);

    if (isNaN(id) || id < 1) {
        return res.status(400).json({message: "ID должен быть положительным числом"});
    }

    const item = movies.find((i) => i.id === id);

    if (!item) {
        return res.status(404).json({message: "Элемента с таким id не существует"});
    }

    res.json(item);
});

app.get("/movies/:id/actors", (req, res) => {
    const id = parseInt(req.params.id);

    if (isNaN(id) || id < 1) {
        return res.status(400).json({message: "ID должен быть положительным числом"});
    }

    const item = movies.find((i) => i.id === id);

    if (!item) {
        return res.status(404).json({message: "Элемента с таким id не существует"});
    }

    res.json(item.actors);
});

app.get("/movies/:id/related", (req, res) => {
    const id = parseInt(req.params.id);

    if (isNaN(id) || id < 1) {
        return res.status(400).json({
            message: "ID должен быть положительным числом"
        });
    }

    const item = movies.find((i) => i.id === id);

    if (!item) {
        return res.status(404).json({
            message: "Элемента с таким id не существует"
        });
    }

    const relatedMovies = movies.filter((movie) => {
        return movie.director === item.director && movie.id !== id;
    });

    res.json({
        movie: item.title,
        director: item.director,
        relatedCount: relatedMovies.length,
        relatedMovies
    });
});

app.get("/genres/:genre/movies", (req, res) => {
    const genre = req.params.genre;
    let genredMovies = movies.filter((i) => {
        return i.genre.toLowerCase() === genre.toLowerCase();
    });

    if (genredMovies.length === 0) {
        return res.status(404).json({message: "Элементов с таким жанром не найдено"});
    }

    res.json(genredMovies);
});

app.get("/cinemas/:cinemaId/movies", (req, res) => {
    const cinemaId = parseInt(req.params.cinemaId);

    if (isNaN(cinemaId) || cinemaId < 1) {
        return res.status(400).json({
            message: "ID кинотеатра должен быть положительным числом"
        });
    }

    const cinema = cinemas.find((i) => i.id === cinemaId);

    if (!cinema) {
        return res.status(404).json({
            message: "Такого кинотеатра не существует"
        });
    }

    const cinemaMovies = movies.filter(
        (movie) => movie.cinemaId === cinemaId
    );

    res.json({
        cinema,
        count: cinemaMovies.length,
        movies: cinemaMovies
    });
});

app.get("/cinemas/:cinemaId/movies/:movieId", (req, res) => {
    const cinemaId = parseInt(req.params.cinemaId);
    const movieId = parseInt(req.params.movieId);

    if (isNaN(cinemaId) || cinemaId < 1) {
        return res.status(400).json({
            message: "ID кинотеатра должен быть положительным числом"
        });
    }

    if (isNaN(movieId) || movieId < 1) {
        return res.status(400).json({
            message: "ID фильма должен быть положительным числом"
        });
    }

    const cinema = cinemas.find((i) => i.id === cinemaId);

    if (!cinema) {
        return res.status(404).json({
            message: "Такого кинотеатра не существует"
        });
    }

    const movie = movies.find((i) => {
        return i.id === movieId && i.cinemaId === cinemaId;
    });

    if (!movie) {
        return res.status(404).json({
            message: "Такого фильма в этом кинотеатре не существует"
        });
    }

    res.json({
        cinema,
        movie
    });
});

app.get("/test-error", (req, res) => {
    throw new Error("Тестовая ошибка");
});

app.use((req, res) => {
    res.status(404).json({
        message: "Маршрут не найден"
    });
});

app.use((err, req, res, next) => {
    console.error(err);

    res.status(500).json({
        message: "Внутренняя ошибка сервера"
    });
});

app.listen(port, () => {
    console.log(`Сервер запущен на http://localhost:${port}`);
});

