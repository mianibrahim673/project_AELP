# AELP-15: Password reset

**Story:** User apna password bhool jaye to email ke code se naya password bana sake.
**Assignee:** Abdul Baqi

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## User kya karta hai

1. Login page par "Forgot password?" dabata hai.
2. `/forgot-password` par apni email likhta hai.
3. `/reset-password` par 6 digit ka code aur naya password (do dafa) likhta hai.
4. Password badal jata hai, har device se logout ho jata hai, aur user naye password se login karta hai.

Code 10 minute chalta hai. Naya code ek minute baad mangwa sakte hain.

## Code kahan hai

| Kaam | File |
| --- | --- |
| Email likhne ka page | `web/src/pages/ForgotPassword.jsx` |
| Code aur naya password ka page | `web/src/pages/ResetPassword.jsx` |
| Password ke rules ki live list | `web/src/components/PasswordChecklist.jsx` |
| "Send a new code in 60s" ki ginti | `web/src/lib/useCountdown.js` |
| Code bhejna aur password badalna | `server/src/controllers/passwordController.js` |
| Code banana (AELP-13 wala hi) | `server/src/services/verificationCode.js` |
| Purane sessions band karna | `server/src/middleware/requireAuth.js`, `server/src/services/session.js` |
| Naye fields: `passwordReset`, `sessionVersion` | `server/src/models/User.js` |
| Tests | `server/test/password.test.js` |

## API

| Request | Kaam |
| --- | --- |
| `POST /api/auth/forgot-password` | Email leta hai aur code bhejta hai |
| `POST /api/auth/reset-password` | Email, code aur naya password le kar password badalta hai |

## Yeh aise kyun banaya

- **Email ka account ho ya na ho, jawab ek hi hai.** Is form se koi yeh pata nahi laga sakta ke kis ka account hai.
- **Database mein code nahi, us ka hash hota hai.** Database chori ho jaye to bhi code seedha nahi milta.
- **Ek code par 5 ghalat koshishen.** Us ke baad sahi code bhi nahi chalta, naya mangwana parta hai.
- **Code sirf ek dafa chalta hai.** Password badalte hi woh database se hat jata hai.
- **Kamzor password par koshish kam nahi hoti,** kyunke password code se pehle check hota hai. Rules sign-up wale hi hain.
- **Naya password purane jaisa nahi ho sakta.** Yeh baat sirf sahi code ke baad batate hain. Warna koi bhi is form se kisi ka password andaza laga kar check kar sakta tha. Is ghalti par code zaya nahi hota.
- **Password ki live list sirf madad ke liye hai.** Asli check server par hai (`passwordProblem` in `server/src/validators/auth.js`). Wahan rule badlein to list mein bhi badlein.
- **Har device se logout kaise hota hai:** har user ka ek number hai, `sessionVersion`. Login ke waqt woh JWT mein likha jata hai. Password reset par number barh jata hai, is liye purane JWT match nahi karte aur server mana kar deta hai.
- **Unverified account bhi reset kar sakta hai,** aur us ki email verified ho jati hai. Code usi email par gaya tha, is liye yeh wohi saboot hai jo sign-up ka code deta hai.

## Abhi kya nahi hai

- **Asli email nahi jati.** Code server wale terminal mein aata hai: `[development] Password reset code for ...`. Email service lagne se pehle website online nahi chalani chahiye.
- **Ek account par poore din ke codes ki hadd nahi hai.** Abhi rok yeh hai: ek code par 5 koshishen, ek minute mein ek code, aur ek address se 15 minute mein 20 requests. Online jane se pehle din ki hadd lagana behtar hoga.
- **Login ke andar se password badalna** is story mein nahi hai.
- **Sirf maujooda password se farq dekhte hain.** Us se purane passwords ka record nahi rakhte.

## Figma se farq

Titles, buttons, fields aur password ki list Figma 011, 013 aur 014 ke mutabiq hain. Farq yeh hain:

- **Link ki jagah 6 digit ka code.** Sign-up bhi code se hota hai, is liye dono jagah ek hi tareeqa hai. Button par "Send reset link" ki jagah "Send reset code" hai.
- **014 par code ke khane zyada hain,** aur neeche "Send a new code" aur "Back to log in". Page seedha khola jaye to email ka khana bhi aata hai.
- **Password badalne ke baad ka page** ("Your password is changed") Figma mein nahi hai.

## Chala kar dekhein

Tests:

```powershell
cd D:\project_AELP\server
npm.cmd test
```

Server aur website chal rahe hon to http://localhost:5173/login kholein aur "Forgot password?" dabayein. Code server wale terminal mein dekhein.

## Commit aur push (Abdul Baqi)

Terminal `git` ko na pehchane to pehle yeh chalayein:

```powershell
$env:Path += ";C:\Program Files\Git\cmd;C:\Program Files\nodejs"
```

**1. Dekhein ke commit ka naam Abdul Baqi hai:**

```powershell
cd D:\project_AELP
git config user.name
```

Naam kisi aur ka ho to:

```powershell
git config user.name "Abdul Baqi"
git config user.email "ABDUL_BAQI_KI_GITHUB_EMAIL"
```

**2. Dekhein kya commit hoga.** List mein `.env` ya `node_modules` nahi hona chahiye:

```powershell
git add .
git status
```

**3. Commit aur push karein:**

```powershell
git commit -m "AELP-15 Add password reset"
git push https://AbdulBaqi2281@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par aap ka naam hai.

## Wapas Ibrahim par

AELP-53 aur AELP-83 bhi Abdul Baqi ki hain, is liye un ke liye naam na badlein. Ibrahim ki story shuru karne se pehle:

```powershell
git config user.name "Ibrahim Sajid"
git config user.email "IBRAHIM_KI_GITHUB_EMAIL"
git fetch
```
