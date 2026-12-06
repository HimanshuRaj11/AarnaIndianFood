"use client";

import { useState } from "react";
import type { CutMode, PaperWidth, PrinterLanguage } from "@/lib/escpos";
import {
  PRINTER_PRESETS,
  type PrinterPresetId,
  type TransportMode,
  type UsbMode,
} from "@/lib/printer-config";
import { usePrinter } from "@/components/PrinterContext";
import {
  Printer,
  Download,
  RefreshCw,
  Lock,
  Scissors,
  DollarSign,
  CheckCircle2,
  AlertCircle,
  Info,
  X,
} from "lucide-react";

interface PrinterConfigPanelProps {
  defaultExpanded?: boolean;
  compact?: boolean;
  onClose?: () => void;
}

export default function PrinterConfigPanel({
  defaultExpanded = false,
  compact = false,
  onClose,
}: PrinterConfigPanelProps) {
  const {
    config,
    hydrated,
    connectionState,
    windowsPrinters,
    loadingPrinters,
    isBusy,
    notice,
    clearNotice,
    updateConfig,
    applyPreset,
    refreshWindowsPrinters,
    connectPrinter,
    reconnectPrinter,
    forgetPairing,
    printTestSlip,
    testCut,
    testDrawer,
  } = usePrinter();

  const [expanded, setExpanded] = useState(defaultExpanded);

  const isReady =
    connectionState === "connected" ||
    connectionState === "lan-ready" ||
    connectionState === "windows-ready";

  const badgeStyle = isReady
    ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
    : connectionState === "connecting"
      ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
      : "bg-zinc-800 text-zinc-300 border-zinc-700";

  const badgeText =
    connectionState === "connected"
      ? "Connected"
      : connectionState === "windows-ready"
        ? `Windows (${config.windowsPrinterName})`
        : connectionState === "lan-ready"
          ? `LAN (${config.lanIp}:${config.lanPort})`
          : connectionState === "connecting"
            ? "Reconnecting..."
            : "Not Connected";

  const hasSavedPairing =
    (config.transport === "serial" && Boolean(config.pairedSerial)) ||
    (config.transport === "usb" && Boolean(config.pairedUsb));

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/95 shadow-xl overflow-hidden text-zinc-100">
      {/* Compact Persistent Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 bg-zinc-950/60">
        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold ${badgeStyle}`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isReady
                  ? "bg-emerald-400"
                  : connectionState === "connecting"
                    ? "bg-amber-400 animate-pulse"
                    : "bg-zinc-500"
              }`}
            />
            {hydrated ? badgeText : "Loading..."}
          </span>

          <div className="text-xs sm:text-sm">
            <span className="font-bold text-white">{config.stationName}</span>
            <span className="mx-1.5 text-zinc-600">•</span>
            <span className="text-xs text-zinc-400">
              {config.language.toUpperCase()} / {config.columns} cols /{" "}
              {config.transport.toUpperCase()}
              {config.cutMode !== "none" ? ` / ${config.cutMode} cut` : " / tearbar"}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {connectionState === "disconnected" &&
            (config.transport === "serial" || config.transport === "usb") && (
              <button
                type="button"
                onClick={() => void connectPrinter()}
                className="rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-bold text-zinc-950 hover:bg-amber-400 transition cursor-pointer"
              >
                Connect Printer
              </button>
            )}
          {connectionState === "disconnected" &&
            config.transport === "windows" && (
              <button
                type="button"
                onClick={() => {
                  setExpanded(true);
                  void refreshWindowsPrinters();
                }}
                className="rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-bold text-zinc-950 hover:bg-amber-400 transition cursor-pointer"
              >
                Select Windows Printer
              </button>
            )}
          {!compact && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-700 transition cursor-pointer"
            >
              {expanded ? "Close Printer Setup" : "Printer Setup"}
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-zinc-700 bg-zinc-800 p-1.5 text-zinc-400 hover:text-white hover:bg-zinc-700 transition cursor-pointer"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Live Notice Banner */}
      {notice.type !== "idle" && notice.message && (
        <div
          className={`px-5 py-2.5 text-xs flex items-center justify-between gap-2 border-t ${
            notice.type === "success"
              ? "bg-emerald-950/50 border-emerald-500/20 text-emerald-300"
              : notice.type === "error"
                ? "bg-red-950/50 border-red-500/20 text-red-300"
                : "bg-amber-950/40 border-amber-500/20 text-amber-300"
          }`}
        >
          <div className="flex items-center gap-2">
            {notice.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            ) : notice.type === "error" ? (
              <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
            ) : (
              <Info className="w-4 h-4 shrink-0 text-amber-400" />
            )}
            <span>{notice.message}</span>
          </div>
          <button
            type="button"
            onClick={clearNotice}
            className="text-zinc-400 hover:text-white p-0.5 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Expandable LocalStorage Configuration Drawer */}
      {(expanded || compact) && (
        <div className="border-t border-zinc-800 bg-zinc-900/60 p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Printer className="w-4 h-4 text-amber-500" />
                <span>Station Printer Configuration (Saved Automatically in Browser)</span>
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Configure once per PC. Settings and device pairings stay saved in{" "}
                <code className="text-amber-400">localStorage</code> across refreshes.
              </p>
            </div>

            <label className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={config.locked}
                onChange={(e) => updateConfig({ locked: e.target.checked })}
                className="h-3.5 w-3.5 rounded accent-amber-500"
              />
              <Lock className="w-3.5 h-3.5 text-amber-400" />
              <span>Lock Settings During Shift</span>
            </label>
          </div>

          <fieldset
            disabled={config.locked}
            className="space-y-4 disabled:opacity-60"
          >
            {/* Row 1: Station Name + Preset */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="text-xs space-y-1 block">
                <span className="font-semibold text-zinc-300">
                  System / Station Name
                </span>
                <input
                  type="text"
                  value={config.stationName}
                  onChange={(e) =>
                    updateConfig({ stationName: e.target.value })
                  }
                  placeholder="e.g. Counter 1 - BSC10"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-amber-500"
                />
              </label>

              <label className="text-xs space-y-1 block">
                <span className="font-semibold text-zinc-300">
                  Printer Model Preset
                </span>
                <select
                  value={config.presetId}
                  onChange={(e) => {
                    const id = e.target.value as PrinterPresetId;
                    if (id === "custom") {
                      updateConfig({ presetId: "custom" });
                    } else {
                      applyPreset(id);
                    }
                  }}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500 cursor-pointer"
                >
                  {PRINTER_PRESETS.map((preset) => (
                    <option key={preset.id} value={preset.id} className="bg-zinc-950">
                      {preset.name}
                    </option>
                  ))}
                  <option value="custom" className="bg-zinc-950">
                    Custom Configuration
                  </option>
                </select>
              </label>
            </div>

            {/* Row 2: Transport */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                  Connection Transport
                </span>
                <div className="inline-flex flex-wrap rounded-xl border border-zinc-800 bg-zinc-900 p-1 gap-1">
                  {(
                    [
                      { id: "windows", label: "Windows Spooler (RAW)" },
                      { id: "serial", label: "Web Serial" },
                      { id: "usb", label: "WebUSB" },
                      { id: "lan", label: "LAN IP (9100)" },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        const mode = item.id as TransportMode;
                        updateConfig({ transport: mode });
                        if (mode === "windows" && windowsPrinters.length === 0) {
                          void refreshWindowsPrinters();
                        }
                      }}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                        config.transport === item.id
                          ? "bg-amber-500 text-zinc-950 shadow-sm"
                          : "text-zinc-400 hover:text-white"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {config.transport === "windows" && (
                <div className="space-y-3 pt-1">
                  <div className="rounded-xl border border-sky-500/20 bg-sky-950/30 p-3 text-xs text-sky-200">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex-1 min-w-[200px]">
                        <span className="font-bold text-white">
                          Hosted on Vercel / Cloud?
                        </span>{" "}
                        Download and double-click{" "}
                        <code className="text-amber-300">pos-print-bridge.bat</code> on the
                        Windows POS PC (uses built-in Windows PowerShell—no Node.js, Java,
                        or QZ Tray needed), then click <strong>Refresh Printers</strong>.
                      </div>
                      <a
                        href="/api/windows-bridge-script"
                        download="pos-print-bridge.bat"
                        className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-bold text-zinc-950 hover:bg-sky-400 transition cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download Bridge (.bat)</span>
                      </a>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-end gap-2">
                    <label className="min-w-[220px] flex-1 text-xs space-y-1">
                      <span className="font-semibold text-zinc-300">
                        Installed Windows Printer
                      </span>
                      <select
                        value={
                          windowsPrinters.includes(config.windowsPrinterName)
                            ? config.windowsPrinterName
                            : ""
                        }
                        onChange={(e) =>
                          updateConfig({ windowsPrinterName: e.target.value })
                        }
                        className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                      >
                        <option value="" className="bg-zinc-950">
                          {loadingPrinters
                            ? "Scanning Windows printers..."
                            : "-- Select a Windows printer --"}
                        </option>
                        {windowsPrinters.map((name) => (
                          <option key={name} value={name} className="bg-zinc-950">
                            {name}
                          </option>
                        ))}
                      </select>
                    </label>

                    <button
                      type="button"
                      disabled={loadingPrinters}
                      onClick={() => void refreshWindowsPrinters()}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800 px-3.5 py-2 text-xs font-bold text-zinc-200 hover:bg-zinc-700 disabled:opacity-50 transition cursor-pointer"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${loadingPrinters ? "animate-spin" : ""}`}
                      />
                      <span>{loadingPrinters ? "Scanning..." : "Refresh Printers"}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="text-xs space-y-1">
                      <span className="font-semibold text-zinc-300">
                        Exact Printer Name (or enter manually)
                      </span>
                      <input
                        type="text"
                        value={config.windowsPrinterName}
                        onChange={(e) =>
                          updateConfig({ windowsPrinterName: e.target.value })
                        }
                        placeholder="e.g. Star BSC10 (Copy 1)"
                        className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-amber-500"
                      />
                    </label>

                    <label className="text-xs space-y-1">
                      <span className="font-semibold text-zinc-300">
                        Local Bridge URL (blank = local Next.js)
                      </span>
                      <input
                        type="text"
                        value={config.windowsBridgeUrl}
                        onChange={(e) =>
                          updateConfig({ windowsBridgeUrl: e.target.value })
                        }
                        placeholder="http://127.0.0.1:4899 (for cloud apps)"
                        className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-amber-500"
                      />
                    </label>
                  </div>
                </div>
              )}

              {config.transport === "serial" && (
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <label className="flex items-center gap-2 text-xs font-medium text-zinc-300">
                    Baud Rate:
                    <select
                      value={config.baudRate}
                      onChange={(e) =>
                        updateConfig({ baudRate: Number(e.target.value) })
                      }
                      className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-white"
                    >
                      <option value={9600}>9600</option>
                      <option value={19200}>19200</option>
                      <option value={38400}>38400</option>
                      <option value={57600}>57600</option>
                      <option value={115200}>115200</option>
                    </select>
                  </label>

                  {config.pairedSerial && (
                    <span className="text-xs text-zinc-400">
                      Saved VID:{config.pairedSerial.vendorId ?? "?"} / PID:
                      {config.pairedSerial.productId ?? "?"}
                    </span>
                  )}
                </div>
              )}

              {config.transport === "usb" && (
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <label className="flex items-center gap-2 text-xs font-medium text-zinc-300">
                    USB Driver Mode:
                    <select
                      value={config.usbMode}
                      onChange={(e) =>
                        updateConfig({ usbMode: e.target.value as UsbMode })
                      }
                      className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-white"
                    >
                      <option value="auto">
                        Standard (@point-of-sale Star/Epson/Xprinter)
                      </option>
                      <option value="generic">
                        Generic USB (Any VID/PID + Auto-Reconnect)
                      </option>
                    </select>
                  </label>

                  {config.pairedUsb && (
                    <span className="text-xs text-zinc-400">
                      Saved: {config.pairedUsb.productName ?? "USB Printer"} (
                      {config.pairedUsb.vendorId}:{config.pairedUsb.productId})
                    </span>
                  )}
                </div>
              )}

              {config.transport === "lan" && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={config.lanIp}
                    onChange={(e) => updateConfig({ lanIp: e.target.value })}
                    placeholder="Printer IP (e.g. 192.168.1.100)"
                    className="min-w-[180px] flex-1 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-amber-500"
                  />
                  <input
                    type="number"
                    value={config.lanPort}
                    onChange={(e) =>
                      updateConfig({ lanPort: Number(e.target.value) || 9100 })
                    }
                    placeholder="9100"
                    className="w-24 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              )}

              {(config.transport === "serial" || config.transport === "usb") && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => void connectPrinter()}
                    className="rounded-xl bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-zinc-950 hover:bg-amber-400 transition cursor-pointer"
                  >
                    {connectionState === "connected"
                      ? "Switch / Re-pair Device"
                      : "Pair & Connect Printer"}
                  </button>
                  {hasSavedPairing && connectionState !== "connected" && (
                    <button
                      type="button"
                      onClick={() => void reconnectPrinter()}
                      className="rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-700 transition cursor-pointer"
                    >
                      Retry Auto-Reconnect
                    </button>
                  )}
                  {hasSavedPairing && (
                    <button
                      type="button"
                      onClick={forgetPairing}
                      className="rounded-xl border border-red-500/30 bg-red-950/30 px-3 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-950/50 transition cursor-pointer"
                    >
                      Forget Saved Printer
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Row 3: Hardware Capabilities */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <label className="text-xs space-y-1">
                <span className="font-semibold text-zinc-400">Language</span>
                <select
                  value={config.language}
                  onChange={(e) =>
                    updateConfig({
                      presetId: "custom",
                      language: e.target.value as PrinterLanguage,
                    })
                  }
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                >
                  <option value="esc-pos">ESC/POS (BSC10, Epson)</option>
                  <option value="star-line">Star Line (SP700 / SP712)</option>
                  <option value="star-prnt">StarPRNT</option>
                </select>
              </label>

              <label className="text-xs space-y-1">
                <span className="font-semibold text-zinc-400">Paper Width</span>
                <select
                  value={config.paperWidth}
                  onChange={(e) => {
                    const pw = e.target.value as PaperWidth;
                    updateConfig({
                      presetId: "custom",
                      paperWidth: pw,
                      columns: pw === "58mm" ? 32 : 48,
                    });
                  }}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                >
                  <option value="80mm">80mm / 76mm</option>
                  <option value="58mm">58mm</option>
                </select>
              </label>

              <label className="text-xs space-y-1">
                <span className="font-semibold text-zinc-400">Line Columns</span>
                <select
                  value={config.columns}
                  onChange={(e) =>
                    updateConfig({
                      presetId: "custom",
                      columns: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                >
                  <option value={32}>32 cols (58mm)</option>
                  <option value={40}>40 cols (Impact 76mm)</option>
                  <option value={42}>42 cols (Star SP700)</option>
                  <option value={48}>48 cols (80mm BSC10)</option>
                </select>
              </label>

              <label className="text-xs space-y-1">
                <span className="font-semibold text-zinc-400">Paper Cut</span>
                <select
                  value={config.cutMode}
                  onChange={(e) =>
                    updateConfig({
                      presetId: "custom",
                      cutMode: e.target.value as CutMode,
                    })
                  }
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                >
                  <option value="partial">Partial Cut</option>
                  <option value="full">Full Cut</option>
                  <option value="none">No Cut (TearBar)</option>
                </select>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-6">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.openDrawer}
                  onChange={(e) =>
                    updateConfig({
                      presetId: "custom",
                      openDrawer: e.target.checked,
                    })
                  }
                  className="h-4 w-4 rounded accent-amber-500"
                />
                Kick Cash Drawer on Print
              </label>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.includeQr}
                  onChange={(e) =>
                    updateConfig({
                      presetId: "custom",
                      includeQr: e.target.checked,
                    })
                  }
                  className="h-4 w-4 rounded accent-amber-500"
                />
                Include Native QR Code (disable for impact printers)
              </label>
            </div>
          </fieldset>

          {/* Hardware Verify Actions (always clickable even when locked) */}
          <div className="flex flex-wrap items-center gap-2 border-t border-zinc-800 pt-3">
            <span className="mr-2 text-xs font-bold text-zinc-400">
              Hardware Quick Tests:
            </span>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void printTestSlip()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-700 disabled:opacity-50 transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-amber-400" />
              <span>Print Test Slip</span>
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void testCut()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-700 disabled:opacity-50 transition cursor-pointer"
            >
              <Scissors className="w-3.5 h-3.5 text-amber-400" />
              <span>Test Cut</span>
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void testDrawer()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-700 disabled:opacity-50 transition cursor-pointer"
            >
              <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
              <span>Open Drawer</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
