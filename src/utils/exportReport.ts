import { SimulationSnapshot } from '../types/simulation';
import { formatSeconds, formatSimTime } from './calculations';
import { Language, UI_TEXT } from './i18n';

function escapeHtml(value: string | number | null | undefined): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Generates a sanitized, printable Engineering Production Report (Save as PDF via browser print).
 * Supports both Azerbaijani and English and falls back to an embedded print iframe if popups are blocked.
 */
export function openEngineeringPdfReport(
  snapshot: SimulationSnapshot,
  language: Language = 'az'
): void {
  const { stats, metrics, config, logs, state } = snapshot;
  const isEn = language === 'en';
  const nowStr = new Date().toLocaleString(isEn ? 'en-US' : 'az-AZ');
  const stateLabel = UI_TEXT[language].states[state];

  const L = isEn
    ? {
        title: 'SmartClean 3D — Engineering Production Report',
        subtitle: 'Automated Industrial Washing, Rinsing & Drying Digital Twin',
        date: 'Date',
        status: 'Status',
        mode: 'Mode',
        modePar: 'Parallel Flow (3x)',
        modeSeq: 'Sequential (1x)',
        printBtn: 'Save as PDF / Print',
        s1: '1. OEE & Production Metrics',
        oee: 'Overall OEE',
        avail: 'Availability',
        perf: 'Performance',
        qual: 'Quality (QC)',
        processed: 'Processed Parts',
        pcs: 'pcs',
        okFail: 'Passed / Faulted',
        avgCycle: 'Avg Cycle Duration',
        qcPassFail: 'QC Pass / Reject',
        s2: '2. Energy, Water & Environmental Report',
        elec: 'Electricity Used',
        water: 'Water Used',
        cost: 'Estimated Cost',
        co2: 'CO₂ Emissions',
        co2Unit: 'kg',
        s3: '3. Production Cycle History',
        noCycles: 'No completed production cycles yet.',
        cCycle: 'Cycle',
        cSerial: 'Part Serial',
        cResult: 'Result',
        cWash: 'Wash',
        cRinse: 'Rinse',
        cDry: 'Dry',
        cTotal: 'Total',
        ok: 'PASS',
        fail: 'FAULT',
        s4: '4. Recent System Events (15 entries)',
        lTime: 'Time',
        lCat: 'Category',
        lSrc: 'Source',
        lMsg: 'Message',
      }
    : {
        title: 'SmartClean 3D — Mühəndislik İstehsal Hesabatı',
        subtitle: 'Avtomatlaşdırılmış Sənaye Yuma, Durulama və Qurutma Rəqəmsal Əkizi',
        date: 'Tarix',
        status: 'Status',
        mode: 'Rejim',
        modePar: 'Paralel Axın (3x)',
        modeSeq: 'Ardıcıl (1x)',
        printBtn: 'PDF kimi Yadda Saxla / Çap Et',
        s1: '1. OEE və İstehsal Göstəriciləri',
        oee: 'Ümumi OEE',
        avail: 'Əlçatanlıq (Availability)',
        perf: 'Məhsuldarlıq (Performance)',
        qual: 'Keyfiyyət (QC Quality)',
        processed: 'Emal Edilən Detal',
        pcs: 'ədəd',
        okFail: 'Uğurlu / Xətalı',
        avgCycle: 'Orta Dövr Müddəti',
        qcPassFail: 'QC Keçən / Rədd',
        s2: '2. Enerji, Su və Ekoloji Hesabat',
        elec: 'Elektrik Sərfi',
        water: 'Su Sərfi',
        cost: 'Təxmini Xərc',
        co2: 'CO₂ Emissiyası',
        co2Unit: 'kq',
        s3: '3. İstehsal Dövrü Tarixçəsi',
        noCycles: 'Hələ tamamlanmış istehsal dövrü yoxdur.',
        cCycle: 'Dövr',
        cSerial: 'Detal Seriyası',
        cResult: 'Nəticə',
        cWash: 'Yuma',
        cRinse: 'Durulama',
        cDry: 'Qurutma',
        cTotal: 'Cəmi Müddət',
        ok: 'UĞURLU',
        fail: 'XƏTALI',
        s4: '4. Son Sistem Hadisələri (15 qeyd)',
        lTime: 'Vaxt',
        lCat: 'Kateqoriya',
        lSrc: 'Mənbə',
        lMsg: 'Mesaj',
      };

  const historyRows =
    stats.history.length === 0
      ? `<tr><td colspan="7" style="text-align:center;color:#64748b;">${escapeHtml(L.noCycles)}</td></tr>`
      : stats.history
          .map(
            (c) => `
        <tr>
          <td>#${c.cycleNumber}</td>
          <td>${escapeHtml(c.partSerial)}</td>
          <td style="color:${c.status === 'SUCCESS' ? '#059669' : '#dc2626'};font-weight:bold;">
            ${c.status === 'SUCCESS' ? L.ok : `${L.fail} (${escapeHtml(c.faultReason)})`}
          </td>
          <td>${c.washTime.toFixed(1)} s</td>
          <td>${c.rinseTime.toFixed(1)} s</td>
          <td>${c.dryTime.toFixed(1)} s</td>
          <td>${c.totalDuration.toFixed(1)} s</td>
        </tr>`
          )
          .join('');

  const recentLogs = logs
    .slice(0, 15)
    .map(
      (l) => `
      <tr>
        <td>${escapeHtml(formatSimTime(l.simTime))}</td>
        <td>${escapeHtml(l.category)}</td>
        <td>${escapeHtml(l.source)}</td>
        <td>${escapeHtml(l.message)}</td>
      </tr>`
    )
    .join('');

  const html = `<!doctype html>
<html lang="${language}">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(L.title)}</title>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 28px; font-size: 13px; }
    header { border-bottom: 2px solid #0284c7; padding-bottom: 12px; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: flex-end; }
    h1 { margin: 0; font-size: 22px; color: #0f172a; }
    h2 { margin: 18px 0 8px; font-size: 15px; color: #0369a1; border-left: 4px solid #0284c7; padding-left: 8px; }
    .meta { font-size: 11px; color: #475569; text-align: right; }
    .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 14px; }
    .card { border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px; background: #f8fafc; }
    .card .label { font-size: 11px; color: #64748b; }
    .card .val { font-size: 17px; font-weight: 700; margin-top: 3px; color: #0f172a; }
    table { width: 100%; border-collapse: collapse; margin-top: 6px; font-size: 12px; }
    th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
    th { background: #f1f5f9; font-weight: 600; }
    @media print { .no-print { display: none; } }
  </style>
</head>
<body>
  <header>
    <div>
      <h1>${escapeHtml(L.title)}</h1>
      <div style="color:#475569;margin-top:4px;">${escapeHtml(L.subtitle)}</div>
    </div>
    <div class="meta">
      <div>${escapeHtml(L.date)}: ${escapeHtml(nowStr)}</div>
      <div>${escapeHtml(L.status)}: <strong>${escapeHtml(stateLabel)}</strong></div>
      <div>${escapeHtml(L.mode)}: ${escapeHtml(config.operationMode === 'PARALLEL' ? L.modePar : L.modeSeq)}</div>
    </div>
  </header>

  <div class="no-print" style="margin-bottom:14px;">
    <button onclick="window.print()" style="background:#0284c7;color:#fff;border:none;padding:8px 16px;border-radius:6px;cursor:pointer;font-weight:600;">
      ${escapeHtml(L.printBtn)}
    </button>
  </div>

  <h2>${escapeHtml(L.s1)}</h2>
  <div class="grid">
    <div class="card"><div class="label">${escapeHtml(L.oee)}</div><div class="val">${stats.oee.oeePct.toFixed(1)}%</div></div>
    <div class="card"><div class="label">${escapeHtml(L.avail)}</div><div class="val">${stats.oee.availabilityPct.toFixed(1)}%</div></div>
    <div class="card"><div class="label">${escapeHtml(L.perf)}</div><div class="val">${stats.oee.performancePct.toFixed(1)}%</div></div>
    <div class="card"><div class="label">${escapeHtml(L.qual)}</div><div class="val">${stats.oee.qualityPct.toFixed(1)}%</div></div>
  </div>

  <div class="grid">
    <div class="card"><div class="label">${escapeHtml(L.processed)}</div><div class="val">${stats.processedParts} ${escapeHtml(L.pcs)}</div></div>
    <div class="card"><div class="label">${escapeHtml(L.okFail)}</div><div class="val">${stats.successfulCycles} / ${stats.failedCycles}</div></div>
    <div class="card"><div class="label">${escapeHtml(L.avgCycle)}</div><div class="val">${escapeHtml(formatSeconds(stats.averageCycleDuration))}</div></div>
    <div class="card"><div class="label">${escapeHtml(L.qcPassFail)}</div><div class="val">${stats.qcPassedCount} / ${stats.qcRejectedCount}</div></div>
  </div>

  <h2>${escapeHtml(L.s2)}</h2>
  <div class="grid">
    <div class="card"><div class="label">${escapeHtml(L.elec)}</div><div class="val">${metrics.energy.totalEnergyKwh.toFixed(4)} kWh</div></div>
    <div class="card"><div class="label">${escapeHtml(L.water)}</div><div class="val">${metrics.energy.totalWaterLiters.toFixed(2)} L</div></div>
    <div class="card"><div class="label">${escapeHtml(L.cost)}</div><div class="val">${metrics.energy.estimatedCostAzn.toFixed(4)} AZN</div></div>
    <div class="card"><div class="label">${escapeHtml(L.co2)}</div><div class="val">${metrics.energy.co2Kg.toFixed(4)} ${escapeHtml(L.co2Unit)}</div></div>
  </div>

  <h2>${escapeHtml(L.s3)}</h2>
  <table>
    <thead>
      <tr>
        <th>${escapeHtml(L.cCycle)}</th>
        <th>${escapeHtml(L.cSerial)}</th>
        <th>${escapeHtml(L.cResult)}</th>
        <th>${escapeHtml(L.cWash)}</th>
        <th>${escapeHtml(L.cRinse)}</th>
        <th>${escapeHtml(L.cDry)}</th>
        <th>${escapeHtml(L.cTotal)}</th>
      </tr>
    </thead>
    <tbody>${historyRows}</tbody>
  </table>

  <h2>${escapeHtml(L.s4)}</h2>
  <table>
    <thead>
      <tr>
        <th>${escapeHtml(L.lTime)}</th>
        <th>${escapeHtml(L.lCat)}</th>
        <th>${escapeHtml(L.lSrc)}</th>
        <th>${escapeHtml(L.lMsg)}</th>
      </tr>
    </thead>
    <tbody>${recentLogs}</tbody>
  </table>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=920,height=720');
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
    return;
  }

  // Fallback when browser blocks popups: render into a hidden iframe and trigger print
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.srcdoc = html;
  iframe.onload = () => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => iframe.remove(), 1500);
  };
  document.body.appendChild(iframe);
}
