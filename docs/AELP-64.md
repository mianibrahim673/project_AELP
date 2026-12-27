# AELP-64: Course ke andar groups

**Story:** Instructor students ke groups banata hai aur live class ek group ke liye rakh sakta hai.
**Assignee:** Ibrahim Sajid

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## User kya karta hai

**Instructor**
1. "Courses" mein students ke number par click karta hai, phir **"Groups"** kholta hai.
2. "Add group" se group banata hai, jaise "Evening".
3. Har student ke samne us ka group chunta hai. Yeh foran save hota hai.
4. "Live classes" mein class rakhte waqt **"Who is it for?"** mein "Everyone in the course" ya ek group chunta hai.

**Student**
Apne course ke page par sirf apne group ki aur sab ke liye wali classes dekhta hai. Group ki class par "Only for your group" likha hota hai.

## Rules

| Cheez | Rule |
| --- | --- |
| Student | Ek course mein zyada se zyada ek group |
| Group ka naam | 2 se 40 letters, course mein do dafa nahi, "Evening" aur "evening" ek hi naam hai |
| Ginti | Ek course mein zyada se zyada 20 groups |
| Delete | Sirf woh group jis ki koi live class nahi. Us ke students "No group" ho jate hain |
| Purani classes | Sab ke liye rehti hain |

## Group ki class mein kya kya badalta hai

| Cheez | Kis ko milti hai |
| --- | --- |
| Class ka page aur meeting ka link | Sirf group ke students. Baqi ko "not found" milta hai |
| Reminder aur email | Sirf group ke students |
| Attendance | Sirf group ke students, aur jo asal mein aaya |
| Sawal | Sirf group ke students |
| Recording | Sirf group ke students |

## Code kahan hai

| Kaam | File |
| --- | --- |
| Group | `server/src/models/Group.js` |
| Student ka group | `server/src/models/Enrollment.js` (`group`, `groupedAt`) |
| Class ka group | `server/src/models/LiveClass.js` (`group`) |
| Class kis ke liye hai | `server/src/services/classAudience.js` |
| Groups banana aur student ko rakhna | `server/src/controllers/groupController.js` |
| Groups ka page | `web/src/pages/InstructorGroups.jsx` |
| Class ke form mein group | `web/src/components/LiveClassForm.jsx` |
| Tests | `server/test/groups.test.js` |

## API

| Request | Kaam |
| --- | --- |
| `GET /api/instructor/courses/:id/students` | Students, ab groups ke sath |
| `POST /api/instructor/courses/:id/groups` | Naya group |
| `PUT /api/instructor/courses/:id/groups/:groupId` | Naam badalna |
| `DELETE /api/instructor/courses/:id/groups/:groupId` | Group hatana |
| `PUT /api/instructor/courses/:id/students/:enrollmentId/group` | Student ko group mein rakhna. Khali `group` ka matlab koi group nahi |

## Yeh aise kyun banaya

- **Student ka group us ki enrollment mein save hai,** group ke andar list mein nahi. Is liye ek student do groups mein ho hi nahi sakta.
- **"Class kis ke liye hai" ek hi file mein hai.** Page, reminder aur attendance sab wohi file use karte hain, is liye un ka jawab hamesha ek jaisa hota hai.
- **Check server par hota hai.** Doosre group ka student class ka address jaan bhi le to link nahi milta.
- **`groupedAt` is liye hai** ke jo student baad mein group mein aaya, woh purani class mein "Absent" na likha jaye.
- **Student group badle** to purane group ke reminders hat jate hain.

## Abhi kya nahi hai

- Figma mein is story ki screen nahi thi. Page baqi website ke style mein banaya hai.
- Student khud group nahi chun sakta.
- Student doosre group mein chala jaye to purane group ki recordings us ko nahi milti.
- Lessons, files aur wallet par groups ka koi asar nahi.
- Instructor ek waqt mein do groups ko alag class nahi de sakta, kyunke ek waqt mein us ki ek hi class ho sakti hai.

## Chala kar dekhein

1. Instructor se do groups banayein aur ek student ko pehle group mein rakhein.
2. Pehle group ke liye ek live class rakhein.
3. Us student se course kholein. Class nazar aani chahiye.
4. Kisi doosre student se wohi course kholein. Class nazar nahi aani chahiye.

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
git commit -m "AELP-64 Groups inside a course"
```

```powershell
git push https://mianibrahim673@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par Ibrahim ka naam hai.

## Is commit mein ek aur cheez theek hui

Reminder ki emails ki rozana ginti mein ek ghalti thi (AELP-26, `server/src/services/reminders.js`). Din ki pehli do emails bilkul ek waqt par hoti to kabhi ek email nahi jati thi. Website ka reminder phir bhi aata tha. Ab dono emails jati hain.
