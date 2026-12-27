# AELP-29: Student ka quiz dena

**Story:** Student course ka quiz deta hai aur foran apna result dekhta hai.
**Assignee:** Abdul Baqi

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## User kya karta hai

**Instructor**

1. "Quizzes" mein quiz kholta hai, **"Open for students"** on karta hai aur save karta hai.
2. Course ke students ke page par har student ka **"Quiz average"** dekhta hai.

**Student**

1. "My learning" se course kholta hai. Wahan **"Quizzes"** card hai.
2. "Open quiz" se rules parhta hai, phir "Start quiz" dabata hai. Waqt ab shuru hota hai.
3. Jawab chunta hai. Har jawab foran save hota hai.
4. "Submit quiz" dabata hai aur score, waqt, pass mark aur sahi jawab dekhta hai.
5. Chahe to "Retake quiz" se dobara deta hai.

## Rules

| Cheez | Rule |
| --- | --- |
| Kaun de sakta hai | Sirf course ka enrolled student |
| Waqt | Server ginta hai. Page band karne se nahi rukta |
| Waqt khatam | Jo jawab save ho chuke, unhi par marks milte hain |
| Pass | Marks pass mark ke barabar ya zyada hon |
| Dobara dena | Ek quiz zyada se zyada 20 dafa |
| Quiz band karna | Naya start nahi hota, lekin shuru kiya hua quiz poora ho sakta hai |
| Quiz delete karna | Jab koi student de chuka ho to delete nahi hota |
| Quiz average | Har quiz ka sab se acha result, phir un ka average |

## Code kahan hai

| Kaam | File |
| --- | --- |
| Student ki ek koshish | `server/src/models/QuizAttempt.js` |
| Start, waqt, marks | `server/src/services/quizAttempts.js` |
| Student ki requests | `server/src/controllers/quizRoomController.js` |
| Refund par results hatana | `server/src/services/refund.js` |
| Quiz ka pehla page | `web/src/pages/StudentQuiz.jsx` |
| Sawal aur ghari | `web/src/components/QuizRun.jsx` |
| Result | `web/src/pages/StudentQuizResult.jsx` |
| Course mein "Quizzes" card | `web/src/pages/LearnCourse.jsx` |
| Tests | `server/test/quizRoom.test.js` |

## API

| Request | Kaam |
| --- | --- |
| `GET /api/student/quizzes/:id` | Quiz ki maloomat aur purane results |
| `POST /api/student/quizzes/:id/attempts` | Start, ya chalta hua quiz wapas |
| `PUT /api/student/quiz-attempts/:id` | Jawab save karna |
| `POST /api/student/quiz-attempts/:id/submit` | Submit |
| `GET /api/student/quiz-attempts/:id` | Result |

## Yeh aise kyun banaya

- **Sahi jawab submit se pehle browser mein nahi jate.** Warna student browser ke tools se dekh leta. Marks bhi server deta hai.
- **Har koshish mein sawalon ki apni copy hai.** Instructor baad mein quiz badle to purana result nahi badalta.
- **Waqt server par hai.** Computer ki ghari badalne se zyada waqt nahi milta.
- **Ek waqt mein ek hi koshish chalti hai.** Database ka unique index do tabs ya double click mein bhi doosri nahi banne deta.
- **Refund ke baad student ke quiz results bhi hat jate hain,** jaise us ki progress.

## Abhi kya nahi hai

- Figma ka "Watch answer" link nahi hai, kyunke sawal kisi lesson se jura hua nahi hai.
- Instructor har student ke alag jawab nahi dekhta, sirf average.
- Quiz course mukammal hone ki shart nahi hai. Progress sirf lessons se banti hai.
- Agar instructor jawab dikhata hai to student unhein dekh kar dobara quiz de sakta hai. Yeh na chahiye ho to "Show answers after submit" off karein.

## Chala kar dekhein

1. Instructor se 1 minute ka quiz banayein aur "Open for students" on karein.
2. Student se start karein, ek jawab dein aur page band kar ke dobara kholein. Jawab wahan hona chahiye.
3. Waqt khatam hone dein. Result khud khulna chahiye.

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
git commit -m "AELP-29 Take a quiz"
```

```powershell
git push https://AbdulBaqi2281@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par Abdul Baqi ka naam hai.
