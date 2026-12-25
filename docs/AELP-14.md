# AELP-14: Secure student login

**Story:** As a student, I want to log in securely so that I can use my account.
**Assignee:** Abdul Baqi

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## User kya karta hai

1. `/login` par email aur password likhta hai. "Remember me" chune to 30 din tak login rehta hai.
2. Ek role ho to seedha us ke dashboard par jata hai, jaise `/student`.
3. Kai roles hon to `/login/role` par ek role chunta hai. "Remember my choice" se agli dafa yeh page nahi aata.
4. Email verified na ho to `/verify-email` par jata hai aur wahan se naya code mangwa sakta hai.
5. "Log out" se session khatam ho jata hai.

Login ke baghair koi dashboard khole to pehle login page aata hai.

## Code kahan hai

| Kaam | File |
| --- | --- |
| Login page | `web/src/pages/Login.jsx` |
| Role chunne ka page | `web/src/pages/ChooseRole.jsx` |
| Dashboard ka pehla page | `web/src/pages/RoleHome.jsx` |
| Kaun login hai (poori website ke liye) | `web/src/context/AuthContext.jsx` |
| Login ke baghair rokna | `web/src/components/ProtectedRoute.jsx` |
| Login ke baad kahan jana hai | `web/src/lib/landing.js` |
| Login, logout aur "main kaun hoon" | `server/src/controllers/sessionController.js` |
| Cookie aur JWT | `server/src/services/session.js` |
| Server par login check | `server/src/middleware/requireAuth.js` |
| Tests | `server/test/login.test.js` |

## API

| Request | Kaam |
| --- | --- |
| `POST /api/auth/login` | Password check karta hai aur session shuru karta hai |
| `POST /api/auth/logout` | Browser se session ki cookie hatata hai |
| `GET /api/auth/me` | Batata hai kaun login hai |

## Yeh aise kyun banaya

- **JWT kya hai:** ek sarkari mohar wale card jaisa. Us mein user ki id hoti hai, aur server ki `JWT_SECRET` se bani mohar. Koi id badle to mohar match nahi karti aur server mana kar deta hai.
- **JWT httpOnly cookie mein hai,** localStorage mein nahi. JavaScript is cookie ko parh nahi sakti, is liye page mein koi bura script aa bhi jaye to session chura nahi sakta.
- **SameSite=Lax:** koi doosri website user ki taraf se chupke se form nahi bhej sakti.
- **Ghalat email aur ghalat password ka jawab ek jaisa hai,** aur dono mein waqt bhi taqreeban barabar lagta hai. Is se koi yeh pata nahi laga sakta ke kis email ka account hai.
- **"Email verified nahi" sirf sahi password par** batate hain, usi wajah se.
- **Server har request par user ko database mein dekhta hai.** Account delete ho ya role badle to asar foran hota hai.
- **`JWT_SECRET` khali, kamzor ya example wali ho to login band rehta hai.** Warna koi bhi jaali session bana sakta tha.
- **Asli rok server par hai.** `ProtectedRoute` sirf sahi page dikhane ke liye hai. Aage ki har private API par `requireAuth` lagana zaroori hai.

## Abhi kya nahi hai

- **"Forgot password?" link** design mein hai, lekin abhi nahi lagaya. Woh AELP-15 hai.
- **Dashboards sada hain.** Har role ka poora dashboard apni story mein banega.
- **Logout sirf us browser ki cookie hatata hai.** Koi cookie pehle copy kar chuka ho to woh apni muddat (1 ya 30 din) tak chal sakti hai.
- **Deploy karte waqt** website aur server ek hi domain par hone chahiye (jaise `app.site.com` aur `api.site.com`), warna browser login ki cookie nahi bhejega.

## Chala kar dekhein

Tests:

```powershell
cd D:\project_AELP\server
npm.cmd install
npm.cmd test
```

Website, do terminals mein:

```powershell
cd D:\project_AELP\server
npm.cmd run dev
```

```powershell
cd D:\project_AELP\web
npm.cmd run dev
```

Phir http://localhost:5173/login kholein. `localhost` hi likhein, `127.0.0.1` nahi, warna login nahi chalega.

## Commit aur push (Abdul Baqi)

**1. Dekhein ke commit ka naam Abdul Baqi hai:**

```powershell
cd D:\project_AELP
git config user.name
```

Naam kisi aur ka ho to pehle yeh chalayein:

```powershell
git config user.name "Abdul Baqi"
git config user.email "APNI_GITHUB_EMAIL"
```

**2. Dekhein kya commit hoga.** List mein `.env` ya `node_modules` nahi hona chahiye:

```powershell
git add .
git status
```

**3. Commit aur push karein:**

```powershell
git commit -m "AELP-14 Add secure login"
git push https://AbdulBaqi2281@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par aap ka naam hai.

## Wapas Ibrahim par

Ibrahim ki story shuru karne se pehle:

```powershell
git config user.name "Ibrahim Sajid"
git config user.email "IBRAHIM_KI_GITHUB_EMAIL"
git fetch
```

Agli story bhi Abdul Baqi ki ho to naam badalne ki zaroorat nahi.
