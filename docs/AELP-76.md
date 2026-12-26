# AELP-76: Payments aur withdrawals ka record

**Story:** As an instructor, I want to view my payment and withdrawal records.
**Assignee:** Ibrahim Sajid

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

**Yeh sirf demo paisa hai.** Page par bhi yeh likha hai.

## User kya karta hai

1. Instructor "Earnings" par "Payment history" dabata hai.
2. Ek hi list mein course ki har sale aur har withdrawal hai, nayi sab se upar.
3. Tareekh ("From", "To") aur type ("Course sale", "Withdrawal") se filter karta hai.

| Line | Kya dikhta hai |
| --- | --- |
| Course sale | Course ka naam, student ne kitna diya, fee, aur instructor ko kitna mila (+) |
| Withdrawal | Account ke aakhri 4 digits, kitna nikala (-), Pending ya Completed |

## Code kahan hai

| Kaam | File |
| --- | --- |
| Dono records ko milana | `server/src/controllers/recordController.js` |
| Tareekh ka filter | `createdBetween` in `server/src/utils/day.js` |
| Page | `web/src/pages/InstructorRecords.jsx` |
| Filter, table aur "Show more" | `web/src/components/MoneyHistory.jsx` |
| Tests | `server/test/record.test.js` |

## API

| Request | Kaam |
| --- | --- |
| `GET /api/instructor/earnings/records?from=&to=&type=&page=` | Records, ek page mein 20. Login aur instructor ka role zaroori hai |

## Yeh aise kyun banaya

- **Do collections ko database hi milata hai** (`$unionWith`), phir sort karta hai aur 20 lines deta hai. Server mein saari lines laane ki zaroorat nahi parti.
- **Sale ki line mein us waqt ki price aur fee hai,** kyunke woh `Payment` mein save hain. Aaj price badle to purana record nahi badalta.
- **Records sirf dekhe ja sakte hain,** badle ya delete nahi ho sakte.
- **Student ki "Transaction history" (AELP-49) aur yeh page ek hi component use karte hain,** taake filter ka code do jagah na ho.
- **Student ka naam nahi dikhta.** Hisaab ke liye is ki zaroorat nahi, aur yeh student ki privacy hai.

## Chala kar dekhein

1. Student se ek paid course khareedein, phir us ke instructor se Rs 1,000 nikaalein.
2. "Earnings", phir "Payment history" kholein. Dono lines aani chahiye.
3. "Type" mein "Withdrawal" chunein. Sirf ek line bachni chahiye.

```powershell
cd D:\project_AELP\server
```

```powershell
npm.cmd test
```

## Commit aur push (Ibrahim)

**1. Naam dekhein.** `Ibrahim Sajid` aana chahiye:

```powershell
cd D:\project_AELP
```

```powershell
git config user.name
```

**2. Dekhein kya commit hoga.** List mein `.env`, `uploads` ya `node_modules` nahi hona chahiye:

```powershell
git add .
```

```powershell
git status
```

**3. Commit aur push karein:**

```powershell
git commit -m "AELP-76 Payment and withdrawal records"
```

```powershell
git push https://mianibrahim673@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par Ibrahim ka naam hai.
