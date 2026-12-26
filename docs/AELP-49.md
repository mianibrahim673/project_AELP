# AELP-49: Student wallet aur transaction history

**Story:** As a student, I want a wallet with a transaction history so that I can see my balance and every payment.
**Assignee:** Ibrahim Sajid

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

**Yeh sirf demo paisa hai.** Koi bank ya payment gateway nahi juda, aur website kabhi card number nahi maangti. Yeh baat wallet aur "Add money" ke pages par likhi hui hai.

## User kya karta hai

1. Student ke menu mein "Wallet" hai. Us mein balance aur aakhri 4 transactions nazar aati hain.
2. "Add money" se demo paisa daalte hain: Rs 1,000, 2,500, 5,000, 10,000 ya apni raqam.
3. "See all transactions" par poori history hai. Ise tareekh aur type se filter kar sakte hain.

## Limits

| Cheez | Limit |
| --- | --- |
| Ek dafa mein | Rs 100 se Rs 10,000 |
| Wallet mein zyada se zyada | Rs 100,000 (sab se mehnge course ki price) |

Yeh limits `server/src/config/wallet.js` mein hain.

## Code kahan hai

| Kaam | File |
| --- | --- |
| Balance | `server/src/models/Wallet.js` |
| History ki har line | `server/src/models/Transaction.js` |
| Paisa daalna | `server/src/services/wallet.js` |
| API | `server/src/controllers/walletController.js` |
| Pages | `web/src/pages/StudentWallet.jsx`, `StudentAddMoney.jsx`, `StudentTransactions.jsx` |
| Tests | `server/test/wallet.test.js` |

## API

Sab ke liye login aur student ka role zaroori hai.

| Request | Kaam |
| --- | --- |
| `GET /api/student/wallet` | Balance, aakhri 4 transactions, limits |
| `POST /api/student/wallet/deposits` | Demo paisa daalna |
| `GET /api/student/wallet/transactions?from=&to=&type=&page=` | History, ek page mein 20 |

## Yeh aise kyun banaya

- **Balance aur history ek sath save hoti hain.** Is ke liye MongoDB ki *transaction* hai: ya dono kaam hote hain, ya koi bhi nahi. Beech mein server band ho jaye to bhi hisaab sahi rehta hai.
- **Double click se paisa do dafa nahi aata.** Page har request ke sath ek random `requestId` bhejta hai. Wohi id dobara aaye to server kuch nahi karta.
- **Limit database ki query ke andar check hoti hai.** Pehle parh kar phir likhne se do requests ek sath limit paar kar sakti thin.
- **History ki line kabhi badalti ya delete nahi hoti,** jaise bank statement.
- **Paisa poore rupees mein hai,** taake point wali raqam se hisaab mein farq na aaye.
- **Ek account ka ek hi wallet hai,** chahe us ke kai roles hon.

MongoDB ki transactions *replica set* par chalti hain. Atlas hamesha replica set hota hai. Tests bhi is liye `MongoMemoryReplSet` chalate hain.

## Abhi kya nahi hai

- Wallet se course khareedna AELP-22 mein aayega.
- Figma mein card, "Pending", "Held in escrow", "Credit points" aur "Monthly limit" bhi hain. Yeh nahi banaye, kyunke in ke peeche abhi koi kaam nahi.
- Status hamesha "Completed" hai, kyunke demo paisa foran aata hai.

## Chala kar dekhein

1. Student account se "Wallet", phir "Add money" kholein aur Rs 5,000 daalein.
2. "See all transactions" mein line dekhein aur "To" mein koi purani tareekh chunein. "Nothing found" aana chahiye.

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
git commit -m "AELP-49 Student wallet and transaction history"
```

```powershell
git push https://mianibrahim673@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par Ibrahim ka naam hai.
