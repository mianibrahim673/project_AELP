# AELP-75: Instructor ki course earnings

**Story:** As an instructor, I want to view my course earnings so that I know how much each course brings in.
**Assignee:** Abdul Baqi

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

**Yeh sirf demo paisa hai.** Student demo wallet se pay karta hai, aur "Earnings" page par bhi yeh likha hai.

## User kya karta hai

Instructor ke menu mein "Earnings" hai. Us mein:

- **Available, Pending withdrawals, Total earned, This month** (pehle do AELP-77 se)
- **Monthly earnings:** pichle 6 mahinon ka chart, har bar par raqam
- **Har course ki line:** kitni sales, students ne kitna diya, platform ki fee, aur instructor ko kitna mila

## Hisaab

| Cheez | Misaal |
| --- | --- |
| Course ki price | Rs 3,500 |
| Platform ki fee (misaal, 10%) | Rs 350 |
| Instructor ki kamai | Rs 3,150 |

Fee khareedte waqt `Payment` mein save hoti hai (AELP-22). Baad mein fee ya price badle to purani kamai nahi badalti.

## Code kahan hai

| Kaam | File |
| --- | --- |
| Hisaab | `server/src/services/earnings.js` |
| API | `server/src/controllers/earningsController.js`, `server/src/routes/earnings.js` |
| Page | `web/src/pages/InstructorEarnings.jsx` |
| Chart | `web/src/components/MonthChart.jsx` |
| Tests | `server/test/earnings.test.js` |

## API

| Request | Kaam |
| --- | --- |
| `GET /api/instructor/earnings` | Totals, 6 mahine, har course. Login aur instructor ka role zaroori hai |

## Yeh aise kyun banaya

- **Hisaab database karta hai** (MongoDB *aggregation*). Saari payments server mein laane se zyada sales par page slow ho jata.
- **Mahina Pakistan ke waqt se ginte hain.** 31 December raat 11 baje ki sale December mein hi aati hai.
- **Jis mahine sale nahi hui, woh bhi Rs 0 ke sath dikhta hai,** warna chart ghalat samajh aata.
- **Chart ke liye koi library nahi lagayi.** Simple bars CSS se ban jate hain, aur har bar ki raqam likhi hui hai.
- **Instructor ka id login se aata hai,** is liye koi doosre ki kamai nahi dekh sakta.

## Abhi kya nahi hai

- Paisa nikalna AELP-77 mein hai.
- Har payment ki alag line AELP-76 mein aayegi.
- Free courses yahan nahi aate, kyunke un se kamai nahi hoti.

## Chala kar dekhein

1. Student account se ek paid course khareedein (AELP-22).
2. Us course ke instructor se login karke "Earnings" kholein. Kamai price se 10% kam honi chahiye.

```powershell
cd D:\project_AELP\server
```

```powershell
npm.cmd test
```

## Commit aur push (Abdul Baqi)

**1. Naam dekhein.** `Abdul Baqi` aana chahiye:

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
git commit -m "AELP-75 Course earnings"
```

```powershell
git push https://AbdulBaqi2281@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par Abdul Baqi ka naam hai.
