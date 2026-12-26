# AELP-24: Recorded lessons apni raftaar se dekhna

**Story:** As a student, I want to access recorded lessons so that I can learn at my own pace.
**Assignee:** Ibrahim Sajid

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## Pehle se kya bana hua tha

| Cheez | Kis story mein |
| --- | --- |
| Enrolled student ke liye videos, lessons ki list, "Next lesson" | AELP-21 |
| "Mark as done", progress, "Continue" se aakhri lesson | AELP-23 |

## Is story mein kya naya hai

1. **Video wahin se chalti hai jahan roki thi.** Neeche likha aata hai: "The video continues at 7:32, where you stopped."
2. **"Speed":** 0.5x se 2x tak. Agle lesson mein bhi wohi speed rehti hai.
3. **"Autoplay next lesson":** switch on ho to video khatam hote hi agla lesson khud chalta hai. Shuru mein yeh off hai.

## Code kahan hai

| Kaam | File |
| --- | --- |
| Har video ka second (`positions`) | `server/src/models/Enrollment.js` |
| Second save karna (`savePosition`) | `server/src/controllers/learningController.js` |
| Player: jagah, speed, autoplay | `web/src/components/LessonPlayer.jsx` |
| Lesson ka page | `web/src/pages/LearnCourse.jsx` |
| Tests | `server/test/learning.test.js` |

## API

Login aur student ka role zaroori hai, aur student us course mein enrolled ho.

| Request | Kaam |
| --- | --- |
| `PUT /api/student/learning/:id/lessons/:lessonId/position` | Second save karna. Body: `{ "second": 452 }` |
| `GET /api/student/learning/:id` | Ab har lesson ke sath `position` bhi aata hai |

## Yeh aise kyun banaya

- **Second server par save hota hai,** is liye doosre computer par bhi video wahin se chalti hai.
- **Har second par request nahi jati.** Chalte hue har 10 second baad save hota hai, aur pause karne, lesson badalne ya page band karne par foran.
- **`keepalive`:** is se browser page band hote waqt bhi request bhej deta hai.
- **Video poori ho jaye to agli dafa shuru se chalti hai.** Lesson done hote hi us ka second mit jata hai.
- **Speed aur autoplay browser mein save hote hain** (`localStorage`), kyunke yeh course ka hissa nahi, us device ki pasand hain.
- **Access ke check wohi hain jo video ke hain:** doosra student 404 aur jo lesson abhi nahi khula woh 403.

## Abhi kya nahi hai

- Figma ke AI notes, Discussion aur Announcements. Yeh is story ka hissa nahi.
- Kuch browsers nayi video ko awaaz ke sath khud nahi chalne dete. Tab play dabana parta hai.

## Chala kar dekhein

1. Student se koi course kholein aur video chala kar beech mein pause karein.
2. "My learning" par jayein, phir "Continue" dabayein. Video wahin se shuru honi chahiye.
3. Speed 1.5x karein, "Autoplay next lesson" on karein aur video ko aakhir tak chalayein. Agla lesson khud chalna chahiye.

```powershell
cd D:\project_AELP\server
```

```powershell
npm.cmd test
```

## Commit aur push (Ibrahim)

**1. Naam dekhein.** `Ibrahim Sajid` aana chahiye:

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
git commit -m "AELP-24 Watch lessons at your own pace"
```

```powershell
git push https://mianibrahim673@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par Ibrahim ka naam hai.
