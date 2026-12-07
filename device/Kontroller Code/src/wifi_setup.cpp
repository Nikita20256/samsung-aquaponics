#include "wifi_setup.h"

#include <Arduino.h>
#include "setup_page.h"
#include <DNSServer.h>
#include <esp_wifi.h>
#include <Preferences.h>
#include <WebServer.h>
#include <WiFi.h>
#include <ctype.h>

namespace {
constexpr unsigned long setupWindowMs = 120000;
constexpr unsigned long connectTimeoutMs = 25000;
constexpr unsigned long retryIntervalMs = 30000;
constexpr char setupPassword[] = "12345678";

struct Credentials {
    char ssid[33];
    char password[65];
};

struct Settings {
    Credentials wifi;
    MqttSettings mqtt;
};

Settings saved{{}, {"", 1883, "device1", ""}};
Settings candidate{};
unsigned long settingsRevision = 0;
WebServer server(80);
DNSServer dns;
bool scanRequested = false;
bool showCandidate = false;
bool portalActive = false;
bool joining = false;
bool waitingForDisconnect = false;
bool testing = false;
bool hasAttempted = false;
unsigned long attemptStarted = 0;
unsigned long portalOpened = 0;
unsigned long portalAttempted = 0;
const char* message = "";
String formToken;

bool isSetupConnection()
{
    if (server.client().localIP() == WiFi.softAPIP()) {
        return true;
    }
    server.send(403);
    return false;
}

String escapeText(const String& text, bool json = false)
{
    String result;
    result.reserve(text.length() + 8);
    for (unsigned int i = 0; i < text.length(); ++i) {
        const unsigned char c = text[i];
        if (json && c < 32) {
            char escaped[7];
            snprintf(escaped, sizeof(escaped), "\\u%04x", static_cast<unsigned int>(c));
            result += escaped;
        } else if (json && (c == '"' || c == '\\')) {
            result += '\\';
            result += static_cast<char>(c);
        } else if (!json && c == '&') {
            result += F("&amp;");
        } else if (!json && c == '<') {
            result += F("&lt;");
        } else if (!json && c == '>') {
            result += F("&gt;");
        } else if (!json && c == '"') {
            result += F("&quot;");
        } else {
            result += static_cast<char>(c);
        }
    }
    return result;
}

const char* statusText()
{
    if (*message) {
        return message;
    }
    return WiFi.status() == WL_CONNECTED ? "Домашний Wi-Fi подключён." :
                                           "Выберите домашнюю сеть Wi-Fi.";
}

void redirectToPortal(int status = 302)
{
    server.sendHeader("Cache-Control", "no-store");
    server.sendHeader("Location", "http://" + WiFi.softAPIP().toString() + "/");
    server.send(status);
}

void showPage()
{
    if (!isSetupConnection()) {
        return;
    }
    if (server.hostHeader() != WiFi.softAPIP().toString()) {
        redirectToPortal();
        return;
    }
    portalOpened = millis();
    const Settings& fields = showCandidate ? candidate : saved;
    String page;
    page.reserve(sizeof(setupPageStart) + sizeof(setupPageEnd) + 3600);
    page += FPSTR(setupPageStart);
    page += statusText();
    page += F("</p><form action='/wifi' method='post'><input type='hidden' name='token' value=\"");
    page += formToken;
    page += F("\"><section><h2>Домашний Wi-Fi</h2>"
              "<button id='scan' class='secondary' type='button'>Найти сети</button>"
              "<p id='scan-status' class='hint' role='status'></p>"
              "<div id='networks' class='networks' role='group' aria-label='Доступные сети'></div>"
              "<label>Имя сети (SSID)<input id='ssid' name='ssid' required maxlength='32' "
              "autocapitalize='none' spellcheck='false' value=\"");
    page += escapeText(fields.wifi.ssid);
    page += F("\"></label><label>Пароль Wi-Fi<input id='wifi-password' name='password' "
              "type='password' autocomplete='new-password' maxlength='64'></label>"
              "<span class='hint'>Для сохранённой сети можно оставить пароль пустым.</span>"
              "<label><input id='open-network' name='open' value='1' type='checkbox'> Открытая сеть без пароля</label>"
              "</section><section><h2>MQTT</h2><div class='columns'>"
              "<label>Адрес брокера<input name='host' required maxlength='127' autocapitalize='none' "
              "spellcheck='false' value=\"");
    page += escapeText(fields.mqtt.host);
    page += F("\"></label><label>Порт<input name='port' type='number' required min='1' max='65535' value=\"");
    page += String(fields.mqtt.port);
    page += F("\"></label></div><label>Имя устройства<input name='device' required maxlength='48' "
              "autocapitalize='none' spellcheck='false' value=\"");
    page += escapeText(fields.mqtt.deviceName);
    page += F("\"></label><span class='hint'>Используется как имя пользователя MQTT.</span>"
              "<label>Пароль MQTT<input id='mqtt-password' name='mqtt-password' type='password' "
              "autocomplete='new-password' maxlength='64'");
    if (saved.mqtt.password[0]) {
        page += F(" placeholder='Подставляется автоматически'></label>"
                  "<span class='hint'>Пароль уже задан. Введите новый только для замены.</span>"
                  "<label><input name='reuse-mqtt-password' value='1' type='checkbox'> "
                  "Использовать сохранённый пароль и для другого адреса брокера</label>");
    } else {
        page += F("></label>");
    }
    page += F("<label><input name='no-mqtt-password' value='1' type='checkbox'> Использовать MQTT без пароля</label></section>");
    page += FPSTR(setupPageEnd);
    server.sendHeader("Cache-Control", "no-store");
    server.send(200, "text/html; charset=utf-8", page);
}

void serveStatus()
{
    if (!isSetupConnection()) {
        return;
    }
    server.sendHeader("Cache-Control", "no-store");
    server.sendHeader("X-Connecting", testing ? "1" : "0");
    server.send(200, "text/plain; charset=utf-8", statusText());
}

void serveNetworks()
{
    if (!isSetupConnection()) {
        return;
    }
    server.sendHeader("Cache-Control", "no-store");
    if (server.hasArg("refresh")) {
        scanRequested = true;
    }
    int16_t result = WiFi.scanComplete();
    if (scanRequested && !joining && result != WIFI_SCAN_RUNNING) {
        result = WiFi.scanNetworks(true, false, false, 120);
        scanRequested = false;
    }
    if (scanRequested || result == WIFI_SCAN_RUNNING) {
        server.send(202);
        return;
    }
    if (result < 0) {
        server.send(503);
        return;
    }

    String networks = "[";
    // Collapse duplicate SSIDs from access points and bound the response size.
    String names[32];
    unsigned int count = 0;
    for (int16_t i = 0; i < result && count < 32; ++i) {
        const String name = WiFi.SSID(i);
        if (name.isEmpty() || name == "Aquapon-Setup") {
            continue;
        }
        bool known = false;
        for (unsigned int j = 0; j < count; ++j) {
            known |= name == names[j];
        }
        if (!known) {
            if (count) {
                networks += ',';
            }
            names[count++] = name;
            networks += '"';
            networks += escapeText(name, true);
            networks += '"';
        }
    }
    networks += ']';
    server.send(200, "application/json; charset=utf-8", networks);
}

void startJoin(const Credentials& credentials)
{
    if (WiFi.scanComplete() == WIFI_SCAN_RUNNING) {
        esp_wifi_scan_stop();
    }
    WiFi.scanDelete();
    waitingForDisconnect = WiFi.status() == WL_CONNECTED;
    if (waitingForDisconnect) {
        WiFi.disconnect();
    } else {
        WiFi.setMinSecurity(credentials.password[0] ? WIFI_AUTH_WPA2_PSK : WIFI_AUTH_OPEN);
        WiFi.begin(credentials.ssid, credentials.password[0] ? credentials.password : nullptr);
    }
    joining = true;
    hasAttempted = true;
    attemptStarted = millis();
}

bool fits(const String& value, size_t capacity)
{
    return value.length() < capacity && strlen(value.c_str()) == value.length();
}

bool saveCandidate()
{
    Preferences preferences;
    if (!preferences.begin("aquapon-wifi") ||
        preferences.putBytes("settings-v1", &candidate, sizeof(candidate)) != sizeof(candidate)) {
        message = "Не удалось записать настройки. Повторите попытку.";
        return false;
    }
    saved = candidate;
    ++settingsRevision;
    showCandidate = false;
    message = "Домашний Wi-Fi подключён. Настройки Wi-Fi и MQTT сохранены.";
    return true;
}

void respondToSubmit(int status)
{
    if (server.arg("async") == "1") {
        server.sendHeader("Cache-Control", "no-store");
        server.send(status, "text/plain; charset=utf-8", message);
    } else {
        redirectToPortal(303);
    }
}

void submitCredentials()
{
    if (!isSetupConnection()) {
        return;
    }
    if (!server.hasArg("token") || server.arg("token") != formToken) {
        server.send(403, "text/plain; charset=utf-8", "Обновите страницу настройки.");
        return;
    }
    if (testing) {
        respondToSubmit(409);
        return;
    }

    const String ssid = server.arg("ssid");
    String password = server.arg("password");
    String host = server.arg("host");
    const String portText = server.arg("port");
    String deviceName = server.arg("device");
    String mqttPassword = server.arg("mqtt-password");
    host.trim();
    deviceName.trim();

    if (server.hasArg("open")) {
        password = "";
    } else if (password.isEmpty() && ssid == saved.wifi.ssid) {
        password = saved.wifi.password;
    } else if (password.isEmpty()) {
        message = "Введите пароль Wi-Fi или отметьте, что сеть открытая.";
        respondToSubmit(400);
        return;
    }
    if (server.hasArg("no-mqtt-password")) {
        mqttPassword = "";
    }

    bool validPassword = password.isEmpty() || (password.length() >= 8 && password.length() <= 63);
    if (password.length() == 64) {
        validPassword = true;
        for (unsigned int i = 0; i < password.length(); ++i) {
            validPassword &= isxdigit(static_cast<unsigned char>(password[i])) != 0;
        }
    }
    if (ssid.isEmpty() || !fits(ssid, sizeof(candidate.wifi.ssid)) ||
        !validPassword || !fits(password, sizeof(candidate.wifi.password))) {
        message = "Проверьте SSID и пароль Wi-Fi. Пароль должен содержать 8–63 байта или 64 шестнадцатеричных символа.";
        respondToSubmit(400);
        return;
    }

    bool validHost = !host.isEmpty();
    for (unsigned int i = 0; i < host.length(); ++i) {
        const unsigned char c = host[i];
        validHost &= isalnum(c) || c == '.' || c == '-' || c == '_';
    }
    char* portEnd = nullptr;
    const unsigned long port = strtoul(portText.c_str(), &portEnd, 10);
    if (!validHost || !fits(host, sizeof(candidate.mqtt.host)) ||
        portText.isEmpty() || portText.length() > 5 || portText.length() != static_cast<size_t>(portEnd - portText.c_str()) ||
        !isdigit(static_cast<unsigned char>(portText[0])) || port == 0 || port > 65535 ||
        deviceName.isEmpty() || !fits(deviceName, sizeof(candidate.mqtt.deviceName)) ||
        !fits(mqttPassword, sizeof(candidate.mqtt.password))) {
        message = "Проверьте адрес брокера, порт (1–65535), имя и пароль MQTT. Укажите адрес без схемы и пути.";
        respondToSubmit(400);
        return;
    }

    if (mqttPassword.isEmpty() && saved.mqtt.password[0] &&
        !server.hasArg("no-mqtt-password")) {
        if (!host.equalsIgnoreCase(saved.mqtt.host) && !server.hasArg("reuse-mqtt-password")) {
            message = "Для другого адреса MQTT разрешите сохранённый пароль, введите новый или выберите подключение без пароля.";
            respondToSubmit(400);
            return;
        }
        mqttPassword = saved.mqtt.password;
    }

    candidate = {};
    ssid.toCharArray(candidate.wifi.ssid, sizeof(candidate.wifi.ssid));
    password.toCharArray(candidate.wifi.password, sizeof(candidate.wifi.password));
    host.toCharArray(candidate.mqtt.host, sizeof(candidate.mqtt.host));
    candidate.mqtt.port = static_cast<uint16_t>(port);
    deviceName.toCharArray(candidate.mqtt.deviceName, sizeof(candidate.mqtt.deviceName));
    mqttPassword.toCharArray(candidate.mqtt.password, sizeof(candidate.mqtt.password));
    portalOpened = millis();

    if (!joining && WiFi.status() == WL_CONNECTED && ssid == WiFi.SSID() &&
        ssid == saved.wifi.ssid && password == saved.wifi.password) {
        respondToSubmit(saveCandidate() ? 200 : 500);
        return;
    }

    showCandidate = true;
    testing = true;
    message = "Проверяем Wi-Fi. Если телефон отключился, снова подключитесь к Aquapon-Setup.";
    respondToSubmit(202);
    startJoin(candidate.wifi);
}

void startPortal()
{
    portalAttempted = millis();
    WiFi.mode(WIFI_AP_STA);
    if (!WiFi.softAP("Aquapon-Setup", setupPassword)) {
        Serial.println("Не удалось запустить точку настройки Wi-Fi");
        return;
    }
    formToken = String(esp_random(), HEX) + String(esp_random(), HEX);
    dns.start(53, "*", WiFi.softAPIP());
    server.begin();
    portalActive = true;
    portalOpened = millis();
    Serial.print("Точка настройки Aquapon-Setup: http://");
    Serial.println(WiFi.softAPIP());
}
}  // namespace

