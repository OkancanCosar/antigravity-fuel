const vscode = require("vscode");
const fs = require("fs");
const path = require("path");
const os = require("os");
const http = require("http");
const https = require("https");
const { execFile } = require("child_process");

const GET_USER_STATUS_PATH =
  "/exa.language_server_pb.LanguageServerService/GetUserStatus";
const RETRIEVE_QUOTA_SUMMARY_PATH =
  "/exa.language_server_pb.LanguageServerService/RetrieveUserQuotaSummary";
const REQUEST_BODY = JSON.stringify({
  metadata: {
    ideName: "antigravity",
    extensionName: "antigravity",
    locale: "en",
  },
});

let cachedConnection = null;
let lastQuotaSnapshot = null;
let statusBarItem = null;
let refreshTimer = null;
let startupRetryTimers = [];
let isRefreshing = false;

function execFileAsync(cmd, args, timeoutMs = 4000) {
  return new Promise((resolve, reject) => {
    execFile(
      cmd,
      args,
      { timeout: timeoutMs, maxBuffer: 4 * 1024 * 1024 },
      (err, stdout, stderr) => {
        if (err) {
          reject(err);
          return;
        }
        resolve({ stdout: stdout || "", stderr: stderr || "" });
      },
    );
  });
}

function postJson(protocol, port, csrfToken, apiPath = GET_USER_STATUS_PATH, timeoutMs = 1800) {
  return new Promise((resolve, reject) => {
    const client = protocol === "https" ? https : http;
    const options = {
      hostname: "127.0.0.1",
      port,
      path: apiPath,
      method: "POST",
      timeout: timeoutMs,
      headers: {
        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(REQUEST_BODY),
        "Connect-Protocol-Version": "1",
        "X-Codeium-Csrf-Token": csrfToken,
      },
    };
    if (protocol === "https") {
      options.rejectUnauthorized = false;
    }

    const req = client.request(options, (res) => {
      let data = "";
      res.on("data", (chunk) => {
        data += chunk;
      });
      res.on("end", () => {
        if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
          try {
            resolve(JSON.parse(data));
          } catch (e) {
            reject(
              new Error(
                `Invalid JSON from ${protocol}://127.0.0.1:${port}: ${e.message}`,
              ),
            );
          }
        } else {
          reject(
            new Error(
              `HTTP ${res.statusCode} from ${protocol}://127.0.0.1:${port}`,
            ),
          );
        }
      });
    });

    req.on("timeout", () => {
      req.destroy(
        new Error(`Timeout connecting to ${protocol}://127.0.0.1:${port}`),
      );
    });
    req.on("error", reject);
    req.write(REQUEST_BODY);
    req.end();
  });
}

function findDaemonHubConfigs() {
  const candidates = [];
  const geminiRoot = path.join(os.homedir(), ".gemini");
  const daemonDirs = [];

  try {
    if (fs.existsSync(geminiRoot)) {
      for (const entry of fs.readdirSync(geminiRoot, { withFileTypes: true })) {
        if (!entry.isDirectory()) continue;
        const daemonDir = path.join(geminiRoot, entry.name, "daemon");
        if (fs.existsSync(daemonDir)) {
          daemonDirs.push(daemonDir);
        }
      }
    }
  } catch {
    // Ignore directory read errors
  }

  const hubFiles = [];
  for (const dir of daemonDirs) {
    try {
      for (const file of fs.readdirSync(dir)) {
        if (file.startsWith("hub_") && file.endsWith(".json")) {
          const fullPath = path.join(dir, file);
          try {
            const stat = fs.statSync(fullPath);
            hubFiles.push({ fullPath, mtimeMs: stat.mtimeMs });
          } catch {
            // Ignore stat error
          }
        }
      }
    } catch {
      // Ignore dir error
    }
  }

  hubFiles.sort((a, b) => b.mtimeMs - a.mtimeMs);

  for (const { fullPath } of hubFiles) {
    try {
      const data = JSON.parse(fs.readFileSync(fullPath, "utf8"));
      if (!data || !data.csrfToken) continue;
      const endpoints = [];
      if (data.httpPort)
        endpoints.push({ protocol: "http", port: Number(data.httpPort) });
      if (data.httpsPort)
        endpoints.push({ protocol: "https", port: Number(data.httpsPort) });
      if (endpoints.length > 0) {
        candidates.push({
          pid: data.pid || null,
          csrfToken: data.csrfToken,
          endpoints,
        });
      }
    } catch {
      // Ignore malformed json
    }
  }

  return candidates;
}

