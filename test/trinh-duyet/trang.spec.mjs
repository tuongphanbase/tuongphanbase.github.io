// Bài thử trình duyệt cho các trang trong gói sửa 31/12 (Claude Duet).
// Ảnh chụp lưu ở anh-chup/ (gốc repo), tải về từ mục Artifacts của lượt chạy Actions.
import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const ANH = new URL('../../anh-chup/', import.meta.url).pathname;
mkdirSync(ANH, { recursive: true });

const KHO = [
  { w: 390, h: 844, ten: '390' },
  { w: 1440, h: 900, ten: '1440' },
];
const TRANG = [
  'vi-sao-nuoc-nay', 'dung-hinh-3d', 'rung-ky-jura', 'mat-dat-nhac-nha', 'da-cau-hanh-tinh', 'chinh-su-kho-ma',
  'nuoc-thai', 'thoi-trang-nhanh', 'purdue-pharma', 'lot-ray', 'bay-to-roi',
];
const KHONG_TUYET = ['lot-ray', 'purdue-pharma', 'bay-to-roi'];

// Nút, liên kết, ô nhập nào nằm trong khung nhìn mà bị phần tử khác đè lên giữa thì ghi ra.
async function biChe(page) {
  return page.evaluate(() => {
    const ra = [];
    const trongRetro = (e) => e.closest('.rt-chay, .rt-chan, .rt-bar, .rt-ngu');
    for (const e of document.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea, [role=tab]')) {
      if (trongRetro(e)) continue;
      if (e.checkVisibility && !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
      const r = e.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) continue;
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue;
      const tren = document.elementFromPoint(x, y);
      if (!tren || tren === e || e.contains(tren) || tren.contains(e)) continue;
      if (e.tagName === 'INPUT' && e.labels && [...e.labels].some((l) => l.contains(tren))) continue;
      if (tren.tagName === 'LABEL' && tren.control === e) continue;
      const ten = (e.getAttribute('aria-label') || e.textContent || e.id || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 50);
      const che = (tren.id ? '#' + tren.id : tren.tagName.toLowerCase() + (tren.className && typeof tren.className === 'string' ? '.' + tren.className.trim().split(/\s+/).join('.') : '')).slice(0, 60);
      ra.push(`${ten} bị ${che} che`);
    }
    return ra;
  });
}

