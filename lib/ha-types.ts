// Home Assistant entity types used throughout the OrchestriX Home module.

export interface ACUnit {
  id: string;
  name: string;
  room: string;
  state: "heat" | "cool" | "fan_only" | "dry" | "auto" | "off";
  currentTemp: number;
  targetTemp: number;
  fanMode: "auto" | "low" | "medium" | "high";
  online: boolean;
}

export interface Camera {
  id: string;
  name: string;
  location: string;
  online: boolean;
  lastMotion: string | null;
  rtspUrl: string | null;
  privacyMode: boolean;
  brand: "tapo" | "sony";
}

export interface SmartPlug {
  id: string;
  name: string;
  location: string;
  state: boolean;
  powerWatts: number | null;
  online: boolean;
}

export interface IrrigationZone {
  id: string;
  name: string;
  state: "idle" | "running" | "scheduled";
  runningMinutesLeft: number | null;
  nextRun: string | null;
  lastRun: string | null;
  online: boolean;
}

export interface EnergyDay {
  date: string;
  solar: number;
  consumption: number;
}

export interface EnergyState {
  solarWatts: number;
  batterySOC: number;
  batteryWatts: number;
  consumptionWatts: number;
  gridWatts: number;
  todaySolarKwh: number;
  todayConsumptionKwh: number;
  history7d: EnergyDay[];
  online: boolean;
}

export interface DiskInfo {
  id: string;
  model: string;
  capacityGB: number;
  usedGB: number;
  tempCelsius: number;
  smartStatus: "good" | "warning" | "failed";
  bay: number;
}

export interface DockerContainer {
  id: string;
  name: string;
  status: "running" | "stopped" | "error";
  image: string;
}

export interface StorageState {
  nasName: string;
  online: boolean;
  cpuPercent: number;
  ramPercent: number;
  uptimeHours: number;
  totalStorageGB: number;
  usedStorageGB: number;
  disks: DiskInfo[];
  lastBackup: string | null;
  backupStatus: "ok" | "failed" | "never";
  containers: DockerContainer[];
}

export interface BitcoinTx {
  txid: string;
  amount: number;
  time: string;
  type: "send" | "receive";
}

export interface BitcoinState {
  nodeOnline: boolean;
  synced: boolean;
  blockHeight: number;
  networkBlockHeight: number;
  priceBTC_AUD: number;
  priceBTC_USD: number;
  priceChange24h: number;
  walletBalance: number | null;
  networkHashratePH: number;
  mempoolTxCount: number;
  recentTransactions: BitcoinTx[];
}

export interface EntertainmentState {
  tvOnline: boolean;
  tvPowered: boolean;
  tvInput: string;
  tvVolume: number;
  boseOnline: boolean;
  bosePowered: boolean;
  boseSource: string;
  boseVolume: number;
}

export interface HomeState {
  acUnits: ACUnit[];
  cameras: Camera[];
  plugs: SmartPlug[];
  irrigationZones: IrrigationZone[];
  energy: EnergyState;
  storage: StorageState;
  bitcoin: BitcoinState;
  entertainment: EntertainmentState;
  internetOnline: boolean;
  lastUpdated: string;
}
