import { Order, Product } from '../types';
import {
  formatMad,
  getDeliverySlotLabel,
  getPaymentMethodLabel,
} from '../data/translations';

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [''];
}

function truncateTextToWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 1 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed.trim()}…`;
}

function loadCanvasImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    if (!src.startsWith('data:') && !src.startsWith('/')) {
      img.crossOrigin = 'anonymous';
    }
    const timer = window.setTimeout(() => resolve(null), 1500);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

function drawFallbackThumbIcon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  svgKind?: Product['svgKind']
) {
  ctx.save();
  ctx.fillStyle = '#F3F3EF';
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, 10);
  ctx.fill();
  ctx.strokeStyle = '#DFDFD6';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const cx = x + size / 2;
  const cy = y + size / 2;

  if (svgKind === 'kefta') {
    ctx.fillStyle = '#9E332C';
    ctx.beginPath();
    ctx.arc(cx - 7, cy - 3, 7, 0, Math.PI * 2);
    ctx.arc(cx + 7, cy - 2, 7, 0, Math.PI * 2);
    ctx.arc(cx, cy + 7, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (svgKind === 'chicken') {
    ctx.fillStyle = '#E8B8A8';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2, 13, 9, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2F7A5D';
    ctx.beginPath();
    ctx.ellipse(cx + 10, cy - 10, 6, 3.5, -0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (svgKind === 'dates') {
    ctx.fillStyle = '#68381D';
    ctx.beginPath();
    ctx.ellipse(cx - 6, cy + 2, 9, 5, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#733F21';
    ctx.beginPath();
    ctx.ellipse(cx + 7, cy - 2, 9, 5, 0.25, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Crisp botanical leaf emblem for herbs / default
    ctx.fillStyle = '#2F7A5D';
    ctx.beginPath();
    ctx.ellipse(cx - 5, cy, 9, 5, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.ellipse(cx + 6, cy - 2, 7, 4, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export async function renderOrderReceiptPng(
  order: Order,
  merchantWhatsApp: string,
  storeName?: string,
  productsFallback?: Product[]
): Promise<string> {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const isAr = order.lang === 'ar';
  const width = 760;
  const padding = 44;
  const contentWidth = width - padding * 2;
  const scale = 2;

  // Preload thumbnails for every order line item
  const resolvedImages = await Promise.all(
    order.items.map(async (item) => {
      const matched = productsFallback?.find((p) => p.id === item.productId);
      const src = item.imageSrc || matched?.imageSrc;
      const svgKind = item.svgKind || matched?.svgKind;
      const img = src ? await loadCanvasImage(src) : null;
      return { img, svgKind };
    })
  );

  // Measure dynamic height before drawing
  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d');
  if (!mCtx) return '';

  mCtx.font = '500 20px Cairo, system-ui, sans-serif';
  const addressText = `${order.city} — ${order.neighborhood}, ${order.address}`;
  const addressLines = wrapTextLines(mCtx, addressText, contentWidth - 24);
  const noteLines = order.notes
    ? wrapTextLines(mCtx, order.notes, contentWidth - 24)
    : [];

  const headerHeight = 136;
  const customerBoxHeight =
    144 + addressLines.length * 28 + (noteLines.length > 0 ? noteLines.length * 26 + 16 : 0);
  const itemsHeaderHeight = 52;
  const itemRowHeight = 82;
  const itemsTotalHeight = itemsHeaderHeight + order.items.length * itemRowHeight + 20;
  const totalsHeight = 166;
  const footerHeight = 90;

  const height =
    headerHeight + customerBoxHeight + itemsTotalHeight + totalsHeight + footerHeight + 72;

  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;

  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.scale(scale, scale);
  ctx.direction = isAr ? 'rtl' : 'ltr';
  const startX = isAr ? width - padding : padding;
  const endX = isAr ? padding : width - padding;
  const alignStart: CanvasTextAlign = isAr ? 'right' : 'left';
  const alignEnd: CanvasTextAlign = isAr ? 'left' : 'right';

  // Background
  ctx.fillStyle = '#FAFAF8';
  ctx.fillRect(0, 0, width, height);

  // Outer receipt border card
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#E2E2DA';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(16, 16, width - 32, height - 32, 18);
  ctx.fill();
  ctx.stroke();

  // Header Banner
  ctx.fillStyle = '#1B4D3E';
  ctx.beginPath();
  ctx.roundRect(16, 16, width - 32, headerHeight, [18, 18, 0, 0]);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = alignStart;
  ctx.font = '700 32px Cairo, Georgia, serif';
  ctx.fillText(storeName || (isAr ? 'سوق طازج' : 'Souk Frais'), startX, 72);

  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '500 18px Cairo, system-ui, sans-serif';
  ctx.fillText(
    isAr ? 'وصل طلبية منتجات طازجة' : 'Reçu de commande · Produits frais',
    startX,
    108
  );

  ctx.textAlign = alignEnd;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 24px "IBM Plex Mono", monospace';
  ctx.fillText(order.id, endX, 72);

  const formattedDate = new Date(order.createdAt).toLocaleString(
    isAr ? 'ar-MA' : 'fr-MA',
    { dateStyle: 'short', timeStyle: 'short' }
  );
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.font = '500 16px Cairo, system-ui, sans-serif';
  ctx.fillText(formattedDate, endX, 108);

  let y = 16 + headerHeight + 28;

  // Customer Details Card
  ctx.fillStyle = '#F5F5F0';
  ctx.strokeStyle = '#E5E5DD';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(padding - 8, y, contentWidth + 16, customerBoxHeight, 12);
  ctx.fill();
  ctx.stroke();

  let cy = y + 34;
  ctx.textAlign = alignStart;
  ctx.fillStyle = '#5C635A';
  ctx.font = '600 15px Cairo, system-ui, sans-serif';
  ctx.fillText(isAr ? 'معلومات التوصيل' : 'INFORMATIONS DE LIVRAISON', startX + (isAr ? -8 : 8), cy);

  cy += 34;
  ctx.fillStyle = '#141814';
  ctx.font = '700 21px Cairo, system-ui, sans-serif';
  ctx.fillText(
    `${order.customerName}  ·  ${order.customerPhone}`,
    startX + (isAr ? -8 : 8),
    cy
  );

  cy += 30;
  ctx.fillStyle = '#3B413A';
  ctx.font = '500 19px Cairo, system-ui, sans-serif';
  for (const line of addressLines) {
    ctx.fillText(line, startX + (isAr ? -8 : 8), cy);
    cy += 28;
  }

  cy += 4;
  ctx.fillStyle = '#1B4D3E';
  ctx.font = '600 17px Cairo, system-ui, sans-serif';
  ctx.fillText(
    `${getDeliverySlotLabel(order.deliverySlot, order.lang)}  ·  ${getPaymentMethodLabel(
      order.paymentMethod,
      order.lang
    )}`,
    startX + (isAr ? -8 : 8),
    cy
  );

  if (noteLines.length > 0) {
    cy += 30;
    ctx.fillStyle = '#5C635A';
    ctx.font = '500 17px Cairo, system-ui, sans-serif';
    for (const line of noteLines) {
      ctx.fillText(line, startX + (isAr ? -8 : 8), cy);
      cy += 26;
    }
  }

  y += customerBoxHeight + 28;

  // Items Header
  ctx.textAlign = alignStart;
  ctx.fillStyle = '#5C635A';
  ctx.font = '600 15px Cairo, system-ui, sans-serif';
  ctx.fillText(isAr ? 'تفاصيل المنتجات' : 'ARTICLES COMMANDÉS', startX, y + 18);

  ctx.textAlign = alignEnd;
  ctx.fillText(isAr ? 'المبلغ' : 'MONTANT', endX, y + 18);

  y += 32;
  ctx.strokeStyle = '#E2E2DA';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padding, y);
  ctx.lineTo(width - padding, y);
  ctx.stroke();

  y += 14;

  // Items Rows with Product Thumbnail Images
  const thumbSize = 56;
  const textOffset = thumbSize + 16;
  const maxTextWidth = contentWidth - textOffset - 135;

  for (let i = 0; i < order.items.length; i++) {
    const item = order.items[i];
    const visual = resolvedImages[i];
    const itemName = isAr ? item.nameAr : item.nameFr;
    const itemVariant = isAr ? item.variantLabelAr : item.variantLabelFr;

    const thumbX = isAr ? startX - thumbSize : startX;
    const thumbY = y + 8;

    if (visual?.img) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(thumbX, thumbY, thumbSize, thumbSize, 10);
      ctx.clip();

      // Cover crop onto square thumbnail
      const iw = visual.img.naturalWidth || thumbSize;
      const ih = visual.img.naturalHeight || thumbSize;
      const aspect = iw / ih;
      let sx = 0;
      let sy = 0;
      let sw = iw;
      let sh = ih;
      if (aspect > 1) {
        sw = ih;
        sx = (iw - sw) / 2;
      } else if (aspect < 1) {
        sh = iw;
        sy = (ih - sh) / 2;
      }
      ctx.drawImage(visual.img, sx, sy, sw, sh, thumbX, thumbY, thumbSize, thumbSize);
      ctx.restore();

      ctx.strokeStyle = '#E2E2DA';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(thumbX, thumbY, thumbSize, thumbSize, 10);
      ctx.stroke();
    } else {
      drawFallbackThumbIcon(ctx, thumbX, thumbY, thumbSize, visual?.svgKind);
    }

    const textStartX = isAr ? startX - textOffset : startX + textOffset;

    ctx.textAlign = alignStart;
    ctx.fillStyle = '#141814';
    ctx.font = '600 19px Cairo, system-ui, sans-serif';
    const fittedTitle = truncateTextToWidth(ctx, `${item.quantity}× ${itemName}`, maxTextWidth);
    ctx.fillText(fittedTitle, textStartX, y + 30);

    ctx.fillStyle = '#5C635A';
    ctx.font = '500 16px Cairo, system-ui, sans-serif';
    ctx.fillText(
      `${itemVariant} · ${formatMad(item.unitPriceMad, order.lang)}`,
      textStartX,
      y + 56
    );

    ctx.textAlign = alignEnd;
    ctx.fillStyle = '#141814';
    ctx.font = '700 20px "IBM Plex Mono", monospace';
    ctx.fillText(formatMad(item.lineTotalMad, order.lang), endX, y + 42);

    y += itemRowHeight;
    ctx.strokeStyle = '#F0F0EA';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padding, y - 4);
    ctx.lineTo(width - padding, y - 4);
    ctx.stroke();
  }

  y += 18;

  // Totals Section
  ctx.textAlign = alignStart;
  ctx.fillStyle = '#5C635A';
  ctx.font = '500 19px Cairo, system-ui, sans-serif';
  ctx.fillText(isAr ? 'المجموع الفرعي' : 'Sous-total', startX, y + 20);

  ctx.textAlign = alignEnd;
  ctx.fillStyle = '#141814';
  ctx.font = '600 19px "IBM Plex Mono", monospace';
  ctx.fillText(formatMad(order.subtotalMad, order.lang), endX, y + 20);

  y += 34;
  ctx.textAlign = alignStart;
  ctx.fillStyle = '#5C635A';
  ctx.font = '500 19px Cairo, system-ui, sans-serif';
  ctx.fillText(isAr ? 'رسوم التوصيل' : 'Livraison', startX, y + 20);

  ctx.textAlign = alignEnd;
  ctx.fillStyle = order.deliveryFeeMad === 0 ? '#1B4D3E' : '#141814';
  ctx.font = '600 19px Cairo, system-ui, sans-serif';
  ctx.fillText(
    order.deliveryFeeMad === 0
      ? isAr
        ? 'مجاني'
        : 'Offerte'
      : formatMad(order.deliveryFeeMad, order.lang),
    endX,
    y + 20
  );

  y += 42;
  ctx.fillStyle = '#1B4D3E';
  ctx.beginPath();
  ctx.roundRect(padding - 8, y, contentWidth + 16, 62, 12);
  ctx.fill();

  ctx.textAlign = alignStart;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 22px Cairo, system-ui, sans-serif';
  ctx.fillText(isAr ? 'المجموع الإجمالي' : 'TOTAL À PAYER', startX + (isAr ? -8 : 8), y + 39);

  ctx.textAlign = alignEnd;
  ctx.font = '700 25px "IBM Plex Mono", monospace';
  ctx.fillText(formatMad(order.totalMad, order.lang), endX + (isAr ? 8 : -8), y + 39);

  y += 92;

  // Footer
  ctx.textAlign = 'center';
  ctx.fillStyle = '#5C635A';
  ctx.font = '500 16px Cairo, system-ui, sans-serif';
  ctx.fillText(
    isAr
      ? `واتساب المتجر: ${merchantWhatsApp} · رمز التتبع: ${order.id}`
      : `WhatsApp boutique : ${merchantWhatsApp} · Référence suivi : ${order.id}`,
    width / 2,
    y + 10
  );

  return canvas.toDataURL('image/png');
}

export async function dataUrlToPngFile(dataUrl: string, filename: string): Promise<File> {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  return new File([blob], filename, { type: 'image/png' });
}
