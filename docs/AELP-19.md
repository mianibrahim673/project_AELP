# AELP-19: Course ki details dekhna

**Story:** As a student, I want to view course details before enrolling so that I can decide if the course is right for me.
**Assignee:** Ibrahim Sajid

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## User kya karta hai

1. "Courses" mein kisi card par click karta hai.
2. Page par yeh sab parhta hai:
   - category, level, title, description aur cover
   - price, lessons ki tadaad, kul waqt aur files ki tadaad
   - "What you will learn"
   - "Course content": sections aur lessons ke naam aur waqt, taale ke nishan ke saath
   - "Your instructor": naam, bio, skills, qualifications
   - "Related courses": usi category ke teen aur courses
3. "Back to courses" se wapas jata hai. Search aur filters wohi rehte hain.

Visitor yeh page baghair account ke dekh sakta hai.

## Code kahan hai

| Kaam | File |
| --- | --- |
| Course ki details bhejna | `server/src/controllers/catalogController.js`, `openCatalogCourse` |
| Instructor ki woh maloomat jo sab dekh sakte hain | `server/src/controllers/profileController.js`, `publicInstructorView` |
| Details ka page | `web/src/components/CourseDetails.jsx` |
| Do pages (visitor aur student) | `web/src/pages/Course.jsx`, `StudentCourse.jsx` |
| Card par click | `web/src/components/CourseCard.jsx` |
| Tests | `server/test/catalog.test.js`, "the page of a course" |

## API

| Request | Kaam |
| --- | --- |
| `GET /api/courses/:id` | Ek published course aur us se milte julte courses |

## Yeh aise kyun banaya

- **Server sirf woh cheezein bhejta hai jo sab dekh sakte hain.** Videos aur files ke naam, instructor ka email aur review ka intezar karne wali tabdeeli jawab mein hoti hi nahi. Sirf page par chupana kaafi nahi, kyunke koi bhi browser mein server ka jawab parh sakta hai. Ek test yeh check karta hai.
- **Draft, review wala, unpublished ya baad ka course 404 deta hai.** Is tarah pata bhi nahi chalta ke woh course maujood hai.
- **Instructor ki profile ka wohi card use hua** jo instructor apni settings mein dekhta hai. Khali hisse yahan nazar nahi aate.
- **Kisi video ka waqt maloom na ho to kul waqt nahi likha jata,** taake ghalat number na dikhe.
- **Mobile par price title ke foran baad aati hai,** sab se neeche nahi.

## Abhi kya nahi hai

- "Watch free preview" AELP-20 mein aayega.
- "Add to wishlist" AELP-36 mein, "Enroll now" AELP-21 mein aur paid course khareedna AELP-22 mein aayega. Jo button abhi kaam nahi karta woh page par nahi hai.
- Figma ka "Certificate on completion" aur "Assignments with feedback" nahi likha, kyunke website mein yeh cheezein nahi hain.

## Chala kar dekhein

Ek published course hona chahiye. `http://localhost:5173/courses` kholein, card par click karein, phir log out kar ke bhi dekhein.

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
git commit -m "AELP-19 View course details"
```

```powershell
git push https://mianibrahim673@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par Ibrahim ka naam hai.
