/**
 * OrchestriX Home — Home Assistant API client.
 * Uses mock data until HA URL+token are saved; switches to real HA REST API
 * automatically once configured via the Home Settings screen.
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

// In-memory mutable state (mock prototype + live override)
let state: HomeState = JSON.parse(JSON.stringify(MOCK));
let _haMode = false;  // true when real HA config is present

// ── Real HA REST client ───────────────────────────────────────────────────────

async function haGet(path: string): Promise<unknown> {
  const cfg = await getHaConfig();
  if (!cfg) throw new Error("HA not configured");
  const res = await fetch(`${cfg.url}/api/${path}`, {
    headers: { Authorization: `Bearer ${cfg.token}`, "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error(`HA ${res.status}: ${path}`);
  return res.json();
}

async function haPost(path: string, body: Record<string, unknown>): Promise<unknown> {
  const cfg = await getHaConfig();
  if (!cfg) throw new Error("HA not configured");
  const res = await fetch(`${cfg.url}/api/${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${cfg.token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`HA ${res.status}: ${path}`);
  return res.json();
}

// Map HA state objects → our HomeState shape
function mapHaStates(entities: HaEntity[]): Partial<HomeState> {
  const byId = Object.fromEntries(entities.map(e => [e.entity_id, e]));

  const fname = (e: HaEntity) => (e.attributes.friendly_name as string | undefined) ?? e.entity_id;

  const acUnits = entities
    .filter(e => e.entity_id.startsWith("climate."))
    .map(e => ({
      id: e.entity_id,
      name: fname(e),
      room: fname(e),
      state: (e.state as ACUnit["state"]) ?? "off",
      currentTemp: Number(e.attributes.current_temperature ?? 0),
      targetTemp: Number(e.attributes.temperature ?? 22),
      fanMode: (String(e.attributes.fan_mode ?? "auto")) as "auto" | "low" | "medium" | "high",
      online: e.state !== "unavailable",
    }));

  const cameras = entities
    .filter(e => e.entity_id.startsWith("camera."))
    .map(e => ({
      id: e.entity_id,
      name: fname(e),
      location: "",
      online: e.state !== "unavailable",
      lastMotion: null as string | null,
      rtspUrl: (e.attributes.stream_source as string | null) ?? null,
      privacyMode: false,
      brand: (e.entity_id.includes("sony") ? "sony" : "tapo") as "tapo" | "sony",
    }));

  const plugs = entities
    .filter(e => e.entity_id.startsWith("switch.") &&
      e.attributes.device_class !== "irrigation" &&
      !e.entity_id.includes("zone_"))
    .map(e => ({
      id: e.entity_id,
      name: fname(e),
      location: "",
      state: e.state === "on",
      powerWatts: Number(e.attributes.current_power_w ?? 0),
      online: e.state !== "unavailable",
    }));

  const irrigationZones = entities
    .filter(e => e.entity_id.startsWith("switch.") &&
      (e.attributes.device_class === "irrigation" || e.entity_id.includes("zone_")))
    .map(e => ({
      id: e.entity_id,
      name: fname(e),
      state: (e.state === "on" ? "running" : "idle") as "running" | "idle" | "scheduled",
      runningMinutesLeft: null,
      nextRun: null,
      lastRun: null,
      online: e.state !== "unavailable",
    }));

  const tvEntity = byId["media_player.lounge_tv"];
  const energy: Partial<HomeState["energy"]> = {
    solarWatts: Number(byId["sensor.ecoflow_solar_power"]?.state ?? state.energy.solarWatts),
    batterySOC: Number(byId["sensor.ecoflow_battery_level"]?.state ?? state.energy.batterySOC),
    batteryWatts: Number(byId["sensor.ecoflow_battery_power"]?.state ?? state.energy.batteryWatts),
    consumptionWatts: Number(byId["sensor.ecoflow_consumption"]?.state ?? state.energy.consumptionWatts),
    gridWatts: Number(byId["sensor.ecoflow_grid_power"]?.state ?? state.energy.gridWatts),
    online: byId["sensor.ecoflow_solar_power"]?.state !== "unavailable",
  };

  return {
    ...(acUnits.length > 0 && { acUnits }),
    ...(cameras.length > 0 && { cameras }),
    ...(plugs.length > 0 && { plugs }),
    ...(irrigationZones.length > 0 && { irrigationZones }),
    energy: { ...state.energy, ...energy },
    entertainment: {
      ...state.entertainment,
      tvOnline: tvEntity?.state !== "unavailable",
      tvPowered: tvEntity?.state === "on",
      tvInput: (tvEntity?.attributes.source as string) ?? state.entertainment.tvInput,
      tvVolume: Number(tvEntity?.attributes.volume_level ?? 0) * 100,
    },
    lastUpdated: new Date().toISOString(),
  };
}

type HaEntity = {
  entity_id: string;
  state: string;
  attributes: Record<string, unknown>;
};

export async function getHomeState(): Promise<HomeState> {
  const cfg = await getHaConfig();
  if (!cfg) return state;    // No HA config → return mock
  _haMode = true;
  try {
    const entities = (await haGet("states")) as HaEntity[];
    const mapped = mapHaStates(entities);
    state = { ...state, ...mapped };
    return state;
  } catch {
    _haMode = false;
    return state;              // HA unreachable → fall back to last known state
  }
}

export async function resetToMock(): Promise<void> {
  _haMode = false;
  state = JSON.parse(JSON.stringify(MOCK));
}

export function isHaMode(): boolean { return _haMode; }

// ── Entity controls — real HA when configured, else update mock state ─────────

export async function toggleAC(id: string, on: boolean): Promise<void> {
  if (_haMode) {
    await haPost(`services/climate/turn_${on ? "on" : "off"}`, { entity_id: id });
  }
  const unit = state.acUnits.find(u => u.id === id);
  if (unit) unit.state = on ? "cool" : "off";
}

export async function setACMode(id: string, mode: ACUnit["state"]): Promise<void> {
  if (_haMode) {
    if (mode === "off") await haPost("services/climate/turn_off", { entity_id: id });
    else await haPost("services/climate/set_hvac_mode", { entity_id: id, hvac_mode: mode });
  }
  const unit = state.acUnits.find(u => u.id === id);
  if (unit) unit.state = mode;
}

export async function setACTemp(id: string, temp: number): Promise<void> {
  const clamped = Math.max(16, Math.min(30, temp));
  if (_haMode) await haPost("services/climate/set_temperature", { entity_id: id, temperature: clamped });
  const unit = state.acUnits.find(u => u.id === id);
  if (unit) unit.targetTemp = clamped;
}

export async function togglePlug(id: string, on: boolean): Promise<void> {
  if (_haMode) await haPost(`services/switch/turn_${on ? "on" : "off"}`, { entity_id: id });
  const plug = state.plugs.find(p => p.id === id);
  if (plug) { plug.state = on; if (!on) plug.powerWatts = 0; }
}

export async function setCameraPrivacy(id: string, privacy: boolean): Promise<void> {
  // Tapo privacy via TP-Link integration service call
  if (_haMode) {
    await haPost("services/tplink/set_privacy_mode", { entity_id: id, privacy_mode: privacy });
  }
  const cam = state.cameras.find(c => c.id === id);
  if (cam) cam.privacyMode = privacy;
}

export async function startIrrigationZone(id: string, minutes: number): Promise<void> {
  if (_haMode) {
    await haPost("services/switch/turn_on", { entity_id: id });
    // Auto-off timer
    await haPost("services/timer.start", { entity_id: `timer.${id.replace("switch.", "")}`, duration: `00:${String(minutes).padStart(2, "0")}:00` });
  }
  const zone = state.irrigationZones.find(z => z.id === id);
  if (zone) { zone.state = "running"; zone.runningMinutesLeft = minutes; }
}

export async function stopIrrigationZone(id: string): Promise<void> {
  if (_haMode) await haPost("services/switch/turn_off", { entity_id: id });
  const zone = state.irrigationZones.find(z => z.id === id);
  if (zone) { zone.state = "idle"; zone.runningMinutesLeft = null; }
}

export async function setTVPower(on: boolean): Promise<void> {
  if (_haMode) await haPost(`services/media_player/turn_${on ? "on" : "off"}`, { entity_id: "media_player.lounge_tv" });
  state.entertainment.tvPowered = on;
}

export async function setTVInput(input: string): Promise<void> {
  if (_haMode) await haPost("services/media_player/select_source", { entity_id: "media_player.lounge_tv", source: input });
  state.entertainment.tvInput = input;
}

export async function setTVVolume(vol: number): Promise<void> {
  const clamped = Math.max(0, Math.min(100, vol));
  if (_haMode) await haPost("services/media_player/volume_set", { entity_id: "media_player.lounge_tv", volume_level: clamped / 100 });
  state.entertainment.tvVolume = clamped;
}

export async function setBosePower(on: boolean): Promise<void> {
  // Bose via MQTT or media_player depending on model
  if (_haMode) await haPost(`services/media_player/turn_${on ? "on" : "off"}`, { entity_id: "media_player.bose" });
  state.entertainment.bosePowered = on;
}

export async function setBoseVolume(vol: number): Promise<void> {
  const clamped = Math.max(0, Math.min(100, vol));
  if (_haMode) await haPost("services/media_player/volume_set", { entity_id: "media_player.bose", volume_level: clamped / 100 });
  state.entertainment.boseVolume = clamped;
}

export async function setBoseSource(source: string): Promise<void> {
  if (_haMode) await haPost("services/media_player/select_source", { entity_id: "media_player.bose", source });
  state.entertainment.boseSource = source;
}

export async function triggerScene(entityId: string): Promise<void> {
  if (_haMode) await haPost("services/scene/turn_on", { entity_id: entityId });
}

export async function triggerAutomation(entityId: string): Promise<void> {
  if (_haMode) await haPost("services/automation/trigger", { entity_id: entityId });
}

export async function runMovieMode(): Promise<void> {
  await setTVPower(true);
  await setTVInput("HDMI 1");
  await setBosePower(true);
  await setBoseVolume(35);
  if (_haMode) await haPost("services/scene/turn_on", { entity_id: "scene.movie" }).catch(() => {});
}

export async function runGoodNightMode(): Promise<void> {
  await setTVPower(false);
  await setBosePower(false);
  if (_haMode) await haPost("services/scene/turn_on", { entity_id: "scene.sleep" }).catch(() => {});
}

export async function runAwayMode(): Promise<void> {
  await setTVPower(false);
  await setBosePower(false);
  for (const unit of state.acUnits) {
    await setACMode(unit.id, "off");
  }
  if (_haMode) await haPost("services/automation/trigger", { entity_id: "automation.away_mode" }).catch(() => {});
}

export async function runWaterAll(): Promise<void> {
  for (const zone of state.irrigationZones) {
    if (zone.online && zone.state !== "running") {
      await startIrrigationZone(zone.id, 10);
    }
  }
}
