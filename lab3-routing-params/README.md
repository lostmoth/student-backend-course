# Лабораторная работа №3
## Маршрутизация, параметры пути и query-параметры

**Студент:** Власенко Александр Андреевич  
**Группа:** ПИЖ-б-о-25-1  
**Вариант:** 5  
**Уровень:** Продвинутый  
**Технология:** Node.js + Express  

---

## Содержание

- [Цель работы](#цель-работы)
- [Теоретическое обоснование](#теоретическое-обоснование)
- [Выполнение практического примера](#выполнение-практического-примера)
- [Выполнение индивидуального задания](#выполнение-индивидуального-задания)
- [Проверка индивидуального задания](#проверка-индивидуального-задания)
- [Ответы на контрольные вопросы](#ответы-на-контрольные-вопросы)
- [Вывод](#вывод)
- [Ссылка на GitHub-репозиторий](#ссылка-на-github-репозиторий)
- [Список использованных источников](#список-использованных-источников)

---

# Цель работы

Освоить различные способы передачи данных через URL, научиться строить маршруты с параметрами пути и query-параметрами, комбинировать их, работать с вложенными ресурсами и выполнять валидацию входных параметров.

Также целью работы является закрепление различий между `req.params`, `req.query` и `req.body`, изучение порядка обработки маршрутов Express, wildcard-маршрутов и глобальной обработки ошибок.

---

# Теоретическое обоснование

Маршрутизация – это механизм сопоставления HTTP-запроса, состоящего из HTTP-метода и URL, с определённым обработчиком на сервере. В Express маршрут задаётся в формате `app.METHOD(PATH, HANDLER)`, где `METHOD` – HTTP-метод, `PATH` – адрес маршрута, а `HANDLER` – функция, которая выполняется при поступлении подходящего запроса.

Данные запроса в Express могут поступать из нескольких источников. Параметры пути находятся непосредственно внутри URL и доступны через `req.params`, например `/movies/5`. Query-параметры передаются после символа `?` и доступны через `req.query`, например `/movies?sort=rating&order=desc`. Данные в теле запросов POST, PUT или PATCH доступны через `req.body`. Параметры пути и query-параметры в Express приходят в виде строк, поэтому при необходимости их требуется преобразовывать в числа и валидировать

Вложенные маршруты используются для отражения связей между ресурсами. Например, маршрут `/movies/:id/actors` позволяет получить актёров определённого фильма, а `/cinemas/:cinemaId/movies/:movieId` содержит сразу несколько параметров пути и позволяет обратиться к конкретному фильму внутри конкретного кинотеатра. При проектировании маршрутов важен порядок их объявления: более специфичные маршруты должны располагаться раньше более общих, а wildcard-обработчик ошибки 404 – в самом конце списка обычных маршрутов.

---

# Выполнение практического примера

## Подготовка проекта

Для выполнения работы использовался проект на Node.js с фреймворком Express.

При необходимости проект создаётся следующими командами:

```bash
mkdir lab3-routing-params
cd lab3-routing-params
npm init -y
npm install express
npm install --save-dev nodemon
```

В `package.json` используется скрипт:

```json
{
  "scripts": {
    "start": "node app.js",
    "dev": "nodemon app.js"
  }
}
```

Сервер запускается командой:

```bash
npm run dev
```

---

## Код практического примера

В практическом примере используется коллекция городов и различные варианты маршрутизации.

```javascript
const express = require("express");

const app = express();
const port = 3000;

app.use(express.json());

app.use((req, res, next) => {
    console.log(
        `[${new Date().toISOString()}] ${req.method} ${req.url}`
    );

    next();
});

let cities = [
    {
        id: 1,
        name: "Москва",
        population: 13000000,
        country: "Россия",
        area: 2561,
    },
    {
        id: 2,
        name: "Санкт-Петербург",
        population: 5600000,
        country: "Россия",
        area: 1439,
    },
    {
        id: 3,
        name: "Новосибирск",
        population: 1600000,
        country: "Россия",
        area: 505,
    },
    {
        id: 4,
        name: "Екатеринбург",
        population: 1500000,
        country: "Россия",
        area: 1112,
    },
    {
        id: 5,
        name: "Казань",
        population: 1250000,
        country: "Россия",
        area: 425,
    },
];

app.get("/cities", (req, res) => {
    let result = [...cities];

    const search = req.query.search;

    if (search) {
        result = result.filter((city) =>
            city.name.toLowerCase().includes(
                search.toLowerCase()
            )
        );
    }

    const country = req.query.country;

    if (country) {
        result = result.filter(
            (city) =>
                city.country.toLowerCase() ===
                country.toLowerCase()
        );
    }

    const sort = req.query.sort;
    const order = req.query.order || "asc";

    const allowedSortFields = [
        "id",
        "name",
        "population",
        "area",
    ];

    if (sort) {
        if (!allowedSortFields.includes(sort)) {
            return res.status(400).json({
                error: `Поле сортировки должно быть одним из: ${allowedSortFields.join(", ")}`,
            });
        }

        if (!["asc", "desc"].includes(order)) {
            return res.status(400).json({
                error: "Параметр order должен быть asc или desc",
            });
        }

        result.sort((a, b) =>
            order === "desc"
                ? a[sort] < b[sort]
                    ? 1
                    : -1
                : a[sort] > b[sort]
                    ? 1
                    : -1
        );
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;

    if (page < 1) {
        return res.status(400).json({
            error: "page должен быть >= 1",
        });
    }

    if (limit < 1 || limit > 100) {
        return res.status(400).json({
            error: "limit должен быть от 1 до 100",
        });
    }

    const start = (page - 1) * limit;

    const paginated = result.slice(
        start,
        start + limit
    );

    res.json({
        count: result.length,
        page,
        limit,
        totalPages: Math.ceil(
            result.length / limit
        ),
        cities: paginated,
    });
});

app.get("/cities/:id", (req, res) => {
    const id = parseInt(req.params.id);

    if (isNaN(id)) {
        return res.status(400).json({
            error: "ID должен быть числом",
        });
    }

    const city = cities.find(
        (city) => city.id === id
    );

    if (!city) {
        return res.status(404).json({
            error: "Город не найден",
        });
    }

    res.json(city);
});

app.get("/cities/:id/area", (req, res) => {
    const id = parseInt(req.params.id);

    const city = cities.find(
        (city) => city.id === id
    );

    if (!city) {
        return res.status(404).json({
            error: "Город не найден",
        });
    }

    res.json({
        city: city.name,
        area: city.area,
        unit: "км²",
    });
});

app.get(
    "/countries/:country/cities",
    (req, res) => {
        const country = req.params.country;

        const filtered = cities.filter(
            (city) =>
                city.country.toLowerCase() ===
                country.toLowerCase()
        );

        res.json({
            country,
            count: filtered.length,
            cities: filtered,
        });
    }
);

app.get(
    "/cities/:id/details",
    (req, res) => {
        const id = parseInt(req.params.id);

        const city = cities.find(
            (city) => city.id === id
        );

        if (!city) {
            return res.status(404).json({
                error: "Город не найден",
            });
        }

        const districts = [
            {
                id: 1,
                name: "Центральный",
                cityId: id,
            },
            {
                id: 2,
                name: "Северный",
                cityId: id,
            },
        ];

        res.json({
            city,
            districts,
            attractions: [
                "Кремль",
                "Парк",
                "Музей",
            ],
        });
    }
);

app.get(
    "/countries/:country/cities/:cityId",
    (req, res) => {
        const { country, cityId } =
            req.params;

        const id = parseInt(cityId);

        const city = cities.find(
            (city) =>
                city.id === id &&
                city.country.toLowerCase() ===
                    country.toLowerCase()
        );

        if (!city) {
            return res.status(404).json({
                error: `Город с ID=${cityId} не найден в стране ${country}`,
            });
        }

        res.json({
            country,
            city,
        });
    }
);

app.use((req, res) => {
    res.status(404).json({
        error: "Маршрут не найден",
    });
});

app.listen(port, () => {
    console.log(
        `Сервер запущен на http://localhost:${port}`
    );
});
```

В методических указаниях отдельно отмечается, что базовый и расширенный обработчики `GET /cities` следует объединить в один рабочий маршрут, чтобы избежать дублирования.

---

## Проверка практического примера

Для проверки использовался Postman.

Были выполнены следующие запросы:

```text
GET http://localhost:3000/cities
GET http://localhost:3000/cities/1
GET http://localhost:3000/cities/999
GET http://localhost:3000/cities/abc
GET http://localhost:3000/cities/1/area
GET http://localhost:3000/countries/Россия/cities
GET http://localhost:3000/cities?search=Москва
GET http://localhost:3000/cities?sort=population&order=desc
GET http://localhost:3000/cities?page=1&limit=2
GET http://localhost:3000/cities/1/details
GET http://localhost:3000/countries/Россия/cities/1
GET http://localhost:3000/anything-else
```

Эти запросы соответствуют проверкам практического примера, приведённым в лабораторной работе.

### Скриншоты практического примера

![Все города](screenshots/cities-all.png)

![Город по ID](screenshots/city-by-id.png)

![Ошибка 404](screenshots/city-404.png)

![Ошибка 400](screenshots/city-invalid-id.png)

![Площадь города](screenshots/city-area.png)

![Города страны](screenshots/country-cities.png)

![Поиск](screenshots/search.png)

![Сортировка](screenshots/sort.png)

![Пагинация](screenshots/pagination.png)

![Вложенные данные](screenshots/details.png)

![Несколько параметров пути](screenshots/country-city.png)

![Несуществующий маршрут](screenshots/route-404.png)

---

# Выполнение индивидуального задания

**Вариант:** 5  
**Уровень:** Продвинутый  

Для варианта №5 на базовом уровне используется сущность **Фильмы (`movies`)** с полями `id`, `title`, `year`. Вложенный ресурс – `/movies/:id/actors`, а категориальный маршрут – `/genres/:genre/movies`.

Для среднего уровня разрешены поля сортировки:

```text
id
title
year
rating
```

и поля фильтрации:

```text
director
rating
```

Для продвинутого уровня варианта №5 используются сущности **Фильмы** и **Кинотеатры**, статистика определяется по среднему рейтингу, а связь фильмов – по режиссёру.

---

## Реализованные возможности

В индивидуальном задании были реализованы:

- получение коллекции фильмов;
- поиск по названию;
- фильтрация по режиссёру и рейтингу;
- сортировка;
- пагинация;
- получение фильма по ID;
- получение актёров фильма;
- получение фильмов по жанру;
- получение статистики по коллекции фильмов;
- получение связанных фильмов по режиссёру;
- вложенный маршрут кинотеатр → фильмы;
- маршрут с несколькими параметрами пути;
- валидация параметров;
- логирование времени, HTTP-метода, URL и IP клиента;
- wildcard-обработчик ошибки 404;
- глобальный обработчик серверных ошибок 500.

Продвинутый уровень требует вложенные маршруты, множественные параметры пути, wildcard, валидацию, логирование с IP, статистику и глобальную обработку 500.

---

# Итоговый код индивидуального задания

```javascript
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
    {
        id: 1,
        title: "Бойцовский клуб",
        year: 1999,
        director: "Дэвид Финчер",
        genre: "Триллер",
        rating: 8.8,
        actors: [
            "Эдвард Нортон",
            "Брэд Питт"
        ],
        cinemaId: 1
    },
    {
        id: 2,
        title: "Интерстеллар",
        year: 2014,
        director: "Кристофер Нолан",
        genre: "Научная фантастика",
        rating: 8.7,
        actors: [
            "Мэттью Макконахи",
            "Энн Хэтэуэй"
        ],
        cinemaId: 1
    },
    {
        id: 3,
        title: "Побег из Шоушенка",
        year: 1994,
        director: "Фрэнк Дарабонт",
        genre: "Драма",
        rating: 9.3,
        actors: [
            "Тим Роббинс",
            "Морган Фриман"
        ],
        cinemaId: 2
    },
    {
        id: 4,
        title: "Начало",
        year: 2010,
        director: "Кристофер Нолан",
        genre: "Научная фантастика",
        rating: 8.8,
        actors: [
            "Леонардо ДиКаприо",
            "Джозеф Гордон-Левитт"
        ],
        cinemaId: 2
    }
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
        const searchedTitle =
            req.query.search.toLowerCase();

        result = result.filter((i) =>
            i.title
                .toLowerCase()
                .includes(searchedTitle)
        );
    }

    if (req.query.filter) {
        const [field, value] =
            req.query.filter.split(":");

        if (!field || value === undefined) {
            return res.status(400).json({
                message:
                    "Фильтр должен иметь формат field:value"
            });
        }

        const whitelist = [
            "director",
            "rating"
        ];

        if (!whitelist.includes(field)) {
            return res.status(400).json({
                message:
                    "Недопустимое поле фильтрации"
            });
        }

        if (field === "rating") {
            const numericValue =
                parseFloat(value);

            if (isNaN(numericValue)) {
                return res.status(400).json({
                    message:
                        "rating должен быть числом"
                });
            }

            result = result.filter(
                (i) =>
                    i.rating === numericValue
            );
        } else {
            result = result.filter(
                (i) =>
                    i[field].toLowerCase() ===
                    value.toLowerCase()
            );
        }
    }

    if (req.query.sort) {
        const sortField =
            req.query.sort.toLowerCase();

        let order =
            req.query.order || "asc";

        order = order.toLowerCase();

        if (
            order !== "asc" &&
            order !== "desc"
        ) {
            return res.status(400).json({
                message:
                    "Неверный порядок сортировки! asc - по возрастанию, desc - по убыванию"
            });
        }

        let whitelist = [
            "id",
            "title",
            "year",
            "rating"
        ];

        if (!whitelist.includes(sortField)) {
            return res.status(400).json({
                message:
                    "Неверное поле для сортировки"
            });
        }

        result.sort((a, b) => {
            if (sortField !== "title") {
                return order === "asc"
                    ? a[sortField] - b[sortField]
                    : b[sortField] - a[sortField];
            } else {
                return order === "asc"
                    ? String(a[sortField])
                        .localeCompare(
                            String(b[sortField])
                        )
                    : String(b[sortField])
                        .localeCompare(
                            String(a[sortField])
                        );
            }
        });
    }

    const page =
        parseInt(req.query.page) || 1;

    const limit =
        parseInt(req.query.limit) || 10;

    if (page < 1) {
        return res.status(400).json({
            message:
                "Страница не может быть меньше 1"
        });
    }

    if (limit < 1 || limit > 100) {
        return res.status(400).json({
            message:
                "Лимит должен быть в пределах от 1 до 100"
        });
    }

    const startIndex =
        (page - 1) * limit;

    const endIndex =
        startIndex + limit;

    const paginatedItems =
        result.slice(
            startIndex,
            endIndex
        );

    return res.json({
        count: result.length,
        page,
        limit,
        totalPages:
            Math.ceil(result.length / limit),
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

    const averageRating =
        ratingSum / movies.length;

    const ratings =
        movies.map(
            (movie) => movie.rating
        );

    const minRating =
        Math.min(...ratings);

    const maxRating =
        Math.max(...ratings);

    res.json({
        count: movies.length,
        averageRating,
        minRating,
        maxRating
    });
});

app.get("/movies/:id", (req, res) => {
    const id =
        parseInt(req.params.id);

    if (isNaN(id) || id < 1) {
        return res.status(400).json({
            message:
                "ID должен быть положительным числом"
        });
    }

    const item =
        movies.find(
            (i) => i.id === id
        );

    if (!item) {
        return res.status(404).json({
            message:
                "Элемента с таким id не существует"
        });
    }

    res.json(item);
});

app.get(
    "/movies/:id/actors",
    (req, res) => {
        const id =
            parseInt(req.params.id);

        if (isNaN(id) || id < 1) {
            return res.status(400).json({
                message:
                    "ID должен быть положительным числом"
            });
        }

        const item =
            movies.find(
                (i) => i.id === id
            );

        if (!item) {
            return res.status(404).json({
                message:
                    "Элемента с таким id не существует"
            });
        }

        res.json(item.actors);
    }
);

app.get(
    "/movies/:id/related",
    (req, res) => {
        const id =
            parseInt(req.params.id);

        if (isNaN(id) || id < 1) {
            return res.status(400).json({
                message:
                    "ID должен быть положительным числом"
            });
        }

        const item =
            movies.find(
                (i) => i.id === id
            );

        if (!item) {
            return res.status(404).json({
                message:
                    "Элемента с таким id не существует"
            });
        }

        const relatedMovies =
            movies.filter((movie) => {
                return (
                    movie.director ===
                        item.director &&
                    movie.id !== id
                );
            });

        res.json({
            movie: item.title,
            director: item.director,
            relatedCount:
                relatedMovies.length,
            relatedMovies
        });
    }
);

app.get(
    "/genres/:genre/movies",
    (req, res) => {
        const genre =
            req.params.genre;

        let genredMovies =
            movies.filter((i) => {
                return (
                    i.genre.toLowerCase() ===
                    genre.toLowerCase()
                );
            });

        if (genredMovies.length === 0) {
            return res.status(404).json({
                message:
                    "Элементов с таким жанром не найдено"
            });
        }

        res.json(genredMovies);
    }
);

app.get(
    "/cinemas/:cinemaId/movies",
    (req, res) => {
        const cinemaId =
            parseInt(
                req.params.cinemaId
            );

        if (
            isNaN(cinemaId) ||
            cinemaId < 1
        ) {
            return res.status(400).json({
                message:
                    "ID кинотеатра должен быть положительным числом"
            });
        }

        const cinema =
            cinemas.find(
                (i) =>
                    i.id === cinemaId
            );

        if (!cinema) {
            return res.status(404).json({
                message:
                    "Такого кинотеатра не существует"
            });
        }

        const cinemaMovies =
            movies.filter(
                (movie) =>
                    movie.cinemaId ===
                    cinemaId
            );

        res.json({
            cinema,
            count:
                cinemaMovies.length,
            movies:
                cinemaMovies
        });
    }
);

app.get(
    "/cinemas/:cinemaId/movies/:movieId",
    (req, res) => {
        const cinemaId =
            parseInt(
                req.params.cinemaId
            );

        const movieId =
            parseInt(
                req.params.movieId
            );

        if (
            isNaN(cinemaId) ||
            cinemaId < 1
        ) {
            return res.status(400).json({
                message:
                    "ID кинотеатра должен быть положительным числом"
            });
        }

        if (
            isNaN(movieId) ||
            movieId < 1
        ) {
            return res.status(400).json({
                message:
                    "ID фильма должен быть положительным числом"
            });
        }

        const cinema =
            cinemas.find(
                (i) =>
                    i.id === cinemaId
            );

        if (!cinema) {
            return res.status(404).json({
                message:
                    "Такого кинотеатра не существует"
            });
        }

        const movie =
            movies.find((i) => {
                return (
                    i.id === movieId &&
                    i.cinemaId === cinemaId
                );
            });

        if (!movie) {
            return res.status(404).json({
                message:
                    "Такого фильма в этом кинотеатре не существует"
            });
        }

        res.json({
            cinema,
            movie
        });
    }
);

app.get(
    "/test-error",
    (req, res) => {
        throw new Error(
            "Тестовая ошибка"
        );
    }
);

app.use((req, res) => {
    res.status(404).json({
        message:
            "Маршрут не найден"
    });
});

app.use(
    (err, req, res, next) => {
        console.error(err);

        res.status(500).json({
            message:
                "Внутренняя ошибка сервера"
        });
    }
);

app.listen(port, () => {
    console.log(
        `Сервер запущен на http://localhost:${port}`
    );
});
```

---

# Проверка индивидуального задания

## Получение списка фильмов

```text
GET http://localhost:3000/movies
```

В ответе возвращается коллекция фильмов, а также информация о пагинации.

![Все фильмы](screenshots/task/movies-all.png)

---

## Поиск фильма

```text
GET http://localhost:3000/movies?search=бойц
```

Поиск выполняется по подстроке в поле `title`.

![Поиск фильма](screenshots/task/movies-search.png)

---

## Сортировка по рейтингу

```text
GET http://localhost:3000/movies?sort=rating&order=desc
```

Параметр `desc` задаёт сортировку от большего значения к меньшему.

![Сортировка](screenshots/task/movies-sort.png)

---

## Фильтрация по режиссёру

```text
GET http://localhost:3000/movies?filter=director:Кристофер Нолан
```

Поле фильтрации проверяется по белому списку.

![Фильтрация](screenshots/task/movies-filter.png)

---

## Комбинация query-параметров

Например:

```text
GET http://localhost:3000/movies?search=и&filter=rating:8.7&sort=year&order=desc&page=1&limit=2
```

Обработка выполняется последовательно:

```text
исходный массив
→ поиск
→ фильтрация
→ сортировка
→ пагинация
→ HTTP-ответ
```

![Комбинация query](screenshots/task/movies-query-pipeline.png)

---

## Пагинация

```text
GET http://localhost:3000/movies?page=1&limit=2
```

Ответ содержит:

```json
{
  "count": 4,
  "page": 1,
  "limit": 2,
  "totalPages": 2,
  "items": []
}
```

В поле `items` возвращаются элементы текущей страницы.

![Пагинация](screenshots/task/movies-pagination.png)

---

## Получение фильма по ID

```text
GET http://localhost:3000/movies/1
```

![Фильм по ID](screenshots/task/movie-id.png)

---

## Проверка невалидного ID

```text
GET http://localhost:3000/movies/abc
```

Ожидаемый результат:

```text
400 Bad Request
```

```json
{
  "message": "ID должен быть положительным числом"
}
```

![400](screenshots/task/movie-400.png)

---

## Получение актёров фильма

```text
GET http://localhost:3000/movies/1/actors
```

Пример ответа:

```json
[
  "Эдвард Нортон",
  "Брэд Питт"
]
```

![Актёры](screenshots/task/movie-actors.png)

---

## Получение фильмов по жанру

```text
GET http://localhost:3000/genres/Триллер/movies
```

Сервер возвращает фильмы с соответствующим значением `genre`.

![Жанр](screenshots/task/genre-movies.png)

---

# Продвинутые маршруты

## Статистика

```text
GET http://localhost:3000/movies/stats
```

Сервер вычисляет:

- количество фильмов;
- средний рейтинг;
- минимальный рейтинг;
- максимальный рейтинг.

Пример ответа:

```json
{
  "count": 4,
  "averageRating": 8.9,
  "minRating": 8.7,
  "maxRating": 9.3
}
```

![Статистика](screenshots/task/movies-stats.png)

---

## Связанные фильмы

```text
GET http://localhost:3000/movies/2/related
```

Связь определяется по режиссёру.

Для фильма «Интерстеллар» режиссёром является Кристофер Нолан, поэтому среди связанных фильмов находится «Начало».

![Связанные фильмы](screenshots/task/movies-related.png)

---

## Фильмы кинотеатра

```text
GET http://localhost:3000/cinemas/1/movies
```

Маршрут содержит параметр:

```text
:cinemaId
```

и возвращает фильмы, связанные с выбранным кинотеатром.

![Фильмы кинотеатра](screenshots/task/cinema-movies.png)

---

## Фильм внутри кинотеатра

```text
GET http://localhost:3000/cinemas/1/movies/2
```

В маршруте используются сразу два параметра пути:

```text
:cinemaId
:movieId
```

Сервер проверяет как существование кинотеатра, так и принадлежность фильма этому кинотеатру.

![Несколько параметров](screenshots/task/cinema-movie.png)

---

## Ошибка параметра кинотеатра

```text
GET http://localhost:3000/cinemas/abc/movies
```

Ответ:

```text
400 Bad Request
```

![Ошибка ID кинотеатра](screenshots/task/cinema-400.png)

---

## Отсутствующий кинотеатр

```text
GET http://localhost:3000/cinemas/999/movies
```

Ответ:

```text
404 Not Found
```

![Кинотеатр 404](screenshots/task/cinema-404.png)

---

## Wildcard-маршрут

```text
GET http://localhost:3000/anything-else
```

Ответ:

```json
{
  "message": "Маршрут не найден"
}
```

со статусом:

```text
404 Not Found
```

Wildcard-маршрут располагается после обычных маршрутов, поскольку Express проверяет маршруты в порядке их объявления. 

![Wildcard 404](screenshots/task/wildcard-404.png)

---

## Проверка глобальной ошибки 500

Для демонстрации глобального обработчика был создан тестовый маршрут:

```javascript
app.get("/test-error", (req, res) => {
    throw new Error("Тестовая ошибка");
});
```

Запрос:

```text
GET http://localhost:3000/test-error
```

возвращает:

```text
500 Internal Server Error
```

```json
{
  "message": "Внутренняя ошибка сервера"
}
```

![Ошибка 500](screenshots/task/error-500.png)

---

## Логирование запросов

Для каждого запроса в консоль выводятся:

- дата и время;
- HTTP-метод;
- URL;
- IP-адрес клиента.

Используется middleware:

```javascript
app.use((req, res, next) => {
    console.log(
        `[${new Date().toISOString()}] ${req.method} ${req.url} IP: ${req.ip}`
    );

    next();
});
```

Пример:

```text
[2026-10-10T17:30:21.135Z] GET /movies IP: ::1
[2026-10-10T17:30:25.481Z] GET /movies/stats IP: ::1
[2026-10-10T17:30:29.742Z] GET /cinemas/1/movies/2 IP: ::1
```

Консольное логирование метода, URL, времени и IP входит в требования продвинутого уровня. 

![Логирование](screenshots/task/logging-ip.png)

---

# Ответы на контрольные вопросы

## 20.Как комбинировать параметры пути и query-параметры в одном запросе?

Параметры пути определяют конкретный ресурс, а query-параметры задают дополнительные условия обработки.

Например:

```text
/movies/5/actors?sort=name
```

Значение `5` можно получить через:

```javascript
req.params.id
```

а значение `sort`:

```javascript
req.query.sort
```

---

## 21.Как реализовать вложенные маршруты с несколькими уровнями?

Необходимо описать иерархию ресурсов прямо в URL.

Например:

```javascript
app.get(
    "/cinemas/:cinemaId/movies/:movieId",
    (req, res) => {
        const cinemaId =
            req.params.cinemaId;

        const movieId =
            req.params.movieId;
    }
);
```

Такой маршрут содержит кинотеатр, вложенную коллекцию фильмов и конкретный фильм.

---

## 22.Как обработать wildcard-маршрут и почему он должен быть последним?

Wildcard-обработчик можно создать с помощью:

```javascript
app.use((req, res) => {
    res.status(404).json({
        message: "Маршрут не найден"
    });
});
```

Он должен располагаться после всех обычных маршрутов, поскольку Express проверяет обработчики в порядке их объявления. Если поставить wildcard раньше, он перехватит запрос до нужного маршрута.

---

## 23.Как реализовать глобальный обработчик ошибок?

В Express создаётся middleware с четырьмя параметрами:

```javascript
app.use((err, req, res, next) => {
    console.error(err);

    res.status(500).json({
        message:
            "Внутренняя ошибка сервера"
    });
});
```

Первый параметр `err` содержит информацию о возникшей ошибке.

---

## 24.Как логировать все запросы с IP-адресом клиента?

Можно использовать middleware:

```javascript
app.use((req, res, next) => {
    console.log(
        `${req.method} ${req.url} ${req.ip}`
    );

    next();
});
```

`req.ip` содержит IP-адрес клиента.

---

## 25.Как защитить API от слишком больших значений limit?

Необходимо проверить значение `limit` до выполнения пагинации.

Например:

```javascript
if (limit < 1 || limit > 100) {
    return res.status(400).json({
        message:
            "Лимит должен быть в пределах от 1 до 100"
    });
}
```

---

## 26.Как реализовать статистику по коллекции?

Необходимо пройти по коллекции и вычислить требуемые показатели.

В данной работе рассчитываются:

```text
count
averageRating
minRating
maxRating
```

Средний рейтинг вычисляется делением суммы рейтингов на количество фильмов, а минимальное и максимальное значения — с помощью `Math.min()` и `Math.max()`.

---

## 27.Как организовать структуру проекта при росте числа маршрутов?

По мере роста приложения код следует разделять на отдельные модули:

```text
routes/
controllers/
services/
middleware/
models/
```

Маршруты отвечают за URL, контроллеры – за обработку запросов, middleware – за промежуточную обработку, а модели и сервисы – за работу с данными и бизнес-логику.

---

## 28.Как документировать параметры маршрутов (OpenAPI/Swagger)?

OpenAPI позволяет описать маршруты, параметры пути, query-параметры, тело запроса, форматы ответов и HTTP-коды в структурированном виде.

Swagger использует описание OpenAPI для создания интерактивной документации API.

---

## 29.Как тестировать маршруты с параметрами в Postman?

В Postman выбирается HTTP-метод и указывается URL с необходимыми параметрами.

Например:

```text
GET http://localhost:3000/movies/2
```

для path-параметра или:

```text
GET http://localhost:3000/movies?sort=rating&order=desc
```

для query-параметров.

После отправки запроса проверяются HTTP-код, JSON-ответ и обработка ошибочных значений.

---

# Вывод

В ходе выполнения лабораторной работы были изучены механизмы маршрутизации в Express, параметры пути, query-параметры, вложенные маршруты, множественные параметры URL и правила их валидации.

В практической части был реализован API для коллекции городов, позволяющий получать отдельные ресурсы, использовать поиск, фильтрацию, сортировку, пагинацию и вложенные маршруты.

В индивидуальном задании варианта №5 был создан API для работы с фильмами и кинотеатрами. Реализованы получение списка фильмов, поиск по названию, фильтрация по режиссёру и рейтингу, сортировка, пагинация, получение фильма по ID, актёров фильма и фильмов определённого жанра.

В рамках продвинутого уровня были реализованы вложенные маршруты для кинотеатров и фильмов, маршрут с несколькими параметрами пути, получение связанных фильмов по режиссёру, статистика по рейтингам, wildcard-обработка ошибки 404, глобальная обработка ошибки 500 и консольное логирование метода запроса, URL, времени и IP-адреса клиента.

Основными трудностями при выполнении работы стали построение единого pipeline для одновременной обработки нескольких query-параметров, правильная последовательность объявления маршрутов и валидация входных параметров. В результате выполнения лабораторной работы было закреплено понимание различий между `req.params`, `req.query` и `req.body`, а также принципов построения гибкого REST-подобного API.

---

# Ссылка на GitHub-репозиторий

https://github.com/lostmoth/student-backend-course

---

# Список использованных источников

1. **Express — Routing**  
   https://expressjs.com/en/guide/routing.html

2. **Express — Request**  
   https://expressjs.com/en/4x/api.html#req

3. **MDN — HTTP Methods**  
   https://developer.mozilla.org/ru/docs/Web/HTTP/Methods

4. **MDN — URL**  
   https://developer.mozilla.org/ru/docs/Learn/Common_questions/What_is_a_URL

5. **REST API Tutorial**  
   https://restfulapi.net/

6. **Postman Learning Center**  
   https://learning.postman.com/