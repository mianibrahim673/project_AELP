# AELP-22: Paid course khareedna

**Story:** As a student, I want to buy a paid course so that I can access its material.
**Assignee:** Ibrahim Sajid

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

**Yeh sirf demo payment hai.** Paisa AELP-49 ke demo wallet se katta hai. Checkout aur receipt dono par yeh likha hua hai.

## User kya karta hai

1. Paid course ke page par "Enroll now" dabata hai. "Checkout" khulta hai: wallet ka balance, course aur total.
2. Paisa kam ho to page batata hai ke kitna aur chahiye. "Add demo money" ke baad wapas isi checkout par aata hai.
3. "Pay Rs 3,500" dabata hai. Receipt khulti hai, aur "Start learning" se course.
4. Wallet ki history mein course ke naam par click karne se receipt dobara khulti hai.

## Payment mein kya hota hai

Yeh sab ek hi database transaction mein hota hai. Ya sab hota hai, ya kuch bhi nahi:

1. Wallet se price katti hai
2. Student course mein enroll hota hai
3. `Payment` banti hai: price aur platform ki fee ke sath
4. Wallet ki history mein line aati hai
5. Course wishlist se hat jata hai

## Code kahan hai

| Kaam | File |
| --- | --- |
| Khareedna | `server/src/services/purchase.js` |
| Payment ka record | `server/src/models/Payment.js` |
| API | `server/src/controllers/paymentController.js` |
| Checkout aur receipt | `web/src/pages/StudentCheckout.jsx`, `StudentReceipt.jsx` |
| Tests | `server/test/purchase.test.js` |

Kharidne ke baad videos aur files AELP-21 wale page par hi khulti hain.

## API

Sab ke liye login aur student ka role zaroori hai.

| Request | Kaam |
| --- | --- |
| `POST /api/student/courses/:id/buy` | Course khareedna |
| `GET /api/student/courses/:id/receipt` | Apni receipt |

## Yeh aise kyun banaya

- **Double click ya do tabs se paisa ek hi dafa katta hai.** Server pehle dekhta hai ke student enrolled to nahi, aur database mein unique index bhi hai.
- **Balance 0 se neeche nahi ja sakta.** Query sirf woh wallet dhoondti hai jis mein itna paisa ho.
- **Price server database se parhta hai.** Website sirf woh price bhejti hai jo student ne dekhi. Dono alag hon to payment ruk jati hai aur nayi price dikhti hai.
- **Payment mein us waqt ki price aur fee save hoti hai.** Baad mein price badle to purani receipt nahi badalti.
- **Fee 10% hai,** jo sirf misaal hai (`PRICE_RULES`). Instructor ko baqi raqam AELP-75 mein nazar aayegi.

## Abhi kya nahi hai

- Refund nahi hai. Checkout par likha hai ke demo payment wapas nahi hoti.
- Figma mein card ka form aur "Discount" bhi hain. Card is liye nahi ke hum card number nahi lete, aur discount ka koi feature nahi.

## Chala kar dekhein

1. Ek course publish karein jis ki price Rs 3,500 ho.
2. Student se "Enroll now" dabayein. Wallet khaali ho to "Add demo money" se paisa daalein.
3. "Pay Rs 3,500" dabayein, phir wallet mein balance aur history dekhein.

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
git commit -m "AELP-22 Buy a paid course"
```

```powershell
git push https://mianibrahim673@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par Ibrahim ka naam hai.
