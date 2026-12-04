# Кубик & Ко

Интернет-магазин настольных игр. Учебный проект, **вариант 28** (тема вне базового перечня).

**Слоган:** «Собери стол — собери компанию»

🌐 Репозиторий: [github.com/DaniilPascal/kubik-and-co](https://github.com/DaniilPascal/kubik-and-co)

---

## Стек

| Слой | Технологии |
|---|---|
| Frontend | HTML5, CSS3, JavaScript |
| Backend | Flask (app factory + blueprints) |
| БД | SQLite (2 таблицы: `users`, `orders`) |
| API | Leaflet / OpenStreetMap, Open-Meteo |

---

## Структура проекта

```
├── frontend/                 # Статика сайта (отдаёт Flask)
│   ├── index.html
│   ├── catalog.html
│   ├── product.html
│   ├── contacts.html
│   ├── db.html
│   ├── css/style.css
│   ├── js/
│   │   ├── api.js            # все fetch-запросы
│   │   ├── auth.js           # вход, регистрация, шапка, БД
│   │   ├── catalog.js        # список, фильтры, адресная строка
│   │   ├── product.js        # карточка и форма заказа
│   │   ├── map.js
│   │   └── ui.js             # модалка, тосты, фокус
│   └── images/
├── backend/
│   ├── wsgi.py               # точка входа
│   ├── requirements.txt
│   ├── app/
│   │   ├── __init__.py       # create_app + маршруты
│   │   ├── config.py
│   │   ├── db.py
│   │   ├── auth.py           # сессия и проверка админа
│   │   ├── games_data.py     # каталог и цены на сервере
│   │   └── routes/
│   │       ├── auth.py
│   │       ├── catalog.py    # GET /api/games
│   │       ├── orders.py
│   │       └── admin.py
│   └── database/
│       ├── schema.sql
│       └── kubik.db
├── Procfile
├── requirements.txt
└── README.md
```

Flask отдаёт **только** `frontend/`. Запросы к `server.py`, `wsgi.py`, `database/` и т.п. возвращают **404**.

Цены берутся из `GET /api/games` / `GET /api/games/<id>` — массив в браузере не является источником цены. Итоговая сумма заказа считается на сервере.

---

## Локальный запуск

Нужны Python 3.8+ и pip.

```bash
pip3 install -r requirements.txt
cd backend
python3 wsgi.py
```

Откройте http://127.0.0.1:5000/

### Быстрая проверка

1. **Войти** → регистрация → имя появится в шапке  
2. **Каталог** → оформить заказ  
3. **/db.html** → таблицы доступны только администратору (серверная сессия)  
4. **Контакты** → карта и погода  

---

## Деплой (ПР №4)

Сайт: **https://kubik-and-co.onrender.com**

Start Command: `gunicorn -b 0.0.0.0:$PORT --chdir backend wsgi:app`

---

## API

| Метод | Путь | Описание |
|---|---|---|
| GET | `/api/games` | Каталог (опционально `?genre=`) |
| GET | `/api/games/<id>` | Карточка игры и цена |
| POST | `/api/register` | Регистрация (+ сессия) |
| POST | `/api/login` | Вход (+ сессия) |
| POST | `/api/logout` | Выход |
| GET | `/api/me` | Текущий пользователь |
| POST | `/api/orders` | Создать заказ (цена с сервера) |
| GET | `/api/orders` | Заказы (свои / все для админа) |
| GET | `/api/users` | Список пользователей (**только админ**) |
| GET | `/api/db-status` | Статус БД (**только админ**) |

---

## Автор

Машичев Даниил Сергеевич Н252Б28
