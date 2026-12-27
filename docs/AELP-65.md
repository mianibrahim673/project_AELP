# AELP-65: Quiz banana

**Story:** Instructor apne course ke liye quiz banata hai: sawal, options, sahi jawab aur settings.
**Assignee:** Abdul Baqi

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## User kya karta hai

1. Instructor menu mein **"Quizzes"** kholta hai aur "Create quiz" dabata hai.
2. Course aur title chunta hai, phir sawal aur us ke options likhta hai.
3. Sahi option ke samne wala gol nishan chunta hai.
4. "Add question" se aur sawal banata hai. Upar ke number se kisi bhi sawal par ja sakta hai.
5. Pass mark, time limit aur baqi settings chun kar "Save quiz" dabata hai.

Neela number matlab sawal mukammal hai. Laal number matlab us mein ghalti hai.

## Rules

| Cheez | Rule |
| --- | --- |
| Sawal | 1 se 30, har sawal ka 1 mark |
| Options | 2 se 5, sab alag, sirf ek sahi |
| Pass mark | 1 se 100 percent, shuru mein 60 |
| Time limit | 1 se 180 minute, ya khaali matlab koi limit nahi |
| Shuffle questions | Har student ko sawal alag tarteeb mein milenge |
| Show answers after submit | Submit ke baad student sahi jawab dekhega |
| Ginti | Ek course mein zyada se zyada 20 quizzes |

## Code kahan hai

| Kaam | File |
| --- | --- |
| Quiz ka model | `server/src/models/Quiz.js` |
| Rules | `server/src/config/quizzes.js` |
| Check karna | `server/src/validators/quiz.js` |
| Save, badalna, delete | `server/src/controllers/quizController.js` |
| Quizzes ki list | `web/src/pages/InstructorQuizzes.jsx` |
| Quiz banane ka page | `web/src/pages/QuizEditor.jsx` |
| Ek sawal | `web/src/components/QuestionEditor.jsx` |
| Sawalon ke number | `web/src/components/NumberGrid.jsx` |
| Tests | `server/test/quiz.test.js` |

## API

| Request | Kaam |
| --- | --- |
| `GET /api/instructor/quizzes` | Apne sab quizzes |
| `POST /api/instructor/quizzes` | Naya quiz |
| `GET /api/instructor/quizzes/:id` | Ek quiz, sahi jawab ke sath |
| `PUT /api/instructor/quizzes/:id` | Poora quiz badalna |
| `DELETE /api/instructor/quizzes/:id` | Quiz hatana |

## Yeh aise kyun banaya

- **Poora quiz ek sath save hota hai.** Is liye aadha sawal ya baghair sahi jawab wala sawal database mein kabhi nahi hota.
- **Sahi jawab option ka number hai** (0 pehla option hai). Option ka text badlein to bhi sahi jawab wohi rehta hai.
- **Sahi jawab sirf instructor ki API mein hai.** Student ki API is story mein hai hi nahi.
- **Quiz ka malik course se pata chalta hai.** Doosre instructor ko 404 milta hai.
- **Admin review ki zaroorat nahi,** jaise live class mein. Published course mein bhi quiz ban sakta hai.

## Abhi kya nahi hai

- **Student abhi quiz nahi de sakta.** Woh AELP-29 mein banega. Settings bhi wahan kaam karengi.
- Course ek dafa chuna jata hai. Doosre course ke liye naya quiz banana hoga.
- Sirf ek sahi jawab wale sawal hain. Likhne wale jawab ya tasveer nahi.
- Adhoora quiz save nahi hota. Pehle har sawal mukammal karna hai.

## Chala kar dekhein

1. Instructor se "Quizzes" kholein aur do sawal ka quiz banayein.
2. Ek sawal mein sahi option na chunein aur save karein. Laal number aana chahiye.
3. Theek kar ke save karein, page reload karein aur dekhein ke sab wahan hai.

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
git commit -m "AELP-65 Quiz builder"
```

```powershell
git push https://AbdulBaqi2281@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par Abdul Baqi ka naam hai.
