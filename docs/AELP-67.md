# AELP-67: Project banana

**Story:** Instructor course ke liye project banata hai: hidayat, due date, marks ke hisse aur pass mark.
**Assignee:** Ibrahim Sajid

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## User kya karta hai

**Instructor**

1. Menu mein **"Assignments and projects"** kholta hai aur "Create new" dabata hai.
2. Upar **"Project"** chunta hai.
3. Course, title, instructions aur due date likhta hai.
4. "How it is marked" mein marks ke hisse likhta hai, jaise "Clean code" 25. Total khud banta hai.
5. Pass mark likhta hai aur "Save project" dabata hai.

**Student**

1. Course ke page par "Assignments and projects" card se project kholta hai.
2. Instructions, har hisse ke marks, total aur pass mark parhta hai.

## Rules

| Cheez | Rule |
| --- | --- |
| Marks ke hisse (criteria) | 1 se 10, sab ke naam alag |
| Har hisse ke marks | Poora number, kam se kam 1 |
| Total marks | Sab hisson ka jama, zyada se zyada 1,000 |
| Pass mark | 1 se total marks tak |
| Type | Ek dafa chunte hain. Project baad mein assignment nahi banta |
| Baqi sab | Assignment jaisa, dekhein `docs/AELP-66.md` |

## Code kahan hai

| Kaam | File |
| --- | --- |
| `kind`, `criteria` aur `passMarks` | `server/src/models/Task.js` |
| Marks check karna aur jama karna | `server/src/validators/task.js` |
| Rules | `server/src/config/tasks.js` |
| Save aur student ka parhna | `server/src/controllers/taskController.js` |
| Marks ke hisson ka form | `web/src/components/CriteriaEditor.jsx` |
| Likhne ka page | `web/src/pages/TaskEditor.jsx` |
| Student ka page | `web/src/pages/StudentTask.jsx` |
| Tests | `server/test/task.test.js` |

## API

Naya address nahi hai. AELP-66 ke addresses ab yeh bhi lete aur dete hain:

| Field | Matlab |
| --- | --- |
| `kind` | `assignment` ya `project` |
| `criteria` | List, jaise `{ "name": "Clean code", "marks": 25 }` |
| `passMarks` | Pass hone ke marks. Assignment mein `null` |

## Yeh aise kyun banaya

- **Assignment aur project ek hi model mein hain.** Dono mein title, instructions aur due date hain, is liye code do dafa nahi likha.
- **Total server banata hai.** Website ka bheja hua total nahi mana jata, warna total aur hisse alag ho sakte the.
- **Purane assignments waise hi chalte hain.** Jis mein `kind` nahi hai, woh assignment hai.
- **Student marks ke hisse pehle dekhta hai,** taake pata ho kis cheez par mehnat karni hai.

## Abhi kya nahi hai

- **Student apna project yahan jama nahi kar sakta,** aur marks bhi yahan nahi milte. Page yeh saaf batata hai.
- Figma ka alag rubric page, jo kai assignments mein istemal ho, nahi hai. Har project ke apne hisse hain.

## Chala kar dekhein

1. Instructor se project banayein jis mein do hisse hon, 60 aur 40 marks ke.
2. Pass mark ke neeche "Of 100 marks" aana chahiye.
3. Enrolled student se course kholein aur project parhein.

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
git commit -m "AELP-67 Projects for a course"
```

```powershell
git push https://mianibrahim673@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par Ibrahim ka naam hai.
