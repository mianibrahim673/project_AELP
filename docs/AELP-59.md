# AELP-59: Course resources

**Story:** As an instructor, I want to upload course resources so that students can study with extra material.
**Assignee:** Abdul Baqi

Commit se pehle yeh file parhein aur code khud chala kar dekhein. Viva mein is story ke sawal aap se honge.

## User kya karta hai

1. Instructor apna draft kholta hai aur upar "Resources" (step 3) dabata hai.
2. Ek ya zyada files drop karta hai, ya "Browse" se chunta hai. Files bari bari upload hoti hain aur percent nazar aata hai.
3. "Details" dabata hai to right side par title, "Attach to" aur "Allow download" aate hain. Badal kar "Save draft" dabata hai.
4. File download kar sakta hai, ya "Remove" se hata sakta hai. Hatane se pehle website poochti hai.

## Rules

| Cheez | Rule |
| --- | --- |
| Qism | PDF, DOCX, PPTX, ZIP |
| Ek file | 50 MB tak |
| Ek course | 30 files aur kul 500 MB tak |
| Review ke dauran | Sirf download. Upload, tabdeeli aur hatana band |

Submit ke liye files zaroori nahi hain.

## Code kahan hai

| Kaam | File |
| --- | --- |
| Hadein (size, ginti, qism) | `server/src/config/courses.js` |
| File ka record, course ke andar | `server/src/models/Course.js` |
| Upload, tabdeeli, hatana, download | `server/src/controllers/resourceController.js` |
| File ka naam aur size check | `server/src/validators/resource.js` |
| File ke andar ka check | `server/src/services/resourceFile.js` |
| File ko disk par likhna | `server/src/services/storage.js` |
| "Yeh mera draft hai?" wala check | `server/src/controllers/ownCourse.js` |
| Step 3 ka page | `web/src/pages/CourseResources.jsx` |
| Uploads ki line | `web/src/lib/useUploadQueue.js` |
| Tests | `server/test/resource.test.js` |

## API

| Request | Kaam |
| --- | --- |
| `POST /api/instructor/courses/:id/resources` | Ek file upload karna |
| `PUT /api/instructor/courses/:id/resources/:resourceId` | Title aur "Allow download" badalna |
| `DELETE /api/instructor/courses/:id/resources/:resourceId` | File hatana |
| `GET /api/instructor/courses/:id/resources/:resourceId/file` | File download karna |

## Yeh aise kyun banaya

- **Files private hain.** Un ka koi khula address nahi. Har download par server dekhta hai ke course isi instructor ka hai.
- **File tukron mein disk par likhi jati hai.** 50 MB poori memory mein rakhte to kai uploads mil kar server ko bhar dete.
- **Pehle `.part` naam ki file banti hai.** Check pass ho to asal naam milta hai. Upload beech mein ruke ya file ghalat ho to woh delete ho jati hai.
- **File ka naam kaafi nahi.** `virus.exe` ka naam `notes.pdf` rakha ja sakta hai, is liye server andar dekhta hai. DOCX aur PPTX asal mein ZIP hote hain jin ke andar khaas naam ki files hoti hain.
- **ZIP ko kabhi khola nahi jata,** sirf us ki list parhi jati hai. Is liye chhoti si ZIP jo khul kar bohat bari ho jaye, server ko nuqsan nahi deti.
- **Files ka record course ke andar hai.** Is se ek hi qadam mein check hota hai ke course draft hai aur jagah baqi hai, chahe do uploads ek sath khatam hon.
- **Asal naam sirf dikhane ke liye hai.** Disk par random naam hota hai. Urdu naam bhi theek chalte hain.

## Abhi kya nahi hai

- "Attach to" mein sirf "Whole course" hai. Sections AELP-57 mein banenge.
- "Allow download" sirf save hota hai, kyunke students abhi course khol nahi sakte.
- Files ka virus scan nahi hota.
- Upload ke dauran server achanak band ho jaye to `.part` file disk par reh sakti hai.

## Figma se farq (screen 039)

- Har file ke sath "Details" aur "Download" bhi hain.
- Upload ke dauran percent aur "Cancel" nazar aate hain.
- "Attach to" mein section ki jagah abhi sirf "Whole course" hai.
- "Step 3 of 4" ke sath course ka naam bhi hai.

## Chala kar dekhein

```powershell
cd D:\project_AELP\server
npm.cmd test
```

Server aur website chal rahe hon to instructor account se login karein, "Courses" se koi draft kholein, phir "Resources" dabayein.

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
git commit -m "AELP-59 Add course resources"
git push https://AbdulBaqi2281@github.com/mianibrahim673/project_AELP.git main
```

**4. GitHub par check karein** ke commit par Abdul Baqi ka naam hai.

## Push ke baad: wapas Ibrahim

Agli story AELP-57 Ibrahim ki hai, is liye push ke **baad** naam badlein:

```powershell
git config user.name "Ibrahim Sajid"
git config user.email "IBRAHIM_KI_GITHUB_EMAIL"
git config user.name
```
