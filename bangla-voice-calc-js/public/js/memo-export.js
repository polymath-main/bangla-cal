import { formatMoney } from './formatter.js';

function getBanglaDate() {
  return new Date().toLocaleString('bn-BD', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildMemoHtml(result) {
  const rowsHtml = result.breakdown
    .map((row) => {
      const amountHtml =
        row.bank_fee && row.bank_fee > 0
          ? `<div class="memo-vals">
               <span class="raw">মূল: ${formatMoney(row.base, true)} ৳</span>
               <span class="fee">+ ফি: ${formatMoney(row.bank_fee, true)} ৳</span>
               <strong class="tot">ফি সহ: ${formatMoney(row.amount, true)} ৳</strong>
             </div>`
          : `<div class="memo-vals"><strong class="tot">${formatMoney(row.amount, true)} ৳</strong></div>`;

      return `
        <tr>
          <td class="label">${row.sign === '-' ? '−' : '+'} ${escapeHtml(row.item)}</td>
          <td class="val">${amountHtml}</td>
        </tr>`;
    })
    .join('');

  const summaryHtml =
    typeof result.total_base === 'number' && result.total_bank_fee > 0
      ? `
        <tr class="summary-sub">
          <td class="label">মূল মোট (ফি ছাড়া)</td>
          <td class="val">${formatMoney(result.total_base, true)} ৳</td>
        </tr>
        <tr class="summary-sub">
          <td class="label">মোট ব্যাংক ফি</td>
          <td class="val">${formatMoney(result.total_bank_fee, true)} ৳</td>
        </tr>`
      : '';

  return `<!DOCTYPE html>
<html lang="bn">
<head>
  <meta charset="UTF-8" />
  <title>মেমো - ${escapeHtml(result.profile_name)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;600;700&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: 'Noto Sans Bengali', sans-serif;
      background: #f8fafc;
      color: #0f172a;
      margin: 0;
      padding: 24px;
    }
    .memo {
      max-width: 720px;
      margin: 0 auto;
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 12px;
      padding: 28px;
    }
    .memo-header {
      border-bottom: 2px solid #0ea5e9;
      padding-bottom: 14px;
      margin-bottom: 18px;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
    }
    .memo-title { margin: 0; font-size: 1.35rem; color: #0f172a; }
    .memo-profile { margin: 4px 0 0; font-size: 0.98rem; color: #0369a1; font-weight: 600; }
    .memo-date { font-size: 0.85rem; color: #475569; text-align: right; }
    table { width: 100%; border-collapse: collapse; }
    td { padding: 10px 8px; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
    td.label { font-size: 0.96rem; color: #1e293b; }
    td.val { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
    .memo-vals { display: flex; flex-direction: column; gap: 2px; align-items: flex-end; }
    .raw { font-size: 0.85rem; color: #334155; }
    .fee { font-size: 0.82rem; color: #64748b; }
    .tot { font-size: 0.96rem; color: #0f172a; }
    .summary-sub td { background: #f1f5f9; font-weight: 600; font-size: 0.92rem; }
    .grand-total td {
      border-top: 2px solid #0f172a;
      border-bottom: none;
      padding-top: 14px;
      font-size: 1.15rem;
      font-weight: 700;
      color: #0369a1;
    }
    .memo-footer {
      margin-top: 18px;
      text-align: center;
      font-size: 0.78rem;
      color: #64748b;
    }
    @media print {
      body { background: #ffffff; padding: 0; }
      .memo { border: none; border-radius: 0; padding: 0; max-width: none; }
    }
  </style>
</head>
<body>
  <div class="memo">
    <div class="memo-header">
      <div>
        <h1 class="memo-title">দলিল রেজিস্ট্রি খরচের মেমো</h1>
        <p class="memo-profile">${escapeHtml(result.profile_name)}</p>
      </div>
      <div class="memo-date">${escapeHtml(getBanglaDate())}</div>
    </div>
    <table>
      <tbody>
        ${rowsHtml}
        ${summaryHtml}
        <tr class="grand-total">
          <td class="label">সর্বমোট (ফি সহ)</td>
          <td class="val">${formatMoney(result.total, true)} ৳</td>
        </tr>
      </tbody>
    </table>
    <div class="memo-footer">বাংলা ভয়েস ও প্রিসেট ক্যালকুলেটর • polymath-main.github.io/bangla-cal</div>
  </div>
  <script>
    window.addEventListener('load', () => {
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => setTimeout(() => window.print(), 150));
      } else {
        setTimeout(() => window.print(), 300);
      }
    });
  </script>
</body>
</html>`;
}

export function printMemoPdf(result) {
  const win = window.open('', '_blank', 'width=820,height=720');
  if (!win) {
    throw new Error('পপ-আপ ব্লক করা হয়েছে। অনুগ্রহ করে পপ-আপ অনুমতি দিন।');
  }
  win.document.open();
  win.document.write(buildMemoHtml(result));
  win.document.close();
}

export async function downloadMemoImage(result) {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const width = 840;
  const padX = 44;
  const rowHeight = 62;
  const hasSummary = typeof result.total_base === 'number' && result.total_bank_fee > 0;
  const headerHeight = 128;
  const rowsHeight = result.breakdown.length * rowHeight;
  const summaryHeight = hasSummary ? 116 : 64;
  const footerHeight = 56;
  const height = headerHeight + rowsHeight + summaryHeight + footerHeight + 36;

  const dpr = Math.min(window.devicePixelRatio || 2, 2);
  const canvas = document.createElement('canvas');
  canvas.width = width * dpr;
  canvas.height = height * dpr;

  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);

  const fontFamily = "'Noto Sans Bengali', sans-serif";

  // Background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  // Top accent bar
  ctx.fillStyle = '#0ea5e9';
  ctx.fillRect(0, 0, width, 10);

  // Header
  ctx.fillStyle = '#0f172a';
  ctx.font = `700 28px ${fontFamily}`;
  ctx.textAlign = 'left';
  ctx.fillText('দলিল রেজিস্ট্রি খরচের মেমো', padX, 58);

  ctx.fillStyle = '#0369a1';
  ctx.font = `600 19px ${fontFamily}`;
  ctx.fillText(result.profile_name || '', padX, 90);

  ctx.fillStyle = '#64748b';
  ctx.font = `400 14px ${fontFamily}`;
  ctx.textAlign = 'right';
  ctx.fillText(getBanglaDate(), width - padX, 58);

  // Header divider
  ctx.strokeStyle = '#0ea5e9';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padX, headerHeight - 10);
  ctx.lineTo(width - padX, headerHeight - 10);
  ctx.stroke();

  // Breakdown rows
  let y = headerHeight + 24;
  for (const row of result.breakdown) {
    ctx.fillStyle = '#1e293b';
    ctx.font = `600 17px ${fontFamily}`;
    ctx.textAlign = 'left';
    const prefix = row.sign === '-' ? '−' : '+';
    ctx.fillText(`${prefix} ${row.item}`, padX, y);

    ctx.textAlign = 'right';
    if (row.bank_fee && row.bank_fee > 0) {
      ctx.fillStyle = '#475569';
      ctx.font = `400 14px ${fontFamily}`;
      ctx.fillText(
        `মূল: ${formatMoney(row.base, true)} ৳  +  ফি: ${formatMoney(row.bank_fee, true)} ৳`,
        width - padX,
        y - 2
      );
      ctx.fillStyle = '#0f172a';
      ctx.font = `700 17px ${fontFamily}`;
      ctx.fillText(`ফি সহ: ${formatMoney(row.amount, true)} ৳`, width - padX, y + 22);
    } else {
      ctx.fillStyle = '#0f172a';
      ctx.font = `700 17px ${fontFamily}`;
      ctx.fillText(`${formatMoney(row.amount, true)} ৳`, width - padX, y + 4);
    }

    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, y + 36);
    ctx.lineTo(width - padX, y + 36);
    ctx.stroke();

    y += rowHeight;
  }

  // Summary totals
  y += 8;
  if (hasSummary) {
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(padX, y - 20, width - padX * 2, 62);

    ctx.fillStyle = '#334155';
    ctx.font = `600 16px ${fontFamily}`;
    ctx.textAlign = 'left';
    ctx.fillText('মূল মোট (ফি ছাড়া)', padX + 12, y + 4);
    ctx.textAlign = 'right';
    ctx.fillText(`${formatMoney(result.total_base, true)} ৳`, width - padX - 12, y + 4);

    ctx.fillStyle = '#475569';
    ctx.textAlign = 'left';
    ctx.fillText('মোট ব্যাংক ফি', padX + 12, y + 30);
    ctx.textAlign = 'right';
    ctx.fillText(`${formatMoney(result.total_bank_fee, true)} ৳`, width - padX - 12, y + 30);

    y += 58;
  }

  // Grand total bar
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padX, y);
  ctx.lineTo(width - padX, y);
  ctx.stroke();

  ctx.fillStyle = '#0369a1';
  ctx.font = `700 22px ${fontFamily}`;
  ctx.textAlign = 'left';
  ctx.fillText('সর্বমোট (ফি সহ)', padX, y + 36);
  ctx.textAlign = 'right';
  ctx.fillText(`${formatMoney(result.total, true)} ৳`, width - padX, y + 36);

  // Footer
  ctx.fillStyle = '#64748b';
  ctx.font = `400 13px ${fontFamily}`;
  ctx.textAlign = 'center';
  ctx.fillText('বাংলা ভয়েস ও প্রিসেট ক্যালকুলেটর • polymath-main.github.io/bangla-cal', width / 2, height - 22);

  // Download PNG
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('ইমেজ তৈরি করা যায়নি।');

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `bangla-memo-${Date.now()}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
