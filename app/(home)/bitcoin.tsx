import { useEffect, useState, useCallback } from "react";
import {
  View, Text, ScrollView, StyleSheet, useWindowDimensions,
  RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getHomeState } from "../../lib/ha-api";
import type { HomeState, BitcoinTx } from "../../lib/ha-types";
import { home, SIDEBAR_WIDTH } from "../../lib/theme";

const FMT_AUD = (n: number) =>
  `A$${n.toLocaleString("en-AU", { minimumFractionDigits: 0 })}`;

const FMT_SATS = (sats: number) => {
  const btc = sats / 1e8;
  return `${btc.toFixed(8)} BTC`;
};

const FMT_AUD_VAL = (sats: number, priceBTC_AUD: number) => {
  const btc = sats / 1e8;
  const aud = btc * priceBTC_AUD;
  return FMT_AUD(Math.round(aud));
};

const AGO = (iso: string) => {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  return d === 0 ? "Today" : d === 1 ? "Yesterday" : `${d}d ago`;
};

export default function Bitcoin() {
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;
  const insets = useSafeAreaInsets();
  const [data, setData] = useState<HomeState | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setData(await getHomeState());
    setRefreshing(false);
  }, []);

  useEffect(() => { load(); }, []);

  const contentLeft = isTablet ? SIDEBAR_WIDTH : 0;
  const btc = data?.bitcoin;

  return (
    <ScrollView
      style={[s.container, { paddingLeft: contentLeft }]}
      contentContainerStyle={[s.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={home.bitcoin} />}
    >
      {/* Header */}
      <View style={s.header}>
        <Text style={s.pageTitle}>Bitcoin</Text>
        <View style={s.isolatedBadge}>
          <Text style={s.isolatedText}>READ-ONLY</Text>
        </View>
      </View>

      {/* Price card */}
      <View style={s.priceCard}>
        <View style={s.priceMain}>
          <Text style={s.priceSymbol}>₿</Text>
          <View style={s.priceNumbers}>
            <Text style={s.priceAUD}>{FMT_AUD(btc?.priceBTC_AUD ?? 0)}</Text>
            <Text style={s.priceUSD}>US${(btc?.priceBTC_USD ?? 0).toLocaleString()}</Text>
          </View>
        </View>
        <View style={[s.changePill, { backgroundColor: (btc?.priceChange24h ?? 0) >= 0 ? "#052e16" : "#450a0a" }]}>
          <Text style={[s.changeText, { color: (btc?.priceChange24h ?? 0) >= 0 ? home.success : home.danger }]}>
            {(btc?.priceChange24h ?? 0) >= 0 ? "▲" : "▼"} {Math.abs(btc?.priceChange24h ?? 0).toFixed(2)}% 24h
          </Text>
        </View>
      </View>

      {/* Node status */}
      <View style={s.section}>
        <Text style={s.sectionLabel}>FULL NODE</Text>
        <View style={s.nodeCard}>
          <View style={s.nodeRow}>
            <View style={[s.nodeDot, { backgroundColor: btc?.nodeOnline ? home.success : home.danger }]} />
            <Text style={s.nodeStatus}>
              {btc?.nodeOnline
                ? (btc.synced ? "Synced" : "Syncing…")
                : "Offline"}
            </Text>
          </View>
          <View style={s.nodeDivider} />
          <NodeStat label="Block Height" value={btc?.blockHeight.toLocaleString() ?? "—"} />
          <NodeStat label="Network Block" value={btc?.networkBlockHeight.toLocaleString() ?? "—"} />
          {btc && !btc.synced && (
            <NodeStat
              label="Behind"
              value={`${(btc.networkBlockHeight - btc.blockHeight).toLocaleString()} blocks`}
              color={home.warning}
            />
          )}
          <NodeStat label="Network Hashrate" value={`${btc?.networkHashratePH.toFixed(0)} PH/s`} />
          <NodeStat label="Mempool" value={`${btc?.mempoolTxCount.toLocaleString()} txs`} />
        </View>
      </View>

      {/* Wallet */}
      {btc?.walletBalance != null && (
        <View style={s.section}>
          <Text style={s.sectionLabel}>WATCH-ONLY WALLET</Text>
          <View style={s.walletCard}>
            <View style={s.walletHeader}>
              <Text style={s.walletLabel}>Balance</Text>
              <View style={s.readOnlyBadge}>
                <Text style={s.readOnlyText}>Watch only</Text>
              </View>
            </View>
            <Text style={s.walletBTC}>{FMT_SATS(btc.walletBalance)}</Text>
            <Text style={s.walletAUD}>{FMT_AUD_VAL(btc.walletBalance, btc.priceBTC_AUD)}</Text>
            <Text style={s.walletDisclaimer}>
              Read-only monitoring only. No keys stored.
            </Text>
          </View>
        </View>
      )}

      {/* Recent transactions */}
      {btc && btc.recentTransactions.length > 0 && (
        <View style={s.section}>
          <Text style={s.sectionLabel}>RECENT TRANSACTIONS</Text>
          {btc.recentTransactions.map((tx, i) => (
            <TxRow key={i} tx={tx} priceAUD={btc.priceBTC_AUD} />
          ))}
        </View>
      )}

      {/* Security notice */}
      <View style={s.noticeCard}>
        <Text style={s.noticeIcon}>🔒</Text>
        <View style={s.noticeInfo}>
          <Text style={s.noticeTitle}>Security Reminder</Text>
          <Text style={s.noticeText}>
            No seed phrases, private keys or signing credentials are stored here.
            This module is logically isolated from home automation.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

function NodeStat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <View style={s.statRow}>
      <Text style={s.statLabel}>{label}</Text>
      <Text style={[s.statValue, color ? { color } : undefined]}>{value}</Text>
    </View>
  );
}

