# AELP-27: Live class mein sawal poochna

**Story:** As a student, I want to ask questions during a live class so that I can understand difficult topics.
**Assignee:** Ibrahim Sajid

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## User kya karta hai

**Student**
1. Class ka page kholta hai (AELP-25). "Join class" ke sath "Questions" ka card hai.
2. Sawal likh kar "Ask" dabata hai. Course ke doosre students ke sawal bhi yahin nazar aate hain.
3. Instructor jawab de de to sawal par "Answered" aata hai.

**Instructor**
1. "Live classes" mein class ke sath "Questions" dabata hai.
2. "Questions to answer" mein naye sawal khud aate rehte hain.
3. Class mein bol kar jawab deta hai, phir "Mark as answered" dabata hai. Ghalat baat likhi ho to "Remove".

## Kab aur kitna

| Cheez | Limit |
| --- | --- |
| Sawal poochna | Class se 15 minute pehle se class khatam hone tak |
| Sawal parhna | Class ke baad bhi |
| Sawal ki lambai | 3 se 500 characters |
| Ek student, ek class | 20 sawal |

## Code kahan hai

| Kaam | File |
| --- | --- |
| Sawal ka model | `server/src/models/ClassQuestion.js` |
| Sawal save karna aur list | `server/src/services/classQuestions.js` |
| Student ki API | `server/src/controllers/classRoomController.js` |
| Instructor ki API | `server/src/controllers/classQuestionController.js` |
| Limits | `server/src/config/liveClasses.js` |
| Student ka card | `web/src/components/ClassQuestions.jsx` |
| Instructor ka page | `web/src/pages/InstructorClass.jsx` |
| Khud naye sawal laana | `web/src/lib/usePolling.js` |
| Tests | `server/test/classRoom.test.js` |

## API

| Request | Kaun | Kaam |
| --- | --- | --- |
| `GET /api/student/classes/:id/questions` | Enrolled student | Sawal parhna |
| `POST /api/student/classes/:id/questions` | Enrolled student | Sawal poochna |
| `GET /api/instructor/live-classes/:id/questions` | Class ka instructor | Sawal dekhna |
| `PUT /api/instructor/live-classes/:id/questions/:questionId` | Class ka instructor | "Answered" lagana ya hatana |
| `DELETE /api/instructor/live-classes/:id/questions/:questionId` | Class ka instructor | Sawal hatana |

## Yeh aise kyun banaya

- **Polling:** page har 8 second baad server se naye sawal poochta hai. WebSocket is se tez hota hai, lekin us ke liye nayi library aur alag connection chahiye. Class ke sawalon ke liye 8 second kaafi hain.
- **Tab chhupa ho to polling ruk jati hai.** Student meeting wale tab se wapas aaye to sawal foran taza hote hain.
- **Har request ka apna random `requestId` hai,** is liye double click se sawal do dafa nahi jata.
- **Sawal ke sath student ka naam sab ko dikhta hai,** jaise meeting mein bhi dikhta hai. Page yeh pehle se batata hai. Email kabhi nahi jati.
- **Jawab likha nahi jata,** kyunke instructor class mein bol kar jawab deta hai.

## Abhi kya nahi hai

- Likhe hue jawab, ya class ke baad naya sawal.
- Student apna sawal khud nahi hata sakta. Instructor hata sakta hai.

## Chala kar dekhein

1. Instructor se abhi shuru hone wali class banayein.
2. Student se us class ka page kholein aur sawal poochein.
3. Doosre browser mein instructor se "Live classes", phir "Questions" kholein. "Mark as answered" dabayein.
4. Student ke page par thori der mein "Answered" aana chahiye.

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
git commit -m "AELP-27 Questions in a live class"
```

```powershell
git push https://mianibrahim673@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par Ibrahim ka naam hai.
