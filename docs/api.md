# HTTP API

Базовый путь API — `/api`. При стандартном запуске он доступен напрямую по `http://localhost:3000/api` и через nginx по `http://localhost/api`. Тела запросов POST и PUT передаются в JSON с заголовком `Content-Type: application/json`.

Закрытые маршруты принимают `Authorization: Bearer <token>`. Для групп `/sensors`, `/data` и `/control` указывайте выбранное устройство в параметре `device_id`, например `?device_id=demo-01`. Маршруты ниже приведены относительно `/api`.

## Первый запрос

Для доступа к показаниям получите токен учетной записи. В команде подставьте свои логин и пароль.

```sh
curl -X POST http://localhost:3000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"login":"demo","password":"your-password"}'
```

Передайте полученный `token` в заголовке `Authorization: Bearer <token>` и запросите список установок через `GET /user/devices`. Возьмите нужный `device_id` из ответа. Для привязки установки используйте профиль или `POST /user/devices`.

## Вход и регистрация

| Метод и путь | Тело запроса | Ответ |
| --- | --- | --- |
| `POST /auth/register` | `login`, `password`, необязательные `email` и `timezone` | `201`, поля `message` и `emailVerification` |
| `POST /auth/confirm-email` | `email`, `code` | Подтверждение адреса |
| `POST /auth/resend-confirm-code` | `email` | Сообщение и `resendAfter` в секундах |
| `POST /auth/login` | `login`, `password`, необязательный `timezone` | `{ "token": "…" }` |
| `POST /auth/forgot-password` | `identifier` — логин или email | Сообщение и `resendAfter` |
| `POST /auth/reset-password` | `identifier`, `code`, `newPassword` | Сообщение о смене пароля |
| `GET /auth/device` | JWT | `device_id` из токена |

Логин и пароль при регистрации должны содержать не менее трёх символов. Код из письма передаётся строкой, например `"123456"`. При регистрации с почтой `emailVerification.sent` показывает результат отправки, а `emailVerification.required` — требуется ли подтверждение. Запрос восстановления возвращает общее сообщение для любого введённого логина или адреса. Получение такого ответа само по себе не подтверждает доставку.

## Профиль и устройства

Все маршруты группы `/user` требуют JWT.

| Метод и путь | Данные |
| --- | --- |
| `GET /user/profile` | Возвращает данные профиля, включая `emailVerified` и часовой пояс |
| `PUT /user/profile` | Принимает `email`. Для установки нового адреса используйте запрос и подтверждение кода |
| `PUT /user/profile/timezone` | `timezone` — часовой пояс, например `Asia/Tomsk`. Для ручного выбора передайте `auto: false` |
| `PUT /user/password` | `currentPassword`, `newPassword` |
| `POST /user/email/request`, `POST /user/email/confirm` | На первом шаге `newEmail`, на втором `newEmail` и `code` |
| `POST /user/password/request`, `POST /user/password/confirm` | Запрос кода без тела, подтверждение с `code` и `newPassword` |
| `GET /user/devices` | `devices` — привязанные установки, `current` — идентификатор первой установки или `null` |
| `POST /user/devices` | `device_id`, `device_secret`. При успешной привязке возвращает `201` |

## Показания и управление

| Метод и путь | Что возвращается или передаётся |
| --- | --- |
| `GET /sensors/all` | `humidity`, `light`, `temperature`, `water`, `lightSwitches`, `online`, `lastSeen` |
| `GET /sensors/status` | `online` — в сети ли устройство. `lastSeen` — дата и время последнего полученного сообщения или `null`, если сервер еще не получал сообщений от устройства |
| `GET /sensors/humidity`, `/sensors/light`, `/sensors/temperature`, `/sensors/water` | Отдельное текущее показание |
| `GET /sensors/lightswitches` | `count` за текущую дату базы |
| `GET /data/all` | Объект с массивами `humidity`, `light` и `temperature` |
| `GET /data/humidity`, `/data/light`, `/data/temperature` | Массив точек одного датчика. Каждая точка содержит `value` и `timestamp` |
| `GET /control/modes` | Текущие режимы в памяти сервера, поля `light` и `aeration` |
| `POST /control/light`, `POST /control/aeration` | Принимают тело вида `{ "mode": "auto" }`. Допустимы `auto`, `on` и `off`. В ответе `ok` и `modes` |

