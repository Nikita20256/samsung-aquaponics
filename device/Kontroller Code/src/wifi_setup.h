#pragma once

#include <stdint.h>

struct MqttSettings {
    char host[128];
    uint16_t port;
    char deviceName[49];
    char password[65];
};

void beginWiFiSetup();
void serviceWiFiSetup();
const MqttSettings& mqttSettings();
unsigned long mqttSettingsRevision();
