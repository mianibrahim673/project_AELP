# AELP-77: Paisa nikalne ki request

**Story:** As an instructor, I want to request a withdrawal of my available balance.
**Assignee:** Ibrahim Sajid

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

**Yeh sirf demo hai.** Koi asal paisa kisi bank mein nahi jata, aur page par yeh likha hua hai.

## User kya karta hai

1. Instructor "Earnings" par "Withdraw" dabata hai.
2. Raqam likhta hai (kam se kam Rs 1,000), "Bank account" ya "Mobile wallet" chunta hai, aur account ke **sirf aakhri 4 digits** deta hai.
3. "Request withdrawal" dabata hai. Raqam foran "Available" se nikal kar "Pending" mein chali jati hai.
4. Taqreeban 2 minute baad status khud "Completed" ho jata hai.

## Hisaab

| Cheez | Matlab |
| --- | --- |
| Total earned | Saari kamai, fee ke baad (AELP-75) |
| Available | Total earned minus jo ab tak nikala |
| Pending | Jo raqam abhi raaste mein hai |

## Code kahan hai

| Kaam | File |
| --- | --- |
| Minimum raqam aur 2 minute | `server/src/config/withdrawals.js` |
| Balance aur nikalna | `server/src/services/withdrawal.js` |
| Records | `server/src/models/Withdrawal.js`, `InstructorBalance.js` |
| API | `server/src/controllers/withdrawalController.js` |
| Page | `web/src/pages/InstructorWithdraw.jsx` |
| Tests | `server/test/withdrawal.test.js` |

## API

Login aur instructor ka role zaroori hai.

| Request | Kaam |
| --- | --- |
| `GET /api/instructor/earnings/withdrawals` | Balance aur aakhri 5 withdrawals |
| `POST /api/instructor/earnings/withdrawals` | Nayi request |

## Yeh aise kyun banaya

- **Do requests ek sath aayen to bhi balance se zyada nahi nikalta.** Har withdrawal `InstructorBalance` ka ek hi document badalti hai. Is liye MongoDB doosri request ko pehli ke baad dobara chalata hai, naye hisaab ke sath.
- **Double click se paisa ek hi dafa nikalta hai,** `requestId` ki wajah se (jaise AELP-49 mein).
- **Poora account number kabhi nahi maangte aur na save karte hain.** Server 4 digits se zyada qabool nahi karta.
- **"Completed" ke liye koi timer nahi chalta.** Record mein `completedAt` ka waqt hota hai, aur status usi se nikalta hai. Server band ho kar dobara chale to bhi sahi rehta hai.

## Abhi kya nahi hai

- "Failed" status nahi hai, kyunke demo mein koi withdrawal fail nahi hoti.
- Nikalne ki koi fee nahi. Figma mein Rs 50 ki misaal hai, magar kisi ne yeh fee tay nahi ki.
- Poori history aur filters AELP-76 mein aayenge.

## Chala kar dekhein

1. Student se ek paid course khareedein, phir us ke instructor se login karein.
2. "Earnings", phir "Withdraw" kholein aur Rs 1,000 nikaalein.
3. 2 minute baad status "Completed" dekhein.

```powershell
cd D:\project_AELP\server
```

```powershell
npm.cmd test
```

## Commit aur push (Ibrahim)

**1. Naam badlein.** Pichli story Abdul Baqi ki thi:

```powershell
cd D:\project_AELP
```

```powershell
git config user.name "Ibrahim Sajid"
```

```powershell
git config user.email "IBRAHIM_KI_GITHUB_EMAIL"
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
git commit -m "AELP-77 Request a withdrawal"
```

```powershell
git push https://mianibrahim673@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par Ibrahim ka naam hai.
