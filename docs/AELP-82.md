# AELP-82: Instructor ke hafte ke hours

**Story:** Instructor batata hai ke woh hafte mein kab available hota hai, aur students yeh dekh sakte hain.
**Assignee:** Ibrahim Sajid

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## User kya karta hai

**Instructor**
1. "Settings" mein naya tab **"Weekly hours"** kholta hai.
2. Jis din available hai us ka switch on karta hai, aur "From" aur "To" chunta hai.
3. "Save changes" dabata hai. "Preview" se dekh sakta hai ke students ko kya nazar aayega.

**Student**
Course ke page par instructor ke card mein "Weekly hours (Pakistan time)" dekhta hai. Jo din off hai woh nazar nahi aata.

## Code kahan hai

| Kaam | File |
| --- | --- |
| Hours ka model | `server/src/models/InstructorProfile.js` |
| Check karna | `server/src/validators/profile.js` (`parseInstructorHours`) |
| Save karna | `server/src/controllers/profileController.js` (`saveInstructorHours`) |
| Dino ki list | `server/src/config/weekdays.js` aur `web/src/config/weekdays.js` |
| Instructor ka tab | `web/src/pages/InstructorHours.jsx` |
| Student ko dikhana | `web/src/components/HoursSection.jsx` |
| Tests | `server/test/profile.test.js`, `server/test/catalog.test.js` |

## API

| Request | Kaam |
| --- | --- |
| `PUT /api/profile/instructor/hours` | Poore hafte ke hours save karna |
| `GET /api/profile/instructor` | Profile, ab hours ke sath |
| `GET /api/courses/:id` | Course ka page, ab instructor ke hours ke sath |

## Yeh aise kyun banaya

- **Hours text ki tarah save hain,** jaise `"18:00"`. Yeh har hafte wohi rehte hain, is liye in ki koi tareekh nahi hoti.
- **Waqt Pakistan ka hai,** aur page par likha hua hai, taake doosre mulk ka student ghalat na samjhe.
- **Hours profile ka hissa hain,** kyunke woh instructor ke hain, kisi ek course ke nahi. Ek dafa likhein to har course par aa jate hain.
- **Apna alag request hai,** is liye "About" save karne se hours nahi mitte.

## Abhi kya nahi hai

- Figma mein one-to-one session ki booking aur price bhi hai. Woh is story mein nahi. Student sirf hours parh sakta hai.
- Ek din mein sirf ek waqt, aur raat 12 baje se aage nahi ja sakta.
- Live class hours se bahar bhi rakhi ja sakti hai. Dono ka aapas mein talluq nahi.
- Course ka page bina login ke bhi khulta hai, is liye hours sab ko nazar aate hain.

## Chala kar dekhein

1. Instructor se "Settings", phir "Weekly hours" kholein. Do din on karein aur save karein.
2. Ek din "To" ko "From" se pehle ka waqt dein. Error aana chahiye.
3. Student se is instructor ka koi course kholein aur hours dekhein.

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
git commit -m "AELP-82 Weekly hours of an instructor"
```

```powershell
git push https://mianibrahim673@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par Ibrahim ka naam hai.
