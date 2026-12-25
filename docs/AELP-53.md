# AELP-53: Instructor profile

**Story:** As an instructor, I want to create a profile so that students know who teaches them.
**Assignee:** Abdul Baqi

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## User kya karta hai

1. Instructor login kar ke sidebar mein "Settings" kholta hai (`/instructor/settings`).
2. Naam, headline, bio, language aur website likh kar "Save changes" dabata hai. Website zaroori nahi.
3. "Change photo" se JPG ya PNG chunta hai (2 MB tak). Photo foran save ho jati hai.
4. "Preview" se dekhta hai ke students ko profile kaisi nazar aayegi.

## Code kahan hai

| Kaam | File |
| --- | --- |
| Profile page | `web/src/pages/InstructorProfile.jsx` |
| Photo aur "Change photo" (har role ke liye) | `web/src/components/PhotoPicker.jsx`, `Avatar.jsx` |
| Preview | `web/src/components/InstructorCard.jsx`, `Modal.jsx` |
| Profile parhna, save karna, photo save karna | `server/src/controllers/profileController.js` |
| Form ke rules | `server/src/validators/profile.js` |
| Instructor ki details | `server/src/models/InstructorProfile.js` |
| Photo check karna aur chota karna | `server/src/services/photo.js` |
| Files kahan rakhni hain | `server/src/services/storage.js` |
| Role check | `server/src/middleware/requireRole.js` |
| Tests | `server/test/profile.test.js` |

## API

| Request | Kaam |
| --- | --- |
| `GET /api/profile/instructor` | Apni instructor profile |
| `PUT /api/profile/instructor` | Apni instructor profile save karna |
| `PUT /api/profile/photo` | Apni photo save karna, har role ke liye |
| `GET /api/files/...` | Save ki hui photo dikhana |

## Yeh aise kyun banaya

- **Naam aur photo `User` par hain, baqi details `InstructorProfile` par.** Naam aur photo har role ke liye ek hain. Student, client aur freelancer ki profiles inhi ko use karengi, apni details ke liye apna model banayengi.
- **Koi sirf apni profile badal sakta hai.** Server user ki id login ki cookie se leta hai, request se nahi. Is liye kisi aur ki id bhejne ka koi faida nahi.
- **Role, email aur `verified` bhejne se kuch nahi hota.** Server sirf jaane pehchane fields leta hai.
- **Website sirf `http` ya `https` ho sakti hai.** `javascript:` wala link kisi doosre user ke browser mein code chala sakta tha.
- **Photo ka asli content check hota hai,** naam ya type nahi. Koi bhi file ka naam `photo.png` rakh sakta hai. Server file ke pehle bytes dekhta hai, phir `sharp` library se photo dobara banata hai: 512 x 512 JPG.
- **Photo dobara banane se chhupi maloomat nikal jati hai.** Phone ki photo mein aksar woh jagah likhi hoti hai jahan photo li gayi thi.
- **File ka naam random hota hai,** aur nayi photo aane par purani delete ho jati hai.
- **Files ka poora kaam ek hi file mein hai:** `storage.js`. Abhi photos `server/uploads` mein jati hain, jo GitHub par nahi jata. Baad mein Amazon S3 par jana ho to sirf yeh file badlegi.
- **Verified ka nishan sirf asal mein verified profile par aata hai.** Naam badle to nishan hat jata hai, kyunke naya naam dobara check hona chahiye.

## Abhi kya nahi hai

- **Profile verify karne ka tareeqa.** Is sprint mein nahi hai, is liye abhi koi profile verified nahi hogi.
- **Course page.** Preview dikhata hai ke profile kaisi lagegi, lekin students ko course page banne par nazar aayegi.
- **Photo hatana.** Photo badal sakte hain, bilkul hata nahi sakte.
- **Photo ka link jis ke paas ho woh photo dekh sakta hai,** login ke baghair bhi. Naam random hai, is liye andaza nahi lagta.
- **Deploy:** kai hosting services server ka folder har deploy par saaf kar deti hain. Us se pehle photos S3 par le jayein.

## Figma se farq (screen 034)

- **Tabs nahi hain.** "Qualifications and skills" AELP-54 hai (Ibrahim). Sirf ek tab dikhane ka faida nahi tha, dono tabs us story mein aayenge.
- **"Your profile is verified" nazar nahi aata,** kyunke abhi koi profile verified nahi.
- **Sidebar mein sirf Home aur Settings hain.** Baqi pages apni stories mein aayenge.
- **Language ki list** hum ne chuni hai: English, Urdu, English and Urdu. Badalni ho to `server/src/config/languages.js` aur `web/src/config/languages.js` dono mein badlein.

## Chala kar dekhein

Is story mein nayi library `sharp` aayi hai. Jis laptop par code pull karein, wahan pehle `npm.cmd install` chalayein:

```powershell
cd D:\project_AELP\server
npm.cmd install
npm.cmd test
```

Server aur website chal rahe hon to instructor account se login karein aur sidebar mein "Settings" kholein. Aap ka account kisi aur role ka hai to http://localhost:5173/signup par doosri email se instructor account banayein.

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
git commit -m "AELP-53 Add instructor profile"
git push https://AbdulBaqi2281@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par aap ka naam hai.

## Wapas Ibrahim par

Agli story AELP-83 bhi Abdul Baqi ki hai, is liye naam abhi na badlein. Ibrahim ki story shuru karne se pehle:

```powershell
git config user.name "Ibrahim Sajid"
git config user.email "IBRAHIM_KI_GITHUB_EMAIL"
git fetch
```
