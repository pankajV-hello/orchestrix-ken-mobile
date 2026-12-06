/**
 * OrchestriX Home — Home Assistant API client.
 * Phase 3: mock data only. Phase 4: wires to real HA REST + WebSocket API.
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import type { HomeState, ACUnit } from "./ha-types";

const HA_URL_KEY = "ha_url";
const HA_TOKEN_KEY = "ha_token";

export async function getHaConfig(): Promise<{ url: string; token: string } | null> {
  const [url, token] = await Promise.all([
    AsyncStorage.getItem(HA_URL_KEY),
    AsyncStorage.getItem(HA_TOKEN_KEY),
  ]);
  if (!url || !token) return null;
  return { url, token };
}

export async function saveHaConfig(url: string, token: string): Promise<void> {
  await Promise.all([
    AsyncStorage.setItem(HA_URL_KEY, url),
    AsyncStorage.setItem(HA_TOKEN_KEY, token),
  ]);
}

export async function clearHaConfig(): Promise<void> {
  await Promise.all([
    AsyncStorage.removeItem(HA_URL_KEY),
    AsyncStorage.removeItem(HA_TOKEN_KEY),
  ]);
}

// ── Mock state (Phase 3 prototype) ──────────────────────────────────────────

const NOW = Date.now();
const AGO = (ms: number) => new Date(NOW - ms).toISOString();
const FROM_NOW = (ms: number) => new Date(NOW + ms).toISOString();
const MIN = 60_000;
const HR = 3_600_000;
const DAY = 86_400_000;

const MOCK: HomeState = {
  acUnits: [
    { id: "climate.lounge", name: "Lounge AC", room: "Living Room", state: "cool", currentTemp: 24.5, targetTemp: 22, fanMode: "auto", online: true },
    { id: "climate.master", name: "Master Bedroom", room: "Master Bedroom", state: "off", currentTemp: 23.1, targetTemp: 20, fanMode: "auto", online: true },
    { id: "climate.study", name: "Study", room: "Study", state: "fan_only", currentTemp: 25.0, targetTemp: 23, fanMode: "medium", online: true },
  ],
  cameras: [
    { id: "camera.front_door", name: "Front Door", location: "Front", online: true, lastMotion: AGO(30 * MIN), rtspUrl: "rtsp://192.168.2.10:554/stream0", privacyMode: false, brand: "tapo" },
    { id: "camera.backyard", name: "Backyard", location: "Rear", online: true, lastMotion: AGO(2 * HR), rtspUrl: "rtsp://192.168.2.11:554/stream0", privacyMode: false, brand: "sony" },
    { id: "camera.driveway", name: "Driveway", location: "Side", online: true, lastMotion: AGO(1 * HR), rtspUrl: "rtsp://192.168.2.12:554/stream0", privacyMode: false, brand: "tapo" },
    { id: "camera.garage", name: "Garage", location: "Garage", online: true, lastMotion: null, rtspUrl: "rtsp://192.168.2.13:554/stream0", privacyMode: true, brand: "tapo" },
    { id: "camera.side_gate", name: "Side Gate", location: "Side", online: false, lastMotion: AGO(1 * DAY), rtspUrl: null, privacyMode: false, brand: "tapo" },
    { id: "camera.pool", name: "Pool Area", location: "Rear", online: true, lastMotion: AGO(15 * MIN), rtspUrl: "rtsp://192.168.2.15:554/stream0", privacyMode: false, brand: "sony" },
  ],
  plugs: [
    { id: "switch.tv_plug", name: "TV Plug", location: "Living Room", state: true, powerWatts: 125, online: true },
    { id: "switch.computer", name: "Computer", location: "Study", state: true, powerWatts: 280, online: true },
    { id: "switch.washing_machine", name: "Washing Machine", location: "Laundry", state: false, powerWatts: 0, online: true },
    { id: "switch.kitchen", name: "Kitchen Appliances", location: "Kitchen", state: true, powerWatts: 45, online: true },
    { id: "switch.outdoor_lights", name: "Outdoor Lights", location: "Garden", state: false, powerWatts: 0, online: true },
  ],
  irrigationZones: [
    { id: "switch.zone_lawn_front", name: "Front Lawn", state: "idle", runningMinutesLeft: null, nextRun: FROM_NOW(14 * HR), lastRun: AGO(1 * DAY), online: true },
    { id: "switch.zone_garden_beds", name: "Garden Beds", state: "scheduled", runningMinutesLeft: null, nextRun: FROM_NOW(1 * HR), lastRun: AGO(2 * DAY), online: true },
    { id: "switch.zone_lawn_rear", name: "Rear Lawn", state: "idle", runningMinutesLeft: null, nextRun: FROM_NOW(28 * HR), lastRun: AGO(1 * DAY), online: true },
    { id: "switch.zone_pots", name: "Pots & Planters", state: "running", runningMinutesLeft: 8, nextRun: FROM_NOW(1 * DAY), lastRun: null, online: true },
    { id: "switch.zone_veggie", name: "Veggie Patch", state: "idle", runningMinutesLeft: null, nextRun: FROM_NOW(2 * DAY), lastRun: AGO(3 * DAY), online: true },
  ],
  energy: {
    solarWatts: 3240,
    batterySOC: 72,
    batteryWatts: 1200,
    consumptionWatts: 2080,
    gridWatts: -2360,
    todaySolarKwh: 18.4,
    todayConsumptionKwh: 12.2,
    history7d: [
      { date: "Mon", solar: 15.2, consumption: 11.8 },
      { date: "Tue", solar: 20.1, consumption: 13.2 },
      { date: "Wed", solar: 22.5, consumption: 14.0 },
      { date: "Thu", solar: 8.3, consumption: 15.5 },
      { date: "Fri", solar: 18.9, consumption: 12.7 },
      { date: "Sat", solar: 21.4, consumption: 11.0 },
      { date: "Sun", solar: 18.4, consumption: 12.2 },
    ],
    online: true,
  },
  storage: {
    nasName: "UGREEN NAS",
    online: true,
    cpuPercent: 12,
    ramPercent: 34,
    uptimeHours: 847,
    totalStorageGB: 4000,
    usedStorageGB: 1240,
    disks: [
      { id: "disk1", model: "WD Red 4TB", capacityGB: 2000, usedGB: 620, tempCelsius: 38, smartStatus: "good", bay: 1 },
      { id: "disk2", model: "WD Red 4TB", capacityGB: 2000, usedGB: 620, tempCelsius: 36, smartStatus: "good", bay: 2 },
    ],
    lastBackup: AGO(1 * HR),
    backupStatus: "ok",
    containers: [
      { id: "ha", name: "Home Assistant", status: "running", image: "homeassistant/home-assistant:latest" },
      { id: "mosquitto", name: "Mosquitto MQTT", status: "running", image: "eclipse-mosquitto:2" },
      { id: "frigate", name: "Frigate NVR", status: "running", image: "ghcr.io/blakeblackshear/frigate:stable" },
      { id: "z2m", name: "Zigbee2MQTT", status: "stopped", image: "koenkk/zigbee2mqtt:latest" },
      { id: "cloudflared", name: "Cloudflare Tunnel", status: "running", image: "cloudflare/cloudflared:latest" },
      { id: "portainer", name: "Portainer", status: "running", image: "portainer/portainer-ce:latest" },
    ],
  },
  bitcoin: {
    nodeOnline: true,
    synced: true,
    blockHeight: 823547,
    networkBlockHeight: 823547,
    priceBTC_AUD: 95420,
    priceBTC_USD: 61200,
    priceChange24h: 2.3,
    walletBalance: 234000,
    networkHashratePH: 621.4,
    mempoolTxCount: 48234,
    recentTransactions: [
      { txid: "a1b2c3d4e5f6a1b2c3d4", amount: 50000, time: AGO(3 * DAY), type: "receive" },
      { txid: "f6e5d4c3b2a1f6e5d4c3", amount: -15000, time: AGO(7 * DAY), type: "send" },
    ],
  },
  entertainment: {
    tvOnline: true,
    tvPowered: true,
    tvInput: "HDMI 1",
    tvVolume: 32,
    boseOnline: true,
    bosePowered: false,
    boseSource: "TV",
    boseVolume: 25,
  },
  internetOnline: true,
  lastUpdated: new Date().toISOString(),
};

// In-memory mutable state for prototype interactions
let state: HomeState = JSON.parse(JSON.stringify(MOCK));

export async function getHomeState(): Promise<HomeState> {
  return state;
}

export async function resetToMock(): Promise<void> {
  state = JSON.parse(JSON.stringify(MOCK));
}

// ── Entity controls ──────────────────────────────────────────────────────────

export async function toggleAC(id: string, on: boolean): Promise<void> {
  const unit = state.acUnits.find(u => u.id === id);
  if (unit) unit.state = on ? "cool" : "off";
}

export async function setACMode(id: string, mode: ACUnit["state"]): Promise<void> {
  const unit = state.acUnits.find(u => u.id === id);
  if (unit) unit.state = mode;
}

export async function setACTemp(id: string, temp: number): Promise<void> {
  const unit = state.acUnits.find(u => u.id === id);
  if (unit) unit.targetTemp = Math.max(16, Math.min(30, temp));
}

export async function togglePlug(id: string, on: boolean): Promise<void> {
  const plug = state.plugs.find(p => p.id === id);
  if (plug) { plug.state = on; if (!on) plug.powerWatts = 0; }
}

export async function setCameraPrivacy(id: string, privacy: boolean): Promise<void> {
  const cam = state.cameras.find(c => c.id === id);
  if (cam) cam.privacyMode = privacy;
}

export async function startIrrigationZone(id: string, minutes: number): Promise<void> {
  const zone = state.irrigationZones.find(z => z.id === id);
  if (zone) { zone.state = "running"; zone.runningMinutesLeft = minutes; }
}

export async function stopIrrigationZone(id: string): Promise<void> {
  const zone = state.irrigationZones.find(z => z.id === id);
  if (zone) { zone.state = "idle"; zone.runningMinutesLeft = null; }
}

export async function setTVPower(on: boolean): Promise<void> {
  state.entertainment.tvPowered = on;
}

export async function setTVInput(input: string): Promise<void> {
  state.entertainment.tvInput = input;
}

export async function setTVVolume(vol: number): Promise<void> {
  state.entertainment.tvVolume = Math.max(0, Math.min(100, vol));
}

export async function setBosePower(on: boolean): Promise<void> {
  state.entertainment.bosePowered = on;
}

export async function setBoseVolume(vol: number): Promise<void> {
  state.entertainment.boseVolume = Math.max(0, Math.min(100, vol));
}
