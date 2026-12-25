# AELP-83: Client profile

**Story:** As a client, I want to create a profile so that freelancers know who they will work for.
**Assignee:** Abdul Baqi

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## User kya karta hai

1. Client login kar ke sidebar mein "Settings" kholta hai (`/client/settings`).
2. Naam, industry, location aur "About" likhta hai. Company ka naam zaroori nahi.
3. "Change photo" se photo lagata hai. Photo foran save ho jati hai, baqi form "Save changes" se.
4. "Verification" card mein dekhta hai ke us ki email verified hai ya nahi.

## Code kahan hai

| Kaam | File |
| --- | --- |
| Client profile page | `web/src/pages/ClientProfile.jsx` |
| Har profile page ka frame: title, buttons, messages, photo card | `web/src/layouts/ProfilePage.jsx` |
| Profile load aur save karna, har role ke liye | `web/src/lib/useProfile.js` |
| Server par parhna aur save karna | `server/src/controllers/profileController.js` |
| Form ke rules | `server/src/validators/profile.js` |
| Client ki details | `server/src/models/ClientProfile.js` |
| Routes aur role check | `server/src/routes/profile.js` |
| Industry ki list | `server/src/config/industries.js`, `web/src/config/industries.js` |
| Tests | `server/test/profile.test.js` |

## API

| Request | Kaam |
| --- | --- |
| `GET /api/profile/client` | Apni client profile |
| `PUT /api/profile/client` | Apni client profile save karna |
| `PUT /api/profile/photo` | Photo, AELP-53 se |

## Yeh aise kyun banaya

- **Instructor aur client ka common code ek jagah hai.** AELP-53 ka page ab `ProfilePage` aur `useProfile` use karta hai, aur client ka page bhi. Student aur freelancer ki profiles bhi inhi se banengi.
- **Naam aur photo `User` par hain, business ki details `ClientProfile` par.** Ek insaan client bhi ho aur instructor bhi, to naam aur photo ek hi rahenge.
- **Naam yahan badle to instructor ka verified nishan bhi hat jata hai.** Warna koi verified hone ke baad client page se naam badal kar nishan rakh sakta tha.
- **Company ka naam optional hai,** kyunke client akela insaan bhi ho sakta hai.
- **Email ka "Verified" badge asli value se aata hai** (`emailVerified`), jo code likhne par AELP-13 mein set hoti hai. Request mein `emailVerified`, `roles` ya `email` bhejne se kuch nahi badalta.
- **Koi sirf apni profile badal sakta hai.** Server user ki id login ki cookie se leta hai, request se nahi.

## Abhi kya nahi hai

- **CNIC ya passport ka check.** Is sprint mein nahi hai, is liye "Not available yet" likha hai aur upload ka button nahi hai.
- **Rating.** Reviews abhi nahi bane, is liye "No reviews yet" likha hai.
- **Freelancers ko profile dikhana.** Yeh project aur proposal ki stories mein aayega.

## Figma se farq (screen 049)

- "4.8 from 6 freelancers" ki jagah "No reviews yet", kyunke banaya hua number nahi dikhana.
- Identity document par "In review" ki jagah "Not available yet".
- Company name ke neeche likha hai ke yeh optional hai.
- Sidebar mein sirf Home aur Settings hain. Baqi pages apni stories mein aayenge.
- **Industry ki list** hum ne chuni hai. Badalni ho to dono `industries.js` files mein badlein.

## Chala kar dekhein

```powershell
cd D:\project_AELP\server
npm.cmd test
```

Server aur website chal rahe hon to http://localhost:5173/signup par **Client** account banayein, login karein aur sidebar mein "Settings" kholein.

## Commit aur push (Abdul Baqi)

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

**2. Dekhein kya commit hoga.** List mein `.env`, `uploads` ya `node_modules` nahi hona chahiye:

```powershell
git add .
git status
```

**3. Commit aur push karein:**

```powershell
git commit -m "AELP-83 Add client profile"
git push https://AbdulBaqi2281@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par aap ka naam hai.

## Wapas Ibrahim par

Agli story AELP-16 Ibrahim ki hai. Push ho jane ke baad, us story ke commit se pehle, naam wapas badlein:

```powershell
git config user.name "Ibrahim Sajid"
git config user.email "IBRAHIM_KI_GITHUB_EMAIL"
git fetch
```
