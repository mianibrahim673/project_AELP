# AELP-50: Course ka refund

**Story:** Student khareede hue course ka refund maang sakta hai, aur admin us ka faisla karta hai.
**Assignee:** Ibrahim Sajid

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

Sab paisa demo hai. Koi asli paisa kahin nahi jata.

## User kya karta hai

**Student**
1. "Wallet" mein course ki payment par click karta hai. Receipt khulti hai.
2. "Refund" dabata hai, wajah chunta hai aur "Send request" dabata hai.
3. Jawab "Wallet" mein "Refund requests" ke neeche dekhta hai: Waiting, Refunded ya Refused.

**Admin**
1. "Refunds" mein requests dekhta hai. Jo sab se zyada der se wait kar rahi hai woh pehle hai.
2. Request khol kar "Refund Rs ..." dabata hai, ya wajah likh kar "Refuse" karta hai.

## Rules

| Rule | Matlab |
| --- | --- |
| 7 din | Khareedne ke 7 din ke andar maangna hai |
| 30% se kam | Student ne 30% se kam lessons mukammal kiye hon |
| Ek dafa | Ek course ka refund student sirf ek dafa maang sakta hai |
| Wajah | Student ko wajah chunni hai. Admin ko inkaar ki wajah likhni hai |
| Apni request | Admin apni khud ki request ka faisla nahi kar sakta |

Yeh rules request bhejte waqt server check karta hai. Student request ke baad bhi course dekh sakta hai, is liye admin ko **abhi** ki progress bhi nazar aati hai.

## Refund par kya hota hai

| Kis ka | Kya hota hai |
| --- | --- |
| Student ka wallet | Poori price wapas, history mein "Refund" ki line |
| Student ka course | Band ho jata hai, progress aur class ke reminders hat jate hain |
| Instructor | Us ka hissa (price minus fee) kamai se nikal jata hai |
| Platform | Us ki fee bhi wapas |
| Instructor ki history | Sale ki line rehti hai, aur ek "Refund" ki line aati hai |
| Receipt | Rehti hai, us par "Refunded" likha hota hai |

Misaal: price Rs 2,000 aur fee Rs 200. Student ko Rs 2,000 milte hain. Rs 1,800 instructor se aur Rs 200 platform se.

## Code kahan hai

| Kaam | File |
| --- | --- |
| Rules (7 din, 30%) | `server/src/config/refunds.js` |
| Request ka model | `server/src/models/Refund.js` |
| Check karna, paisa wapas karna | `server/src/services/refund.js` |
| Student aur admin ki API | `server/src/controllers/refundController.js` |
| Instructor ki history | `server/src/controllers/recordController.js` |
| Student ka page | `web/src/pages/StudentRefund.jsx` |
| Admin ke pages | `web/src/pages/AdminRefunds.jsx`, `web/src/pages/AdminRefund.jsx` |
| Tests | `server/test/refund.test.js` |

## API

| Request | Kaam |
| --- | --- |
| `GET /api/student/courses/:id/refund` | Rules, payment aur request ka haal |
| `POST /api/student/courses/:id/refund` | Refund maangna |
| `GET /api/admin/refunds` | Sab requests |
| `GET /api/admin/refunds/:id` | Ek request |
| `POST /api/admin/refunds/:id/approve` | Paisa wapas karna |
| `POST /api/admin/refunds/:id/refuse` | Inkaar, wajah ke sath |

## Yeh aise kyun banaya

- **Sab kuch ek database transaction mein hai.** Paisa wapas ho aur course band na ho, ya us ka ulta, aisa nahi ho sakta.
- **Refund do dafa nahi ho sakta.** Server sirf woh request badalta hai jo abhi "pending" ho. Do admin ek sath click karein to ek ko error milta hai.
- **Payment hat jati hai, lekin us ki copy request mein rehti hai.** Kamai payments ko jama kar ke banti hai, is liye instructor ki kamai khud theek ho jati hai.
- **Instructor ka balance minus mein ja sakta hai,** agar woh paisa pehle nikaal chuka ho. Nayi sales pehle yeh kami poori karti hain, phir woh dobara withdraw kar sakta hai.
- **Wallet ki Rs 100,000 ki limit refund ko nahi rokti,** kyunke yeh student ka apna paisa hai.
- **Dobara khareedna mumkin hai,** lekin dobara refund nahi. Warna koi baar baar khareed kar thora thora course muft dekh leta.

## Abhi kya nahi hai

- Figma mein "Part refund" aur screenshot lagana bhi hai. Yahan sirf poora refund hai, aur screenshot nahi.
- Figma mein "Finance" ka role hai. Is website mein woh kaam admin karta hai.
- Faisle ki email ya notification nahi jati. Student jawab wallet mein dekhta hai.
- Refund ke baad monthly chart mein us mahine ki kamai kam hoti hai jis mein course bika tha.
- "Lessons done" woh hain jo student ne mukammal kiye. Koi video dekh kar "done" na kare to woh nahi ginti.

## Chala kar dekhein

1. Student se ek paid course khareedein, phir receipt se "Refund" karein.
2. Admin se "Refunds" kholein aur paisa wapas karein.
3. Student ka wallet dekhein, aur instructor ki "Earnings" aur "Payment history".

```powershell
cd D:\project_AELP\server
```

```powershell
npm.cmd test
```

## Commit aur push (Ibrahim)

Pichli story bhi Ibrahim ki thi, is liye naam badalne ki zaroorat nahi.

**1. Naam check karein.** Jawab `Ibrahim Sajid` hona chahiye:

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
git commit -m "AELP-50 Refund of a course"
```

```powershell
git push https://mianibrahim673@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par Ibrahim ka naam hai.