void beginWiFiSetup()
{
    Preferences preferences;
    if (preferences.begin("aquapon-wifi", true)) {
        Settings loaded{};
        if (preferences.getBytesLength("settings-v1") == sizeof(loaded) &&
            preferences.getBytes("settings-v1", &loaded, sizeof(loaded)) == sizeof(loaded)) {
            saved = loaded;
        } else if (preferences.getBytesLength("credentials") == sizeof(saved.wifi)) {
            preferences.getBytes("credentials", &saved.wifi, sizeof(saved.wifi));
        }
        preferences.end();
    }

    WiFi.persistent(false);
    WiFi.mode(WIFI_AP_STA);
    WiFi.setAutoReconnect(false);
    server.on("/", HTTP_GET, showPage);
    server.on("/wifi", HTTP_POST, submitCredentials);
    server.on("/scan", HTTP_GET, serveNetworks);
    server.on("/status", HTTP_GET, serveStatus);
    server.onNotFound([] {
        if (isSetupConnection()) {
            redirectToPortal();
        }
    });
    startPortal();
    if (saved.wifi.ssid[0]) {
        startJoin(saved.wifi);
    }
}

void serviceWiFiSetup()
{
    if (portalActive) {
        dns.processNextRequest();
        server.handleClient();
    }

    const unsigned long now = millis();
    const bool connected = WiFi.status() == WL_CONNECTED;
    const Credentials& target = testing ? candidate.wifi : saved.wifi;
    if (joining && waitingForDisconnect && !connected) {
        startJoin(target);
    } else if (joining && !waitingForDisconnect && connected && WiFi.SSID() == target.ssid) {
        joining = false;
        Serial.print("Wi-Fi подключён. IP: ");
        Serial.println(WiFi.localIP());
        if (testing) {
            testing = false;
            saveCandidate();
            portalOpened = now;
        }
    } else if (joining && now - attemptStarted >= connectTimeoutMs) {
        joining = false;
        WiFi.disconnect();
        if (testing) {
            testing = false;
            message = "Не удалось подключиться. Проверьте имя сети и пароль и повторите попытку.";
            if (saved.wifi.ssid[0]) {
                startJoin(saved.wifi);
            }
        }
    } else if (!joining && !connected && saved.wifi.ssid[0] &&
               WiFi.scanComplete() != WIFI_SCAN_RUNNING &&
               (!hasAttempted || now - attemptStarted >= retryIntervalMs)) {
        startJoin(saved.wifi);
    }

    if (portalActive && connected && !joining && now - portalOpened >= setupWindowMs) {
        dns.stop();
        server.stop();
        if (WiFi.scanComplete() == WIFI_SCAN_RUNNING) {
            esp_wifi_scan_stop();
        }
        WiFi.scanDelete();
        scanRequested = false;
        WiFi.softAPdisconnect(true);
        portalActive = false;
    } else if (!portalActive && !connected && now - portalAttempted >= 5000 &&
               (!joining || now - attemptStarted >= 10000)) {
        startPortal();
    }
}

const MqttSettings& mqttSettings()
{
    return saved.mqtt;
}

unsigned long mqttSettingsRevision()
{
    return settingsRevision;
}