function TxRow({ tx, priceAUD }: { tx: BitcoinTx; priceAUD: number }) {
  const isReceive = tx.type === "receive";
  const sats = Math.abs(tx.amount);
  return (
    <View style={s.txRow}>
      <View style={[s.txIcon, { backgroundColor: isReceive ? "#052e16" : "#450a0a" }]}>
        <Text style={[s.txIconText, { color: isReceive ? home.success : home.danger }]}>
          {isReceive ? "▲" : "▼"}
        </Text>
      </View>
      <View style={s.txInfo}>
        <Text style={s.txType}>{isReceive ? "Received" : "Sent"}</Text>
        <Text style={s.txId}>{tx.txid}</Text>
      </View>
      <View style={s.txAmounts}>
        <Text style={[s.txBTC, { color: isReceive ? home.success : home.danger }]}>
          {isReceive ? "+" : "−"}{FMT_SATS(sats)}
        </Text>
        <Text style={s.txTime}>{AGO(tx.time)}</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: home.bg },
  content: { paddingHorizontal: 20, gap: 20 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  pageTitle: { color: home.text, fontSize: 22, fontWeight: "700", letterSpacing: -0.5 },
  isolatedBadge: {
    backgroundColor: "#1a1200", borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4,
    borderWidth: 1, borderColor: home.bitcoin,
  },
  isolatedText: { color: home.bitcoin, fontSize: 10, fontWeight: "700", letterSpacing: 1 },
  priceCard: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    backgroundColor: home.card, borderRadius: 16, padding: 20,
    borderWidth: 1, borderColor: home.border,
  },
  priceMain: { flexDirection: "row", alignItems: "center", gap: 14 },
  priceSymbol: { fontSize: 36, color: home.bitcoin },
  priceNumbers: { gap: 2 },
  priceAUD: { color: home.text, fontSize: 26, fontWeight: "800" },
  priceUSD: { color: home.textMid, fontSize: 14 },
  changePill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  changeText: { fontSize: 13, fontWeight: "700" },
  section: { gap: 10 },
  sectionLabel: { color: home.textMid, fontSize: 11, fontWeight: "600", letterSpacing: 1.2 },
  nodeCard: {
    backgroundColor: home.card, borderRadius: 14, padding: 18,
    borderWidth: 1, borderColor: home.border, gap: 10,
  },
  nodeRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  nodeDot: { width: 10, height: 10, borderRadius: 5 },
  nodeStatus: { color: home.text, fontSize: 16, fontWeight: "700" },
  nodeDivider: { height: 1, backgroundColor: home.border },
  statRow: { flexDirection: "row", justifyContent: "space-between" },
  statLabel: { color: home.textMid, fontSize: 13 },
  statValue: { color: home.text, fontSize: 13, fontWeight: "600" },
  walletCard: {
    backgroundColor: home.card, borderRadius: 14, padding: 18,
    borderWidth: 1, borderColor: "#713f12", gap: 6,
  },
  walletHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  walletLabel: { color: home.textMid, fontSize: 12, fontWeight: "500", letterSpacing: 0.5 },
  readOnlyBadge: {
    backgroundColor: home.cardElevated, borderRadius: 4,
    paddingHorizontal: 6, paddingVertical: 2,
  },
  readOnlyText: { color: home.textMid, fontSize: 10, fontWeight: "600" },
  walletBTC: { color: home.bitcoin, fontSize: 20, fontWeight: "800" },
  walletAUD: { color: home.text, fontSize: 15, fontWeight: "500" },
  walletDisclaimer: { color: home.textMid, fontSize: 11, marginTop: 4 },
  txRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: home.card, borderRadius: 10, padding: 12,
    borderWidth: 1, borderColor: home.border,
  },
  txIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  txIconText: { fontSize: 14, fontWeight: "700" },
  txInfo: { flex: 1 },
  txType: { color: home.text, fontSize: 14, fontWeight: "600" },
  txId: { color: home.textMid, fontSize: 11, marginTop: 1 },
  txAmounts: { alignItems: "flex-end" },
  txBTC: { fontSize: 13, fontWeight: "700" },
  txTime: { color: home.textMid, fontSize: 11, marginTop: 2 },
  noticeCard: {
    flexDirection: "row", alignItems: "flex-start", gap: 12,
    backgroundColor: home.card, borderRadius: 12, padding: 14,
    borderWidth: 1, borderColor: home.border,
  },
  noticeIcon: { fontSize: 20 },
  noticeInfo: { flex: 1 },
  noticeTitle: { color: home.textMid, fontSize: 13, fontWeight: "600" },
  noticeText: { color: home.textMid, fontSize: 12, marginTop: 3, lineHeight: 17 },
});