for (const k of KHO) {
  test.describe(`khổ ${k.ten} px`, () => {
    test.use({ viewport: { width: k.w, height: k.h } });

    for (const t of TRANG) {
      test(`${t}: ảnh chụp, không tràn ngang, không nút bị che, tuyết`, async ({ page }) => {
        const loi = [];
        page.on('pageerror', (e) => loi.push(String(e.message || e)));
        await page.goto(`/${t}/`, { waitUntil: 'load' });
        await page.waitForTimeout(2500);
        await page.screenshot({ path: `${ANH}${t}-${k.ten}.png` });

        const tran = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        expect.soft(tran, 'trang tràn ngang (px)').toBeLessThanOrEqual(1);

        const che = await biChe(page);
        test.info().annotations.push({ type: 'bị che', description: che.join('; ') || 'không' });
        expect.soft(che, 'nút hoặc liên kết bị che').toEqual([]);

        const tuyet = await page.locator('.rt-tuyet-hinh').count();
        const nutTuyet = await page.locator('button.rt-tuyet').count();
        if (KHONG_TUYET.includes(t)) {
          expect.soft(tuyet + nutTuyet, 'trang này phải tắt tuyết').toBe(0);
          if (t !== 'lot-ray') expect.soft(await page.locator('.rt-chay').innerText(), 'dòng chữ chạy').not.toContain('Chúc bạn một ngày vui');
        } else {
          expect.soft(tuyet, 'trang này phải còn tuyết').toBeGreaterThan(0);
        }
        test.info().annotations.push({ type: 'lỗi JS', description: loi.join('; ') || 'không' });
        expect.soft(loi, 'lỗi JavaScript trên trang').toEqual([]);
      });
    }

    test('vi-sao-nuoc-nay: kéo thả quân cờ vua và cờ tướng', async ({ page }) => {
      await page.goto('/vi-sao-nuoc-nay/');
      const o = (nhan) => page.locator(`#o button[aria-label^="${nhan},"]`);
      async function keo(tu, den) {
        const a = await o(tu).boundingBox(), b = await o(den).boundingBox();
        await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
        await page.mouse.down();
        for (let i = 1; i <= 12; i++) await page.mouse.move(a.x + a.width / 2 + (b.x - a.x) * i / 12, a.y + a.height / 2 + (b.y - a.y) * i / 12);
        await page.mouse.up();
      }
      // cờ vua
      await page.locator('#tab-vua').click();
      await page.locator('#moi').click();
      await expect(o('e2')).toHaveAttribute('aria-label', /Tốt Trắng/);
      expect(await page.locator('#quan > *').count(), 'đủ 32 quân cờ vua').toBe(32);
      await keo('e2', 'e4');
      await expect(o('e4')).toHaveAttribute('aria-label', /Tốt Trắng/);
      await expect(o('e2')).toHaveAttribute('aria-label', /trống/);
      await page.screenshot({ path: `${ANH}co-vua-keo-${k.ten}.png` });
      // cờ tướng: Pháo Đỏ lộ 8 hàng 3 sang lộ 5 (pháo đầu)
      await page.locator('#tab-tuong').click();
      await page.locator('#moi').click();
      await expect(o('lộ 8 hàng 3')).toHaveAttribute('aria-label', /Pháo Đỏ/);
      expect(await page.locator('#quan > *').count(), 'đủ 32 quân cờ tướng').toBe(32);
      await keo('lộ 8 hàng 3', 'lộ 5 hàng 3');
      await expect(o('lộ 5 hàng 3')).toHaveAttribute('aria-label', /Pháo Đỏ/);
      await page.screenshot({ path: `${ANH}co-tuong-keo-${k.ten}.png` });
    });

    test('dung-hinh-3d: nhà mẫu, ba mục, Dựng khối, bảng Lưu', async ({ page }) => {
      await page.goto('/dung-hinh-3d/');
      const canhBao = page.locator('#bao');
      // nhà mẫu mở sẵn nếu có WebGL 2
      await expect(page.locator('#tt')).not.toHaveText('Chưa mở mô hình', { timeout: 90_000 });
      expect.soft(await canhBao.isVisible() ? await canhBao.innerText() : '', 'cảnh báo WebGL').not.toContain('WebGL');
      // ba mục
      await expect(page.locator('#t-anh')).toHaveAttribute('aria-selected', 'true');
      for (const m of ['nha', 'vat', 'anh']) {
        await page.locator(`#t-${m}`).click();
        await expect(page.locator(`#p-${m}`)).toBeVisible();
        for (const n of ['anh', 'nha', 'vat']) if (n !== m) await expect(page.locator(`#p-${n}`)).toBeHidden();
      }
      // Dựng khối từ ảnh nhà mẫu
      await page.locator('#anh-mau').click();
      await expect(page.locator('#dung')).toBeEnabled({ timeout: 30_000 });
      await page.locator('#dung').click();
      await expect(page.locator('#tt')).toContainText('Mặt tiền mẫu', { timeout: 240_000 });
      test.info().annotations.push({ type: 'dựng khối', description: (await page.locator('#tt').innerText()) + ' | ' + (await page.locator('#a-bao').innerText()) });
      await page.screenshot({ path: `${ANH}3d-dung-khoi-${k.ten}.png` });
      // bảng Lưu: không tràn chữ, nằm trong màn hình
      await page.locator('#luu').click();
      await expect(page.locator('#luu-ds')).toBeVisible();
      const tranLuu = await page.evaluate(() => [...document.querySelectorAll('#luu-ds button')].flatMap((b) => {
        const r = b.getBoundingClientRect(), ra = [];
        if (b.scrollWidth > b.clientWidth + 1) ra.push(`${b.textContent} tràn chữ`);
        if (r.left < 0 || r.right > innerWidth + 1) ra.push(`${b.textContent} ra ngoài màn hình`);
        return ra;
      }));
      await page.screenshot({ path: `${ANH}3d-bang-luu-${k.ten}.png` });
      expect.soft(tranLuu, 'bảng Lưu').toEqual([]);
    });
  });
}
