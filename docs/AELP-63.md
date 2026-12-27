# AELP-63: Enrolled students dekhna

**Story:** Instructor apne course ke enrolled students aur un ki progress dekh sakta hai.
**Assignee:** Ibrahim Sajid

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## User kya karta hai

1. Instructor "Courses" mein "Students" ke number par click karta hai.
2. Upar teen number hain: Enrolled, Average progress aur Completed.
3. Neeche har student ka naam, join ki tareekh, progress, "Last active" aur status hai.
4. "Search students" mein naam likh kar student dhoondta hai.

## Har cheez ka matlab

| Cheez | Matlab |
| --- | --- |
| Progress | Kitne lessons mukammal kiye, jaise "2 of 5 lessons" |
| Average progress | Sab students ke mukammal lessons ka hissa, neeche ki taraf round |
| Last active | Student ne is course ka lesson aakhri dafa kis din khola |
| Not started | Abhi koi lesson nahi khola |
| In progress | Lesson khola hai, sab mukammal nahi |
| Completed | Sab lessons mukammal |

## Code kahan hai

| Kaam | File |
| --- | --- |
| API | `server/src/controllers/courseStudentsController.js` |
| Route | `server/src/routes/course.js` |
| Page | `web/src/pages/InstructorStudents.jsx` |
| Number ka link | `web/src/pages/InstructorCourses.jsx` |
| Tests | `server/test/courseStudents.test.js` |

## API

| Request | Kaam |
| --- | --- |
| `GET /api/instructor/courses/:id/students` | Course ke sab enrolled students |

Yeh sirf us instructor ke liye hai jis ka course hai. Doosre instructor ko 404 milta hai.

## Yeh aise kyun banaya

- **Student ki email nahi jati.** Instructor ko is ki zaroorat nahi, aur yeh private maloomat hai.
- **Koi nayi cheez save nahi hoti.** Progress wohi hai jo student ke apne page par hai (AELP-23), is liye dono jagah ek hi number aata hai.
- **Search browser mein hoti hai.** List ek dafa aati hai, is liye search foran chalti hai. Page 50 students dikhata hai, baqi "Show more" se.
- **Account delete ho jaye** to student "Deleted account" ke naam se rehta hai, taake number "My courses" ke number se mile.

## Abhi kya nahi hai

- Figma mein "Quiz average" bhi hai. Quiz AELP-65 aur AELP-29 mein banenge.
- Instructor yahan se student ko message nahi bhej sakta aur na nikaal sakta hai.
- Bohat hi bari list (hazaron students) ke liye search server par honi chahiye.

## Chala kar dekhein

1. Student se kisi course ke ek do lessons mukammal karein.
2. Instructor se "Courses" kholein aur us course ke students ke number par click karein.
3. Progress aur "Last active" dekhein, phir naam se search karein.

```powershell
cd D:\project_AELP\server
```

```powershell
npm.cmd test
```

## Commit aur push (Ibrahim)

Pichli story bhi Ibrahim ki thi, is liye naam badalne ki zaroorat nahi.

**1. Naam check karein.** Jawab `Ibrahim Sajid` hona chahiye:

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
git commit -m "AELP-63 Enrolled students of a course"
```

```powershell
git push https://mianibrahim673@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par Ibrahim ka naam hai.