async function getListeningPortsForPid(pid) {
  const ports = new Set();
  const lsofBins = ["/usr/sbin/lsof", "lsof"];
  for (const bin of lsofBins) {
    try {
      const { stdout } = await execFileAsync(bin, [
        "-nP",
        "-a",
        "-p",
        String(pid),
        "-iTCP",
        "-sTCP:LISTEN",
      ]);
      for (const line of stdout.split("\n")) {
        const match = line.match(/:(\d+)\s+\(LISTEN\)/);
        if (match) ports.add(Number(match[1]));
      }
      if (ports.size > 0) break;
    } catch {
      // Try next lsof binary
    }
  }
  return Array.from(ports);
}

async function findLegacyProcessServers() {
  if (process.platform === "win32") return [];

  const candidates = [];
  const psBins = ["/bin/ps", "ps"];
  let psOutput = "";
  for (const bin of psBins) {
    try {
      const { stdout } = await execFileAsync(bin, [
        "-ax",
        "-o",
        "pid=,command=",
      ]);
      psOutput = stdout;
      break;
    } catch {
      // Try next ps binary
    }
  }

  for (const line of psOutput.split("\n")) {
    if (!line.includes("language_server") || !line.includes("csrf_token"))
      continue;
    const pidMatch = line.trim().match(/^(\d+)\s+(.*)$/);
    if (!pidMatch) continue;
    const pid = Number(pidMatch[1]);
    const cmd = pidMatch[2];
    const csrfMatch = cmd.match(/--csrf_token[=\s]+([^\s'"]+)/);
    if (!csrfMatch) continue;

    const portMatch = cmd.match(/--extension_server_port[=\s]+(\d+)/);
    const ports = await getListeningPortsForPid(pid);
    if (portMatch) {
      const extPort = Number(portMatch[1]);
      if (!ports.includes(extPort)) ports.push(extPort);
    }
    if (ports.length > 0) {
      const endpoints = [];
      for (const p of ports) {
        endpoints.push({ protocol: "https", port: p });
        endpoints.push({ protocol: "http", port: p });
      }
      candidates.push({ pid, csrfToken: csrfMatch[1], endpoints });
    }
  }
  return candidates;
}

async function postWithConnection(apiPath) {
  if (cachedConnection) {
    try {
      const data = await postJson(
        cachedConnection.protocol,
        cachedConnection.port,
        cachedConnection.csrfToken,
        apiPath,
      );
      return { data, connection: cachedConnection };
    } catch {
      cachedConnection = null;
    }
  }

  const daemonCandidates = findDaemonHubConfigs();
  const legacyCandidates =
    daemonCandidates.length === 0 ? await findLegacyProcessServers() : [];
  const candidates = [...daemonCandidates, ...legacyCandidates];

  for (const candidate of candidates) {
    for (const ep of candidate.endpoints) {
      try {
        const data = await postJson(
          ep.protocol,
          ep.port,
          candidate.csrfToken,
          apiPath,
        );
        cachedConnection = {
          pid: candidate.pid,
          port: ep.port,
          protocol: ep.protocol,
          csrfToken: candidate.csrfToken,
        };
        return { data, connection: cachedConnection };
      } catch {
        // Try next endpoint
      }
    }
  }

  return null;
}

async function fetchQuotaData() {
  const summaryResult = await postWithConnection(RETRIEVE_QUOTA_SUMMARY_PATH);
  if (summaryResult?.data?.response?.groups?.length > 0) {
    return { kind: "summary", data: summaryResult.data, connection: summaryResult.connection };
  }

  const statusResult = await postWithConnection(GET_USER_STATUS_PATH);
  if (statusResult) {
    return { kind: "legacy", data: statusResult.data, connection: statusResult.connection };
  }

  return null;
}

const I18N = {
  tr: {
    dayUnit: "g",
    hourUnit: "s",
    minuteUnit: "dk",
    fiveHourShort: "5s",
    weeklyShort: "H",
    unknown: "Bilinmiyor",
    weeklyLabel: "Haftalık",
    fiveHourLabel: "5 Saatlik",
    weeklyLimitLabel: "Haftalık Limit",
    fiveHourLimitLabel: "5 Saatlik Limit",
    disabled: "Devre dışı",
    disabledDetail: "Haftalık limit dolduğu için 5 saatlik limit şu an geçerli değil.",
    remaining: "Kalan",
    remainingTime: "Kalan süre",
    resetAt: "Sıfırlanma",
    tooltipTitle: "Antigravity Kalan Kotalar",
    tooltipFooter: "Detay paneli ve yenileme için tıklayın.",
    noQuotaData: "Kota verisi bulunamadı. Detaylar ve yenileme için tıklayın.",
    waitingHub: "Antigravity hub bekleniyor...",
    loadingQuota: "Kota bilgisi yükleniyor...",
    quotaReadError: "Kota okunamadı",
    noDataLabel: "$(warning) Henüz kota verisi alınamadı",
    searchingHub: "Hub aranıyor",
    noDataDetail: 'Aşağıdan "Kotayı Şimdi Yenile" seçeneğini kullanabilirsiniz.',
    refreshNow: "$(refresh) Kotayı Şimdi Yenile",
    detailsPlaceholder: "Antigravity Detaylı Kota Paneli",
    otherGroup: "Diğer",
    formatPct: (pct) => `%${pct}`,
  },
  en: {
    dayUnit: "d",
    hourUnit: "h",
    minuteUnit: "m",
    fiveHourShort: "5h",
    weeklyShort: "W",
    unknown: "Unknown",
    weeklyLabel: "Weekly",
    fiveHourLabel: "5-Hour",
    weeklyLimitLabel: "Weekly Limit",
    fiveHourLimitLabel: "5-Hour Limit",
    disabled: "Disabled",
    disabledDetail: "5-hour limit does not currently apply because weekly limit is reached.",
    remaining: "Remaining",
    remainingTime: "Remaining",
    resetAt: "Resets",
    tooltipTitle: "Antigravity Remaining Quotas",
    tooltipFooter: "Click for details and refresh.",
    noQuotaData: "No quota data found. Click for details and refresh.",
    waitingHub: "Waiting for Antigravity hub...",
    loadingQuota: "Loading quota info...",
    quotaReadError: "Failed to read quota",
    noDataLabel: "$(warning) No quota data available yet",
    searchingHub: "Searching for hub",
    noDataDetail: 'Use "Refresh Quota Now" below to retry.',
    refreshNow: "$(refresh) Refresh Quota Now",
    detailsPlaceholder: "Antigravity Fuel Details",
    otherGroup: "Other",
    formatPct: (pct) => `${pct}%`,
  },
};

function resolveLanguage(setting) {
  if (setting === "tr" || setting === "en") return setting;
  const uiLang = (vscode.env && vscode.env.language ? vscode.env.language : "").toLowerCase();
  return uiLang.startsWith("tr") ? "tr" : "en";
}

function getQuotaSettings() {
  const config = vscode.workspace.getConfiguration("antigravityFuel");
  const language = resolveLanguage(config.get("language", "auto"));
  const thresholdRaw = Number(config.get("lowFiveHourThreshold", 20));
  const lowFiveHourThreshold = Number.isFinite(thresholdRaw)
    ? Math.max(0, Math.min(100, thresholdRaw))
    : 20;

  return {
    language,
    strings: I18N[language],
    statusBarDisplay: config.get("statusBarDisplay", "weeklyWithLow5h"),
    lowFiveHourThreshold,
    tooltipDisplay: config.get("tooltipDisplay", "both"),
    detailsDisplay: config.get("detailsDisplay", "both"),
    showResetCountdown: config.get("showResetCountdown", true),
    refreshIntervalSeconds: Math.max(
      10,
      Number(config.get("refreshIntervalSeconds", 30)) || 30,
    ),
  };
}

function formatDurationShort(diffMs, lang = "tr") {
  const t = I18N[lang === "en" ? "en" : "tr"];
  if (diffMs === null || diffMs === undefined) return "--";
  if (diffMs <= 0) return `0${t.minuteUnit}`;

  const totalMinutes = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  if (days > 0) {
    return hours > 0
      ? `${days}${t.dayUnit} ${hours}${t.hourUnit}`
      : `${days}${t.dayUnit}`;
  }
  if (hours > 0) {
    return minutes > 0
      ? `${hours}${t.hourUnit} ${minutes}${t.minuteUnit}`
      : `${hours}${t.hourUnit}`;
  }
  if (minutes > 0) {
    return `${minutes}${t.minuteUnit}`;
  }
  return `<1${t.minuteUnit}`;
}

function formatDateTR(iso, lang = "tr") {
  const t = I18N[lang === "en" ? "en" : "tr"];
  if (!iso) return t.unknown;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return t.unknown;
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return lang === "en"
    ? `${yyyy}-${mm}-${dd} ${hh}:${min}`
    : `${dd}.${mm}.${yyyy} ${hh}:${min}`;
}

function makeProgressBar(pct, width = 10) {
  const clamped = Math.max(0, Math.min(100, pct));
  const filled = Math.round((clamped / 100) * width);
  return "█".repeat(filled) + "░".repeat(width - filled);
}

function extractRawModels(data) {
  const rawList = data?.userStatus?.cascadeModelConfigData?.clientModelConfigs;
  const models = [];

  if (Array.isArray(rawList)) {
    for (const item of rawList) {
      const label =
        item?.label || item?.displayName || item?.modelOrAlias?.model;
      const quotaInfo = item?.quotaInfo;
      if (
        !label ||
        !quotaInfo ||
        typeof quotaInfo.remainingFraction !== "number"
      )
        continue;
      models.push({
        label,
        pct: Math.max(
          0,
          Math.min(100, Math.round(quotaInfo.remainingFraction * 100)),
        ),
        resetTime: quotaInfo.resetTime || null,
      });
    }
  } else if (data?.models && typeof data.models === "object") {
    for (const [key, item] of Object.entries(data.models)) {
      const quotaInfo = item?.quotaInfo;
      if (!quotaInfo || typeof quotaInfo.remainingFraction !== "number")
        continue;
      const label = item?.displayName || item?.label || key;
      models.push({
        label,
        pct: Math.max(
          0,
          Math.min(100, Math.round(quotaInfo.remainingFraction * 100)),
        ),
        resetTime: quotaInfo.resetTime || null,
      });
    }
  }

  return models;
}

function groupQuotaPools(rawModels) {
  const pools = new Map();

  for (const m of rawModels) {
    let poolName = "Diğer";
    if (/gemini|orchestrator/i.test(m.label)) {
      poolName = "Gemini";
    } else if (/claude/i.test(m.label)) {
      poolName = "Claude";
    } else if (/gpt|openai|o1|o3|o4/i.test(m.label)) {
      poolName = "OpenAI";
    }

    const existing = pools.get(poolName);
    if (!existing || m.pct < existing.pct) {
      const resetMs = m.resetTime ? new Date(m.resetTime).getTime() : null;
      const diffMs =
        resetMs && !Number.isNaN(resetMs) ? resetMs - Date.now() : null;
      pools.set(poolName, {
        name: poolName,
        pct: m.pct,
        resetTime: m.resetTime,
        resetMs,
        diffMs,
      });
    }
  }

  const order = ["Gemini", "Claude", "OpenAI", "Diğer"];
  return Array.from(pools.values()).sort(
    (a, b) => order.indexOf(a.name) - order.indexOf(b.name),
  );
}

function parseBucket(bucket) {
  if (!bucket || typeof bucket.remainingFraction !== "number") return null;
  const pct = Math.max(
    0,
    Math.min(100, Math.round(bucket.remainingFraction * 100)),
  );
  const resetTime = bucket.resetTime || null;
  const resetMs = resetTime ? new Date(resetTime).getTime() : null;
  const diffMs =
    resetMs && !Number.isNaN(resetMs) ? resetMs - Date.now() : null;

  return {
    pct,
    resetTime,
    resetMs,
    diffMs,
    disabled: Boolean(bucket.disabled),
  };
}

function normalizeGroupName(displayName) {
  if (!displayName) return "Diğer";
  if (/gemini/i.test(displayName)) return "Gemini";
  if (/claude/i.test(displayName) && /gpt/i.test(displayName)) return "Claude & GPT";
  if (/claude/i.test(displayName)) return "Claude";
  return displayName;
}

function extractQuotaGroupsFromSummary(data) {
  const rawGroups = data?.response?.groups;
  if (!Array.isArray(rawGroups)) return [];

  const groups = [];
  for (const g of rawGroups) {
    const buckets = Array.isArray(g?.buckets) ? g.buckets : [];
    const weeklyRaw = buckets.find(
      (b) => b?.window === "weekly" || (b?.bucketId && b.bucketId.endsWith("-weekly")),
    );
    const fiveHourRaw = buckets.find(
      (b) => b?.window === "5h" || (b?.bucketId && b.bucketId.endsWith("-5h")),
    );

    const weekly = parseBucket(weeklyRaw);
    const fiveHour = parseBucket(fiveHourRaw);
    if (!weekly && !fiveHour) continue;

    groups.push({
      name: normalizeGroupName(g.displayName),
      displayName: g.displayName || normalizeGroupName(g.displayName),
      weekly,
      fiveHour,
    });
  }

  return groups;
}

function groupLegacyPoolsToGroups(rawModels) {
  const pools = groupQuotaPools(rawModels);
  return pools.map((p) => ({
    name: p.name,
    displayName: p.name,
    weekly: null,
    fiveHour: {
      pct: p.pct,
      resetTime: p.resetTime,
      resetMs: p.resetMs,
      diffMs: p.diffMs,
      disabled: false,
    },
  }));
}

function formatBucketLine(label, bucket, settings) {
  if (!bucket) return null;
  const { language, strings: t } = settings;
  const bar = makeProgressBar(bucket.pct, 10);
  if (bucket.disabled) {
    return `  - ${label}: \`${bar}\` **${t.formatPct(bucket.pct)}** · *${t.disabled}*`;
  }
  const resetDate = formatDateTR(bucket.resetTime, language);
  const cd =
    bucket.diffMs !== null ? formatDurationShort(bucket.diffMs, language) : "--";
  return `  - ${label}: \`${bar}\` **${t.formatPct(bucket.pct)}** · ${t.remaining}: ${cd} (${resetDate})`;
}

function formatStatusPart(bucket, showCountdown, language) {
  const cd =
    showCountdown && bucket.diffMs !== null
      ? ` - ${formatDurationShort(bucket.diffMs, language)}`
      : "";
  return `${bucket.pct}%${cd}`;
}

function shouldIncludeWindow(mode, windowType) {
  if (mode === "weekly") return windowType === "weekly";
  if (mode === "fiveHour") return windowType === "fiveHour";
  return true;
}

function buildStatusDisplay(groups) {
  const settings = getQuotaSettings();
  const {
    language,
    strings: t,
    statusBarDisplay,
    lowFiveHourThreshold,
    tooltipDisplay,
    showResetCountdown,
  } = settings;

  if (groups.length === 0) {
    return {
      text: "✦ Gemini: --",
      tooltip: t.noQuotaData,
    };
  }

  const gemini = groups.find((g) => g.name === "Gemini") || groups[0];
  let text = `✦ ${gemini.name}: --`;

  if (statusBarDisplay === "fiveHour") {
    const bucket = gemini.fiveHour || gemini.weekly;
    if (bucket) {
      text = `✦ ${gemini.name}: ${formatStatusPart(bucket, showResetCountdown, language)}`;
    }
  } else if (statusBarDisplay === "weekly") {
    const bucket = gemini.weekly || gemini.fiveHour;
    if (bucket) {
      text = `✦ ${gemini.name}: ${formatStatusPart(bucket, showResetCountdown, language)}`;
    }
  } else if (statusBarDisplay === "both") {
    const parts = [];
    if (gemini.weekly) {
      parts.push(
        `${t.weeklyShort}: ${formatStatusPart(gemini.weekly, showResetCountdown, language)}`,
      );
    }
    if (gemini.fiveHour && !gemini.fiveHour.disabled) {
      parts.push(
        `${t.fiveHourShort}: ${formatStatusPart(gemini.fiveHour, showResetCountdown, language)}`,
      );
    }
    if (parts.length > 0) {
      text = `✦ ${gemini.name}: ${parts.join(" | ")}`;
    }
  } else {
    // Default: weeklyWithLow5h
    const primaryBucket = gemini.weekly || gemini.fiveHour;
    if (primaryBucket) {
      text = `✦ ${gemini.name}: ${formatStatusPart(primaryBucket, showResetCountdown, language)}`;
      if (
        gemini.weekly &&
        gemini.fiveHour &&
        !gemini.fiveHour.disabled &&
        gemini.fiveHour.pct < lowFiveHourThreshold
      ) {
        text += ` | ${t.fiveHourShort}: ${formatStatusPart(gemini.fiveHour, showResetCountdown, language)}`;
      }
    }
  }

  const md = new vscode.MarkdownString(undefined, true);
  md.isTrusted = true;
  md.appendMarkdown(`**${t.tooltipTitle}**\n\n`);

  for (const g of groups) {
    const lines = [];
    if (shouldIncludeWindow(tooltipDisplay, "weekly")) {
      const weeklyLine = formatBucketLine(t.weeklyLabel, g.weekly, settings);
      if (weeklyLine) lines.push(weeklyLine);
    }
    if (shouldIncludeWindow(tooltipDisplay, "fiveHour")) {
      const fiveHourLine = formatBucketLine(t.fiveHourLabel, g.fiveHour, settings);
      if (fiveHourLine) lines.push(fiveHourLine);
    }
    if (lines.length > 0) {
      md.appendMarkdown(`**${g.displayName}**\n${lines.join("\n")}\n\n`);
    }
  }

  md.appendMarkdown(`---\n*${t.tooltipFooter}*`);

  return { text, tooltip: md };
}

function clearStartupRetries() {
  for (const t of startupRetryTimers) {
    clearTimeout(t);
  }
  startupRetryTimers = [];
}

async function updateQuota() {
  if (!statusBarItem || isRefreshing) return false;
  isRefreshing = true;
  const { strings: t } = getQuotaSettings();

  try {
    const result = await fetchQuotaData();
    if (!result) {
      statusBarItem.text = "✦ Gemini: --";
      statusBarItem.backgroundColor = undefined;
      statusBarItem.tooltip = t.waitingHub;
      lastQuotaSnapshot = null;
      return false;
    }

    const groups =
      result.kind === "summary"
        ? extractQuotaGroupsFromSummary(result.data)
        : groupLegacyPoolsToGroups(extractRawModels(result.data));
    lastQuotaSnapshot = { groups, updatedAt: new Date() };

    const display = buildStatusDisplay(groups);
    statusBarItem.text = display.text;
    statusBarItem.tooltip = display.tooltip;
    statusBarItem.backgroundColor = undefined;
    clearStartupRetries();
    return true;
  } catch (err) {
    statusBarItem.text = "✦ Gemini: --";
    statusBarItem.backgroundColor = undefined;
    statusBarItem.tooltip = `${t.quotaReadError}: ${err.message}`;
    return false;
  } finally {
    isRefreshing = false;
  }
}

function pushBucketQuickPickItem(items, groupName, windowLabel, bucket, settings) {
  if (!bucket) return;
  const { language, strings: t } = settings;
  if (bucket.disabled) {
    items.push({
      label: `${groupName} — ${windowLabel}: ${t.formatPct(bucket.pct)} (${t.disabled})`,
      description: makeProgressBar(bucket.pct, 12),
      detail: t.disabledDetail,
    });
    return;
  }

  const resetDate = formatDateTR(bucket.resetTime, language);
  const cd =
    bucket.diffMs !== null ? formatDurationShort(bucket.diffMs, language) : "--";
  items.push({
    label: `${groupName} — ${windowLabel}: ${t.formatPct(bucket.pct)}`,
    description: makeProgressBar(bucket.pct, 12),
    detail: `${t.remainingTime}: ${cd} · ${t.resetAt}: ${resetDate}`,
  });
}

async function showDetailsCommand() {
  await updateQuota();
  const settings = getQuotaSettings();
  const { detailsDisplay, strings: t } = settings;

  const items = [];

  if (lastQuotaSnapshot && lastQuotaSnapshot.groups.length > 0) {
    for (const g of lastQuotaSnapshot.groups) {
      if (shouldIncludeWindow(detailsDisplay, "weekly")) {
        pushBucketQuickPickItem(items, g.displayName, t.weeklyLimitLabel, g.weekly, settings);
      }
      if (shouldIncludeWindow(detailsDisplay, "fiveHour")) {
        pushBucketQuickPickItem(items, g.displayName, t.fiveHourLimitLabel, g.fiveHour, settings);
      }
    }
  } else {
    items.push({
      label: t.noDataLabel,
      description: t.searchingHub,
      detail: t.noDataDetail,
    });
  }

  items.push({ label: t.refreshNow, action: "refresh" });

  const picked = await vscode.window.showQuickPick(items, {
    placeHolder: t.detailsPlaceholder,
  });

  if (!picked) return;
  if (picked.action === "refresh") {
    cachedConnection = null;
    await updateQuota();
  }
}

function scheduleRefresh() {
  if (refreshTimer) {
    clearInterval(refreshTimer);
  }
  const { refreshIntervalSeconds } = getQuotaSettings();
  refreshTimer = setInterval(updateQuota, refreshIntervalSeconds * 1000);
}

function scheduleStartupRetries() {
  clearStartupRetries();
  const delaysMs = [1500, 3500, 7000, 12000];
  for (const delay of delaysMs) {
    const t = setTimeout(async () => {
      if (!lastQuotaSnapshot) {
        cachedConnection = null;
        await updateQuota();
      }
    }, delay);
    startupRetryTimers.push(t);
  }
}

function activate(context) {
  statusBarItem = vscode.window.createStatusBarItem(
    vscode.StatusBarAlignment.Right,
    100,
  );
  const { strings: t } = getQuotaSettings();
  statusBarItem.command = "antigravityFuel.showDetails";
  statusBarItem.text = "✦ Gemini: ...";
  statusBarItem.tooltip = t.loadingQuota;
  statusBarItem.show();

  context.subscriptions.push(
    statusBarItem,
    vscode.commands.registerCommand(
      "antigravityFuel.showDetails",
      showDetailsCommand,
    ),
    vscode.commands.registerCommand("antigravityFuel.refresh", async () => {
      cachedConnection = null;
      await updateQuota();
    }),
    vscode.window.onDidChangeWindowState((state) => {
      if (state.focused) {
        updateQuota();
      }
    }),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration("antigravityFuel")) {
        scheduleRefresh();
        updateQuota();
      }
    }),
    {
      dispose: () => {
        if (refreshTimer) clearInterval(refreshTimer);
        clearStartupRetries();
      },
    },
  );

  updateQuota().then((ok) => {
    if (!ok) {
      scheduleStartupRetries();
    }
  });
  scheduleRefresh();
}

function deactivate() {
  if (refreshTimer) {
    clearInterval(refreshTimer);
    refreshTimer = null;
  }
  clearStartupRetries();
}

module.exports = { activate, deactivate };
