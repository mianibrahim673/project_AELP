# AELP-23: Apne courses dekhna aur wahin se continue karna

**Story:** As a student, I want to view my enrolled courses and continue where I stopped.
**Assignee:** Abdul Baqi

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## User kya karta hai

1. Student ke menu mein "My learning" hai. Us ke teen tabs hain:
   - **In progress:** kitne lessons ho gaye, aur agla lesson kaunsa hai
   - **Completed:** jin ke saare lessons ho gaye
   - **Wishlist:** AELP-36 wali list, jo pehle menu mein alag thi
2. "Continue" dabane se wahi lesson khulta hai jahan chhora tha.
3. Video aakhir tak chale to lesson khud "done" ho jata hai. "Mark as done" aur "Mark as not done" se khud bhi badal sakte hain.
4. Aakhri lesson done hote hi "Well done! You have finished this course." aata hai.

## Agla lesson kaise chunte hain

1. Jo lesson aakhir mein khola tha, agar woh done nahi
2. Warna us ke baad ka pehla lesson jo done nahi
3. Us ke baad kuch na bache to shuru se pehla lesson jo reh gaya ho

Jo lesson baad ki tareekh par khulta hai, woh agla nahi ban sakta. Jab tak woh baqi hai, course "Completed" mein nahi jata.

## Code kahan hai

| Kaam | File |
| --- | --- |
| Done lessons aur aakhri lesson | `server/src/models/Enrollment.js` |
| Agla lesson aur progress ka hisaab | `server/src/services/progress.js` |
| API | `server/src/controllers/learningController.js` |
| "My learning" page | `web/src/pages/StudentLearning.jsx`, `web/src/components/LearningHeader.jsx` |
| Lesson ka page | `web/src/pages/LearnCourse.jsx` |
| Tests | `server/test/learning.test.js` |

## API

Login aur student ka role zaroori hai.

| Request | Kaam |
| --- | --- |
| `GET /api/student/learning` | Apne courses, progress ke sath |
| `GET /api/student/learning/:id` | Ek course. Ab `progress` bhi aata hai |
| `PUT /api/student/learning/:id/lessons/:lessonId/progress` | Aakhri lesson yaad rakhna. `done: true` ya `false` se nishan lagana |

## Yeh aise kyun banaya

- **Progress server par save hoti hai, browser mein nahi.** Is liye doosre computer se bhi wahin se shuru hota hai.
- **Percent save nahi hota.** Sirf done lessons ke ids save hote hain aur hisaab har dafa hota hai, is liye dono kabhi alag nahi hote.
- **`$addToSet` ek lesson ko do dafa nahi ginta.**
- **Lessons ki tarteeb server banata hai,** sections ke hisaab se. Pehle section mein baad mein add kiya hua lesson database mein aakhir par hota hai. AELP-21 mein "Next lesson" is wajah se ghalat lesson khol sakta tha. Woh yahan theek kiya hai.
- **Unpublish hone ke baad bhi course list mein rehta hai.**

## Abhi kya nahi hai

- Figma mein score, certificate, "Autoplay next lesson" aur AI notes bhi hain. Autoplay AELP-24 mein bana.
- Video ke andar ka minute yahan yaad nahi rehta, sirf lesson. Woh AELP-24 mein bana.

## Chala kar dekhein

1. Student se 2 ya zyada lessons wale course mein enroll karein.
2. Pehla lesson "Mark as done" karein, "Next lesson" dabayein, phir "My learning" kholein.
3. "Continue" dabayein. Doosra lesson khulna chahiye.

```powershell
cd D:\project_AELP\server
```

```powershell
npm.cmd test
```

## Commit aur push (Abdul Baqi)

**1. Naam badlein.** Pichli story Ibrahim ki thi:

```powershell
cd D:\project_AELP
```

```powershell
git config user.name "Abdul Baqi"
```

```powershell
git config user.email "ABDUL_BAQI_KI_GITHUB_EMAIL"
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
git commit -m "AELP-23 My learning and progress"
```

```powershell
git push https://AbdulBaqi2281@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par Abdul Baqi ka naam hai.
