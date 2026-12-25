# AELP-56: Course information

**Story:** As an instructor, I want to add the course information so that students know what they will learn.
**Assignee:** Abdul Baqi

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## User kya karta hai

1. Instructor "Courses" mein apna draft kholta hai.
2. Description aur learning outcomes likhta hai, phir "Save draft" dabata hai.
3. Cover image chunta hai ya drop karta hai. Cover foran save hota hai.
4. Right side par "Still needed" card batata hai ke submit karne se pehle kya baqi hai.

## Rules

| Cheez | Rule |
| --- | --- |
| Description | 3000 characters tak. Submit ke liye kam az kam 50 |
| Learning outcomes | 10 tak, har ek 3 se 150 characters, dohrana mana hai. Submit ke liye kam az kam ek |
| Cover | JPG ya PNG, 5 MB tak. Submit ke liye zaroori |

Draft in ke baghair bhi save ho jata hai.

## Code kahan hai

| Kaam | File |
| --- | --- |
| Course ka model | `server/src/models/Course.js` |
| Kya baqi hai, is ki list | `server/src/services/courseReadiness.js` |
| Form ke rules | `server/src/validators/course.js` |
| Cover save aur delete, courses aur portfolio dono ke liye | `server/src/controllers/coverHandlers.js` |
| Picture tayyar karna | `server/src/services/photo.js` |
| Course ka form | `web/src/pages/CourseEditor.jsx` |
| Outcomes | `web/src/components/OutcomesEditor.jsx` |
| Cover card | `web/src/components/CourseCover.jsx` |
| File drop karne ki jagah | `web/src/components/DropArea.jsx` |
| Save kiye baghair jane par warning | `web/src/lib/useLeaveWarning.jsx` |
| Tests | `server/test/course.test.js` |

## API

| Request | Kaam |
| --- | --- |
| `PUT /api/instructor/courses/:id` | Ab description aur outcomes bhi |
| `PUT /api/instructor/courses/:id/cover` | Cover lagana ya badalna |
| `DELETE /api/instructor/courses/:id/cover` | Cover hatana |

Course ke har jawab mein ab `missing` bhi hota hai: un cheezon ki list jo submit se pehle chahiye.

## Yeh aise kyun banaya

- **"Kya baqi hai" sirf ek jagah likha hai,** server ke `courseReadiness.js` mein. AELP-60 publish karte waqt yehi function use karega, is liye website aur server kabhi alag baat nahi karenge.
- **Picture ka asal content check hota hai,** sirf file ka naam nahi. Phir server usay 1280 x 720 ki nayi JPG bana kar save karta hai. Doosri shape ki picture ke kinare kat jate hain.
- **Purana cover delete ho jata hai** jab naya lage, cover hate, ya draft delete ho.
- **Cover se pehle draft save karna hota hai,** kyunke server ko pata hona chahiye ke picture kis course ki hai.
- **Outcomes ki list na aaye to server mana karta hai.** Khaali samajhta to save kiye hue outcomes mit jate.

## AELP-55 ki kami bhi theek hui

Pehle sidebar ka link dabane par likha hua change chup chaap chala jata tha. Ab website poochti hai: "Leave without saving?". Browser ke "back" button par bhi yehi hota hai. Is ke liye `web/src/main.jsx` mein router ki qism badli hai, pages wohi hain. "Log out" dabane par nahi poochti.

## Figma se farq (screen 037)

- "Still needed" ka card izafi hai.
- Har outcome ke sath use hatane ka button hai.
- Courses ki list mein cover ki chhoti tasveer izafi hai.

## Chala kar dekhein

```powershell
cd D:\project_AELP\server
npm.cmd test
```

Server aur website chal rahe hon to instructor account se login karein, "Courses" kholein aur koi draft kholein.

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
git commit -m "AELP-56 Add course information"
git push https://AbdulBaqi2281@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par Abdul Baqi ka naam hai.

Agli stories AELP-60 aur 59 bhi Abdul Baqi ki hain, is liye naam na badlein.
