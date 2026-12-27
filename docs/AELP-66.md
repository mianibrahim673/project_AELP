# AELP-66: Assignment banana

**Story:** Instructor apne course ke liye assignment likhta hai: hidayat, aakhri tareekh aur marks.
**Assignee:** Abdul Baqi

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## User kya karta hai

**Instructor**

1. Menu mein **"Assignments"** kholta hai aur "Create assignment" dabata hai.
2. Course, title, instructions, due date aur total marks likhta hai.
3. "Save assignment" dabata hai. "Show to students" on ho to students ko foran nazar aata hai.
4. Baad mein badal ya delete kar sakta hai.

**Student**

1. "My learning" se course kholta hai. Wahan **"Assignments"** card hai.
2. "Open" se instructions, due date aur marks parhta hai.

## Rules

| Cheez | Rule |
| --- | --- |
| Title | 3 se 100 characters |
| Instructions | 20 se 5,000 characters, sirf text |
| Due date | Aaj ya baad ka din, Pakistan ke hisab se |
| Total marks | 1 se 1,000, poora number |
| Ginti | Ek course mein zyada se zyada 50 assignments |
| Kaun parh sakta hai | Sirf course ka enrolled student, jab "Show to students" on ho |

## Code kahan hai

| Kaam | File |
| --- | --- |
| Assignment ka model | `server/src/models/Task.js` |
| Rules | `server/src/config/tasks.js` |
| Check karna | `server/src/validators/task.js` |
| Save, badalna, delete, student ka parhna | `server/src/controllers/taskController.js` |
| Instructor ki list | `web/src/pages/InstructorTasks.jsx` |
| Likhne ka page | `web/src/pages/TaskEditor.jsx` |
| Student ka page | `web/src/pages/StudentTask.jsx` |
| Course mein "Assignments" card | `web/src/pages/LearnCourse.jsx` |
| Tests | `server/test/task.test.js` |

## API

| Request | Kaam |
| --- | --- |
| `GET /api/instructor/tasks` | Apne sab assignments |
| `POST /api/instructor/tasks` | Naya assignment |
| `GET /api/instructor/tasks/:id` | Ek assignment |
| `PUT /api/instructor/tasks/:id` | Badalna |
| `DELETE /api/instructor/tasks/:id` | Delete karna |
| `GET /api/student/tasks/:id` | Student ke liye ek assignment |

## Yeh aise kyun banaya

- **Due date sirf din hai, waqt nahi.** Yeh Pakistan ka din hai, is liye doosre mulk ke computer par bhi wohi tareekh nazar aati hai.
- **Guzri hui due date reh sakti hai.** Is tarah instructor purane assignment ka text theek kar sakta hai.
- **Instructions sadah text hain.** Koi HTML nahi chalta, is liye kisi ka code student ke browser mein nahi chal sakta.
- **Admin review ki zaroorat nahi,** jaise quiz aur live class mein.
- **Model ka naam `Task` hai,** kyunke AELP-67 ka project bhi isi se banega.

## Abhi kya nahi hai

- **Student apna kaam yahan jama nahi kar sakta,** aur marks bhi yahan nahi milte. Page yeh saaf batata hai. Instructor instructions mein likhe ke kaam kaise bhejna hai.
- Figma ki file upload, "Allow late work", "Check for copied work" aur "Needed for certificate" abhi nahi hain. Yeh kaam jama karne ke sath aayengi.

## Chala kar dekhein

1. Instructor se assignment banayein aur save karein.
2. Us course ke enrolled student se course kholein aur assignment parhein.
3. "Show to students" off kar ke save karein. Ab student ko nazar nahi aana chahiye.

```powershell
cd D:\project_AELP\server
```

```powershell
npm.cmd test
```

## Commit aur push (Abdul Baqi)

Pichli story bhi Abdul Baqi ki thi, is liye naam badalne ki zaroorat nahi.

**1. Naam check karein.** Jawab `Abdul Baqi` hona chahiye:

```powershell
cd D:\project_AELP
```

```powershell
git config user.name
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
git commit -m "AELP-66 Assignments for a course"
```

```powershell
git push https://AbdulBaqi2281@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par Abdul Baqi ka naam hai.
