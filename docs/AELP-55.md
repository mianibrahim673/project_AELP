# AELP-55: Instructor creates a course

**Story:** As an instructor, I want to create a course so that I can start preparing my teaching content.
**Assignee:** Abdul Baqi

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## Pehle categories chahiye

Course ko category chahiye, aur categories sirf admin banata hai. Admin banane ka tareeqa `docs/AELP-137.md` mein hai. Koi category na ho to course ka form yehi batata hai.

## User kya karta hai

1. Instructor sidebar mein "Courses" kholta hai (`/instructor/courses`).
2. "Create course" dabata hai, title, category aur level bharta hai, phir "Save draft".
3. List mein course ke naam par click kar ke usay badalta hai.
4. "Delete draft" se draft delete karta hai. Pehle poocha jata hai.
5. List ko All, Published, Draft ya In review se filter karta hai.

## Code kahan hai

| Kaam | File |
| --- | --- |
| Course ka model | `server/src/models/Course.js` |
| Courses ki API | `server/src/controllers/courseController.js`, `server/src/routes/course.js` |
| Form ke rules | `server/src/validators/course.js` |
| Har category ke courses ki ginti | `server/src/services/courseCount.js` |
| Levels aur statuses | `server/src/config/courses.js`, `web/src/config/courses.js` |
| Courses ki list | `web/src/pages/InstructorCourses.jsx` |
| Course ka form | `web/src/pages/CourseEditor.jsx` |
| Steps ki bar | `web/src/components/StepBar.jsx` |
| Tests | `server/test/course.test.js`, `server/test/category.test.js` |

## API

Sab ke liye instructor ka login chahiye.

| Request | Kaam |
| --- | --- |
| `GET /api/instructor/courses` | Apne courses |
| `POST /api/instructor/courses` | Naya draft |
| `GET /api/instructor/courses/:id` | Apna ek course |
| `PUT /api/instructor/courses/:id` | Title, category aur level badalna |
| `DELETE /api/instructor/courses/:id` | Draft delete karna |

## Yeh aise kyun banaya

- **Status sirf server badalta hai.** Form se bheja gaya status ignore hota hai, warna koi khud apna course publish kar leta. Publish karna AELP-60 mein aayega.
- **Doosre instructor ka course "not found" aata hai.** Server course ko hamesha id aur login wale user, dono se dhoondta hai.
- **Chhupi hui category naye course mein nahi lag sakti,** lekin jis course mein pehle se lagi hai woh chalta rehta hai.
- **Sirf draft delete ho sakta hai.** Published course mein students ho sakte hain.
- **Students 0, rating "None yet" aur price "Not set" hai,** kyunke yeh cheezein abhi bani nahi. Jhoote numbers nahi dikhaye.
- **Baqi steps ki fields isi model mein judengi:** description, cover aur price. Woh optional hongi, taake adhoora draft save ho sake.

## Categories mein kya badla

Admin ki table mein ab courses ki asli ginti aati hai, drafts samet. Jis category mein course ho, woh delete nahi hoti.

## Abhi kya nahi hai

- **Description, learning outcomes aur cover.** Yeh AELP-56 hai.
- **Lessons, resources, price aur publish.** Steps par "Coming soon" likha hai aur "Next: lessons" band hai.
- **Website ke andar ke links par warning.** Page band ya reload karne par browser poochta hai. Sidebar ke link par nahi poochta, lekin page par "You have changes that are not saved" likha hota hai.

## Figma se farq (screens 036 aur 037)

- Description, learning outcomes aur cover AELP-56 mein aayenge.
- "Back to my courses" ka link aur "Delete draft" izafi hain.

## Chala kar dekhein

```powershell
cd D:\project_AELP\server
npm.cmd test
```

Server aur website chal rahe hon to instructor account se login karein aur sidebar mein "Courses" kholein.

## Commit aur push (Abdul Baqi)

**1. Naam check karein.** `Abdul Baqi` aana chahiye:

```powershell
cd D:\project_AELP
git config user.name
```

**2. Dekhein kya commit hoga.** List mein `.env`, `uploads` ya `node_modules` nahi hona chahiye:

```powershell
git add .
git status
```

**3. Commit aur push karein:**

```powershell
git commit -m "AELP-55 Add course drafts"
git push https://AbdulBaqi2281@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par Abdul Baqi ka naam hai.

Agli stories AELP-56, 60 aur 59 bhi Abdul Baqi ki hain, is liye naam na badlein.