Параметры `start` и `end` задают начало и конец периода, например `2026-12-01T10:00:00Z` и `2026-12-01T12:00:00Z`. Параметр `limit` ограничивает число точек на датчик. По умолчанию сервер возвращает до 100 точек на датчик за последние 24 часа, от старых записей к новым. Поле `value` может прийти строкой. Ответ `ok: true` означает, что сервер принял команду. Фактическое состояние проверяется на установке.

Пример запроса к локальному серверу, выполненный от имени пользователя с привязанным устройством:

```sh
curl -H "Authorization: Bearer <token>" \
  "http://localhost:3000/api/sensors/status?device_id=demo-01"
```

```json
{
  "online": true,
  "lastSeen": "2026-12-01T10:15:00.000Z"
}
```

## Уведомления

Все маршруты группы `/notifications` требуют JWT.

| Метод и путь | Данные |
| --- | --- |
| `GET /notifications/settings` | Необязательный `device_id` в строке запроса. Ответ содержит `settings`, `device_id`, `device`, `devices`, `thresholds` |
| `POST /notifications/settings` | `email_enabled`, `notification_interval` в минутах |
| `POST /notifications/device` | `device_id`, необязательные `notifications_enabled` и `thresholds` |
| `POST /notifications/thresholds` | `device_id`, `thresholds` |
| `POST /notifications/test-email` | Отправка тестового письма на подтверждённый адрес профиля |

Полями элемента `thresholds` служат `sensor_type`, `min_value`, `max_value` и `is_active`. Тип датчика — `humidity`, `light` или `temperature`.

## Каталог, заявки и администрирование

| Метод и путь | Доступ и данные |
| --- | --- |
| `GET /plants` | Публичный список растений в поле `plants` |
| `POST /plants`, `PUT /plants/:id`, `DELETE /plants/:id` | Администратор. Поля растения — `id` при создании, `name`, `description`, `contains`, `image`, `temperature`, `light` |
| `POST /preorders` | Публичная форма. Принимает `fullName`, `phone`, `city`, необязательный `email` и `consent: true` |
| `GET /admin/users`, `/admin/devices`, `/admin/preorders` | Списки пользователей, устройств и заявок |
| `GET /admin/stats`, `/admin/check` | Сводка и подтверждение прав администратора |
| `POST /admin/users/:id/toggle-admin`, `DELETE /admin/users/:id` | Изменение роли или удаление пользователя |
| `POST /admin/devices` | Создание устройства. Тело содержит `device_id` и `secret` |
| `DELETE /admin/devices/:id` | Удаление устройства |
| `DELETE /admin/devices/:deviceId/users/:userId` | Удаление привязки устройства к пользователю |
| `DELETE /admin/preorders/:id` | Удаление заявки |

Вся группа `/admin` требует JWT и роль администратора. Публичный `GET /health` отвечает `200` при доступной базе и `503` при ошибке соединения с PostgreSQL.

## Ошибки

У ответа есть HTTP-статус и, как правило, JSON с пояснением. Например, при запросе профиля без токена сервер возвращает `401` и такой ответ:

```json
{
  "code": "AUTH_REQUIRED",
  "error": "Требуется токен доступа"
}
```

Отсутствующему JWT соответствует `401` с кодом `AUTH_REQUIRED`. Для недействительного или истекшего токена сервер возвращает `403` с кодом `INVALID_TOKEN` или `TOKEN_EXPIRED`. Запрос показаний без `device_id` возвращает `400`, запрос к чужой установке — `403`. При слишком частом запросе нового кода сервер может вернуть `429`.
