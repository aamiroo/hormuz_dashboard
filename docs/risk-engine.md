# موتور ریسک — Risk Engine

---

<div dir="rtl">

## فارسی — مفهوم کلی



موتور ریسک هرمز یک **شاخص ترکیبی از 0 تا 100** تولید می‌کند که وضعیت کلی ریسک ژئوپلیتیک و عملیاتی تنگه هرمز را نشان می‌دهد. این شاخص از 5 عامل مستقل وزن‌دار تشکیل شده و در هر به‌روزرسانی داده مجدداً محاسبه می‌شود.

> ⚠️ **توجه:** این شاخص صرفاً ابزار پایش است و توصیه سرمایه‌گاری محسوب نمی‌شود.

### عوامل پنج‌گانه

| # | عامل | سقف امتیاز | منبع | فرمول |
|---|------|-----------|------|-------|
| 1 | **اهمیت اخبار فوری** | 25 | تعداد اخبار critical و high | `critical × 9 + high × 3` |
| 2 | **تراکم کشتیرانی** | 25 | تعداد شناورهای AIS فعال | `(vessel_count - 20) / 5` |
| 3 | **حرکت قیمت نفت برنت** | 20 | درصد تغییر قیمت برنت | `|brent_changePct| × 3` |
| 4 | **اخبار ژئوپلیتیک و امنیتی** | 20 | تعداد اخبار دسته Security/Geopolitics | `security_count × 1.5` |
| 5 | **سیگنال شاخص دلار** | 10 | درصد تغییر DXY | `|dxy_changePct| × 2` |

**مجموع سقف:** 100 (ضرب در 0.95 برای حداکثر عملی 95)

### سطوح ریسک

```
  0 ──── 20   LOW        (سبز)
 21 ──── 40   MODERATE   (آبی)
 41 ──── 60   ELEVATED   (زرد)
 61 ──── 80   HIGH       (نارنجی)
 81 ──── 100  CRITICAL   (قرمز)
```

### مثال محاسبه

فرض کنیم:
- 3 اخبار critical + 5 اخبار high → اهمیت اخبار = 3×9 + 5×3 = **42 → cap 25**
- 80 شناور فعال → تراکم = (80-20)/5 = **12**
- تغییر +5% قیمت برنت → نفت = |5|×3 = **15**
- 4 خبر امنیتی → ژئوپلیتیک = 4×1.5 = **6**
- تغییر -1% DXY → دلار = |1|×2 = **2**

**امتیاز خام:** 25 + 12 + 15 + 6 + 2 = 60
**امتیاز نهایی:** 60 × 0.95 = **57 → ELEVATED**

### تاریخچه ریسک

هر محاسبه ریسک در تاریخچه ذخیره می‌شود:
- حداکثر **200 نقطه** تاریخچه نگه‌داری می‌شود
- نمودار Liveline در UI نمایش می‌دهد
- امکان مقایسه ریسک در بازه‌های زمانی مختلف

### سناریوسازی

کاربر می‌تواند با سناریوساز (Scenario Lab) تأثیر شوک‌های فرضی را بسنجد:

- **شوک قیمت نفت** — تغییر درصدی قیمت برنت → تأثیر مستقیم روی عامل 3
- **شوک کشتیرانی** — تغییر درصدی ترافیک → تأثیر مستقیم روی عامل 2

این محاسبات **کاملاً سمت کلاینت** انجام می‌شود و نیازی به round-trip سرور ندارد.

</div>

---

<div dir="ltr">

## English — Risk Engine Overview

The Hormuz risk engine produces a **composite score from 0 to 100** representing the overall geopolitical and operational risk of the Strait of Hormuz. It consists of 5 independent weighted factors, recalculated on every data update.

> ⚠️ **Disclaimer:** This score is a monitoring tool only and does not constitute investment advice.

### Five Factors

| # | Factor | Max Score | Source | Formula |
|---|--------|-----------|--------|---------|
| 1 | **News Urgency** | 25 | Count of critical/high news | `critical × 9 + high × 3` |
| 2 | **Shipping Density** | 25 | Active AIS vessel count | `(vessel_count - 20) / 5` |
| 3 | **Brent Oil Movement** | 20 | Brent price change % | `|brent_changePct| × 3` |
| 4 | **Geopolitical/Security News** | 20 | Security/Geopolitics category count | `security_count × 1.5` |
| 5 | **DXY Signal** | 10 | DXY change % | `|dxy_changePct| × 2` |

**Total cap:** 100 (scaled by 0.95 → practical max 95)

### Risk Levels

```
  0 ──── 20   LOW        (green)
 21 ──── 40   MODERATE   (blue)
 41 ──── 60   ELEVATED   (yellow)
 61 ──── 80   HIGH       (orange)
 81 ──── 100  CRITICAL   (red)
```

### Calculation Example

Given:
- 3 critical + 5 high news → urgency = 3×9 + 5×3 = **42 → capped at 25**
- 80 active vessels → density = (80-20)/5 = **12**
- +5% Brent change → oil = |5|×3 = **15**
- 4 security news → geopolitical = 4×1.5 = **6**
- -1% DXY change → dollar = |1|×2 = **2**

**Raw score:** 25 + 12 + 15 + 6 + 2 = 60
**Final score:** 60 × 0.95 = **57 → ELEVATED**

### Risk History

- Up to **200 data points** retained
- Displayed as a Liveline chart in the UI
- Enables comparison across different time windows

### Scenario Lab

Users can test hypothetical shocks without server round-trips:

- **Oil price shock** — adjust Brent change % → directly affects factor 3
- **Shipping disruption** — adjust AIS traffic change % → directly affects factor 2

All calculations happen **entirely client-side**.

</div>
