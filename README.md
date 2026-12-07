# Aquaponics · Fish & Greens

Fish & Greens — проект ГПО по разработке домашней аквапонной установки. Она объединяет аквариум с модулем для выращивания зелени. Помпа подает воду из аквариума к корням растений. Затем вода проходит через фильтр и возвращается в аквариум.

Состояние установки можно посмотреть на сайте или в мобильном приложении. Пользователю доступны температура и влажность воздуха, освещенность, история показаний и режимы подсветки и аэрации. Система отправляет письма, когда показания выходят за настроенные пороги.

## Установка

Корпус разработан в рамках проекта и печатается на 3D-принтере. Он крепится к аквариуму как насадка и состоит из двух основных частей: модуля для растений и модуля фильтрации воды. В первом есть посадочные места и отсек для электроники, над растениями установлена подсветка. Во втором вода проходит через фильтр перед возвращением в аквариум. Подробнее конструкция описана в [руководстве по устройству](docs/device.md#корпус-и-циркуляция-воды).

![Модель аквапонной насадки Fish & Greens с модулем растений, подсветкой и фильтрационным отсеком](docs/images/fish-and-greens.png)

### Контроллер и датчики

| Компонент | Фото | Назначение |
| --- | :---: | --- |
| ESP32-S3 | <img src="docs/images/device/esp32-s3.jpg" alt="Плата ESP32-S3-DevKitC-1 из руководства Espressif" width="140"> | Считывает показания, управляет подсветкой и помпой и обменивается данными с сервером. |
| BME280 | <img src="docs/images/device/bme280.jpg" alt="Модуль датчика BME280" width="140"> | Измеряет температуру и влажность воздуха. |
| Фоторезистор | <img src="docs/images/device/photoresistor.jpg" alt="Фоторезистор" width="140"> | Измеряет освещенность для автоматического управления подсветкой. |
| Датчик уровня воды | <img src="docs/images/device/water-level.jpg" alt="Датчик уровня воды" width="140"> | Определяет, достаточно ли воды для работы помпы. |

Подключение компонентов и настройка Wi-Fi описаны в [руководстве по устройству](docs/device.md).

## Руководства

| Руководство | Содержание |
| --- | --- |
| [Развёртывание](docs/deployment.md) | Первый запуск, меню управления, SMTP, HTTPS и резервная копия базы |
| [Сервер](docs/backend.md) | Учетные записи, доступ к установкам и хранение показаний датчиков |
| [HTTP API](docs/api.md) | Запросы к серверу, параметры, ответы и примеры |
| [Веб-клиент](docs/frontend.md) | Запуск для разработки, разделы сайта и панель управления |
| [Мобильное приложение](docs/mobile.md) | Скриншоты, запуск через Expo и подключение телефона к серверу |
| [Устройство и MQTT](docs/device.md) | Корпус и датчики, сборка прошивки, настройка Wi-Fi и связь с сервером |

## Стек технологий

| Часть проекта | Технологии | Исходники |
| --- | --- | --- |
| Веб-интерфейс | ![React](docs/images/stack/react.svg) ![Chart.js](docs/images/stack/chartjs.svg) | [`webapp/frontend`](webapp/frontend) |
| Прошивка устройства | ![ESP32-S3](docs/images/stack/espressif.svg) ![Arduino](docs/images/stack/arduino.svg) ![PlatformIO](docs/images/stack/platformio.svg) | [`device/Kontroller Code`](device/Kontroller%20Code) |
| Мобильное приложение | ![React Native](docs/images/stack/react-native.svg) ![Expo](docs/images/stack/expo.svg) ![TypeScript](docs/images/stack/typescript.svg) | [`webapp/app`](webapp/app) |
| Сервер | ![Node.js](docs/images/stack/nodejs.svg) ![Express](docs/images/stack/express.svg) ![Nodemailer](docs/images/stack/nodemailer.svg) | [`webapp/backend`](webapp/backend) |
| Данные | ![PostgreSQL](docs/images/stack/postgresql.svg) | [`docker/init-db`](webapp/docker/init-db) |
| Связь с контроллером | ![Mosquitto](docs/images/stack/mosquitto.svg) ![MQTT](docs/images/stack/mqtt.svg) | [`docker/mosquitto`](webapp/docker/mosquitto) |
| Развёртывание | ![Docker Compose](docs/images/stack/docker-compose.svg) ![nginx](docs/images/stack/nginx.svg) ![Certbot](docs/images/stack/certbot.svg) | [`webapp`](webapp) |

## Структура репозитория

```text
aquaponics/
├── device/
│   └── Kontroller Code/     Проект PlatformIO для ESP32-S3
├── webapp/
│   ├── backend/             Сервер, HTTP API и обмен по MQTT
│   ├── frontend/            Веб-клиент
│   ├── app/                 Мобильный клиент
│   ├── docker/              Образы, конфигурации сервисов и SQL
│   ├── docker-compose.yml   Состав и настройки контейнеров
│   ├── aquaponics.ps1       Меню развертывания для Windows
│   └── aquaponics.sh        Меню развертывания для Linux и macOS
└── docs/                    Руководства и изображения
```

## Как связаны части проекта

Контроллер передает показания датчиков серверу через брокер Mosquitto. Сервер хранит историю в PostgreSQL и передает данные сайту и мобильному приложению через общий HTTP API. Команды для подсветки и аэрации сервер отправляет контроллеру через тот же брокер.

```mermaid
flowchart LR
    Device["Контроллер"] -->|Показания| MQTT["Mosquitto"]
    MQTT -->|Показания| API["Сервер"]
    API -->|Режимы| MQTT
    MQTT -->|Режимы| Device
    Web["Веб-интерфейс"] <-->|HTTP API| API
    App["Мобильное приложение"] <-->|HTTP API| API
    API <-->|SQL| DB["PostgreSQL"]
    API -->|SMTP| Mail["Почта"]
```

## С чего начать

1. Установите Docker с Compose и перейдите в каталог `webapp`. В Windows запустите `.\start.bat`, в Linux или macOS — `bash ./aquaponics.sh`.
2. Выберите **1. Установить / Запустить / Обновить** и задайте параметры по [руководству по развертыванию](docs/deployment.md).
3. Откройте сайт по адресу из меню. По умолчанию это `http://localhost`. Для просмотра показаний войдите в аккаунт и привяжите установку.
