#include <Arduino.h>
#include <WiFi.h>
#include "wifi_setup.h"
#include <PubSubClient.h>
#include <Wire.h>
#include <Adafruit_BME280.h>

// =====================================================
// ПИНЫ
// =====================================================

// Реле
#define RELAY_WATER 14
#define RELAY_LIGHT 12

// Фоторезистор
#define PHOTO_PIN 2

// Датчик уровня воды
#define WATER_LEVEL_PIN 1

// Встроенный RGB
#ifndef RGB_BUILTIN
#define RGB_BUILTIN 48
#endif

// BME280
#define SDA_PIN 8
#define SCL_PIN 9


// =====================================================
// MQTT ТОПИКИ
// =====================================================

const char* temperatureTopic =
    "aquaponics/dev1/temperature";

const char* humidityTopic =
    "aquaponics/dev1/humidity";

const char* lightTopic =
    "aquaponics/dev1/light";

const char* lightRawTopic =
    "aquaponics/dev1/light_raw";

const char* waterLevelTopic =
    "aquaponics/dev1/water_level";

const char* lightControlTopic =
    "aquaponics/dev1/control/light";

const char* aerationControlTopic =
    "aquaponics/dev1/control/aeration";


// =====================================================
// ОБЪЕКТЫ
// =====================================================

class MqttTransport : public WiFiClient
{
public:
    int connect(IPAddress ip, uint16_t port) override
    {
        return WiFiClient::connect(ip, port, 1500);
    }

    int connect(const char* host, uint16_t port) override
    {
        return WiFiClient::connect(host, port, 1500);
    }
};

MqttTransport wifiClient;

PubSubClient mqtt(wifiClient);

Adafruit_BME280 bme;


// =====================================================
// РЕЖИМЫ
// =====================================================

String lightMode = "auto";
String aerationMode = "auto";


// =====================================================
// ТАЙМЕР
// =====================================================

unsigned long lastPublish = 0;


// =====================================================
// НАСТРОЙКИ ФОТОРЕЗИСТОРА
// =====================================================

// Усреднение
#define PHOTO_SAMPLES 32

// -----------------------------------------------------
// ВАЖНО
//
// У твоего датчика:
//
// Больше света  -> RAW меньше
// Меньше света  -> RAW больше
//
// Поэтому значение инвертируем.
//
// Эти значения пока являются рабочими
// ориентировочными границами.
//
// ПОСЛЕ ТЕСТА их можно будет точно подстроить.
// -----------------------------------------------------

#define PHOTO_DARK_RAW   2000
#define PHOTO_BRIGHT_RAW 100


// =====================================================
// ГИСТЕРЕЗИС АВТОМАТИЧЕСКОГО СВЕТА
// =====================================================

// Если освещённость ниже этого значения
// включаем свет.

#define LIGHT_ON_THRESHOLD 25.0f

// Если освещённость выше этого значения
// выключаем свет.

#define LIGHT_OFF_THRESHOLD 40.0f


// Состояние реле света в AUTO

bool autoLightState = false;


// =====================================================
// RGB
// =====================================================

void rgb(
    uint8_t r,
    uint8_t g,
    uint8_t b
)
{
    neopixelWrite(
        RGB_BUILTIN,
        r,
        g,
        b
    );
}


// =====================================================
// ЧТЕНИЕ ФОТОРЕЗИСТОРА
// =====================================================

int readPhotoRaw()
{
    long sum = 0;

    for (
        int i = 0;
        i < PHOTO_SAMPLES;
        i++
    )
    {
        sum += analogRead(
            PHOTO_PIN
        );

        delayMicroseconds(500);
    }

    return sum / PHOTO_SAMPLES;
}


// =====================================================
// РАСЧЁТ ОСВЕЩЁННОСТИ
// =====================================================

float calculateLightPercent(
    int raw
)
{
    /*
        PHOTO_DARK_RAW   = темнота
        PHOTO_BRIGHT_RAW = яркий свет

        У твоего датчика:

        RAW большой -> темно
        RAW маленький -> светло
    */

    float percent =
        (
            (float)PHOTO_DARK_RAW - raw
        )
        /
        (
            (float)PHOTO_DARK_RAW
            -
            PHOTO_BRIGHT_RAW
        )
        *
        100.0f;


    // Ограничение 0...100

    if (percent < 0.0f)
        percent = 0.0f;

    if (percent > 100.0f)
        percent = 100.0f;


    return percent;
}


