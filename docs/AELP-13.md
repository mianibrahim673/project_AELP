# AELP-13: Student account registration

**Story:** As a student, I want to create an account so that I can access the platform.
**Assignee:** Abdul Baqi

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## User kya karta hai

1. `/signup` par apna role chunta hai: Student, Freelancer, Client ya Instructor.
2. `/signup/student` par naam, email aur password likhta hai aur terms accept karta hai.
3. `/verify-email` par 6 digit ka code likhta hai. Code sahi ho to email verified ho jati hai.

Charon roles ka form ek hi hai, sirf role ki value badalti hai. "Main interest" sirf student ko nazar aata hai.

## Code kahan hai

| Kaam | File |
| --- | --- |
| Role chunne ka page | `web/src/pages/SignupRole.jsx` |
| Sign-up form | `web/src/pages/SignupForm.jsx` |
| Code wala page | `web/src/pages/VerifyEmail.jsx` |
| Left side ka panel | `web/src/layouts/AuthLayout.jsx` |
| API ke raste (routes) | `server/src/routes/auth.js` |
| Asal logic | `server/src/controllers/authController.js` |
| Form ki checking | `server/src/validators/auth.js` |
| Database ka model | `server/src/models/User.js` |
| Code banana | `server/src/services/verificationCode.js` |
| Email bhejna | `server/src/services/mailer.js` |
| Tests | `server/test/auth.test.js` |

## API

| Request | Kaam |
| --- | --- |
| `POST /api/auth/register` | Naya account banata hai aur code bhejta hai |
| `POST /api/auth/verify-email` | Code check karta hai |
| `POST /api/auth/resend-code` | Naya code bhejta hai |

## Yeh aise kyun banaya

- **Password hash hota hai (bcrypt).** Database mein asli password kabhi save nahi hota. Database leak ho jaye tab bhi password seedha nazar nahi aata.
- **Checking server par hoti hai.** Browser ki checking koi bhi bypass kar sakta hai, is liye server har cheez dobara check karta hai.
- **Admin role sign-up se nahi ban sakta.** Server sirf 4 roles accept karta hai. `roles` ya `emailVerified` khud bhejne ka koi asar nahi hota.
- **Roles array mein hain,** kyun ke baad mein ek account ke kai profiles ho sakte hain.
- **Code bhi hash ho kar save hota hai.** Code 10 minute chalta hai aur 5 ghalat koshishon ke baad bekaar ho jata hai.
- **Naya code ek minute mein sirf ek dafa** jata hai, aur har address 15 minute mein har route par 20 requests bhej sakta hai.
- **Code page ka jawab hamesha ek jaisa hota hai,** taake koi yeh pata na laga sake ke kis email ka account hai. Sign-up form alag hai: wahan "email already exists" batana parta hai.

## Abhi kya nahi hai

- **Asli email nahi jati.** Development mein code server ke terminal mein print hota hai. Baad mein email service sirf `mailer.js` mein lagegi.
- **Login nahi hai.** Woh AELP-14 hai, is liye design ka "Already have an account? Log in" link abhi nahi lagaya.
- **Terms aur privacy policy ke pages** abhi nahi bane.

## Chala kar dekhein

Tests ko asli database nahi chahiye. Pehli dafa test ka MongoDB download hota hai (taqreeban 620 MB):

```powershell
cd D:\project_AELP\server
npm.cmd install
npm.cmd test
```

Website chalane ke liye MongoDB chahiye (Atlas ya local). `server/.env.example` ki copy `server/.env` naam se aur `web/.env.example` ki copy `web/.env` naam se banayein, phir `server/.env` mein `MONGO_URI` likhein. `NODE_ENV=development` rehne dein, warna code print nahi hoga.

Ek terminal mein:

```powershell
cd D:\project_AELP\server
npm.cmd run dev
```

Doosre terminal mein:

```powershell
cd D:\project_AELP\web
npm.cmd install
npm.cmd run dev
```

Phir http://localhost:5173/signup kholein. Code server wale terminal mein nazar aayega.

## Commit aur push (Abdul Baqi)

Shuru karne se pehle:

- Ibrahim ka "Set up project" commit GitHub par ja chuka ho.
- Aap ne `project_AELP` ka collaborator invite accept kar liya ho.

**1. Apna naam aur email set karein.** Email wohi ho jo aap ke GitHub account par hai:

```powershell
cd D:\project_AELP
git config user.name "Abdul Baqi"
git config user.email "APNI_GITHUB_EMAIL"
```

**2. Dekhein kya commit hoga.** List mein `.env` ya `node_modules` nahi hona chahiye:

```powershell
git add .
git status
```

**3. Commit karein:**

```powershell
git commit -m "AELP-13 Add account registration"
```

**4. Apne GitHub account se push karein:**

```powershell
git push https://AbdulBaqi2281@github.com/mianibrahim673/project_AELP.git main
```

Pehli dafa browser khulega. Us mein **apne** account (`AbdulBaqi2281`) se sign in karein. Browser mein Ibrahim ka account khula ho to pehle wahan se sign out karein.

**5. GitHub par check karein** ke commit par aap ka naam hai.

## Wapas Ibrahim par

Commit ka naam aur email folder mein save rehte hain, is liye kaam ke baad wapas badalna zaroori hai:

```powershell
git config user.name "Ibrahim Sajid"
git config user.email "IBRAHIM_KI_GITHUB_EMAIL"
git fetch
```

GitHub login badalne ki zaroorat nahi. Is repo ka aam `git push` Ibrahim ke account se hota hai, aur upar wala lamba link Abdul Baqi ke account se. Dono logins Windows mein alag save hote hain.
