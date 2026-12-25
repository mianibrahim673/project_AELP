# AELP-107: Freelancer profile

**Story:** As a freelancer, I want to create a profile so that clients can find and hire me.
**Assignee:** Ibrahim Sajid

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## User kya karta hai

1. Freelancer login kar ke sidebar mein "Settings" kholta hai (`/freelancer/settings`).
2. Naam, professional title, overview, hourly rate, availability, city aur languages bharta hai. Sab zaroori hain.
3. "Save changes" dabata hai. Photo alag se foran save hoti hai.
4. "Preview" se dekhta hai ke clients ko profile kaisi nazar aayegi.

## Code kahan hai

| Kaam | File |
| --- | --- |
| Freelancer profile page | `web/src/pages/FreelancerProfile.jsx` |
| Preview | `web/src/components/FreelancerCard.jsx` |
| "Rs 2,000" likhna | `web/src/lib/format.js` |
| Rate ki limits aur availability ki list | `server/src/config/freelancing.js`, `web/src/config/freelancing.js` |
| Server par parhna aur save karna | `server/src/controllers/profileController.js` |
| Form ke rules | `server/src/validators/profile.js` |
| Freelancer ki details | `server/src/models/FreelancerProfile.js` |
| Tests | `server/test/profile.test.js` |

Page ka frame, load, save aur photo pehle ki stories se aate hain: `ProfilePage.jsx`, `useProfile.js`, `PhotoPicker.jsx`.

## API

| Request | Kaam |
| --- | --- |
| `GET /api/profile/freelancer` | Apni freelancer profile |
| `PUT /api/profile/freelancer` | Apni freelancer profile save karna |
| `PUT /api/profile/photo` | Photo, AELP-53 se |

## Yeh aise kyun banaya

- **Hourly rate number hai, text nahi.** Database mein `2000` save hota hai, aur website par "Rs 2,000" likha aata hai. Number hone se baad mein clients price ke hisab se search kar sakenge.
- **Rate poore rupees mein, 100 se 50,000 tak.** Server text `"2000"`, `2000.5` aur `-5` sab mana karta hai. Limits badalni hon to dono `freelancing.js` files mein badlein.
- **Availability ki fixed list hai,** taake clients us par filter laga saken.
- **Languages ki wohi list hai jo instructor ki profile mein hai.**
- **Preview mein email nahi aati.** Server freelancer profile ke sath email bhejta hi nahi.
- **"Identity not verified" sab ke liye ek jaisa hai,** kyunke identity check karne ka tareeqa abhi nahi bana. Client ke preview mein is ka zikr nahi hota.
- **Koi sirf apni profile badal sakta hai.** Server user ki id login ki cookie se leta hai, request se nahi.

## Abhi kya nahi hai

- **Skills aur portfolio.** Yeh AELP-108 hai, tabs usi story mein aayenge.
- **Identity check.** Is sprint mein nahi hai.
- **Clients ki search.** Abhi sirf preview hai.

## Figma se farq (screen 062)

- Tabs abhi nahi hain, AELP-108 mein aayenge.
- "Identity verified" ki jagah "Identity not verified".
- Rate ka field sirf number leta hai. "Rs 2,000 an hour" us ke neeche likha aata hai.
- Sidebar mein sirf Home aur Settings hain. Baqi pages apni stories mein aayenge.

## Chala kar dekhein

```powershell
cd D:\project_AELP\server
npm.cmd test
```

Server aur website chal rahe hon to freelancer account se login karein aur sidebar mein "Settings" kholein.

## Commit aur push (Ibrahim)

**1. Naam check karein.** `Ibrahim Sajid` aana chahiye:

```powershell
cd D:\project_AELP
git config user.name
```

Naam kisi aur ka ho to:

```powershell
git config user.name "Ibrahim Sajid"
git config user.email "IBRAHIM_KI_GITHUB_EMAIL"
```

**2. Dekhein kya commit hoga.** List mein `.env`, `uploads` ya `node_modules` nahi hona chahiye:

```powershell
git add .
git status
```

**3. Commit aur push karein:**

```powershell
git commit -m "AELP-107 Add freelancer profile"
git push https://mianibrahim673@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par aap ka naam hai.

Agli story AELP-108 bhi Ibrahim ki hai, is liye naam na badlein.