// =====================================================
// MQTT CALLBACK
// =====================================================

void mqttCallback(
    char* topic,
    byte* payload,
    unsigned int length
)
{
    String msg;

    for (
        unsigned int i = 0;
        i < length;
        i++
    )
    {
        msg += (char)payload[i];
    }

    msg.trim();


    Serial.println();
    Serial.println(
        "===== MQTT ====="
    );

    Serial.print(
        "Topic: "
    );

    Serial.println(
        topic
    );

    Serial.print(
        "Message: "
    );

    Serial.println(
        msg
    );


    // =================================================
    // СВЕТ
    // =================================================

    if (
        String(topic)
        ==
        lightControlTopic
    )
    {
        if (
            msg == "on"
            ||
            msg == "off"
            ||
            msg == "auto"
        )
        {
            lightMode = msg;

            Serial.print(
                "Режим света: "
            );

            Serial.println(
                lightMode
            );
        }
    }


    // =================================================
    // НАСОС
    // =================================================

    if (
        String(topic)
        ==
        aerationControlTopic
    )
    {
        if (
            msg == "on"
            ||
            msg == "off"
            ||
            msg == "auto"
        )
        {
            aerationMode = msg;

            Serial.print(
                "Режим насоса: "
            );

            Serial.println(
                aerationMode
            );
        }
    }
}


// =====================================================
// MQTT
// =====================================================

const char* mqttStateDescription(int state)
{
    switch (state)
    {
        case MQTT_CONNECTION_TIMEOUT: return "брокер не ответил вовремя";
        case MQTT_CONNECTION_LOST: return "соединение потеряно";
        case MQTT_CONNECT_FAILED: return "не удалось открыть TCP-соединение";
        case MQTT_DISCONNECTED: return "отключён";
        case MQTT_CONNECTED: return "подключён";
        case MQTT_CONNECT_BAD_PROTOCOL: return "брокер отклонил версию протокола";
        case MQTT_CONNECT_BAD_CLIENT_ID: return "брокер отклонил идентификатор клиента";
        case MQTT_CONNECT_UNAVAILABLE: return "брокер недоступен";
        case MQTT_CONNECT_BAD_CREDENTIALS: return "брокер отклонил логин или пароль";
        case MQTT_CONNECT_UNAUTHORIZED: return "брокер запретил подключение";
        default: return "неизвестное состояние";
    }
}

void connectMQTT()
{
    const MqttSettings& settings = mqttSettings();
    mqtt.setServer(settings.host, settings.port);
    const char* password = settings.password[0] ? settings.password : nullptr;
    // Keep the original client ID for the factory account.
    const char* clientId = strcmp(settings.deviceName, "device1") == 0
        ? "esp32s3_sensor" : settings.deviceName;

    Serial.printf("MQTT: подключение к %s:%u, пользователь %s, клиент %s, пароль %s\n",
                  settings.host, static_cast<unsigned>(settings.port),
                  settings.deviceName, clientId, password ? "задан" : "не задан");
    rgb(0, 0, 255);

    if (mqtt.connect(clientId, settings.deviceName, password))
    {
        Serial.println("MQTT: подключён");
        mqtt.subscribe(lightControlTopic);
        mqtt.subscribe(aerationControlTopic);
        rgb(0, 255, 0);
    }
    else
    {
        const int state = mqtt.state();
        Serial.printf("MQTT: %s (%d)\n", mqttStateDescription(state), state);
        rgb(255, 0, 0);
    }
}

void printConnectionStatus()
{
    if (WiFi.status() == WL_CONNECTED)
    {
        Serial.printf("Wi-Fi       : подключён, SSID %s, IP %s, RSSI %ld dBm\n",
                      WiFi.SSID().c_str(), WiFi.localIP().toString().c_str(),
                      static_cast<long>(WiFi.RSSI()));
    }
    else
    {
        Serial.printf("Wi-Fi       : нет подключения (код %d)\n", WiFi.status());
    }

    const MqttSettings& settings = mqttSettings();
    mqtt.connected(); // Refresh the state if the underlying socket closed.
    const int state = mqtt.state();
    Serial.printf("MQTT        : %s (%d), %s:%u\n",
                  mqttStateDescription(state), state, settings.host,
                  static_cast<unsigned>(settings.port));
}


