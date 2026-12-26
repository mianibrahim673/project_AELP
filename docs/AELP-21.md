# AELP-21: Free course mein enroll karna

**Story:** As a student, I want to enroll in a free course so that I can start learning.
**Assignee:** Ibrahim Sajid

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## User kya karta hai

1. Student free course ke page par "Enroll now" dabata hai.
2. Foran course ka seekhne wala page khulta hai. Us mein:
   - lesson ki video, "Previous lesson" aur "Next lesson"
   - lessons ki list. Baad mein khulne wale lesson par taala aur tareekh
   - aane wali live classes. Link ab class ke waqt milta hai (AELP-25)
   - files, "Download" ke saath
3. Dobara course ke page par aaye to "Enroll now" ki jagah "Go to course" hota hai.

Instructor ki "My courses" mein ab students ki asal tadaad nazar aati hai.

## Kaun kya khol sakta hai

| Cheez | Visitor ya doosra student | Enrolled student |
| --- | --- | --- |
| Free preview ki video | Haan | Haan |
| Baqi videos | Nahi | Haan, jab lesson ka din aa jaye |
| Files | Nahi | Haan, agar instructor ne "Allow download" on rakha ho |
| Live class ka link | Nahi | Haan, class ke waqt (AELP-25) |

## Code kahan hai

| Kaam | File |
| --- | --- |
| Kaun kis course mein hai | `server/src/models/Enrollment.js` |
| Kya student enrolled hai, aur kitne students hain | `server/src/services/enrollment.js` |
| Enroll, videos, files, live classes | `server/src/controllers/learningController.js` |
| "Enroll now", "Go to course", wishlist | `web/src/components/CourseActions.jsx` |
| Seekhne ka page | `web/src/pages/LearnCourse.jsx` |
| Tests | `server/test/learning.test.js` |

## API

Sab ke liye login aur student ka role zaroori hai.

| Request | Kaam |
| --- | --- |
| `POST /api/student/courses/:id/enroll` | Free course mein enroll |
| `GET /api/student/courses/:id/state` | Enrolled hai ya wishlist mein hai |
| `GET /api/student/learning/:id` | Course ka content |
| `GET /api/student/learning/:id/lessons/:lessonId/video` | Lesson ki video |
| `GET /api/student/learning/:id/resources/:resourceId/file` | File |

## Yeh aise kyun banaya

- **Har video aur file se pehle server enrollment check karta hai.** Link kisi doosre ko bhej dein to use 404 milta hai.
- **Price server khud database se parhta hai.** Website se `price: 0` bhejne se paid course free nahi hota.
- **Ek student ek course mein ek hi dafa.** Database mein unique index hai, is liye das clicks se bhi ek enrollment banti hai.
- **Course unpublish ho ya us ki price lag jaye, enrolled student ka access rehta hai.**
- **Enroll hote hi course wishlist se hat jata hai,** kyunke wishlist baad ke liye hoti hai.
- **Apne hi course mein enroll nahi kar sakte.** Is tarah students ki tadaad sahi rehti hai.

## Abhi kya nahi hai

- Paid course khareedna AELP-22 mein aayega. Tab tak paid course par sirf wishlist ka button hai.
- Enrolled courses ki list aur kitna course ho gaya, AELP-23 mein aayega. Tab tak course ke page se "Go to course" dabayein.
- Figma ke AI notes, Discussion, Announcements aur Quiz nahi bane, kyunke woh is sprint mein nahi.

## Chala kar dekhein

1. Ek course publish karein jis ki price "Free course" ho.
2. Student account se us ka page kholein aur "Enroll now" dabayein.
3. Kisi doosre student se wohi `/student/learning/...` address kholein. "Course not found" aana chahiye.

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
git commit -m "AELP-21 Enroll in a free course"
```

```powershell
git push https://mianibrahim673@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par Ibrahim ka naam hai.
