# AELP-54: Instructor qualifications and skills

**Story:** As an instructor, I want to add my qualifications and skills so that students trust me.
**Assignee:** Ibrahim Sajid

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## User kya karta hai

1. Instructor "Settings" mein "Qualifications and skills" tab kholta hai (`/instructor/settings/qualifications`).
2. Qualifications, experience aur skills add, edit ya remove karta hai, phir "Save changes" dabata hai.
3. Save ki hui qualification chun kar us ka certificate upload karta hai (PDF ya JPG, 5 MB tak). File foran save hoti hai.
4. "Preview" se dekhta hai ke students ko kya nazar aayega.

## Code kahan hai

| Kaam | File |
| --- | --- |
| Dono tabs aur preview | `web/src/pages/InstructorProfile.jsx` |
| Qualifications tab | `web/src/pages/InstructorBackground.jsx` |
| List mein add, edit, remove | `web/src/components/ItemsCard.jsx` |
| Certificate upload | `web/src/components/ProofUpload.jsx`, `web/src/lib/useUpload.js` |
| Tabs | `web/src/components/Tabs.jsx` |
| Lists save karna | `server/src/controllers/profileController.js` |
| Certificate save karna, dikhana, delete karna | `server/src/controllers/proofController.js` |
| Certificate ka content check | `server/src/services/proof.js` |
| Public aur private files | `server/src/services/storage.js` |
| Form ke rules | `server/src/validators/profile.js` |
| Database | `server/src/models/InstructorProfile.js`, `Proof.js` |
| Tests | `server/test/profile.test.js` |

## API

| Request | Kaam |
| --- | --- |
| `GET /api/profile/instructor` | Poori instructor profile, lists ke sath |
| `PUT /api/profile/instructor/background` | Qualifications, experience aur skills save karna |
| `PUT /api/profile/instructor/qualifications/:id/proof` | Certificate upload ya replace karna |
| `GET /api/profile/instructor/qualifications/:id/proof` | Apna certificate download karna |
| `DELETE /api/profile/instructor/qualifications/:id/proof` | Certificate delete karna |

## Yeh aise kyun banaya

- **Certificate private hai.** Us mein roll number ya CNIC ho sakta hai. Is liye woh photos wale folder mein nahi, alag folder `server/uploads-private` mein jata hai, jis ka koi public link nahi.
- **Server har download par check karta hai** ke file isi user ki hai. Kisi aur ko "not found" milta hai, taake yeh bhi pata na chale ke file maujood hai.
- **Certificate `Proof` model mein alag hai.** List save karte waqt us se koi upload ki hui file ka record mit nahi sakta.
- **Asli content check hota hai.** PDF ki shuruat aur aakhir dekhi jati hai. JPG `sharp` se dobara banti hai, is liye photo ki jagah jaisi chhupi maloomat nikal jati hai. File ka naam random hota hai.
- **File download hoti hai, page ki tarah nahi khulti,** aur browser us ki copy nahi rakhta.
- **Qualification remove karein to us ka certificate bhi delete hota hai,** save karne par.
- **Badge kabhi "Verified" nahi kehta.** Abhi koi certificate check nahi karta, is liye sirf "Not verified" ya "Proof added" aata hai.
- **Years ka check:** 1950 se abhi tak, aakhri saal pehle saal se pehle nahi ho sakta. Abhi bhi kaam jari ho to "present" aata hai.
- **Teeno lists bhejna zaroori hai.** Koi list bhejna bhool jaye to server mana kar deta hai, warna khali samajh kar purana data delete ho jata.
- **Tab badalne se likha hua gum nahi hota,** jab tak page band ya refresh na karein.

## Abhi kya nahi hai

- **Certificate ki verification.** Admin ki story mein aayegi. Admin abhi certificate dekh bhi nahi sakta.
- **PDF ke andar ka virus scan.** File sirf us ka malik download kar sakta hai, is liye doosron ko khatra nahi. Admin ko dikhane se pehle scan lagana chahiye.
- **Course page.** Students ko yeh sab wahan nazar aayega. Abhi sirf preview hai.

## Figma se farq (screen 035)

- "Verified" aur "In review" ki jagah "Not verified" ya "Proof added".
- "Upload proof" mein qualification chunne ki list hai, taake pata ho ke file kis ki hai.
- Qualification ke sath bhi "Edit" hai. "Remove" edit wali window mein hai.
- Skills ke tags field ke neeche aate hain.

## Chala kar dekhein

```powershell
cd D:\project_AELP\server
npm.cmd test
```

Server aur website chal rahe hon to instructor account se login karein aur "Settings" mein "Qualifications and skills" kholein.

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

**2. Dekhein kya commit hoga.** List mein `.env`, `uploads`, `uploads-private` ya `node_modules` nahi hona chahiye:

```powershell
git add .
git status
```

**3. Commit aur push karein:**

```powershell
git commit -m "AELP-54 Add instructor qualifications and skills"
git push https://mianibrahim673@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par aap ka naam hai.

Agli story AELP-107 bhi Ibrahim ki hai, is liye naam na badlein.