// =====================================================
// УПРАВЛЕНИЕ СВЕТОМ
// =====================================================

void controlLight(
    float lightPercent
)
{
    // -------------------------------------------------
    // РУЧНОЙ ON
    // -------------------------------------------------

    if (
        lightMode == "on"
    )
    {
        digitalWrite(
            RELAY_LIGHT,
            HIGH
        );

        return;
    }


    // -------------------------------------------------
    // РУЧНОЙ OFF
    // -------------------------------------------------

    if (
        lightMode == "off"
    )
    {
        digitalWrite(
            RELAY_LIGHT,
            LOW
        );

        return;
    }


    // -------------------------------------------------
    // AUTO
    // -------------------------------------------------

    // Очень темно
    if (
        lightPercent
        <
        LIGHT_ON_THRESHOLD
    )
    {
        autoLightState = true;
    }


    // Достаточно светло
    if (
        lightPercent
        >
        LIGHT_OFF_THRESHOLD
    )
    {
        autoLightState = false;
    }


    digitalWrite(
        RELAY_LIGHT,
        autoLightState
            ? HIGH
            : LOW
    );
}


// =====================================================
// УПРАВЛЕНИЕ НАСОСОМ
// =====================================================

void controlWaterPump(
    bool waterOK
)
{
    // -------------------------------------------------
    // ЗАЩИТА ОТ РАБОТЫ БЕЗ ВОДЫ
    // -------------------------------------------------

    if (!waterOK)
    {
        digitalWrite(
            RELAY_WATER,
            LOW
        );

        return;
    }


    // -------------------------------------------------
    // РУЧНОЙ ON
    // -------------------------------------------------

    if (
        aerationMode == "on"
    )
    {
        digitalWrite(
            RELAY_WATER,
            HIGH
        );

        return;
    }


    // -------------------------------------------------
    // РУЧНОЙ OFF
    // -------------------------------------------------

    if (
        aerationMode == "off"
    )
    {
        digitalWrite(
            RELAY_WATER,
            LOW
        );

        return;
    }


    // -------------------------------------------------
    // AUTO
    // -------------------------------------------------

    digitalWrite(
        RELAY_WATER,
        HIGH
    );
}


// =====================================================
// SETUP
// =====================================================

void setup()
{
    Serial.begin(
        115200
    );


    delay(500);


    Serial.println();

    Serial.println(
        "================================"
    );

    Serial.println(
        "       AQUAPONICS ESP32-S3"
    );

    Serial.println(
        "================================"
    );


    // =================================================
    // РЕЛЕ
    // =================================================

    pinMode(
        RELAY_LIGHT,
        OUTPUT
    );

    pinMode(
        RELAY_WATER,
        OUTPUT
    );


    // Оба выключены при старте

    digitalWrite(
        RELAY_LIGHT,
        LOW
    );

    digitalWrite(
        RELAY_WATER,
        LOW
    );


    // =================================================
    // ДАТЧИК УРОВНЯ ВОДЫ
    // =================================================

    pinMode(
        WATER_LEVEL_PIN,
        INPUT_PULLUP
    );


    Serial.println(
        "Датчик уровня воды: GPIO1"
    );

    Serial.println(
        "Второй контакт датчика -> GND"
    );


    // =================================================
    // ФОТОРЕЗИСТОР
    // =================================================

    analogReadResolution(
        12
    );


    analogSetPinAttenuation(
        PHOTO_PIN,
        ADC_11db
    );


    Serial.println(
        "Фоторезистор: GPIO2"
    );


    Serial.print(
        "Темнота RAW: "
    );

    Serial.println(
        PHOTO_DARK_RAW
    );


    Serial.print(
        "Яркий свет RAW: "
    );

    Serial.println(
        PHOTO_BRIGHT_RAW
    );


    // =================================================
    // I2C
    // =================================================

    Wire.begin(
        SDA_PIN,
        SCL_PIN
    );


    // =================================================
    // BME280
    // =================================================

    if (
        bme.begin(
            0x76
        )
    )
    {
        Serial.println(
            "BME280 найден"
        );
    }
    else
    {
        Serial.println(
            "BME280 НЕ найден!"
        );
    }


    // =================================================
    // WIFI
    // =================================================

    beginWiFiSetup();


    // =================================================
    // MQTT
    // =================================================

    mqtt.setCallback(
        mqttCallback
    );


    mqtt.setSocketTimeout(2);
}


