# AELP-16: Student profile

**Story:** As a student, I want to create a profile so that instructors and exchange partners know me.
**Assignee:** Ibrahim Sajid

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## User kya karta hai

1. Student login kar ke sidebar mein "Settings" kholta hai (`/student/settings`).
2. Naam, city, education aur "About me" likhta hai. Sirf naam zaroori hai, baqi baad mein bhi bhar sakta hai.
3. "Edit skills" se "I can teach" aur "I want to learn" mein skills add ya remove karta hai.
4. "Save changes" dabata hai. Photo alag se foran save hoti hai.
5. Photo ke neeche dekhta hai ke profile kitni mukammal hai.

## Code kahan hai

| Kaam | File |
| --- | --- |
| Student profile page aur progress | `web/src/pages/StudentProfile.jsx` |
| Skills add aur remove karna, har role ke liye | `web/src/components/TagEditor.jsx`, `TagList.jsx` |
| Skills ke rules | `server/src/utils/tags.js`, `web/src/lib/tags.js` |
| Har profile page ka frame, load aur save | `web/src/layouts/ProfilePage.jsx`, `web/src/lib/useProfile.js` |
| Server par parhna aur save karna | `server/src/controllers/profileController.js` |
| Form ke rules | `server/src/validators/profile.js` |
| Student ki details | `server/src/models/StudentProfile.js` |
| Tests | `server/test/profile.test.js` |

## API

| Request | Kaam |
| --- | --- |
| `GET /api/profile/student` | Apni student profile |
| `PUT /api/profile/student` | Apni student profile save karna |
| `PUT /api/profile/photo` | Photo, AELP-53 se |

## Yeh aise kyun banaya

- **Naam aur photo `User` par hain, student ki details `StudentProfile` par.** Instructor aur client ki profiles bhi isi tarah bani hain, is liye page ka frame aur save ka code naya nahi likhna para.
- **Progress saat cheezon se banti hai:** naam, photo, city, education, about, teach skills aur learn skills. Har bhari hui cheez barabar ginti hai, aur sirf save ki hui cheez ginti hai. Is liye 7 mein se 5 bhari hon to 71% aata hai.
- **Skills ke rules:** har list mein 10 tak, har skill 2 se 40 characters. "React" aur "react" ek hi skill hain. Browser foran batata hai, lekin asal check server karta hai, kyunke browser ka check koi bhi hata sakta hai.
- **Sign-up wali interest sirf suggestion hai.** Student ne sign-up par "Web development" likha ho to "I want to learn" ke neeche use add karne ka button aata hai. Khud se add ya save nahi hoti.
- **Likhi hui skill gum nahi hoti.** Skill likh kar Enter dabaye baghair "Save changes" dabayein to bhi woh add ho jati hai.
- **Email sirf nazar aati hai, badalti nahi.** Request mein `email` ya `roles` bhejne se kuch nahi badalta.
- **Koi sirf apni profile badal sakta hai.** Server user ki id login ki cookie se leta hai, request se nahi.

## Abhi kya nahi hai

- **Doosron ko profile dikhana.** Instructors aur exchange partners ko yeh profile apni stories mein nazar aayegi.
- **Skill exchange ka match.** Abhi skills sirf save hoti hain.
- **Email badalna.** Is ke liye nayi email ko dobara verify karna parega.

## Figma se farq (screen 016)

- Progress asli hai, is liye "80%" ki jagah 14, 29, 43, 57, 71, 86 ya 100 aata hai.
- "Edit skills" usi card mein editor kholta hai. Skills bhi upar wale "Save changes" se save hoti hain.
- Email ke neeche likha hai ke yahan nahi badal sakti.
- Sidebar mein sirf Home aur Settings hain. Baqi pages apni stories mein aayenge.

## Chala kar dekhein

```powershell
cd D:\project_AELP\server
npm.cmd test
```

Server aur website chal rahe hon to http://localhost:5173/signup par **Student** account banayein, login karein aur sidebar mein "Settings" kholein.

## Commit aur push (Ibrahim)

**1. Naam aur email apni rakhein:**

```powershell
cd D:\project_AELP
git config user.name "Ibrahim Sajid"
git config user.email "IBRAHIM_KI_GITHUB_EMAIL"
git config user.name
```

Aakhri line par `Ibrahim Sajid` aana chahiye.

**2. Dekhein kya commit hoga.** List mein `.env`, `uploads` ya `node_modules` nahi hona chahiye:

```powershell
git add .
git status
```

**3. Commit aur push karein.** Link mein apna username hai, taake Abdul Baqi ka login use na ho:

```powershell
git commit -m "AELP-16 Add student profile"
git push https://mianibrahim673@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par aap ka naam hai.

Agli story AELP-54 bhi Ibrahim ki hai, is liye naam na badlein.
