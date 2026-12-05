# Risk Engine

`lib/risk-engine.ts` calculates a deterministic risk score from market, vessel, and news inputs.

## Inputs

- `kpis`: market KPI array
- `vessels`: vessel collection (count used for shipping pressure)
- `news`: news items

## Factors

| Factor | Max points | Rule |
|--------|------------|------|
| News urgency | 25 | `critical * 9 + high * 3` (capped) |
| Shipping density | 25 | `round(max(0, vessels - 20) / 5)` (capped) |
| Brent movement | 20 | `round(abs(brent.changePct) * 3)` (capped) |
| DXY signal | 10 | `round(abs(dxy.changePct) * 2)` (capped) |
| Security/geopolitics news | 20 | `round(securityCount * 1.5)` (capped) |

## Score

```text
raw = (news + shipping + oil + dxy + geopolitics) * 0.95
score = clamp(round(raw), 0, 100)
```

The 0.95 multiplier leaves headroom below 100.

## Levels

| Level | Range |
|-------|-------|
| LOW | score <= 20 |
| MODERATE | 21-40 |
| ELEVATED | 41-60 |
| HIGH | 61-80 |
| CRITICAL | 81-100 |

## Notes

- The function is pure and has unit tests.
- Missing Brent/DXY KPIs contribute 0 for those factors.
- Security/geopolitics count includes items categorized as `Security`, `Geopolitics`, or `Hormuz`.
