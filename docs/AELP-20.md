# AELP-20: Course ka content enroll se pehle dekhna

**Story:** As a student, I want to preview available course content so that I can judge its quality before enrolling.
**Assignee:** Ibrahim Sajid

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## User kya karta hai

1. Course ka page kholta hai (AELP-19).
2. "Watch free preview" dabata hai. Cover ki jagah pehla free lesson chalta hai.
3. "Course content" mein jis lesson par "Free preview" likha ho us ka "Watch" dabata hai. Baqi lessons par taala hai.

Yeh baghair account ke bhi chalta hai.

**Instructor kaise chunta hai:** draft course mein "Lessons" ke page par lesson ka "Free preview" switch on karta hai (AELP-57). Publish hone ke baad lessons band hote hain, is liye yeh pehle chunna hai.

## Kaunsa lesson khulta hai

Yeh sab shartein ek saath poori hon:

- course published ho aur us ka din aa chuka ho
- instructor ne "Free preview" chuna ho
- lesson ki video upload ho
- lesson ka "Available from" din aa chuka ho

Warna server 404 deta hai.

## Code kahan hai

| Kaam | File |
| --- | --- |
| Shartein (`isFreePreview`) | `server/src/services/courseVisibility.js` |
| Video bhejna (`playPreview`) | `server/src/controllers/catalogController.js` |
| Course page par player | `web/src/components/CourseDetails.jsx` |
| Video ka player | `web/src/components/LessonVideo.jsx` |
| Tests | `server/test/catalog.test.js`, "the free preview of a course" |

## API

| Request | Kaam |
| --- | --- |
| `GET /api/courses/:id` | Har lesson ke saath `freePreview` |
| `GET /api/courses/:id/lessons/:lessonId/preview` | Free lesson ki video |

## Yeh aise kyun banaya

- **Faisla server karta hai, page nahi.** Koi band lesson ki id address mein likh de to bhi 404 milta hai. Page par taala sirf dikhane ke liye hai.
- **Video private folder mein hi rehti hai.** Server har dafa check kar ke bhejta hai, is liye unpublish hote hi preview bhi band ho jata hai.
- **Files (PDF waghera) ki preview nahi hai,** kyunke instructor ne sirf lessons ke liye free ka switch chuna hai. Page sirf files ki tadaad batata hai.
- **Player cover ki jagah khulta hai,** aur neeche se "Watch" dabane par page us tak upar jata hai.

## Chala kar dekhein

1. Instructor se ek draft kholein, "Lessons" mein ek lesson ka "Free preview" on karke save karein.
2. Submit karein aur admin se approve karein.
3. Log out karein, `http://localhost:5173/courses` se course kholein aur "Watch free preview" dabayein.

```powershell
cd D:\project_AELP\server
```

```powershell
npm.cmd test
```

## Commit aur push (Ibrahim)

Pichli story bhi Ibrahim ki thi, is liye naam wohi rahega. **1. Check karein:**

```powershell
cd D:\project_AELP
```

```powershell
git config user.name
```

`Ibrahim Sajid` aana chahiye.

**2. Dekhein kya commit hoga.** List mein `.env`, `uploads` ya `node_modules` nahi hona chahiye:

```powershell
git add .
```

```powershell
git status
```

**3. Commit aur push karein:**

```powershell
git commit -m "AELP-20 Preview course content"
```

```powershell
git push https://mianibrahim673@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par Ibrahim ka naam hai.