// =====================================================
// LOOP
// =====================================================

void loop()
{
    serviceWiFiSetup();

    static unsigned long appliedMqttRevision = 0;
    static unsigned long lastMqttAttempt = 0;
    static bool mqttAttempted = false;
    if (appliedMqttRevision != mqttSettingsRevision())
    {
        appliedMqttRevision = mqttSettingsRevision();
        mqtt.disconnect();
        mqttAttempted = false;
    }

    if (WiFi.status() == WL_CONNECTED)
    {
        if (!mqtt.connected() &&
            (!mqttAttempted || millis() - lastMqttAttempt >= 5000))
        {
            mqttAttempted = true;
            connectMQTT();
            lastMqttAttempt = millis();
        }

        if (mqtt.connected())
        {
            mqtt.loop();
        }
    }
    else
    {
        if (wifiClient.connected())
        {
            wifiClient.stop();
        }
        mqttAttempted = false;
    }

    // =================================================
    // ИЗМЕРЕНИЯ КАЖДЫЕ 10 СЕКУНД
    // =================================================

    if (
        millis()
        -
        lastPublish
        >=
        10000
    )
    {
        lastPublish =
            millis();


        // =================================================
        // BME280
        // =================================================

        float temperature =
            bme.readTemperature();


        float humidity =
            bme.readHumidity();


        // =================================================
        // ФОТОРЕЗИСТОР
        // =================================================

        int photoRaw =
            readPhotoRaw();


        float lightPercent =
            calculateLightPercent(
                photoRaw
            );


        // =================================================
        // ДАТЧИК ВОДЫ
        // =================================================

        int waterSensor =
            digitalRead(
                WATER_LEVEL_PIN
            );


        // INPUT_PULLUP: замкнутый контакт (LOW) означает низкий уровень воды.
        const bool waterOK = waterSensor == HIGH;

        const char* waterStatus =
            waterOK
                ? "ok"
                : "low";


        // =================================================
        // MQTT
        // =================================================

        mqtt.publish(
            temperatureTopic,
            String(
                temperature,
                2
            ).c_str()
        );


        mqtt.publish(
            humidityTopic,
            String(
                humidity,
                2
            ).c_str()
        );


        mqtt.publish(
            lightTopic,
            String(
                lightPercent,
                2
            ).c_str()
        );


        mqtt.publish(
            lightRawTopic,
            String(
                photoRaw
            ).c_str()
        );


        mqtt.publish(
            waterLevelTopic,
            waterStatus
        );


        // =================================================
        // SERIAL
        // =================================================

        Serial.println();

        Serial.println(
            "----------------------------"
        );


        Serial.printf(
            "Температура : %.2f °C\n",
            temperature
        );


        Serial.printf(
            "Влажность   : %.2f %%\n",
            humidity
        );


        Serial.printf(
            "Фото RAW    : %d / 4095\n",
            photoRaw
        );


        Serial.printf(
            "Освещение   : %.2f %%\n",
            lightPercent
        );


        Serial.printf(
            "Уровень воды: %s\n",
            waterOK
                ? "НОРМА"
                : "НИЗКИЙ"
        );


        Serial.print(
            "Режим света: "
        );

        Serial.println(
            lightMode
        );


        Serial.print(
            "Режим насоса: "
        );

        Serial.println(
            aerationMode
        );

        printConnectionStatus();


        // =================================================
        // СВЕТ
        // =================================================

        controlLight(
            lightPercent
        );


        // =================================================
        // НАСОС
        // =================================================

        controlWaterPump(
            waterOK
        );


        // =================================================
        // СООБЩЕНИЯ О ВОДЕ
        // =================================================

        if (!waterOK)
        {
            Serial.println(
                "!!! НИЗКИЙ УРОВЕНЬ ВОДЫ !!!"
            );

            Serial.println(
                "!!! НАСОС ОТКЛЮЧЕН !!!"
            );


            // Красный

            rgb(
                255,
                0,
                0
            );

            delay(300);

            rgb(
                0,
                0,
                0
            );
        }
        else
        {
            // Нормальная работа

            rgb(
                0,
                255,
                255
            );

            delay(120);

            rgb(
                0,
                255,
                0
            );
        }
    }
}